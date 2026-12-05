import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {makeFixtures,installFixtureFetch} from './fixtures.mjs';
import {makeLoopback,assets} from './loopback.mjs';
const BASE='2dc3887d56de363bd7bc5b8ed874520546b76bd4',TARGET='ee47290a651513d7d7c7ec165ee5e4ee4032cabb';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function git(root,...args){return execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim()}
function verify(root,sha){assert.equal(git(root,'rev-parse','HEAD'),sha,'exact checked out commit');assert.equal(git(root,'status','--porcelain','--untracked-files=no'),'','tracked checkout clean');for(const path of assets.keys())git(root,'ls-files','--error-unmatch',path.slice(1));}
async function until(fn,label,ms=20000){const limit=Date.now()+ms;let last;while(Date.now()<limit){try{if(await fn())return}catch(e){last=e}await sleep(150)}throw Error('TIMEOUT '+label+(last?': '+last.message:''))}
async function cdp(url){
 const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let next=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++next,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 return {call,ev,errors,close:()=>ws.close()};
}
const [baselineArg,candidateArg,outArg]=process.argv.slice(2);if(!baselineArg||!candidateArg||!outArg)throw Error('Usage: qualify-forge.mjs BASELINE_DIR CANDIDATE_DIR EVIDENCE_JSON');
const baseline=resolve(baselineArg),candidate=resolve(candidateArg),out=resolve(outArg);verify(baseline,BASE);verify(candidate,TARGET);
const chrome=process.env.CHROME_BIN||'google-chrome';const chromeVersion=execFileSync(chrome,['--version'],{encoding:'utf8'}).trim();
const tmp=await mkdtemp(join(tmpdir(),'forge-browser-'));let srv,proc,client;
const steps=[];const passed=(name,detail='')=>{steps.push({name,detail});console.log('PASS',name,detail)};
const visible=selector=>`Boolean(document.querySelector(${JSON.stringify(selector)})?.getClientRects().length)`;
const inner=()=>client.ev('document.querySelector("#forge-control-main")?.innerText || ""');
const waitText=text=>until(async()=>String(await inner()).includes(text),text);
const click=selector=>client.ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('missing control');e.click();return true})()`);
const cache=version=>until(()=>client.ev(`(async()=>{const keys=await caches.keys();return !!navigator.serviceWorker.controller && keys.includes("forge-v${version}-new-generation") && keys.filter(k=>k.startsWith("forge-v")).length===1})()`),'SW cache '+version,35000);
const reload=(ignoreCache=true)=>client.call('Page.reload',{ignoreCache});
const update=()=>until(()=>client.ev('(async()=>{const r=await navigator.serviceWorker.getRegistration();if(!r)return false; await r.update();return true})()'),'SW update');
const layout=async width=>{await client.call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});await sleep(200);const l=await client.ev(`(()=>{let n=document.querySelector('.bottom-nav'),r=n.getBoundingClientRect();return {width:innerWidth,scroll:document.documentElement.scrollWidth,bottom:r.bottom,viewport:innerHeight,nav:[...n.querySelectorAll('a')].map(a=>{let b=a.getBoundingClientRect();return b.width>0&&b.height>=40&&b.left>=-1&&b.right<=innerWidth+1})}})()`);assert.equal(l.width,width);assert.ok(l.scroll<=l.width+1,JSON.stringify(l));assert.ok(l.nav.length===5&&l.nav.every(Boolean),JSON.stringify(l));assert.ok(l.viewport-l.bottom>=-1&&l.viewport-l.bottom<=24,JSON.stringify(l));passed('mobile layout '+width,JSON.stringify(l))};
try{
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',join(tmp,'key.pem'),'-out',join(tmp,'cert.pem')],{stdio:'ignore'});
 srv=await makeLoopback({root:baseline,key:await readFile(join(tmp,'key.pem')),cert:await readFile(join(tmp,'cert.pem'))});
 proc=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--ignore-certificate-errors','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+join(tmp,'profile'),'about:blank'],{stdio:'ignore'});
 let port;await until(async()=>{if(proc.exitCode!==null)throw Error('Chrome exited '+proc.exitCode);port=Number((await readFile(join(tmp,'profile','DevToolsActivePort'),'utf8')).split('\n')[0]);return port>0},'DevTools startup');
 const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(),page=pages.find(p=>p.type==='page');assert.ok(page?.webSocketDebuggerUrl);
 client=await cdp(page.webSocketDebuggerUrl);await client.call('Page.enable');await client.call('Runtime.enable');await client.call('Network.enable');
 const data=makeFixtures();await client.call('Page.addScriptToEvaluateOnNewDocument',{source:`(${installFixtureFetch.toString()})(${JSON.stringify(data)});`});
 await client.call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const nav=await client.call('Page.navigate',{url:srv.origin+'/#control/view/cockpit'});if(nav.errorText)throw Error('NAVIGATION '+nav.errorText);await until(()=>client.ev('document.readyState==="complete"'),'document ready');console.log('Loopback document',await client.ev('({url:location.href,title:document.title,secure:isSecureContext,body:document.body?.innerText.slice(0,200)})'));
 await waitText('Cockpit');await until(()=>client.ev(`document.querySelector('.forge-settings-version')?.innerText.includes('V2.0.2')`),'baseline version');await cache('2.0.2');
 await client.ev(`localStorage.setItem('forge-start-view-v1','control');localStorage.setItem('forge-draft-v3',JSON.stringify({tTitle:'FIXTURE DRAFT'}));`);passed('baseline 2.0.2 service worker and persistent preferences');
 srv.select(candidate);await reload();await until(()=>client.ev(`document.querySelector('.forge-settings-version')?.innerText.includes('V2.0.3')`),'candidate version');await update();await cache('2.0.3');await waitText('Production');
 await click('button[data-action="view:production"]');await waitText('Registre des réservations · r42');await waitText('Expiré · bloquant');await waitText('Réservation fictive active');assert.equal(await client.ev('document.querySelectorAll(".prod-lane").length'),4);assert.equal(await client.ev('document.querySelectorAll(".prod-claim").length'),2);passed('candidate active and expired claims');
 await layout(390);await layout(320);
 await click('button[data-action="ticket:200"]');await until(()=>client.ev('location.hash==="#control/ticket/200"'),'ticket route');await client.ev('history.back()');await waitText('Production Center');
 const mode=async(m,text)=>{await client.ev(`window.__qualifyMode=${JSON.stringify(m)}`);await click('button[data-action="refresh-production"]');await waitText(text)};
 await mode('empty','Aucune réservation enregistrée');assert.equal(await client.ev('document.querySelectorAll(".prod-claim").length'),0);passed('verified empty ledger');
 await mode('tampered','indicateurs masqués');assert.equal(await client.ev('document.querySelectorAll(".prod-stat").length'),0);passed('tampered hash fail closed');
 await mode('unavailable','indicateurs masqués');assert.equal(await client.ev('document.querySelectorAll(".prod-stat").length'),0);passed('API unavailable fail closed');
 await mode('active','Registre des réservations · r42');assert.deepEqual(await client.ev('window.__qualifyDenied'),[],'no denied requests before offline');
 await client.call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await reload(false);await waitText('Production Center');await waitText('indicateurs masqués');assert.equal(await client.ev('document.querySelectorAll(".prod-stat").length'),0);assert.equal(await client.ev('navigator.onLine'),false);assert.equal(await client.ev('localStorage.getItem("forge-start-view-v1")'),'control');passed('offline cached navigation');
 await client.call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 // Actual same-origin code and Service Worker rollback, with synthetic fixtures only.
 srv.select(baseline);await client.ev('location.hash="#control/view/cockpit"');await reload();await until(()=>client.ev(`document.querySelector('.forge-settings-version')?.innerText.includes('V2.0.2')`),'rollback version');await update();await cache('2.0.2');await waitText('Cockpit');assert.equal(await client.ev(`document.querySelectorAll('button[data-action="view:production"]').length`),0);assert.equal(await client.ev('JSON.parse(localStorage.getItem("forge-draft-v3")).tTitle'),'FIXTURE DRAFT');passed('rollback to baseline with cache and draft preserved');
 assert.deepEqual(client.errors,[],'uncaught browser errors');assert.deepEqual(srv.mutations,[],'no loopback write');assert.deepEqual(await client.ev('window.__qualifyDenied'),[],'no external writes/denied requests');
 const result={schema:1,qualification:'isolated-loopback-chromium',baseline:BASE,candidate:TARGET,browser:chromeVersion,steps,production:false,oauth:'fixture-only',iphone:'pending',cloudflareRollback:'not-exercised',candidateControlSha256:createHash('sha256').update(await readFile(join(candidate,'forge-control.js'))).digest('hex')};await writeFile(out,JSON.stringify(result,null,2)+'\n');console.log('PROD_BROWSER_QUALIFICATION_OK',JSON.stringify(result));
}catch(error){if(client){try{console.error('ISOLATED_BROWSER_DIAGNOSTIC',JSON.stringify({page:await client.ev(`({url:location.href,title:document.title,ready:document.readyState,secure:isSecureContext,body:document.body?.innerText?.slice(0,2400),main:document.querySelector('#forge-control-main')?.innerText?.slice(0,1200)})`),errors:client.errors}));}catch(e){console.error('Diagnostics unavailable',e.message)}}throw error;}finally{client?.close();if(proc&&proc.exitCode===null){const exited=new Promise(r=>proc.once('exit',r));proc.kill();await Promise.race([exited,sleep(2500)]);if(proc.exitCode===null){proc.kill('SIGKILL');await Promise.race([exited,sleep(1500)])}}if(srv)await srv.close();await rm(tmp,{recursive:true,force:true,maxRetries:12,retryDelay:250})}
