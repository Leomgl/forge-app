/** Real gateway handlers, fabricated credentials and GitHub transport. No network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../edge-worker/index.mjs';
const origin='https://forge-test.invalid';
const env={GITHUB_CLIENT_ID:'Iv1.fictional-client',GITHUB_CLIENT_SECRET:'fixture-secret-not-a-real-credential'};
const tag='<!-- FORGE_META: {"project":"FORGE","type":"ticket","priority":"normale","workflow":"doing","format":3} -->';
const baseIssue={number:201,title:'[FORGE][TEST] Fixture',body:tag+'\n\nTexte historique',state:'open',updated_at:'2026-12-03T17:00:00Z'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const req=(path,options={})=>worker.fetch(new Request(origin+path,options),env);
const enc=new TextEncoder();
const b64=b=>Buffer.from(b).toString('base64url');
const sessionData=()=>({access:'fixture-access',refresh:'fixture-refresh',accessUntil:Date.now()+3600000,refreshUntil:Date.now()+7200000,id:242448324,login:'Leomgl'});
async function historicalCookie(changes={}){
 const material=await crypto.subtle.importKey('raw',enc.encode(env.GITHUB_CLIENT_SECRET),'HKDF',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('FORGE-APP-SESSION-2026'),info:enc.encode('cookie-encryption-v1')},material,{name:'AES-GCM',length:256},false,['encrypt']);
 const iv=new Uint8Array(12).fill(7);
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({...sessionData(),...changes})));
 return 'forge_session='+b64(iv)+'.'+b64(bytes);
}
function withFakeGithub(t,handler=()=>{throw Error('Unexpected upstream')}) {
 const calls=[];const original=globalThis.fetch;
 globalThis.fetch=async (url,options={})=>{const parsed=new URL(url);calls.push({url:parsed.href,method:options.method??'GET',options});return handler(parsed,options);};
 t.after(()=>{globalThis.fetch=original});return calls;
}
const post=(path,body,cookie='',headers={})=>req(path,{method:'POST',headers:{Origin:origin,'X-Forge-Action':'1','Content-Type':'application/json',Cookie:cookie,...headers},body:JSON.stringify(body)});
const cookieFrom=r=>r.headers.get('set-cookie').split(';')[0];
test('anonymous status, unauthenticated writes and CSRF fail without any upstream',async t=>{
 const calls=withFakeGithub(t);
 const r=await req('/auth/status');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).authenticated,false);
 assert.equal((await post('/api/comments',{number:201,body:'fictif'})).status,401);
 const cookie=await historicalCookie();
 for(const h of [{Origin:'https://elsewhere.invalid'},{'X-Forge-Action':'0'},{'Content-Type':'text/plain'}])assert.equal((await post('/api/comments',{number:201,body:'fictif'},cookie,h)).status,403);
 assert.equal(calls.length,0);
});
test('existing encrypted session remains readable; corrupt or other-account cookie denied',async t=>{
 const calls=withFakeGithub(t);const cookie=await historicalCookie();
 const r=await req('/auth/status',{headers:{Cookie:cookie}});const data=await r.json();assert.equal(data.authenticated,true);assert.equal(data.login,'Leomgl');
 assert.ok(!JSON.stringify(data).includes('fixture-access'));assert.equal(r.headers.get('Set-Cookie'),null);
 for(const c of ['forge_session=corrupt',await historicalCookie({id:9}),await historicalCookie({login:'wrong'})])assert.equal((await (await req('/auth/status',{headers:{Cookie:c}})).json()).authenticated,false);
 assert.equal(calls.length,0);
});
test('OAuth start uses S256, origin redirect and secure short-lived state cookie',async t=>{
 const calls=withFakeGithub(t);const r=await req('/auth/login');assert.equal(r.status,302);
 const u=new URL(r.headers.get('location')),cookie=r.headers.get('set-cookie');
 assert.equal(u.origin,'https://github.com');assert.equal(u.pathname,'/login/oauth/authorize');assert.equal(u.searchParams.get('redirect_uri'),origin+'/auth/callback');assert.equal(u.searchParams.get('code_challenge_method'),'S256');
 const [state,verifier]=cookieFrom(r).split('=')[1].split('.');assert.equal(state,u.searchParams.get('state'));
 assert.equal(u.searchParams.get('code_challenge'),b64(await crypto.subtle.digest('SHA-256',enc.encode(verifier))));
 for(const attribute of ['Path=/auth','Max-Age=600','HttpOnly','Secure','SameSite=Lax'])assert.ok(cookie.includes(attribute));
 const invalid=await req('/auth/callback?state=bad&code=fake',{headers:{Cookie:cookieFrom(r)}});assert.equal(invalid.headers.get('location'),'/?auth=state');assert.equal(calls.length,0);
});
test('OAuth callback creates encrypted session for authorized actor and rejects other actor',async t=>{
 let owner=true;const calls=withFakeGithub(t,(url,opt)=>{
  if(url.host==='github.com'){assert.equal(opt.method,'POST');assert.equal(opt.body.get('code'),'fixture-code');assert.ok(opt.body.get('code_verifier'));return json({access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600,refresh_token_expires_in:7200});}
  assert.equal(url.pathname,'/user');assert.equal(opt.headers.Authorization,'Bearer fixture-access');return json({id:owner?242448324:999,login:owner?'Leomgl':'other'});
 });
 async function callback(){const start=await req('/auth/login'),state=new URL(start.headers.get('location')).searchParams.get('state');return req('/auth/callback?state='+state+'&code=fixture-code',{headers:{Cookie:cookieFrom(start)}})}
 const ok=await callback();assert.equal(ok.headers.get('location'),'/?auth=ok');const cookie=ok.headers.get('set-cookie');assert.match(cookie,/forge_session=/);assert.ok(!cookie.includes('fixture-access'));for(const a of ['HttpOnly','Secure','SameSite=Lax'])assert.ok(cookie.includes(a));
 assert.equal((await (await req('/auth/status',{headers:{Cookie:cookieFrom(ok)}})).json()).authenticated,true);
 owner=false;const bad=await callback();assert.equal(bad.headers.get('location'),'/?auth=account');assert.ok(!bad.headers.get('set-cookie').includes('forge_session='));
 assert.equal(calls.length,4);
});
test('legacy near-expiry session refreshes securely; expired refresh fails closed',async t=>{
 const calls=withFakeGithub(t,(url,opt)=>{assert.equal(url.pathname,'/login/oauth/access_token');assert.equal(opt.body.get('grant_type'),'refresh_token');assert.equal(opt.body.get('refresh_token'),'fixture-refresh');return json({access_token:'renewed-fictif',refresh_token:'new-refresh',expires_in:3600,refresh_token_expires_in:7200})});
 const before=await historicalCookie({accessUntil:Date.now()+1000});
 const r=await req('/auth/status',{headers:{Cookie:before}});assert.equal((await r.json()).authenticated,true);assert.ok(cookieFrom(r).startsWith('forge_session='));assert.notEqual(cookieFrom(r),before);assert.ok(!cookieFrom(r).includes('renewed-fictif'));
 const expired=await historicalCookie({accessUntil:0,refreshUntil:0});assert.equal((await (await req('/auth/status',{headers:{Cookie:expired}})).json()).authenticated,false);assert.equal(calls.length,1);
});
test('workflow conflict, idempotency, confirmation and preservation of issue description',async t=>{
 let item={...baseIssue};let confirm=true;const calls=withFakeGithub(t,(url,opt)=>{
  assert.equal(url.pathname,'/repos/Leomgl/forge-app/issues/201');
  assert.equal(opt.headers.Authorization,'Bearer fixture-access');
  if(opt.method==='PATCH'){const p=JSON.parse(opt.body);assert.ok(p.body.includes('Texte historique'));assert.ok(p.body.includes('"workflow":"done"'));assert.equal(p.state_reason,'completed');if(confirm)item={...item,...p};return json(item);}
  return json(item);
 });
 const c=await historicalCookie();
 assert.equal((await post('/api/workflow',{number:201,target:'done',updated_at:'old'},c)).status,409);
 assert.equal((await (await post('/api/workflow',{number:201,target:'doing',updated_at:item.updated_at},c)).json()).changed,false);
 confirm=false;assert.equal((await post('/api/workflow',{number:201,target:'done',updated_at:item.updated_at},c)).status,502);
 confirm=true;const good=await post('/api/workflow',{number:201,target:'done',updated_at:item.updated_at},c);assert.equal(good.status,200);assert.equal((await good.json()).issue.state,'closed');
 assert.equal(calls.filter(x=>x.method==='PATCH').length,2);
});
test('native comment rejects PR and accepts only confirmed issue comment; logout clears cookie',async t=>{
 let pull=true,confirmed=true;const calls=withFakeGithub(t,(url,opt)=>{
  if(url.pathname.endsWith('/comments')){assert.equal(opt.method,'POST');assert.equal(JSON.parse(opt.body).body,'Commentaire fictif');return json(confirmed?{id:1,body:'Commentaire fictif'}:{body:'missing id'});}
  return json({...baseIssue,...(pull?{pull_request:{}}:{})});
 });
 const c=await historicalCookie();assert.equal((await post('/api/comments',{number:201,body:'Commentaire fictif'},c)).status,400);
 pull=false;confirmed=false;assert.equal((await post('/api/comments',{number:201,body:'Commentaire fictif'},c)).status,502);
 confirmed=true;const r=await post('/api/comments',{number:201,body:'Commentaire fictif'},c);assert.equal(r.status,200);assert.equal((await r.json()).changed,true);
 const logout=await post('/auth/logout',{},c);assert.equal(logout.status,200);assert.match(logout.headers.get('set-cookie'),/forge_session=; Path=\/; Max-Age=0/);assert.equal(calls.length,5);
});
test('creation preserves legacy allowed categories and requires metadata; denied types never reach Github',async t=>{
 const calls=withFakeGithub(t,(url,opt)=>{assert.equal(url.pathname,'/repos/Leomgl/forge-app/issues');assert.equal(opt.method,'POST');return json({...baseIssue,...JSON.parse(opt.body)});});
 const c=await historicalCookie();
 for(const title of ['[ALLURE][TEST] Fiction','[FORGE][UNKNOWN] Fiction'])assert.equal((await post('/api/issues',{title,body:tag},c)).status,400);
 const r=await post('/api/issues',{title:'[FORGE][TEST] Fiction',body:tag},c);assert.equal(r.status,200);assert.equal((await r.json()).changed,true);assert.equal(calls.length,1);
});
test('static allowlist serves new modules and blocks arbitrary paths; no authentication token upstream',async t=>{
 const calls=withFakeGithub(t,(url,opt)=>{assert.equal(url.host,'raw.githubusercontent.com');assert.equal(opt.headers?.Authorization,undefined);return new Response('fictif');});
 const types={'/':'text/html','/forge-control.js':'text/javascript','/forge-control.css':'text/css','/forge-logo.webp':'image/webp','/blocks/icons.mjs':'text/javascript','/icon-navigation.mjs':'text/javascript','/sw.js':'text/javascript'};
 for(const [path,type] of Object.entries(types)){const r=await req(path);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').startsWith(type));if(path==='/sw.js'||path==='/')assert.equal(r.headers.get('cache-control'),'no-store');}
 for(const path of ['/edge-worker/index.mjs','/.env','/qualification/forge-v2/fixtures.mjs','/api/unknown'])assert.equal((await req(path)).status,404);
 assert.equal(calls.length,Object.keys(types).length);
});

test('authenticated read routes reuse only the existing session and restrict paths and query',async t=>{
 const cookie=await historicalCookie();
 const calls=withFakeGithub(t,(u,opts)=>{
  assert.equal(u.origin,'https://api.github.com');assert.ok(u.pathname.startsWith('/repos/Leomgl/forge-app/'));
  assert.equal(opts.headers.Authorization,'Bearer fixture-access');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');
  return new Response(JSON.stringify([{number:201}]),{status:200,headers:{'Content-Type':'application/json','Link':'<https://api.github.com/repos/Leomgl/forge-app/issues?page=2>; rel="next"','X-RateLimit-Remaining':'4999'}});
 });
 const h={Cookie:cookie,'X-Forge-Read':'1','Sec-Fetch-Site':'same-origin'};
 const paths=['/issues?state=all&sort=created&direction=asc&per_page=100&page=1','/issues/comments?sort=created&direction=desc&per_page=100&page=1','/issues/201','/issues/201/comments?per_page=100&page=2','/contents/production/claims.json?ref=production%2Fcoordination-v1'];
 for(const path of paths){
  const res=await req('/api/read'+path,{headers:h});assert.equal(res.status,200);assert.equal(res.headers.get('x-forge-read-mode'),'authenticated');assert.equal(res.headers.get('cache-control'),'private, no-store');assert.equal(res.headers.get('access-control-allow-origin'),null);assert.equal(res.headers.get('x-ratelimit-remaining'),'4999');assert.ok(res.headers.get('link').includes('rel="next"'));assert.doesNotMatch(await res.text(),/fixture-access/);
 }
 assert.equal(calls.length,5);
 for(const path of ['/repos/other/private','/issues?state=all&sort=created&direction=asc&per_page=100&page=200','/issues/201?token=x','/issues/201/comments?per_page=100&page=1&page=2','/contents/production/claims.json?ref=main','/contents/.env?ref=production%2Fcoordination-v1','/issues/201/events'])assert.equal((await req('/api/read'+path,{headers:h})).status,404);
 for(const headers of [{Cookie:cookie},{...h,Origin:'https://evil.invalid'},{...h,'Sec-Fetch-Site':'cross-site'}])assert.equal((await req('/api/read/issues/201',{headers})).status,403);
 assert.equal((await req('/api/read/issues/201',{method:'POST',headers:h})).status,405);
 const anon=await req('/api/read/issues/201',{headers:{'X-Forge-Read':'1'}});assert.equal(anon.status,401);assert.equal(anon.headers.get('x-forge-read-mode'),'anonymous');
 assert.equal(calls.length,5);
});
test('upstream quota is propagated safely; no token, no alternate identity or retries',async t=>{
 const calls=withFakeGithub(t,()=>new Response('upstream private error fixture-access',{status:429,headers:{'Retry-After':'72','X-RateLimit-Remaining':'0','X-RateLimit-Reset':'1796500000'}}));
 const r=await req('/api/read/issues/201',{headers:{Cookie:await historicalCookie(),'X-Forge-Read':'1'}});assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'72');assert.equal(r.headers.get('x-ratelimit-reset'),'1796500000');assert.doesNotMatch(await r.text(),/fixture-access/);assert.equal(calls.length,1);
});

test('legacy Cloudflare runtime rejects redirect:error but authenticated reads now use manual',async t=>{
 const calls=withFakeGithub(t,(url,opt)=>{
  if(opt.redirect==='error')throw new TypeError('Unsupported redirect mode');
  assert.equal(opt.redirect,'manual');assert.equal(opt.headers.Authorization,'Bearer fixture-access');return json([baseIssue]);
 });
 const r=await req('/api/read/issues?state=all&sort=created&direction=asc&per_page=100&page=1',{headers:{Cookie:await historicalCookie(),'X-Forge-Read':'1'}});
 assert.equal(r.status,200);assert.equal(r.headers.get('x-forge-read-mode'),'authenticated');assert.deepEqual(await r.json(),[baseIssue]);assert.equal(calls.length,1);
});
test('upstream redirects never forward credentials, destination, body or Location',async t=>{
 let status=301;
 const calls=withFakeGithub(t,(url,opt)=>{
  assert.equal(opt.redirect,'manual');assert.equal(url.origin,'https://api.github.com');
  return new Response(status===304?null:'fixture-access',{status,headers:{Location:'https://elsewhere.invalid/secret'}});
 });
 const headers={Cookie:await historicalCookie(),'X-Forge-Read':'1'};
 for(status of [301,302,303,304,307,308]){
  const r=await req('/api/read/issues/201',{headers});
  assert.equal(r.status,502);assert.equal(r.headers.get('x-forge-read-failure'),'redirect');assert.equal(r.headers.get('location'),null);assert.doesNotMatch(await r.text(),/fixture-access|elsewhere/);
 }
 assert.equal(calls.length,6);
});
test('transport errors are sanitized and maintain authenticated mode',async t=>{
 const calls=withFakeGithub(t,()=>{throw new Error('fixture-access')});
 const r=await req('/api/read/issues/201',{headers:{Cookie:await historicalCookie(),'X-Forge-Read':'1'}});
 assert.equal(r.status,502);assert.equal(r.headers.get('x-forge-read-mode'),'authenticated');assert.equal(r.headers.get('x-forge-read-failure'),'transport');assert.doesNotMatch(await r.text(),/fixture-access/);assert.equal(calls.length,1);
});
