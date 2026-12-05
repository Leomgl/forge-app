import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8'),code=app.split('// FORGE_READ_TRANSPORT_START')[1].split('// FORGE_READ_TRANSPORT_END')[0];
const endpoint='https://api.github.com/repos/Leomgl/forge-app/issues?state=all&sort=created&direction=asc&per_page=100&page=1';
function setup(handler,host='forge-hub.q9pfwtztsc.workers.dev'){
 const calls=[],events={};const ctx=vm.createContext({URL,Response,Date,DOMException,AbortController,setTimeout,clearTimeout,location:{hostname:host,href:'https://'+host+'/',protocol:'https:'},window:{addEventListener:(k,fn)=>events[k]=fn},fetch:async(url,opt)=>{calls.push({url,opt});return handler(url,opt)}});
 vm.runInContext(code,ctx);return {read:ctx.forgeRead,calls,events};
}
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers});
test('existing session same-origin GET coalesces identical pending requests and clones response',async()=>{
 const x=setup(()=>json([{number:1}]));
 const [a,b]=await Promise.all([x.read(endpoint),x.read(endpoint)]);
 assert.deepEqual(await a.json(),await b.json());assert.equal(x.calls.length,1);assert.equal(x.calls[0].url,'/api/read/issues?state=all&sort=created&direction=asc&per_page=100&page=1');assert.equal(x.calls[0].opt.credentials,'same-origin');assert.equal(x.calls[0].opt.headers['X-Forge-Read'],'1');
 x.events['forge-native-write']();await x.read(endpoint);assert.equal(x.calls.length,2);
});
test('signed-out public fallback is explicit; upstream 401 does not switch identity',async()=>{
 const a=setup(u=>u.startsWith('/api/read')?json({},401,{'X-Forge-Read-Mode':'anonymous'}):json([]));assert.equal((await a.read(endpoint)).status,200);assert.equal(a.calls.length,2);assert.equal(a.calls[1].opt.credentials,'omit');
 const b=setup(()=>json({},401,{'X-Forge-Read-Mode':'authenticated'}));assert.equal((await b.read(endpoint)).status,401);assert.equal(b.calls.length,1);
});
test('quota stops queued and manual requests instead of fallback or retry',async()=>{
 const x=setup(()=>json({},429,{'Retry-After':'91'}));assert.equal((await x.read(endpoint)).status,429);assert.equal((await x.read(endpoint.replace('page=1','page=2'))).status,429);assert.equal(x.calls.length,1);
});
test('non-gateway fixture origin stays on existing public transport',async()=>{
 const x=setup(()=>json([]),'lab.invalid');await x.read(endpoint,{credentials:'omit'});assert.equal(x.calls[0].url,endpoint);
});
test('transport does not expose a caller token or forward custom header',async()=>{
 const x=setup(()=>json([]));await x.read(endpoint,{headers:{Authorization:'not-a-real-token'},credentials:'omit'});assert.equal(x.calls[0].opt.headers.Authorization,undefined);assert.equal(x.calls[0].opt.credentials,'same-origin');
});
