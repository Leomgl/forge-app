import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from './worker.mjs';
const originalURL=fs.existsSync(new URL('./original.mjs',import.meta.url))?new URL('./original.mjs',import.meta.url):new URL('../../0.3.9/home/worker.mjs',import.meta.url);
const {default:oldWorker}=await import(originalURL);
import {createCenterControl} from './center-control.mjs';
import {LOCAL_KEY,PREFS_KEY,MIGRATION_KEY,DEFAULTS,validateHomeLocal,validateHomeSnapshot,readHomeLocal,readHomeDisplay,readRestoredHomeMigration,hasHomeLocal,createHomeMigrationAdapter} from './migration-adapter.mjs';
import {loadHomePreferences,saveHomePreferences} from './home-settings.mjs';
import {exportBackup,verifyBackup,restoreEmpty} from './blocks/migration.mjs';
const date=new Date().toISOString().slice(0,10),at=date+'T12:00:00.000Z';
const data=()=>({schema:1,house:'Foyer local fictif',people:['A','B'],actor:1,rooms:[{id:'room',title:'Salon',note:'Note'}],tasks:[{id:'task',title:'Soin',room:'room',who:'both',due:date,repeat:7,done:true,completedAt:date}],shopping:[{id:'shop',title:'Article',qty:2,category:'Maison',done:false}],stocks:[{id:'stock',title:'Stock',qty:3,min:1}],projects:[{id:'p',title:'Projet',note:'Description',room:'room',status:'En cours',estimatedPrice:70,link:'https://example.com/product',imageUrl:'https://example.com/image.jpg',createdAt:at,createdBy:0,updatedAt:at,updatedBy:1,selectedProposal:'idea',referenceLikedBy:[0],proposals:[{id:'idea',title:'Idée',price:55.5,likedBy:[0,1],link:'https://example.com/idea',imageUrl:'',createdAt:at,createdBy:1,updatedAt:at,updatedBy:1}]}],budget:[{id:'b',title:'Achat',amount:20.55,who:'1',due:date}],log:[{id:'log',title:'Historique',actor:1,at,type:'project'}]});
const prefs={style:'blocks',palette:'tobacco',appearance:'dark',density:'compact'};
const snapshot=()=>({local:data(),preferences:prefs,reconnect:true});
function storage(initial={}){
 const m=new Map(Object.entries(initial));return {get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),dump:()=>Object.fromEntries(m)};
}
const source=(local=storage({[LOCAL_KEY]:JSON.stringify(data()),[PREFS_KEY]:JSON.stringify(prefs)}),connected=true)=>createHomeMigrationAdapter({storage:local,sourceStatus:()=>({ready:true,connected}),targetReady:()=>false});
const target=(s=storage(),extra={})=>createHomeMigrationAdapter({storage:s,sourceStatus:()=>({ready:true,connected:false}),targetReady:()=>true,confirmNoSession:async()=>true,...extra});
const password='mot-de-passe-de-test';
test('allowlisted local schema retains all existing fields and nested proposal metadata exactly',()=>{
 const s=snapshot();assert.ok(validateHomeSnapshot(s));assert.ok(validateHomeLocal(s.local));
 for(const tweak of [s=>s.local.secret='secret',s=>s.local.projects[0].proposals[0].token='secret',s=>s.local.tasks.push(s.local.tasks[0]),s=>s.local.projects[0].selectedProposal='missing',s=>s.preferences.palette='unknown',s=>s.local.projects[0].imageUrl='javascript:alert(1)',s=>s.local.actor=2,s=>s.recovery='secret']){const c=structuredClone(s);tweak(c);assert.equal(validateHomeSnapshot(c),false);}
});
test('connected source captures local records and personal prefs only, no session or remote state',async()=>{
 const s=source();assert.deepEqual(await s.capture(),snapshot());assert.equal(await s.isEmpty(),false);
 const x=source(storage(),true);assert.deepEqual(await x.capture(),{local:null,preferences:DEFAULTS,reconnect:true});
 assert.equal((await source(storage(),false).capture()).reconnect,false);
});
test('unknown, corrupt, unsynchronized or unavailable states fail closed without modifying originals',async()=>{
 for(const st of [storage({[LOCAL_KEY]:'{bad'}),storage({[PREFS_KEY]:'{}'}),storage({'home-unrecognized':'x'}),storage({[MIGRATION_KEY]:'{}'})]){const before=st.dump();await assert.rejects(source(st).capture());assert.deepEqual(st.dump(),before);}
 const st=storage(),a=createHomeMigrationAdapter({storage:st,sourceStatus:()=>({ready:false,connected:true})});await assert.rejects(a.capture());assert.deepEqual(st.dump(),{});
});
test('atomic restoration is restricted to a blank, confirmed unauthenticated target',async()=>{
 for(const seed of [{[LOCAL_KEY]:'{}'},{[PREFS_KEY]:'{}'},{[MIGRATION_KEY]:'{}'},{'home-other':'x'}]){
  const st=storage(seed),a=target(st);assert.equal(await a.isEmpty(),false);await assert.rejects(a.commitIfEmpty(snapshot()));assert.deepEqual(st.dump(),seed);
 }
 for(const config of [{targetReady:()=>false},{confirmNoSession:async()=>false},{confirmNoSession:async()=>{throw Error('offline');}}]){
  const st=storage(),a=target(st,config);await assert.rejects(a.commitIfEmpty(snapshot()));assert.deepEqual(st.dump(),{});
 }
 const st=storage(),a=target(st,{confirmNoSession:async()=>{st.setItem(PREFS_KEY,'new preference');return true;}});await assert.rejects(a.commitIfEmpty(snapshot()));assert.deepEqual(st.dump(),{[PREFS_KEY]:'new preference'});
});
test('quota failure and transient readback error fail without replacing existing values',async()=>{
 const st=storage(),fail=Object.create(st);fail.setItem=()=>{throw Error('quota');};await assert.rejects(target(fail).commitIfEmpty(snapshot()));assert.deepEqual(st.dump(),{});
 const fake=storage(),get=fake.getItem;let bad=true;fake.getItem=k=>{const v=get(k);if(k===MIGRATION_KEY&&v!==null&&bad){bad=false;return 'corrupt';}return v;};
 await assert.rejects(target(fake).commitIfEmpty(snapshot()));assert.deepEqual(fake.dump(),{});
});
test('encrypted round trip: bad password, verify without writes, exact restoration, persist and edit, re-export, refuse repetition',async()=>{
 const from=source(),s=await from.capture(),file=await exportBackup({adapter:from,snapshot:s,passphrase:password});
 assert.ok(!file.includes(s.local.house));assert.ok(!file.includes('example.com'));assert.ok(!file.includes('tobacco'));
 const st=storage(),to=target(st);
 await assert.rejects(verifyBackup({adapter:to,text:file,passphrase:'incorrect-password'}));assert.deepEqual(st.dump(),{});
 const ticket=await verifyBackup({adapter:to,text:file,passphrase:password});assert.equal(ticket.summary.proposals,1);assert.deepEqual(st.dump(),{});
 await restoreEmpty({adapter:to,ticket});assert.deepEqual(Object.keys(st.dump()),[MIGRATION_KEY]);
 assert.deepEqual(readRestoredHomeMigration(st),s);assert.deepEqual(readHomeLocal(st),s.local);assert.deepEqual(loadHomePreferences(st),prefs);
 assert.equal(await to.isEmpty(),false);await assert.rejects(restoreEmpty({adapter:to,ticket}));await assert.rejects(to.commitIfEmpty(s));
 const changed=readHomeLocal(st);changed.projects[0].note='Après restauration';st.setItem(LOCAL_KEY,JSON.stringify(changed));assert.ok(saveHomePreferences({...prefs,density:'spacious'},st));
 const again=await to.capture();assert.deepEqual(again.local,changed);assert.equal(again.preferences.density,'spacious');assert.equal(again.reconnect,true);
 assert.deepEqual(readRestoredHomeMigration(st),s);
});
test('backup with no local records retains a genuinely empty local namespace until user action',async()=>{
 const st=storage(),a=target(st);const s={local:null,preferences:prefs,reconnect:true};await a.commitIfEmpty(s);assert.equal(readHomeLocal(st),null);assert.equal(hasHomeLocal(st),false);assert.deepEqual(readHomeDisplay(st),prefs);assert.equal(await a.isEmpty(),false);
});
const routes=src=>JSON.parse(src.slice('const routes='.length,src.indexOf(';\n')));
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8'),origin='https://home-concept.q9pfwtztsc.workers.dev';
test('bundle delta is exactly the approved migration routes, all historical assets and proxy preserved',async()=>{
 const before=fs.readFileSync(originalURL,'utf8'),after=read('./worker.mjs'),a=routes(before),b=routes(after);
 assert.equal(before.slice(before.indexOf(';\n')),after.slice(after.indexOf(';\n')));
 assert.deepEqual(Object.keys(b).filter(k=>!Object.hasOwn(a,k)).sort(),['/blocks/migration.css','/blocks/migration-ui.mjs','/blocks/migration.mjs','/migration-adapter.mjs'].sort());
 assert.deepEqual(Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).sort(),['/','/app.mjs','/home-settings.mjs','/index.html','/sw.js','/version.json']);
 for(const path of Object.keys(b)){const r=await worker.fetch(new Request(origin+path));assert.equal(r.status,200,path);}
 for(const file of ['/icon-192.png','/icon-512.png','/manifest.webmanifest','/center-control.mjs'])assert.deepEqual(await (await worker.fetch(new Request(origin+file))).arrayBuffer(),await (await oldWorker.fetch(new Request(origin+file))).arrayBuffer());
 assert.equal((await(await worker.fetch(new Request(origin+'/version.json'))).json()).version,'0.3.10');
 assert.match(b['/sw.js'][1],/home-concept-v0.3.10/);for(const route of ['/migration-adapter.mjs','/blocks/migration.mjs','/blocks/migration-ui.mjs','/blocks/migration.css'])assert.ok(b['/sw.js'][1].includes(route));
 const req=new Request(origin+'/api/household/status',{method:'POST',body:'{}'});let calls=0;
 const r=await worker.fetch(req,{HOUSEHOLD_LINK:{fetch:async r=>{assert.equal(r,req);calls++;return new Response('mock');}}});assert.equal(await r.text(),'mock');assert.equal(calls,1);
});
const tick=()=>new Promise(r=>setImmediate(r));
// Actual shipped app IIFE, with a minimalist host DOM and fake household endpoint. No real network or credentials.
async function appHost({st=storage(),connected=false,statusError=false}={}){
 const calls=[],events={},nodes=new Map();let panel=null,settings=null,openPanel=false;
 const node=()=>({innerHTML:'',hidden:false,open:false,classList:{add(){},remove(){}},addEventListener(){},removeEventListener(){},querySelectorAll:()=>[],closest:()=>({open:true,addEventListener(){},removeEventListener(){}}),contains:()=>true});
 const doc={visibilityState:'visible',activeElement:null,querySelector(sel){if(sel==='.bk-settings-section[open] .bk-migration')return openPanel?{}:null;if(sel==='#home-center-panel')return null;if(!nodes.has(sel))nodes.set(sel,node());return nodes.get(sel);},addEventListener(type,fn){events[type]=fn}};
 const fakeRemote={householdId:'fake-id',revision:7,actor:0,members:[{slot:0,name:'Partage A'},{slot:1,name:'Partage B'}],data:{house:'FOYER SERVEUR FICTIF',rooms:[],tasks:[],shopping:[],stocks:[],projects:[],budget:[]},log:[]};
 const context={document:doc,window:{addEventListener(){},scrollTo(){}},navigator:{onLine:true},localStorage:st,Date,JSON,URL,AbortController,crypto:globalThis.crypto,structuredClone,console,setTimeout,clearTimeout,location:{reload(){}},LOCAL_KEY,createCenterControl,
  readHomeLocal:()=>readHomeLocal(st),readRestoredHomeMigration:()=>readRestoredHomeMigration(st),hasHomeLocal:()=>hasHomeLocal(st),createHomeMigrationAdapter:opts=>createHomeMigrationAdapter({...opts,storage:st}),
  loadHomePreferences:()=>loadHomePreferences(st),saveHomePreferences:p=>saveHomePreferences(p,st),applyHomePreferences:()=>{},watchHomeAppearance:()=>{},applyPWAUpdate:()=>{},
  mountHomeSettings:(root,opts)=>{settings=opts;return {destroy(){openPanel=false;panel=null;},refreshAppearance(){}};},mountMigrationPanel:(body,opts)=>{panel=opts;return {destroy(){panel=null;}};},
  fetch:async(path,opts)=>{calls.push(path);if(path==='/version.json')return new Response('{"version":"0.3.10"}');if(path==='/api/household/status'){if(statusError)throw Error('offline');return new Response(JSON.stringify(connected?fakeRemote:{error:'Connexion requise.'}),{status:connected?200:401});}throw Error('Unexpected request '+path);}
 };
 const js=read('./app.mjs').slice(read('./app.mjs').indexOf('(function appClient(){'));vm.runInNewContext(js,context);await tick();await tick();
 return {st,calls,nodes,open(){events.click({target:{closest:()=>({dataset:{page:'settings'}})}});openPanel=true;settings.onMigration(node());return panel;},click(page){events.click({target:{closest:()=>({dataset:{page}})}});},setConnected(v){connected=v;}};
}
test('real app bootstrap leaves fresh storage blank; restoration applies prefs, routes to recover only after consent, no household write',async()=>{
 const h=await appHost();assert.deepEqual(h.st.dump(),{});assert.deepEqual(h.calls,['/api/household/status','/version.json']);
 const panel=h.open();assert.equal(await panel.adapter.isEmpty(),true);
 await panel.adapter.commitIfEmpty(snapshot());assert.deepEqual(readRestoredHomeMigration(h.st),snapshot());assert.equal(await panel.adapter.isEmpty(),false);
 panel.onRestored();assert.match(h.nodes.get('#app').innerHTML,/Retrouver mon profil/);assert.match(h.nodes.get('#app').innerHTML,/data-mode="recover"/);
 assert.equal(h.calls.filter(c=>c==='/api/household/status').length,2);assert.ok(h.calls.every(c=>['/api/household/status','/version.json'].includes(c)));
 const h2=await appHost({st:h.st});assert.match(h2.nodes.get('#app').innerHTML,/Foyer partagé à récupérer/);assert.equal(h2.st.getItem(LOCAL_KEY),null);
});
test('real app connected source has only local backup, leaves server data unchanged and blocks restore',async()=>{
 const h=await appHost({st:storage({[LOCAL_KEY]:JSON.stringify(data()),[PREFS_KEY]:JSON.stringify(prefs)}),connected:true});
 const panel=h.open();assert.equal(await panel.adapter.isEmpty(),false);assert.deepEqual(await panel.adapter.capture(),snapshot());assert.doesNotMatch(JSON.stringify(await panel.adapter.capture()),/FOYER SERVEUR FICTIF|fake-id/);await assert.rejects(panel.adapter.commitIfEmpty(snapshot()));
 assert.ok(h.calls.every(c=>['/api/household/status','/version.json'].includes(c)));
});
test('real app unavailable session blocked; session acquired after verification blocked by fresh status check',async()=>{
 const h=await appHost({statusError:true});const p=h.open();assert.equal(await p.adapter.isEmpty(),false);await assert.rejects(p.adapter.capture());assert.deepEqual(h.st.dump(),{});
 const fresh=await appHost();const f=fresh.open();assert.equal(await f.adapter.isEmpty(),true);fresh.setConnected(true);await assert.rejects(f.adapter.commitIfEmpty(snapshot()));assert.deepEqual(fresh.st.dump(),{});
});

test("actual HOME click delegation triggers generation, consent, copy and revoke while status is pending",async()=>{
 const js=await(await worker.fetch(new Request(origin+"/app.mjs"))).text(),start=js.indexOf("document.addEventListener('click',e=>{"),end=js.indexOf("document.addEventListener('submit',",start);
 assert.ok(start>=0&&end>start,"must exercise shipped handler");
 let handler,resolveStatus,copied=0,selected=0,actions=[];
 const code="a".repeat(48),control=createCenterControl({api:async action=>{actions.push(action);if(action==="centerstatus")return new Promise(r=>{resolveStatus=r;});if(action==="centerpair")return {state:"pending",code,expires:Date.now()+600000};return {state:"none"};}});
 control.setOwner("fake household:0");
 const context={document:{addEventListener:(type,fn)=>{assert.equal(type,"click");handler=fn;}},shared:{},centerControl:control,refreshCenterStatus:()=>control.refresh(),copyCenterCode:()=>{copied++;},selectCenterCode:()=>{selected++;return {feedback:{}};},toast:()=>{},busy:true,pending:true,migrationCommitting:false};
 vm.runInNewContext(js.slice(start,end),context);
 assert.ok(handler);
 const click=action=>handler({target:{closest:()=>({dataset:{action}})}});
 click("centerstatus");assert.equal(control.read().checking,true);
 click("centerpair");assert.equal(control.read().confirm,"centerpair");assert.deepEqual(actions,["centerstatus"]);
 click("center-confirm");await tick();assert.equal(control.read().code,code);assert.deepEqual(actions,["centerstatus","centerpair"]);
 resolveStatus({state:"none"});await tick();assert.equal(control.read().code,code,"stale status cannot erase new code");
 click("copy-center");click("select-center");assert.equal(copied,1);assert.equal(selected,1);
 click("centerrevoke");click("center-cancel");assert.equal(control.read().code,code);
 click("centerrevoke");click("center-confirm");await tick();assert.equal(control.read().status,"none");assert.equal(control.read().code,"");assert.deepEqual(actions,["centerstatus","centerpair","centerrevoke"]);
});
test("controller reports failure, permits retry and ignores response after profile changes",async()=>{
 let resolve,mode="fail";const controller=createCenterControl({api:async()=>{if(mode==="fail")throw Error("Réseau indisponible.");return new Promise(r=>{resolve=r;});}});
 controller.setOwner("first");controller.ask("centerpair");await controller.execute();assert.equal(controller.read().error,true);assert.match(controller.read().notice,/Réseau/);
 mode="wait";controller.ask("centerpair");const future=controller.execute();controller.setOwner("second");resolve({state:"pending",code:"b".repeat(48),expires:Date.now()+600000});await future;assert.equal(controller.read().code,"");assert.equal(controller.read().status,"unknown");
});
