import test from 'node:test';
import assert from 'node:assert/strict';
import {checkpointMarker,parseCheckpoint,projectJournal,readJournal,journalHealth,JOURNAL_OWNER_ID} from './journal.mjs';
const date='2026-12-03T20:20:00Z';
const cp=(overrides={})=>({id:'forge-146-test-01',at:date,ticket:146,kind:'progress',summary:'Étape <img src=x> -- test',tests:'Tests',decision:'Validation distincte',risks:'Aucune donnée privée',reference:'Commit fixture',next:'Qualifier',phases:[{roadmap:'forge-v2',phase:'continuity'}],supersedes:null,...overrides});
const raw=(id,data=cp(),overrides={})=>({id,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:JOURNAL_OWNER_ID},created_at:date,updated_at:date,body:checkpointMarker(data),...overrides});
const known=[{number:146},{number:141}];
const result=(rows,status=200,link='')=>({ok:status===200,status,headers:{get:()=>link},json:async()=>rows});
test('strict round-trip and comment delimiter escaping',()=>{
 const d=cp({summary:'a --> <script> --'});const marker=checkpointMarker(d);assert.equal(marker.match(/-->/g).length,1);assert.deepEqual(parseCheckpoint(marker),d);assert.throws(()=>parseCheckpoint(marker+'\n'+marker));assert.throws(()=>checkpointMarker({...d,extra:true}));assert.throws(()=>checkpointMarker(cp({ticket:39})));assert.throws(()=>checkpointMarker(cp({summary:123})));assert.throws(()=>checkpointMarker(cp({at:'bad'})));assert.throws(()=>checkpointMarker(cp({kind:'correction',supersedes:null})));
});
test('verified author, actual issue and unedited timestamp only',()=>{
 const j=projectJournal([raw(1),raw(2,cp({id:'forged-comment'}),{user:{id:99}}),raw(3,cp({ticket:141,id:'wrong-ticket-id'})),raw(4,cp({id:'edited-entry'}),{updated_at:'2026-12-03T20:21:00Z'}),raw(5,cp({id:'excluded-pr'}),{issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/147'})],known);
 assert.equal(j.entries.length,1);assert.equal(j.rejected.length,2);assert.equal(j.entries[0].url,'https://github.com/Leomgl/forge-app/issues/146#issuecomment-1');
});
test('duplicate retry id is deduped and contradictory content quarantined',()=>{
 const equal=projectJournal([raw(2),raw(1)],known);assert.equal(equal.entries.length,1);assert.equal(equal.entries[0].commentId,1);
 const conflict=projectJournal([raw(1),raw(2,cp({next:'Autre action'}))],known);assert.equal(conflict.entries.length,0);assert.deepEqual(conflict.conflicts,['forge-146-test-01']);
});
test('correction appends without deleting history',()=>{
 const correction=cp({id:'forge-146-test-02',kind:'correction',supersedes:'forge-146-test-01',summary:'Correction',at:'2026-12-03T20:21:00Z'});
 const j=projectJournal([raw(1),raw(2,correction,{created_at:correction.at,updated_at:correction.at})],known);assert.equal(j.entries.length,2);assert.equal(j.entries[1].superseded,true);assert.equal(j.entries[0].superseded,false);
});
test('legacy history is linked, never parsed as evidence',()=>{
 const j=projectJournal([raw(1,cp(),{body:'## Checkpoint 04 — titre\n\n**Tests** 29/29.'})],known);assert.equal(j.entries.length,0);assert.equal(j.legacy[0].title,'Checkpoint 04 — titre');
});
test('bounded global GET window and exact per-ticket route',async()=>{
 const requests=[];
 const j=await readJournal({fetcher:async(url,opts)=>{requests.push([url,opts]);return result([raw(1)])},knownTickets:known,now:()=>new Date(date)});
 assert.equal(journalHealth(j,{now:new Date(date)}),'fresh');assert.equal(j.entries.length,1);assert.equal(requests[0][0],'https://api.github.com/repos/Leomgl/forge-app/issues/comments?sort=created&direction=desc&per_page=100&page=1');assert.equal(requests[0][1].method,'GET');assert.equal(requests[0][1].credentials,'omit');
 await readJournal({fetcher:async(url)=>{assert.match(url,/\/146\/comments\?/);return result([raw(1)])},knownTickets:known,ticket:146});
 await assert.rejects(readJournal({fetcher:async()=>result([]),knownTickets:known,ticket:147}));
});
test('global bounded view labeled window, ticket view must be complete',async()=>{
 const rows=Array.from({length:100},(_,i)=>raw(i+1,cp({id:'test-cp-'+i})));
 const j=await readJournal({fetcher:async()=>result(rows),knownTickets:known,maxPages:1,now:()=>new Date(date)});
 assert.equal(journalHealth(j,{now:new Date(date)}),'window');assert.equal(j.scanned,100);
 const t=await readJournal({fetcher:async()=>result(rows),knownTickets:known,ticket:146,maxPages:1,now:()=>new Date(date)});assert.equal(t.error,'page_limit');assert.equal(t.entries.length,0);
});
test('network partial, overlap, expiry fail closed independently',async()=>{
 let n=0;const rows=Array.from({length:100},(_,i)=>raw(i+1,cp({id:'test-cp-'+i})));
 const fail=await readJournal({fetcher:async()=>++n===1?result(rows):result([],429),knownTickets:known});assert.equal(fail.error,'rate_limited');assert.equal(fail.entries.length,0);
 const overlap=await readJournal({fetcher:async()=>result(rows),knownTickets:known});assert.equal(overlap.error,'pagination_overlap');assert.equal(overlap.entries.length,0);
 const ok=await readJournal({fetcher:async()=>result([raw(1)]),knownTickets:known,now:()=>new Date(date)});assert.equal(journalHealth(ok,{now:new Date(Date.parse(date)+300001)}),'stale');
});
