import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const pins=JSON.parse(readFileSync(new URL("./candidates.lock.json",import.meta.url),"utf8"));
const paths={main:process.env.LINK_MAIN_DIR,context:process.env.LINK_CONTEXT_DIR,capture:process.env.LINK_CAPTURE_DIR,stock:process.env.LINK_STOCK_DIR,rituels:process.env.RITUELS_STOCK_DIR,cortex:process.env.CORTEX_STOCK_DIR,center:process.env.CENTER_CONTEXT_DIR};
for(const [app,pin] of Object.entries(pins)){
 if(!paths[app])throw Error(app.toUpperCase()+" checkout required");
 for(const [path,sha] of Object.entries(pin.sha256))assert.equal(createHash("sha256").update(readFileSync(resolve(paths[app],path))).digest("hex"),sha,"candidate drift: "+app+"/"+path);
}
const from=(app,path)=>import(pathToFileURL(resolve(paths[app],path)));
const {createActionEventRouter}=await from("main","src/actions-events.mjs");
const {createAutomationEngine}=await from("main","src/automations.mjs");
const {loadSpotlightRows,buildSearchModel}=await from("main","src/spotlight.mjs");
const {recordTimeline,timelineOwnerFetch,TIMELINE_OWNER}=await from("main","src/timeline.mjs");
const {contextCenterFetch,contextCenterOwnerFetch,CONTEXT_CURRENT,CONTEXT_OWNER}=await from("context","src/context-center-route.mjs");
const {captureAppointmentOwnerFetch,CAPTURE_OWNER}=await from("capture","src/capture-appointment-pilot.mjs");
const {stockReminderFetch,stockReminderOwnerFetch}=await from("stock","src/stock-reminder-pilot.mjs");
const {STOCK_REMINDER_ROOT,STOCK_REMINDER_OWNER}=await from("stock","src/stock-reminder-schema.mjs");
const {projectStockReminder}=await from("rituels","stock-reminder-pilot.mjs");
const {prepareStockReminder}=await from("cortex","stock-reminder-pilot.mjs");
const {createCenterContextReader}=await from("center","context-reader.mjs");
const now="2026-12-03T10:00:00.000Z",prior="2026-12-03T09:00:00.000Z",LINK="https://link-app.q9pfwtztsc.workers.dev";
const day="2026-12-03",origins=Object.fromEntries(["center","cortex","rituels","vault","allure","repere"].map(app=>[app,"https://"+app+"-app.q9pfwtztsc.workers.dev"]));
const tokens=Object.fromEntries(Object.keys(origins).map((a,i)=>[a,String(i+1).repeat(64)]));
const stockState=n=>({products:[{id:"private-product",name:"PRIVATE PRODUCT",remaining:n,capacity:100,reserve:0,stockCalibrated:true}]});
function fixture(t){
 const sql=new DatabaseSync(":memory:");t.after(()=>sql.close());
 for(const [app,name] of [["main","0001_hub"],["main","0013_center_snapshots"],["main","0023_appointment_outfit_pilot"],["main","0024_appointment_outfit_return"],["main","0025_spotlight_titles"],["main","0026_timeline_activity"],["capture","0027_capture_appointment_pilot"],["context","0028_context_center_pilot"],["stock","0029_stock_reminder_pilot"]])
  sql.exec(readFileSync(resolve(paths[app],"migrations/"+name+".sql"),"utf8"));
 for(const [i,[app,origin]] of Object.entries(Object.entries(origins))){
  sql.prepare("INSERT INTO hub_registered_apps VALUES(?,?,?,?,?)").run(app,app,origin,1,prior);
  sql.prepare("INSERT INTO hub_clients(id,app_id,origin,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?)").run(+i+1,app,origin,createHash("sha256").update(tokens[app]).digest("hex"),"2027-01-01T00:00:00.000Z",prior);
 }
 const query=(q,args=[])=>({bind:(...args)=>query(q,args),first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})});
 const db={prepare:query,batch:async stmts=>{sql.exec("BEGIN");try{const result=[];for(const s of stmts)result.push(await s.run());sql.exec("COMMIT");return result;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 const env={HUB_DB:db,LINK_HUB_ENABLED:"true",LINK_HUB_ADMIN_ENABLED:"true",LINK_CAPTURE_PILOT_ENABLED:"true",LINK_CONTEXT_PILOT_ENABLED:"true",LINK_STOCK_REMINDER_PILOT_ENABLED:"true"};
 const options={clock:()=>Date.parse(now),ownerAuth:async()=>true,authenticate:async req=>{const app=Object.keys(origins).find(a=>req.headers.get("Origin")===origins[a]);return req.headers.get("Authorization")==="Bearer "+tokens[app]?{appId:app,origin:origins[app],clientId:Object.keys(origins).indexOf(app)+1}:null;}};
 const owner=async(handler,path,v)=>handler(new Request(LINK+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)}),env,options);
 const app=(handler,path,app,v)=>handler(new Request(LINK+path,{method:v?"POST":"GET",headers:{Origin:origins[app],Authorization:"Bearer "+tokens[app],"Content-Type":"application/json"},...(v?{body:JSON.stringify(v)}:{})}),env,options);
 const grant=(source,id,scope)=>{
  sql.prepare("INSERT INTO hub_custom_contracts VALUES(?,?,?,?,?,?,?)").run(id,source,"center","one-way",JSON.stringify([scope]),1,prior);
  sql.prepare("INSERT INTO hub_grants VALUES(?,?,?,?,?,?)").run(source,"center",id,scope,1,prior);
 };
 return {sql,db,env,owner,app,grant,options};
}
const json=async r=>{assert.equal(r.status,200);return r.json();};
test("isolated migrations coexist; no new grant implies search, context, capture or action rights",async t=>{
 const f=fixture(t);
 const stock=await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:true,thresholdPercent:20}));
 const ev=projectStockReminder(stockState(21),stockState(20),stock,now);
 assert.ok(ev);assert.deepEqual(Object.keys(ev).sort(),["occurredAt","revision","schema"]);
 const publication=await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"event","rituels",ev));
 assert.equal((await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"event","rituels",ev))).duplicate,true);
 const current=await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"current","cortex"));
 assert.equal(current.items.length,1);assert.equal(current.items[0].id,publication.id);
 assert.equal((await prepareStockReminder(current.items[0],stock,now)).preset.dueAt,"");
 // A stock suggestion is neither a CAPTURE delivery nor a completed action.
 assert.equal((await json(await f.owner(captureAppointmentOwnerFetch,CAPTURE_OWNER,{action:"status"}))).enabled,false);
 assert.equal((await json(await f.app(contextCenterFetch,CONTEXT_CURRENT,"center"))).active,null);
 assert.equal((await buildSearchModel(await loadSpotlightRows(f.db),{now:new Date(now)})).rows.length,0);
 assert.equal((await json(await f.owner(timelineOwnerFetch,TIMELINE_OWNER,{}))).entries.length,0);
 assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM hub_grants").get().n,0);
 await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:false}));
 const revoked=await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"permission","cortex"));
 assert.equal(await prepareStockReminder(current.items[0],revoked,now),null);
 assert.equal((await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"current","cortex"))).items.length,0);
});
test("SPOTLIGHT and CONTEXT require separate gates for the same fresh trip snapshot",async t=>{
 const f=fixture(t);f.grant("cortex","cortex-center-trips","center_trips");
 f.sql.prepare("INSERT INTO link_center_snapshots VALUES(?,?,?,?)").run("cortex-center-trips",prior,JSON.stringify({day,items:[{kind:"trip",startAt:prior,endAt:"2026-12-04T10:00:00.000Z"}]}),prior);
 const rows=async()=>buildSearchModel(await loadSpotlightRows(f.db),{now:new Date(now)});
 assert.equal((await rows()).rows.length,0);
 assert.equal((await json(await f.app(contextCenterFetch,CONTEXT_CURRENT,"center"))).active,null);
 await json(await f.owner(contextCenterOwnerFetch,CONTEXT_OWNER,{action:"set",capability:"context.read",source:"cortex",kind:"trip",enabled:true}));
 assert.equal((await json(await f.app(contextCenterFetch,CONTEXT_CURRENT,"center"))).active.kind,"trip");
 assert.equal((await rows()).rows.length,0);
 f.grant("cortex","cortex-center-spotlight-trips","spotlight_trips");
 assert.equal((await rows()).rows[0].title,"Voyage");
 await json(await f.owner(contextCenterOwnerFetch,CONTEXT_OWNER,{action:"set",capability:"context.read",source:"cortex",kind:"trip",enabled:false}));
 assert.equal((await json(await f.app(contextCenterFetch,CONTEXT_CURRENT,"center"))).active,null);
 assert.equal((await rows()).rows.length,1);
 f.sql.exec("UPDATE hub_grants SET enabled=0 WHERE contract_id='cortex-center-spotlight-trips'");
 assert.equal((await rows()).rows.length,0);
});
test("TIMELINE only records actual allowlisted steps and preserves independent historic consent",async t=>{
 const f=fixture(t),id="a".repeat(64),rev="demo-revision";
 f.sql.prepare("INSERT INTO link_appointment_outfit_grant VALUES(1,1,?,?)").run(rev,prior);
 await recordTimeline(f.db,[{eventId:id,pilotRevision:rev,step:"accepted",discriminator:"1"},{eventId:id,pilotRevision:rev,step:"stock-reminder-created",discriminator:"2"}],now);
 await recordTimeline(f.db,[{eventId:id,pilotRevision:rev,step:"accepted",discriminator:"1"}],now);
 assert.equal((await json(await f.owner(timelineOwnerFetch,TIMELINE_OWNER,{}))).entries.length,1);
 await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:true,thresholdPercent:20}));
 await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:false}));
 assert.equal((await json(await f.owner(timelineOwnerFetch,TIMELINE_OWNER,{}))).entries.length,1);
 f.sql.exec("UPDATE link_appointment_outfit_grant SET enabled=0");
 assert.equal((await json(await f.owner(timelineOwnerFetch,TIMELINE_OWNER,{}))).entries.length,0);
});
test("ACTIONS & AUTOMATIONS reference contract: suggestion-only mode never executes a handler",()=>{
 const events=[{app:"rituels",name:"rituels.stock-low",version:1,input:{day:"string"}}],actions=[{app:"cortex",name:"cortex.propose-reminder",version:1,input:{day:"string"},output:{created:"boolean"}}],routes=[{id:"stock-reminder",event:events[0].name,eventVersion:1,action:actions[0].name,actionVersion:1,map:p=>({day:p.day})}];
 const event={id:"stock-day-1",name:events[0].name,version:1,source:"rituels",payload:{day}};
 let writes=0;const handlers={"cortex.propose-reminder":()=>{writes++;return {created:true}}};
 assert.equal(createActionEventRouter({events,actions,routes,handlers}).dispatch({actor:"rituels",event})[0].status,"denied");
 const engine=createAutomationEngine({events,actions,routes,handlers,authorizeEvent:()=>true,authorizeAction:()=>true,rules:[{id:"stock",enabled:true,mode:"suggestion",trigger:{name:events[0].name,version:1},conditions:[],routes:["stock-reminder"]}]});
 const result=engine.emit({actor:"rituels",event});assert.equal(result.runs[0].status,"suggested");assert.equal(writes,0);
 assert.equal(engine.emit({actor:"rituels",event}).status,"duplicate");
});

test("actual CENTER context client reads LINK projection and clears it when consent is revoked",async t=>{
 const f=fixture(t);f.grant("cortex","cortex-center-trips","center_trips");
 f.sql.prepare("INSERT INTO link_center_snapshots VALUES(?,?,?,?)").run("cortex-center-trips",prior,JSON.stringify({day,items:[{kind:"trip",startAt:prior,endAt:"2026-12-04T10:00:00.000Z"}]}),prior);
 const set=enabled=>f.owner(contextCenterOwnerFetch,CONTEXT_OWNER,{action:"set",capability:"context.read",source:"cortex",kind:"trip",enabled});
 await json(await set(true));const reader=createCenterContextReader({getCredential:async()=>tokens.center,isAvailable:()=>true,now:()=>Date.parse(now),fetchImpl:(url,opts)=>contextCenterFetch(new Request(url,{...opts,headers:{...opts.headers,Origin:origins.center}}),f.env,f.options)});
 t.after(()=>reader.destroy());
 assert.equal((await reader.refresh()).active.kind,"trip");
 await json(await set(false));
 assert.equal((await reader.refresh()).active,null);
 assert.equal(reader.read().active,null);
});

test("actual RITUELS durable outbox, LINK cumulative SQL route and CORTEX preset survive lost ACK and revocation",async t=>{
 // Browser CI tests the exact same producer against native IDB. This cross-app
 // harness uses fake-indexeddb solely for the local producer, the real pinned
 // LINK route/SQL and CORTEX preset; no external request or private record.
 await import("fake-indexeddb/auto");
 const f=fixture(t);
 const {save,load,stockReminderTransaction}=await from("rituels","store.mjs");
 const {initialState,setRemainingPercent}=await from("rituels","domain.mjs");
 const {createStockReminderOutbox}=await from("rituels","stock-reminder-outbox.mjs");
 const consent=await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:true,thresholdPercent:20}));
 let lose=false,posts=0;
 const newAdapter=()=>createStockReminderOutbox({clock:()=>Date.parse(now),canAct:()=>true,readCredential:async()=>tokens.rituels,
  fetchImpl:async(url,init)=>{
   assert.equal(new URL(url).origin,LINK);assert.equal(init.headers.Authorization,"Bearer "+tokens.rituels);
   const request=new Request(url,{...init,headers:{...init.headers,Origin:origins.rituels}});
   const response=await stockReminderFetch(request,f.env,f.options);
   if(init.method==="POST"){posts++;if(lose){lose=false;assert.equal(response.status,200);throw Error("synthetic transport loss after successful SQL commit");}}
   return response;
 }});
 const seed={...initialState(),...stockState(21)};await save(seed);
 let a=newAdapter(),p=await a.prepare();assert.ok(p);
 await a.commit(s=>setRemainingPercent(s,"private-product",20),p);
 assert.equal((await load()).products[0].remaining,20);
 const pending=()=>stockReminderTransaction("readonly",false,({outbox})=>({value:outbox.items}));
 assert.equal((await pending())[0].status,"pending");
 lose=true;assert.equal((await a.drain()).state,"retry");
 const sqlRows=()=>f.sql.prepare("SELECT COUNT(*) AS n FROM link_stock_reminder_suggestions").get().n;
 assert.equal(sqlRows(),1);assert.equal((await pending())[0].status,"pending");
 a=newAdapter();assert.equal((await a.drain()).sent,1);assert.equal(posts,2);assert.equal(sqlRows(),1);assert.equal((await pending())[0].status,"closed");
 const current=await json(await f.app(stockReminderFetch,STOCK_REMINDER_ROOT+"current","cortex"));
 assert.equal(current.items.length,1);assert.equal((await prepareStockReminder(current.items[0],consent,now)).preset.dueAt,"");
 // A subsequent generation can queue a distinct event, but revoke before
 // reconnecting; no POST and no native creation/Push/Timeline/Spotlight.
 await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:true,thresholdPercent:25}));
 p=await a.prepare();await a.commit(s=>setRemainingPercent(s,"private-product",26),p);await a.commit(s=>setRemainingPercent(s,"private-product",25),p);
 assert.equal((await pending()).filter(x=>x.status==="pending").length,1);
 await json(await f.owner(stockReminderOwnerFetch,STOCK_REMINDER_OWNER,{action:"set",enabled:false}));
 await a.drain();assert.equal(posts,2);assert.equal(sqlRows(),0);assert.equal((await pending()).filter(x=>x.status==="pending").length,0);
 assert.equal((await json(await f.owner(timelineOwnerFetch,TIMELINE_OWNER,{}))).entries.length,0);
 assert.equal((await buildSearchModel(await loadSpotlightRows(f.db),{now:new Date(now)})).rows.length,0);
 assert.equal((await json(await f.owner(captureAppointmentOwnerFetch,CAPTURE_OWNER,{action:"status"}))).enabled,false);
});
