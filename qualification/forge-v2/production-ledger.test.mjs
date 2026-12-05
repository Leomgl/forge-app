import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readProductionLedger,productionProjection,productionSignature,validateProductionLedger,PRODUCTION_LEDGER_URL} from './production-ledger.mjs';
const now=new Date('2026-12-05T19:00:00.000Z');
const claim=(extra={})=>({id:'lot-prod',ticket:200,owner:'agent-ui',lane:'BUILD',repo:'leomgl/forge-app',mode:'work',paths:['qualification/forge-v2'],branch:'candidate/prod-5',baseSha:'a'.repeat(40),createdAt:'2026-12-05T18:00:00.000Z',expiresAt:'2026-12-05T20:00:00.000Z',purpose:'Qualification sûre',...extra});
const ledger=(claims=[])=>({schema:1,revision:7,claims});
const envelope=l=>{const bytes=Buffer.from(JSON.stringify(l));return {type:'file',path:'production/claims.json',size:bytes.length,encoding:'base64',content:bytes.toString('base64'),sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}};
const fetcher=raw=>async()=>({ok:true,status:200,json:async()=>raw});
test('confirmed exact read-only GitHub source and UTF-8 SHA verification',async()=>{
 const raw=envelope(ledger([claim()]));let seen;
 const s=await readProductionLedger({now:()=>now,fetcher:async(url,options)=>{seen={url,options};return {ok:true,status:200,json:async()=>raw}}});
 assert.equal(seen.url,PRODUCTION_LEDGER_URL);assert.equal(seen.options.method,'GET');assert.equal(seen.options.credentials,'omit');assert.equal(seen.options.cache,'no-store');assert.equal(seen.options.redirect,'error');
 const p=productionProjection(s,{now});assert.equal(p.health,'fresh');assert.equal(p.revision,7);assert.equal(p.sha,raw.sha);assert.equal(p.claims[0].purpose,'Qualification sûre');assert.equal(p.counts.active,1);
});
test('active and expired-but-blocking claims, expiry signature changes without a new read',async()=>{
 const s=await readProductionLedger({now:()=>now,fetcher:fetcher(envelope(ledger([
  claim({expiresAt:'2026-12-05T19:00:02.000Z'}),
  claim({id:'stale-lot',lane:'QA',branch:'candidate/qa',paths:['tests'],expiresAt:'2026-12-05T18:59:59.000Z'})
 ])))});
 const p=productionProjection(s,{now});assert.deepEqual(p.counts,{active:1,stale:1,total:2});assert.equal(p.lanes.find(l=>l.lane==='QA').stale,1);
 const later=new Date(now.getTime()+2000);assert.notEqual(productionSignature(s,now),productionSignature(s,later));assert.deepEqual(productionProjection(s,{now:later}).counts,{active:0,stale:2,total:2});
});
test('valid empty is distinct from stale snapshot and unavailable source',async()=>{
 const snapshot=await readProductionLedger({now:()=>now,fetcher:fetcher(envelope(ledger()))});
 assert.deepEqual(productionProjection(snapshot,{now}).counts,{active:0,stale:0,total:0});
 assert.equal(productionProjection(snapshot,{now:new Date(now.getTime()+300001)}).health,'stale');assert.equal(productionProjection(snapshot,{now:new Date(now.getTime()+300001)}).counts,null);
 for(const f of [async()=>({ok:false,status:429}),async()=>{throw Error('offline')},fetcher({...envelope(ledger()),sha:'a'.repeat(40)}),fetcher({...envelope(ledger()),size:2}),fetcher({...envelope(ledger()),path:'production/untrusted.json'})]){
  const p=productionProjection(await readProductionLedger({now:()=>now,fetcher:f}),{now});assert.equal(p.health,'unavailable');assert.equal(p.counts,null);assert.equal(p.claims.length,0);
 }
});
test('malformed, duplicate, overlapping or overlong reservation cannot appear active',async()=>{
 for(const invalid of [ledger([claim({paths:['../private']})]),ledger([claim(),claim()]),ledger([claim(),claim({id:'collision',branch:'candidate/other',paths:['qualification']})]),ledger([claim({expiresAt:'2026-12-06T20:00:00.000Z'})]),ledger([claim({mode:'release'})]),ledger([claim({lane:'unknown'})])]){
  assert.throws(()=>validateProductionLedger(invalid));
  const p=productionProjection(await readProductionLedger({now:()=>now,fetcher:fetcher(envelope(invalid))}),{now});assert.equal(p.health,'unavailable');assert.equal(p.claims.length,0);
 }
});
test('future clock skew masks statuses even when ledger shape is valid',async()=>{
 const snapshot=await readProductionLedger({now:()=>now,fetcher:fetcher(envelope(ledger([claim({createdAt:'2026-12-05T19:10:00.000Z'})])))});
 assert.equal(productionProjection(snapshot,{now}).health,'unavailable');
});
