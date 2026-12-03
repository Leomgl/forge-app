'use strict';
// Exercise the real guard in disposable Git repositories; no network or data.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync,execFileSync}=require('node:child_process');
const guard=path.resolve(__dirname,'../scripts/check-release-version.cjs');
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'forge-release-guard-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'pipe',encoding:'utf8'});
 git('init','-q','-b','main');
 git('config','user.name','FORGE test');git('config','user.email','forge-test@example.invalid');
 const file=(name,text)=>{fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.writeFileSync(path.join(dir,name),text)};
 function version(v){
  file('index.html','FORGE <strong>v'+v+'</strong><span>V'+v+'</span>FORGE V'+v+' · Pilotage<button id="forge-check-update"></button><section id="settings" hidden></section>');
  file('app.js','/* FORGE v'+v+' */\nnavigator.serviceWorker.getRegistration();');
  file('ticket-detail.js','/* FORGE v'+v+' */');
  file('sw.js','const CACHE="forge-v'+v+'-new-generation";');
  file('README.md','## V'+v+' — test');
 }
 const commit=()=>{git('add','.');git('commit','-qm','fixture');};
 const run=(ci=false)=>spawnSync(process.execPath,[guard],{cwd:dir,encoding:'utf8',env:{...process.env,GITHUB_ACTIONS:ci?'true':'',GITHUB_EVENT_NAME:'push'}});
 version('1.2.3');commit();return {file,version,commit,run};
}
test('qualification-only fixtures do not force a PWA release',t=>{
 const f=fixture(t);
 f.file('qualification/transversal-seven/flow.test.mjs','export const fixture=true;');f.commit();
 const r=f.run(true);assert.equal(r.status,0,r.stderr);
});
test('runtime files still require a strictly increasing version',t=>{
 const f=fixture(t);f.file('styles.css','body{}');f.commit();
 const r=f.run(true);assert.notEqual(r.status,0);assert.match(r.stderr,/FORGE_NEW_DEPLOYABLE_WITHOUT_BUMP/);
 f.version('1.2.4');f.commit();assert.equal(f.run(true).status,0);
});
test('version mismatches in settings and about are rejected, not ignored',t=>{
 const f=fixture(t);
 f.file('index.html','FORGE <strong>v1.2.3</strong><span>V1.2.3</span>FORGE V1.2.2 · Pilotage<button id="forge-check-update"></button><section id="settings" hidden></section>');
 const r=f.run();assert.notEqual(r.status,0);assert.match(r.stderr,/FORGE_RELEASE_VERSION_DRIFT 1.2.3/);
});
test('test-only changes never bypass a real runtime edit in the same commit',t=>{
 const f=fixture(t);f.file('qualification/example/test.mjs','export const x=1;');f.file('edge-worker/index.mjs','export default {};');f.commit();
 const r=f.run(true);assert.notEqual(r.status,0);assert.match(r.stderr,/FORGE_NEW_DEPLOYABLE_WITHOUT_BUMP/);
});
