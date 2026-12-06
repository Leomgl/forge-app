import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {registryMarker,normalizeCatalog} from './registry.mjs';
import {liveRoadmapCatalog} from './roadmap-catalog.mjs';
const script=readFileSync(new URL('candidate-dist/candidate.js',import.meta.url),'utf8');
const fixture=[
 {number:39,title:'Archives',state:'open'},
 {number:141,title:'[BLOCKS] Déploiement',state:'open',body:'<!-- FORGE_META: {"workflow":"doing","project":"BLOCKS","priority":"haute"} -->'},
 {number:145,title:'[LINK] Refonte',state:'closed'},
 {number:135,title:'[CORTEX] Raccordements',state:'open'},
 {number:146,title:'[FORGE] FORGE 2.0 <img src=x>',state:'open',body:'<!-- FORGE_META: {"workflow":"doing","project":"FORGE"} -->'},
 {number:130,title:'[STAND-BY] Mac',state:'open'},
 {number:147,title:'PR',state:'open',pull_request:{}},
 {number:148,title:'Annulé',state:'closed',state_reason:'not_planned'}];
const at=new Date().toISOString();
const registryFixture={id:100000,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:242448324},created_at:at,updated_at:at,body:registryMarker('roadmap',{id:'registry-test-r1',at,revision:1,previous:null,roadmaps:normalizeCatalog(liveRoadmapCatalog)})};
const response=(rows,status=200)=>({ok:status===200,status,headers:{get:()=>null},json:async()=>rows});
async function harness(fetcher=async url=>response(url.includes('/146/comments?')?[registryFixture]:url.includes('/comments?')?[]:fixture)){
 const els=new Map(), listeners={}, requests=[];let tick,clock=Date.now();
 const el=id=>{if(!els.has(id))els.set(id,{innerHTML:'',className:'',disabled:false});return els.get(id)};
 class Clock extends Date{constructor(...args){super(...(args.length?args:[clock]))}static now(){return clock}}
 const ctx={document:{getElementById:el,addEventListener:(k,fn)=>listeners[k]=fn},window:{scrollTo(){}},Intl,Date:Clock,AbortController,setTimeout,clearTimeout,setInterval:fn=>{tick=fn},fetch:async(url,options)=>{requests.push({url,options});return fetcher(url,options)}};
 vm.createContext(ctx);vm.runInContext(script,ctx);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));await flush();
 return {el,requests,flush,click:action=>listeners.click({target:{closest:()=>({dataset:{action}})}}),input:value=>listeners.input({target:{id:'ticket-search',value}}),age:ms=>{clock+=ms;tick()}};
}
test('real candidate never mixes fixtures and uses only credentialless GET',async()=>{
 const x=await harness();
 assert.match(x.el('source').innerHTML,/6 tickets/);assert.match(x.el('main').innerHTML,/Modules/);assert.match(x.el('main').innerHTML,/FORGE 2.0/);assert.doesNotMatch(x.el('main').innerHTML,/#900/);
 for(const {url,options} of x.requests){assert.match(url,/^https:\/\/api\.github\.com\/repos\/Leomgl\/forge-app\/issues(?:\/(?:146\/)?comments)?\?/);assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error')}
 x.click('filter:doing');assert.match(x.el('main').innerHTML,/#141/);assert.match(x.el('main').innerHTML,/#146/);assert.doesNotMatch(x.el('main').innerHTML,/#130|#147|#39\b/);assert.doesNotMatch(x.el('main').innerHTML,/<img src=x>/);assert.match(x.el('main').innerHTML,/&lt;img src=x&gt;/);
 x.click('filter:standby');assert.match(x.el('main').innerHTML,/#130/);assert.doesNotMatch(x.el('main').innerHTML,/#141/);
 x.click('filter:cancelled');assert.match(x.el('main').innerHTML,/#148/);
});
test('roadmap reference and phase links, then ticket and back navigation',async()=>{
 const x=await harness();x.click('roadmap:forge-v2');assert.match(x.el('main').innerHTML,/3 \/ 5 phases validées/);x.click('phase:forge-v2:design');assert.match(x.el('main').innerHTML,/Variante A confirmée/);assert.match(x.el('main').innerHTML,/issues\/146/);
 x.click('view:tickets');x.input('FORGE');assert.match(x.el('ticket-results').innerHTML,/#146/);assert.doesNotMatch(x.el('ticket-results').innerHTML,/#141/);x.click('ticket:146');assert.match(x.el('main').innerHTML,/Roadmaps et phases liées/);assert.match(x.el('main').innerHTML,/phase:forge-v2:design/);assert.doesNotMatch(x.el('main').innerHTML,/new-checkpoint|<form/);
 x.click('view:apps');assert.match(x.el('main').innerHTML,/FORGE/);x.click('app:FORGE');assert.match(x.el('main').innerHTML,/#146/);x.click('view:journal');assert.match(x.el('main').innerHTML,/issues\/146/);
});
test('rate limit and failed network never show invented counts',async()=>{
 for(const fetcher of [async()=>response([],429),async()=>{throw Error('offline')}]){
 const x=await harness(fetcher);assert.match(x.el('source').innerHTML,/Indicateurs masqués/);assert.match(x.el('main').innerHTML,/— \/ 4 phases validées/);assert.doesNotMatch(x.el('main').innerHTML,/aria-valuenow=/);x.click('view:tickets');assert.doesNotMatch(x.el('main').innerHTML,/#141/);}
});
test('age boundary removes stale counts and refresh restores them',async()=>{
 const x=await harness();x.age(300001);assert.match(x.el('source').innerHTML,/périmée/);assert.match(x.el('main').innerHTML,/— \/ 4 phases validées/);x.click('refresh');await x.flush();assert.match(x.el('source').innerHTML,/6 tickets/);assert.match(x.el('main').innerHTML,/2 \/ 4 phases validées/);
});
test('partial pagination cannot render a ticket list as exhaustive',async()=>{
 const page=Array.from({length:100},(_,i)=>({number:40+i,title:'Ticket',state:'open'}));
 let calls=0;const x=await harness(async()=>++calls===1?response(page):response([],503));
 assert.match(x.el('source').innerHTML,/Indicateurs masqués/);x.click('view:tickets');assert.doesNotMatch(x.el('main').innerHTML,/data-action="ticket:/);
});
test('journal reads independently, links checkpoint and roadmap, never renders untrusted text',async()=>{
 const at=new Date().toISOString();
 const cp={id:'forge-146-cp-05',at,ticket:146,kind:'validation',summary:'Test <img src=x>',tests:'29 tests',decision:'Candidat validé',risks:'Pas de production',reference:'Fixture',next:'Journal',phases:[{roadmap:'forge-v2',phase:'continuity'}],supersedes:null};
 const comments=[{id:1,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:242448324},created_at:at,updated_at:at,body:'<!-- FORGE_CHECKPOINT_V1: '+JSON.stringify(cp)+' -->'}];
 const x=await harness(async url=>response(url.includes('/146/comments?')?[registryFixture,...comments]:url.includes('/comments?')?comments:fixture));
 assert.match(x.el('main').innerHTML,/Test &lt;img src=x&gt;/);
 x.click('view:journal');assert.match(x.el('main').innerHTML,/Consigné par l’assistant/);x.click('checkpoint:forge-146-cp-05');assert.match(x.el('main').innerHTML,/Tests et preuves/);assert.match(x.el('main').innerHTML,/phase:forge-v2:continuity/);assert.doesNotMatch(x.el('main').innerHTML,/<img src=x>/);
 x.click('phase:forge-v2:continuity');assert.match(x.el('main').innerHTML,/Test &lt;img src=x&gt;/);
 x.click('ticket:146');await x.flush();assert.match(x.el('main').innerHTML,/Test &lt;img src=x&gt;/);assert.ok(x.requests.some(r=>r.url.includes('/146/comments?')));
 x.age(300001);assert.doesNotMatch(x.el('main').innerHTML,/Test &lt;img src=x&gt;/);
});
test('journal failure does not invalidate ticket counts or show fictitious checkpoints',async()=>{
 const x=await harness(async url=>url.includes('/comments?')?response([],429):response(fixture));
 assert.match(x.el('source').innerHTML,/6 tickets/);x.click('view:journal');assert.match(x.el('main').innerHTML,/Limite GitHub atteinte/);assert.doesNotMatch(x.el('main').innerHTML,/data-action="checkpoint:/);
});
test('live registry revision is required for progress; ticket counts stay independent',async()=>{
 const x=await harness(async url=>response(url.includes('/comments?')?[]:fixture));
 assert.match(x.el('main').innerHTML,/Registre non confirmé/);assert.match(x.el('main').innerHTML,/— \/ 4 phases validées/);assert.match(x.el('source').innerHTML,/6 tickets/);assert.doesNotMatch(x.el('main').innerHTML,/aria-valuenow=/);
});
test('receipt navigation renders separate preview and test proof',async()=>{
 const d={id:'release-candidate-fixture',at,app:'FORGE',environment:'candidate',version:'A · test',commit:'b'.repeat(40),ticket:146,tests:{status:'passed',evidence:'46 tests'},acceptance:{status:'pending',evidence:null},deployment:{status:'preview',observedAt:at,evidence:'STUDIO fixture'},notes:'Production intacte'};
 const comment={...registryFixture,id:100001,body:registryMarker('release',d)};
 const x=await harness(async url=>response(url.includes('/146/comments?')?[registryFixture,comment]:url.includes('/comments?')?[]:fixture));
 assert.match(x.el('main').innerHTML,/Registre GitHub · révision 1/);
 x.click('view:deliveries');assert.match(x.el('main').innerHTML,/Preview uniquement/);assert.match(x.el('main').innerHTML,/En attente/);assert.match(x.el('main').innerHTML,/46 tests/);
 x.click('view:apps');x.click('app:FORGE');assert.match(x.el('main').innerHTML,/A · test/);
 x.click('view:decisions');assert.match(x.el('main').innerHTML,/Validations explicites/);
});

test('CORE workspace is scoped, history restores all tickets and registry stays readable',async()=>{
 const core={id:'core',title:'CORE',description:'New workspace',priority:'Prioritaire',apps:['CORE'],references:[207],next:'Agenda',phases:[{id:'core-00',tag:'00',title:'Atelier',tickets:[],references:[207],dependsOn:[],gates:[{id:'ready',name:'Candidate',status:'pending',evidence:null}]}]};
 const registry={...registryFixture,body:registryMarker('roadmap',{id:'registry-test-core',at,revision:1,previous:null,roadmaps:[...normalizeCatalog(liveRoadmapCatalog),core]})};
 const rows=[...fixture,{number:207,title:'CORE maître',state:'open',body:'<!-- FORGE_META: {"workflow":"doing","project":"GENERAL"} -->'}];
 const x=await harness(async url=>response(url.includes('/146/comments?')?[registry]:url.includes('/comments?')?[]:rows));
 assert.match(x.el('main').innerHTML,/Historique \/ Écosystème/);
 assert.match(x.el('main').innerHTML,/CORE/);
 x.click('view:tickets');assert.match(x.el('main').innerHTML,/#207/);assert.doesNotMatch(x.el('main').innerHTML,/#141/);
 x.click('generation:history');x.click('view:tickets');assert.match(x.el('main').innerHTML,/#141/);assert.match(x.el('main').innerHTML,/#207/);
 x.click('generation:core');x.click('view:tickets');assert.doesNotMatch(x.el('main').innerHTML,/#141/);
});
