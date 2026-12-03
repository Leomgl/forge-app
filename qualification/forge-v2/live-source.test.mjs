import test from 'node:test';
import assert from 'node:assert/strict';
import {readPublicIssues,makeSnapshot,snapshotHealth,readOnlyProjection,ISSUE_ENDPOINT} from './live-source.mjs';
import {catalogForSnapshot,liveRoadmapCatalog} from './roadmap-catalog.mjs';
const DATE='2026-12-03T20:00:00.000Z', now=()=>new Date(DATE);
const issue=(n,state='open',extra={})=>({number:n,title:'[FORGE][TEST] Test '+n,state,body:'<!-- FORGE_META: {"project":"FORGE","workflow":"doing","priority":"haute","format":3} -->',updated_at:DATE,...extra});
const response=(array,{status=200,link=''}={})=>({ok:status===200,status,headers:{get:k=>k==='link'?link:null},json:async()=>array});
test('read-only exact origin, pagination, archive and pull request exclusions',async()=>{
 const calls=[];const first=Array.from({length:100},(_,i)=>issue(i+1));
 first[49]={...first[49],pull_request:{url:'ignored'}};
 const s=await readPublicIssues({now,fetcher:async(url,opt)=>{calls.push({url,opt});return calls.length===1?response(first):response([issue(101,'closed')])}});
 assert.equal(s.complete,true);assert.equal(s.pages,2);assert.equal(s.tickets.length,61);assert.equal(s.excluded,40);
 assert.ok(calls.every(({url,opt})=>url.startsWith(ISSUE_ENDPOINT+'?')&&opt.method==='GET'&&opt.credentials==='omit'&&opt.redirect==='error'&&!('body'in opt)&&!('Authorization'in opt.headers)));
 assert.equal(s.tickets[0].number,40);assert.equal(s.tickets.at(-1).state,'closed');
});
test('full last page forces next request even without Link header',async()=>{
 let requests=0;const s=await readPublicIssues({now,fetcher:async()=>++requests===1?response(Array.from({length:100},(_,i)=>issue(i+40))):response([])});
 assert.equal(requests,2);assert.equal(s.complete,true);
});
test('pagination overlap, invalid schema and page limit fail closed',async()=>{
 const first=Array.from({length:100},(_,i)=>issue(i+40));
 const dup=await readPublicIssues({now,fetcher:async()=>response(first)});
 assert.equal(dup.complete,false);assert.equal(dup.error,'pagination_overlap');
 const invalid=await readPublicIssues({now,fetcher:async()=>response([{number:141}])});assert.equal(invalid.error,'invalid_response');
 const limited=await readPublicIssues({now,maxPages:1,fetcher:async()=>response(first)});assert.equal(limited.error,'page_limit');
});
test('rate limit and offline produce incomplete state, not demo or fake zero',async()=>{
 const limited=await readPublicIssues({now,fetcher:async()=>response([],{status:429})});
 assert.equal(limited.error,'rate_limited'); assert.equal(limited.complete,false);
 const offline=await readPublicIssues({now,fetcher:async()=>{throw Error('offline')}});
 assert.equal(offline.error,'unavailable');
 const p=readOnlyProjection(offline,catalogForSnapshot(offline),{now:now()});
 assert.equal(p.health,'partial');assert.equal(p.counts,null);assert.equal(p.tickets.length,0);assert.ok(p.roadmaps.every(r=>r.progress===null&&r.status==='unknown'));
});
test('stale full snapshot suppresses counts and progress',()=>{
 const s=makeSnapshot([issue(145,'closed')],{observedAt:DATE,complete:true});
 assert.equal(snapshotHealth(s,{now:new Date('2026-12-03T20:06:00Z')}),'stale');
 assert.equal(readOnlyProjection(s,catalogForSnapshot(s),{now:new Date('2026-12-03T20:06:00Z')}).counts,null);
});
test('real-shaped descriptors separate 7A, 7B, 7C and approved FORGE A',()=>{
 const s=makeSnapshot([issue(141),issue(145,'closed',{state_reason:'completed'}),issue(135),issue(146)],{observedAt:DATE,complete:true});
 const p=readOnlyProjection(s,catalogForSnapshot(s),{now:now()});
 assert.equal(p.health,'fresh');assert.equal(p.counts.doing,3);assert.equal(p.counts.done,1);
 assert.deepEqual(p.roadmaps[0].phases.map(p=>p.status),['done','done','doing','blocked']);
 assert.deepEqual(p.roadmaps[1].phases.map(p=>p.status),['done','done','review','blocked','blocked']);
 assert.equal(p.roadmaps[0].progress,50);
});
test('missing reference never confirms a manually curated gate',()=>{
 const s=makeSnapshot([issue(145,'closed')],{observedAt:DATE,complete:true});
 const p=readOnlyProjection(s,catalogForSnapshot(s),{now:now()});
 assert.notEqual(p.roadmaps[0].phases[0].status,'done');assert.notEqual(p.roadmaps[1].phases[1].status,'done');
});
test('closed not planned is tracked separately and legacy prefix stays readable',()=>{
 const s=makeSnapshot([issue(145,'closed',{state_reason:'not_planned'}),issue(150,'open',{body:'legacy',title:'[LINK][BUG] Legacy'})],{observedAt:DATE,complete:true});
 const p=readOnlyProjection(s,[],{now:now()});
 assert.equal(p.counts.cancelled,1);assert.equal(p.counts.done,0);assert.equal(s.tickets[1].project,'LINK');
});

test('explicit stand-by is retained but excluded from active backlog',()=>{
 const s=makeSnapshot([issue(130,'open',{title:'[STAND-BY] Mac',body:'<!-- FORGE_META: {"workflow":"todo","project":"GENERAL"} -->'}),issue(146)],{observedAt:DATE,complete:true});
 const p=readOnlyProjection(s,[],{now:now()});
 assert.equal(p.counts.standby,1);assert.equal(p.counts.todo,0);assert.equal(p.counts.doing,1);
});
