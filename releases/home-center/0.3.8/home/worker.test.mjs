import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import worker from "./worker.mjs";
import {createCenterControl} from "./center-control.mjs";
const origin="https://home-concept.q9pfwtztsc.workers.dev";
const tick=()=>new Promise(r=>setImmediate(r));
test("HOME V0.3.8 serves pairing controller, offline shell and original proxy",async()=>{
 const version=await (await worker.fetch(new Request(origin+"/version.json"))).json();assert.equal(version.version,"0.3.8");
 const js=await (await worker.fetch(new Request(origin+"/app.mjs"))).text();assert.match(js,/CENTER · Aperçu/);assert.match(js,/Générer le code CENTER/);assert.match(js,/Révoquer CENTER/);assert.match(js,/readonly/);
 const mod=await (await worker.fetch(new Request(origin+"/center-control.mjs"))).text();assert.match(mod,/createCenterControl/);
 const sw=await (await worker.fetch(new Request(origin+"/sw.js"))).text();assert.match(sw,/home-concept-v0\.3\.8/);assert.match(sw,/center-control.mjs/);assert.doesNotMatch(sw,/centerclaim|centerread|centerpair/);
 const req=new Request(origin+"/api/household/centerread?day=2026-11-30",{method:"OPTIONS",headers:{Origin:"https://center-app.q9pfwtztsc.workers.dev"}});
 const res=await worker.fetch(req,{HOUSEHOLD_LINK:{fetch:async r=>{assert.equal(r,req);return new Response(null,{status:204});}}});assert.equal(res.status,204);
});
test("actual HOME click delegation triggers generation, consent, copy and revoke while status is pending",async()=>{
 const js=await(await worker.fetch(new Request(origin+"/app.mjs"))).text(),start=js.indexOf("document.addEventListener('click',e=>{"),end=js.indexOf("document.addEventListener('submit',",start);
 assert.ok(start>=0&&end>start,"must exercise shipped handler");
 let handler,resolveStatus,copied=0,selected=0,actions=[];
 const code="a".repeat(48),control=createCenterControl({api:async action=>{actions.push(action);if(action==="centerstatus")return new Promise(r=>{resolveStatus=r;});if(action==="centerpair")return {state:"pending",code,expires:Date.now()+600000};return {state:"none"};}});
 control.setOwner("fake household:0");
 const context={document:{addEventListener:(type,fn)=>{assert.equal(type,"click");handler=fn;}},shared:{},centerControl:control,refreshCenterStatus:()=>control.refresh(),copyCenterCode:()=>{copied++;},selectCenterCode:()=>{selected++;return {feedback:{}};},toast:()=>{},busy:true,pending:true};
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
