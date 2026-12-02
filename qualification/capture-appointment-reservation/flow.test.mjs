import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const pins=JSON.parse(readFileSync(new URL("./candidates.lock.json",import.meta.url),"utf8"));
const paths={link:process.env.LINK_CANDIDATE_DIR,center:process.env.CENTER_CANDIDATE_DIR,cortex:process.env.CORTEX_CANDIDATE_DIR};
for(const [app,pin] of Object.entries(pins)){
 if(!paths[app])throw Error(app.toUpperCase()+"_CANDIDATE_DIR required");
 for(const [name,sha] of Object.entries(pin.sha256)){
  const actual=createHash("sha256").update(readFileSync(resolve(paths[app],name))).digest("hex");
  assert.equal(actual,sha,"candidate drift: "+app+"/"+name);
 }
}
const from=async(app,path)=>import(pathToFileURL(resolve(paths[app],path)));
const {captureAppointmentFetch,captureAppointmentOwnerFetch,CAPTURE_ROOT,CAPTURE_OWNER}=await from("link","src/capture-appointment-pilot.mjs");
const {createCaptureAppointmentClient:sourceSDK}=await from("center","capture-pilot/capture-appointment-client.mjs");
const {createCaptureAppointmentClient:targetSDK}=await from("cortex","capture-pilot/capture-appointment-client.mjs");
const {createCenterAppointmentFlow,CAPTURE_PENDING_KEY}=await from("center","capture-pilot/source-adapter.mjs");
const {createOwnerAppointmentFlow,confirmedStart}=await from("cortex","capture-pilot/owner-adapter.mjs");
const migration=readFileSync(resolve(paths.link,"migrations/0027_capture_appointment_pilot.sql"),"utf8");
const origins={center:"https://center-app.q9pfwtztsc.workers.dev",cortex:"https://cortex-app.q9pfwtztsc.workers.dev"};
const LINK="https://link-app.q9pfwtztsc.workers.dev",root=LINK+CAPTURE_ROOT;
const fields={title:"RDV fictif",time:"09:30"};
function fixture(t){
 const sql=new DatabaseSync(":memory:");sql.exec(migration);t.after(()=>sql.close());
 const query=(text,params=[])=>({bind:(...args)=>query(text,args),first:async()=>sql.prepare(text).get(...params),all:async()=>({results:sql.prepare(text).all(...params)}),run:async()=>({meta:{changes:Number(sql.prepare(text).run(...params).changes)}})});
 const db={prepare:query,batch:async stmts=>{sql.exec("BEGIN");try{const results=[];for(const stmt of stmts)results.push(await stmt.run());sql.exec("COMMIT");return results;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 const env={HUB_DB:db,LINK_HUB_ENABLED:"true",LINK_HUB_ADMIN_ENABLED:"true",LINK_CAPTURE_PILOT_ENABLED:"true"};
 let now=Date.parse("2026-12-02T10:00:00.000Z"),nextId=0,tail=Promise.resolve(),localFail=false,drop=null,afterNativeCommit=null;
 const calls=[],records=new Map(),receipts=new Map(),sourceStorage=new Map();
 const storage={getItem:k=>sourceStorage.get(k)??null,setItem:(k,v)=>sourceStorage.set(k,v),removeItem:k=>sourceStorage.delete(k)};
 const clock=()=>now,authenticate=async req=>{
  const token=req.headers.get("Authorization");
  const app=token==="Bearer fixture-cortex-other"?"cortex":Object.keys(origins).find(a=>token==="Bearer fixture-"+a);
  return app?{appId:app,origin:origins[app],clientId:token==="Bearer fixture-cortex-other"?3:app==="center"?1:2}:null;
 };
 const fetchFor=app=>async(url,options)=>{
  const action=url.slice(root.length);assert.equal(url,root+action,"no network outside the fixture");
  calls.push([app,action]);
  const fault=drop?.app===app&&drop?.action===action?drop:null;if(fault)drop=null;
  if(fault?.stage==="before")throw Error("synthetic transport loss before commit");
  const req=new Request(url,{...options,headers:{...options.headers,Origin:origins[app]}});
  const response=await captureAppointmentFetch(req,env,{clock,authenticate});
  if(fault?.stage==="after")throw Error("synthetic transport loss after commit");
  return response;
 };
 const center=sourceSDK({app:"center",getCredential:async()=>"fixture-center",fetchImpl:fetchFor("center"),base:root});
 const cortex=targetSDK({app:"cortex",getCredential:async()=>"fixture-cortex",fetchImpl:fetchFor("cortex"),base:root});
 const other=targetSDK({app:"cortex",getCredential:async()=>"fixture-cortex-other",fetchImpl:fetchFor("cortex"),base:root});
 const lock=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p;};
 const makeSource=()=>createCenterAppointmentFlow({client:center,storage,lock,now:()=>new Date(clock()).toISOString(),makeId:()=>"fixture_"+(++nextId)});
 const makeOwner=()=>createOwnerAppointmentFlow({
  readReceipt:async id=>receipts.get(id)||null,
  reserve:(id,recordId)=>cortex.reserve(id,recordId),
  // Contract fixture, not IndexedDB: the browser transaction core has its
  // separate 8-scenario real browser CI in the pinned CORTEX PR.
  saveOnce:async({recordId,row})=>{
   if(localFail)throw Error("synthetic local write failure");
   if(!receipts.has(recordId)){records.set(recordId,row);receipts.set(recordId,{recordId});}
   if(afterNativeCommit){const hook=afterNativeCommit;afterNativeCommit=null;await hook();}
   return receipts.get(recordId);
  },
  finalize:(id,recordId)=>cortex.finalize(id,recordId)
 });
 const setGrant=async enabled=>{
  const res=await captureAppointmentOwnerFetch(new Request(LINK+CAPTURE_OWNER,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"set",enabled})}),env,{clock,ownerAuth:async()=>true});
  assert.equal(res.status,200);return res.json();
 };
 const start=async (draft,{date="2026-12-10",time="09:30"}={})=>{
  const owner=makeOwner();const p=await owner.resume(draft);
  const row={id:p.recordId,kind:"event",eventType:"appointment",ownerApp:"cortex",notificationAuthority:"cortex",sourceId:null,revision:1,title:p.preset.title,startAt:confirmedStart(date,time),notify:{enabled:false}};
  return owner.confirm(draft,{confirmed:true,date,time,row});
 };
 const one=async()=>{const r=await makeSource().confirmNew(fields,{confirmed:true});assert.equal(r.state,"delivered");return (await cortex.inbox()).items.find(d=>d.id===r.id);};
 return {sql,env,center,cortex,other,makeSource,makeOwner,setGrant,calls,records,receipts,storage,start,one,
  drop:(app,action,stage)=>drop={app,action,stage},failLocal:v=>localFail=v,tick:()=>now+=1000,
  race:hook=>afterNativeCommit=hook,
  transportRow:id=>sql.prepare("SELECT * FROM link_capture_appointment_drafts WHERE id=?").get(id)};
}
test("full canonical SDK route: source confirmation → durable LINK → CORTEX form → native receipt → ACK",async t=>{
 const f=fixture(t);assert.equal((await f.makeSource().confirmNew(fields,{confirmed:true})).state,"permission-required");assert.equal(f.records.size,0);
 await f.setGrant(true);const d=await f.one();assert.deepEqual(d.fields,fields);
 const p=await f.makeOwner().resume(d);assert.deepEqual(p.missing,["date"]);assert.equal(p.preset.notify.enabled,false);assert.equal(f.records.size,0);
 assert.equal((await f.start(d)).state,"finalized");assert.equal(f.records.size,1);assert.equal(f.receipts.size,1);
 assert.equal((await f.cortex.inbox()).items.length,0);assert.equal(f.transportRow(d.id).fields_json,null);
 const receipt=(await f.center.outbox()).items[0];assert.deepEqual(Object.keys(receipt).sort(),["id","receivedAt","state"]);assert.equal(receipt.state,"finalized");
 assert.equal(f.storage.getItem(CAPTURE_PENDING_KEY),null);
});
test("source response lost after LINK commits; restart reconciles exact original receipt",async t=>{
 const f=fixture(t);await f.setGrant(true);f.drop("center","submit","after");
 const a=await f.makeSource().confirmNew(fields,{confirmed:true});assert.equal(a.state,"receipt-unknown");assert.equal(f.transportRow(a.id).state,"delivered");
 assert.equal((await f.makeSource().retry({confirmed:true})).state,"delivered");
 assert.equal(f.calls.filter(x=>x[1]==="submit").length,1);assert.equal((await f.cortex.inbox()).items.length,1);
});
test("source send lost before commit; restart retries identical immutable ID",async t=>{
 const f=fixture(t);await f.setGrant(true);f.drop("center","submit","before");
 const a=await f.makeSource().confirmNew(fields,{confirmed:true});assert.equal(a.state,"receipt-unknown");assert.equal(f.transportRow(a.id),undefined);
 const b=await f.makeSource().retry({confirmed:true});assert.deepEqual(b,{state:"delivered",id:a.id});assert.equal((await f.cortex.inbox()).items.length,1);
});
test("revoked original grant cannot be resurrected by reenabling another grant",async t=>{
 const f=fixture(t);await f.setGrant(true);f.drop("center","submit","before");
 const a=await f.makeSource().confirmNew(fields,{confirmed:true});await f.setGrant(false);f.tick();await f.setGrant(true);
 assert.equal((await f.makeSource().retry({confirmed:true})).state,"grant-changed");assert.equal(f.transportRow(a.id),undefined);
});
test("failed native storage leaves owner draft delivered and sends no ACK",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.failLocal(true);
 await assert.rejects(f.start(d),/local write failure/);assert.equal(f.transportRow(d.id).state,"delivered");assert.equal(f.records.size,0);
 assert.equal(f.calls.filter(x=>x[1]==="finalize").length,0);
 f.failLocal(false);assert.equal((await f.start(d)).state,"finalized");assert.equal(f.records.size,1);
});
test("ACK lost before LINK commit; owner restart can retry without a duplicate",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.drop("cortex","finalize","before");
 assert.equal((await f.start(d)).state,"pending-ack");assert.equal(f.transportRow(d.id).state,"delivered");
 const resumed=(await f.cortex.inbox()).items[0];assert.equal((await f.makeOwner().resume(resumed)).state,"saved-pending-ack");
 assert.equal((await f.makeOwner().retryAcknowledgement(resumed)).state,"finalized");assert.equal(f.records.size,1);
});
test("ACK response lost after LINK commit; replay is terminal and does not recreate",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.drop("cortex","finalize","after");
 assert.equal((await f.start(d)).state,"pending-ack");assert.equal(f.transportRow(d.id).state,"finalized");
 assert.equal((await f.cortex.inbox()).items.length,0);assert.equal((await f.makeOwner().retryAcknowledgement(d)).state,"finalized");assert.equal(f.records.size,1);
});
test("explicit discard before owner confirmation removes payload and never creates a record",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();
 assert.equal((await f.cortex.discard(d.id)).state,"discarded");assert.equal(f.records.size,0);assert.equal(f.transportRow(d.id).fields_json,null);
});
test("owner cannot finalize a stale draft already discarded on another device",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();await f.cortex.discard(d.id);
 await assert.rejects(f.start(d));assert.equal(f.records.size,0,"stale client created a local record after remote discard");
});
test("discard is blocked after native commit but before ACK",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.race(()=>assert.rejects(f.other.discard(d.id)));const result=await f.start(d);
 assert.equal(f.records.size,1);assert.equal(result.state,"finalized","LINK discard raced native commit");
});

test("reservation response lost after server commit; same device can resume without local write",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.drop("cortex","reserve","after");
 await assert.rejects(f.start(d));assert.equal(f.records.size,0);assert.equal(f.transportRow(d.id).claimed_by,2);
 assert.equal((await f.other.inbox()).items.length,0);assert.equal((await f.start(d)).state,"finalized");assert.equal(f.records.size,1);
});
test("second enrolled CORTEX cannot reserve, discard or finalize the first device's claim",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();const p=await f.makeOwner().resume(d);
 await f.cortex.reserve(d.id,p.recordId);await assert.rejects(f.other.reserve(d.id,p.recordId));await assert.rejects(f.other.discard(d.id));await assert.rejects(f.other.finalize(d.id,p.recordId));
 assert.equal((await f.other.inbox()).items.length,0);assert.equal((await f.start(d)).state,"finalized");
});
test("reservation loss before server commit leaves draft available and neither record nor claim",async t=>{
 const f=fixture(t);await f.setGrant(true);const d=await f.one();f.drop("cortex","reserve","before");
 await assert.rejects(f.start(d));assert.equal(f.records.size,0);assert.equal(f.transportRow(d.id).claimed_by,null);
 assert.equal((await f.other.inbox()).items.length,1);assert.equal((await f.start(d)).state,"finalized");
});
