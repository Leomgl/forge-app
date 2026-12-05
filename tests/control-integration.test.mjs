import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {webcrypto,createHash} from 'node:crypto';
import {registryMarker,normalizeCatalog} from '../qualification/forge-v2/registry.mjs';
import {liveRoadmapCatalog} from '../qualification/forge-v2/roadmap-catalog.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const fixture=[
 {number:39,title:'Archives',state:'closed'},
 {number:141,title:'[BLOCKS] Fictif',state:'open',body:'<!-- FORGE_META: {"workflow":"doing","project":"BLOCKS"} -->'},
 {number:145,title:'[LINK] Fictif',state:'closed'},
 {number:135,title:'[CORTEX] Fictif',state:'open'},
 {number:146,title:'[FORGE] Fictif',state:'open',body:'<!-- FORGE_META: {"workflow":"doing","project":"FORGE"} -->'},
 {number:130,title:'[STAND-BY] Fictif',state:'open'},
 {number:147,title:'PR',state:'open',pull_request:{}}
];
const at=new Date().toISOString();
const registry={id:100001,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:242448324},created_at:at,updated_at:at,body:registryMarker('roadmap',{id:'registry-test-r1',at,revision:1,previous:null,roadmaps:normalizeCatalog(liveRoadmapCatalog)})};
const flush=()=>new Promise(r=>setImmediate(r));
async function harness({firstRequest,ledgerResponse}={}){
 const els=new Map(), listeners={},rootListeners={},requests=[];
 const el=id=>{if(!els.has(id))els.set(id,{innerHTML:'',className:'',hidden:false,disabled:false,contains:()=>true,addEventListener:(name,fn)=>rootListeners[name]=fn});return els.get(id)};
 let hash='#control/view/cockpit';
 const loc={get hash(){return hash},set hash(v){hash=v;listeners.hashchange?.()}};
 const ctx={document:{getElementById:el,addEventListener(){}},window:{scrollTo(){},addEventListener:(name,fn)=>listeners[name]=fn},location:loc,Intl,Date,crypto:webcrypto,atob,TextDecoder,TextEncoder,AbortController,setTimeout,clearTimeout,setInterval:()=>{},queueMicrotask,fetch:async(url,options)=>{
 requests.push({url,options});if(firstRequest&&requests.length===1)return firstRequest;
 if(url.includes('/contents/production/claims.json'))return ledgerResponse?ledgerResponse():{ok:false,status:429};
 return {ok:true,status:200,headers:{get:()=>null},json:async()=>url.includes('/comments?')?[registry]:fixture};}};
 vm.createContext(ctx);vm.runInContext(read('forge-control.js'),ctx);await flush();
 return {el,loc,listeners,requests,click:action=>rootListeners.click({target:{closest:()=>({dataset:{action}})}}),flush};
}
test('checked-in candidate bundle and scoped CSS reproduce exactly',()=>{
 const before=['forge-control.js','forge-control.css','forge-logo.webp'].map(p=>fs.readFileSync(new URL('../'+p,import.meta.url)));
 execFileSync(process.execPath,['qualification/forge-v2/build-integration.mjs'],{cwd:new URL('../',import.meta.url)});
 ['forge-control.js','forge-control.css','forge-logo.webp'].forEach((p,i)=>assert.deepEqual(fs.readFileSync(new URL('../'+p,import.meta.url)),before[i]));
 assert.doesNotMatch(read('forge-control.js'),/style="width:/);assert.match(read('forge-control.css'),/#control progress.progress/);
 assert.doesNotMatch(read('forge-control.css'),/^:root\{/m);
});
test('cockpit routes, native links, all project tickets and no duplicate global IDs',async()=>{
 const x=await harness();assert.match(x.el('forge-control-main').innerHTML,/Gestion des tickets/);assert.match(x.el('forge-control-main').innerHTML,/href="#completed"/);assert.match(x.el('forge-control-main').innerHTML,/href="#composer"/);
 x.click('view:tickets');assert.equal(x.loc.hash,'#control/view/tickets');assert.match(x.el('forge-control-main').innerHTML,/#141/);assert.doesNotMatch(x.el('forge-control-main').innerHTML,/#147/);
 x.click('ticket:141');assert.match(x.el('forge-control-main').innerHTML,/Ouvrir la fiche et les commentaires/);assert.match(x.el('forge-control-main').innerHTML,/legacy-ticket:141/);
 x.click('legacy-ticket:141');assert.equal(x.loc.hash,'#ticket/141');
 x.loc.hash='#control/ticket/141';assert.match(x.el('forge-control-main').innerHTML,/Ouvrir la fiche et les commentaires/);
 const ids=[...read('index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const req of x.requests){assert.equal(req.options.method,'GET');assert.equal(req.options.credentials,'omit')}
});
test('deep-link roadmaps, checkpoint links and invalid routes stay read-only',async()=>{
 const x=await harness();x.loc.hash='#control/roadmap/forge-v2';assert.match(x.el('forge-control-main').innerHTML,/FORGE 2.0/);x.loc.hash='#control/phase/forge-v2/design';assert.match(x.el('forge-control-main').innerHTML,/Variante A confirmée/);
 x.loc.hash='#control/view/not-real';assert.match(x.el('forge-control-main').innerHTML,/Cockpit/);x.click('legacy-ticket:39');assert.equal(x.loc.hash,'#control/view/not-real');
});
test('native write invalidates snapshot and refreshes strictly through verified GET',async()=>{
 const x=await harness();const n=x.requests.length;x.listeners['forge-native-write']();await x.flush();assert.ok(x.requests.length>n);assert.match(x.el('forge-control-source').innerHTML,/5 tickets/);assert.ok(x.requests.every(r=>r.options.method==='GET'));
});
test('write during an in-flight read discards old snapshot and restarts',async()=>{
 let resolve;const first=new Promise(r=>{resolve=r});const x=await harness({firstRequest:first});x.listeners['forge-native-write']();resolve({ok:true,status:200,headers:{get:()=>null},json:async()=>[]});await x.flush();await x.flush();assert.match(x.el('forge-control-source').innerHTML,/5 tickets/);
});
test('gateway permits exact new static assets with MIME, no auth/mutation changes',async()=>{
 const seen=[];const ctx=vm.createContext({URL,Response,Request,Headers,TextEncoder,TextDecoder,crypto:webcrypto,fetch:async(url,opts)=>{seen.push({url,opts});return new Response('asset')}});
 vm.runInContext(read('edge-worker/index.mjs').replace('export default {','globalThis.edge = {'),ctx);
 for(const [p,mime] of [['forge-control.js','text/javascript'],['forge-control.css','text/css'],['forge-logo.webp','image/webp'],['icon-navigation.mjs','text/javascript'],['blocks/icons.mjs','text/javascript']]){const r=await ctx.edge.fetch(new Request('https://forge.invalid/'+p),{});assert.equal(r.status,200);assert.ok(r.headers.get('Content-Type').startsWith(mime))}
 for(const p of ['.git/config','qualification/forge-v2/OPERATOR.md','blocks/not-allowed.mjs','forge-control-extra.js'])assert.equal((await ctx.edge.fetch(new Request('https://forge.invalid/'+p),{})).status,404);
 assert.equal(seen.length,5);const r=await ctx.edge.fetch(new Request('https://forge.invalid/api/workflow',{method:'POST',body:'{}'}),{});assert.equal(r.status,403);assert.equal(seen.length,5);
});
test('manifest identity and service worker preserve storage, bypass auth/API and include runtime',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 const sw=read('sw.js');for(const p of ['forge-control.js','forge-control.css','forge-logo.webp','icon-navigation.mjs','blocks/icons.mjs'])assert.match(sw,new RegExp(p.replaceAll('.','\\.')));
 assert.match(sw,/u\.pathname\.startsWith\("\/auth\/"\)/);assert.match(sw,/u\.pathname\.startsWith\("\/api\/"\)/);
 assert.match(sw,/k\.startsWith\("forge-v"\)/);assert.doesNotMatch(read('app.js'),/localStorage\.clear\(/);assert.match(read('app.js'),/forge-draft-v3/);assert.match(read('app.js'),/forge-start-view-v1/);
});
test('native ticket overlay returns to exact prior control route; native mutations notify reader',()=>{
 const detail=read('ticket-detail.js'),app=read('app.js');
 assert.match(detail,/e\?\.oldURL/);assert.match(detail,/prior\.startsWith\("#control\/"\)/);assert.match(detail,/location\.hash=returnHash/);
 assert.equal((app.match(/dispatchEvent\(new Event\("forge-native-write"\)\)/g)||[]).length,2);
 assert.equal((detail.match(/dispatchEvent\(new Event\("forge-native-write"\)\)/g)||[]).length,1);
 assert.match(app,/if\(!auth.authenticated\)/);assert.match(app,/\/api\/workflow/);assert.match(app,/\/api\/issues/);assert.match(detail,/\/api\/comments/);
});
test('LAB preview permits ephemeral operations only, including concurrent seed, logout and no real network',async()=>{
 execFileSync(process.execPath,['qualification/forge-v2/build-integration-preview.mjs'],{cwd:new URL('../',import.meta.url)});
 const src=read('qualification/forge-v2/integration-dist/preview-fixtures.js'),win={fetch(){throw Error('real network blocked')}},ctx=vm.createContext({window:win,document:{addEventListener(){}},location:{origin:'https://lab.invalid'},URL,Response,Date,structuredClone});
 vm.runInContext(src,ctx);
 const call=(url,options)=>win.fetch(url,options),u='https://api.github.com/repos/Leomgl/forge-app/issues';
 const [a,b,c]=await Promise.all([call(u),call(u+'/comments'),call('/auth/status')]);
 const tickets=await a.json();assert.ok(tickets.some(t=>t.number===201));assert.ok((await b.json()).length);assert.equal((await c.json()).authenticated,true);
 const t=tickets.find(t=>t.number===201),write={method:'POST',headers:{'X-Forge-Action':'1'}};
 assert.equal((await call('/api/workflow',{...write,body:JSON.stringify({number:t.number,target:'done',updated_at:t.updated_at})})).status,200);
 assert.equal((await (await call(u+'/201')).json()).state,'closed');
 assert.equal((await call('/api/comments',{...write,body:JSON.stringify({number:201,body:'test fictif'})})).status,200);
 assert.equal((await (await call(u+'/201/comments')).json())[0].body,'test fictif');
 assert.equal((await call('/api/issues',{...write,body:JSON.stringify({title:'[GENERAL][TEST] Test',body:'<!-- FORGE_META: {"project":"GENERAL"} -->'})})).status,200);
 await call('/auth/logout',{method:'POST'});assert.equal((await call('/api/comments',{...write,body:'{}'})).status,401);
 assert.equal((await call('https://example.invalid')).status,403);assert.equal((await call('https://api.github.com/repos/Leomgl/forge-app/issues/201',{method:'PATCH'})).status,403);
 assert.doesNotMatch(read('qualification/forge-v2/integration-dist/app.js'),/serviceWorker\.register|window\.open\(|window\.location\.href=/);
 assert.match(read('qualification/forge-v2/integration-dist/app.js'),/const localStorage=window.forgeLabStorage/);
});

const ledgerEnvelope=claims=>{const bytes=Buffer.from(JSON.stringify({schema:1,revision:6,claims}));return {type:'file',path:'production/claims.json',encoding:'base64',size:bytes.length,content:bytes.toString('base64'),sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}};
const reservation=(extra={})=>({id:'claim-test',ticket:146,owner:'agent-test',lane:'BUILD',repo:'leomgl/forge-app',mode:'work',paths:['src'],branch:'candidate/test',baseSha:'a'.repeat(40),createdAt:new Date(Date.now()-3600000).toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString(),purpose:'Test <img src=x>',...extra});
test('Production Center integrated route, actual active and stale statuses, escaped payload, SHA, GET only',async()=>{
 const claims=[reservation(),reservation({id:'claim-expired',lane:'QA',paths:['tests'],branch:'candidate/qa',expiresAt:new Date(Date.now()-1000).toISOString()})];
 const x=await harness({ledgerResponse:()=>({ok:true,status:200,json:async()=>ledgerEnvelope(claims)})});
 assert.match(x.el('forge-control-main').innerHTML,/data-action="view:production"/);
 assert.ok(!x.requests.some(r=>r.url.includes('/contents/production/claims.json')));
 x.click('view:production');assert.equal(x.loc.hash,'#control/view/production');
 for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,5));if(x.el('forge-control-main').innerHTML.includes('claim-expired'))break}
 const html=x.el('forge-control-main').innerHTML;assert.match(html,/Production Center/);assert.match(html,/Expiré · bloquant/);assert.match(html,/claim-expired/);assert.match(html,/claim-test/);assert.match(html,/Registre des réservations · r6/);assert.match(html,/Test &lt;img src=x&gt;/);assert.doesNotMatch(html,/<img src=x>/);assert.match(html,/Un verrou expiré reste bloquant/);assert.match(html,/Aucun verrou natif GitHub/);assert.match(html,/Chaînes de production/);
 const req=x.requests.filter(r=>r.url.includes('/contents/production/claims.json'));assert.equal(req.length,1);assert.equal(req[0].options.method,'GET');assert.equal(req[0].options.credentials,'omit');
});
test('Production Center fails closed when refresh fails; confirmed empty never claims all work safe',async()=>{
 let good=true;const x=await harness({ledgerResponse:()=>good?{ok:true,status:200,json:async()=>ledgerEnvelope([])}:{ok:false,status:429}});
 x.click('view:production');for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,5));if(x.el('forge-control-main').innerHTML.includes('Aucune réservation enregistrée'))break}
 assert.match(x.el('forge-control-main').innerHTML,/Aucune réservation enregistrée/);assert.match(x.el('forge-control-main').innerHTML,/ne garantit pas l’absence/);
 good=false;x.click('refresh-production');await x.flush();const html=x.el('forge-control-main').innerHTML;assert.match(html,/Limite GitHub atteinte/);assert.match(html,/indicateurs masqués/);assert.doesNotMatch(html,/Aucune réservation enregistrée|Chaînes de production|prod-stat/);assert.match(x.el('forge-control-source').innerHTML,/5 tickets/);
});
