import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const origin="https://home-concept.q9pfwtztsc.workers.dev";
test("HOME V0.3.7 serves profile association UI, existing proxy and unchanged offline handling",async()=>{
 const version=await (await worker.fetch(new Request(origin+"/version.json"))).json();assert.equal(version.version,"0.3.7");
 const js=await (await worker.fetch(new Request(origin+"/app.mjs"))).text();assert.match(js,/CENTER · Aperçu/);assert.match(js,/Générer le code CENTER/);assert.match(js,/Révoquer CENTER/);assert.match(js,/if\(!shared\|\|busy\|\|checking\|\|offline/);
 const sw=await (await worker.fetch(new Request(origin+"/sw.js"))).text();assert.match(sw,/home-concept-v0\.3\.7/);assert.doesNotMatch(sw,/centerclaim|centerread|centerpair/);
 const req=new Request(origin+"/api/household/centerread?day=2026-11-30",{method:"OPTIONS",headers:{Origin:"https://center-app.q9pfwtztsc.workers.dev"}});
 const res=await worker.fetch(req,{HOUSEHOLD_LINK:{fetch:async r=>{assert.equal(r,req);return new Response(null,{status:204});}}});assert.equal(res.status,204);
});
