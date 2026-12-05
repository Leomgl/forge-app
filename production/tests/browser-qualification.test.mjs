import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {request} from 'node:https';
import {makeFixtures} from '../browser/fixtures.mjs';
import {makeLoopback} from '../browser/loopback.mjs';

test('synthetic ledger independent blob digest, valid and corrupted states',()=>{
 const now=new Date('2026-12-05T19:00:00Z'),f=makeFixtures(now);for(const k of ['active','empty']){let l=f.ledger[k],b=Buffer.from(l.content,'base64');assert.equal(l.size,b.length);assert.equal(l.sha,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'));}
 let claims=JSON.parse(Buffer.from(f.ledger.active.content,'base64')).claims;assert.equal(claims.length,2);assert.ok(Date.parse(claims[0].expiresAt)>+now);assert.ok(Date.parse(claims[1].expiresAt)<+now);assert.notEqual(f.ledger.tampered.sha,f.ledger.empty.sha);assert.equal(f.issues.length,9);
});
test('TLS loopback switches exact asset roots, rejects arbitrary files and writes',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'forge-loopback-test-'));let server;try{
  const a=join(temp,'a'),b=join(temp,'b');await import('node:fs/promises').then(fs=>Promise.all([fs.mkdir(a),fs.mkdir(b)]));await writeFile(join(a,'index.html'),'v2.0.2');await writeFile(join(b,'index.html'),'v2.0.3');await writeFile(join(a,'secret.txt'),'never serve');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',join(temp,'key'),'-out',join(temp,'cert')],{stdio:'ignore'});server=await makeLoopback({root:a,key:await readFile(join(temp,'key')),cert:await readFile(join(temp,'cert'))});
  const get=(path,method='GET')=>new Promise((res,rej)=>{const r=request(server.origin+path,{method,rejectUnauthorized:false},s=>{let body='';s.on('data',x=>body+=x);s.on('end',()=>res([s.statusCode,body]))});r.on('error',rej);r.end()});
  assert.deepEqual(await get('/'),[200,'v2.0.2']);server.select(b);assert.deepEqual(await get('/'),[200,'v2.0.3']);server.select(a);assert.deepEqual(await get('/secret.txt'),[404,'']);assert.deepEqual(await get('/api/issues','POST'),[405,'']);assert.deepEqual(server.mutations,['POST /api/issues']);assert.equal(JSON.parse((await get('/auth/status'))[1]).authenticated,false);
 }finally{if(server)await server.close();await rm(temp,{recursive:true,force:true})}
});
