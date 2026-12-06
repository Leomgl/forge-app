import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {extractLabStarterExports} from '../lab-starter-exports.mjs';
const hash=(b,alg)=>createHash(alg).update(b).digest('hex');
const blob=b=>hash(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'prod-lab-export-')),lab=join(root,'lab'),dest=join(root,'out');t.after(()=>rmSync(root,{recursive:true,force:true}));mkdirSync(join(lab,'dist'),{recursive:true});
 const assets={},proof={schema:1};let header='';
 for(const [kind,paths,marker,commit] of [['blocks',['settings.mjs','theme.mjs','density.mjs','appearance.mjs','pwa-update.mjs','blocks.css','palettes.css'],'BLOCKS_COMMIT','a'.repeat(40)],['link',['client-sdk.mjs','notification-client-sdk.mjs'],'LINK_SDK_COMMIT','b'.repeat(40)]]){
  const repo='Leomgl/'+kind+'-app',lock={repository:repo,commit,files:{},blobs:{}},labLock={repository:repo,commit,routes:{},integrity:{}};
  for(const name of paths){const p='src/'+name,route='/'+kind+'/'+name,body='// fake fixture '+name,b=Buffer.from(body);assets[route]={body,contentType:'text/javascript'};lock.files[p]=hash(b,'sha256');lock.blobs[p]=blob(b);labLock.routes[route]=p;labLock.integrity[route]=lock.files[p]}
  proof[kind]=lock;const bytes=Buffer.from(JSON.stringify(labLock));writeFileSync(join(lab,kind+'.lock.json'),bytes);proof[kind+'LabLockBlob']=blob(bytes);header+='// '+marker+'='+commit+'\n';
 }
 const worker=Buffer.from(header+'const ASSETS='+JSON.stringify(assets)+';\nthrow Error("must never execute");\n');writeFileSync(join(lab,'dist/worker.mjs'),worker);proof.workerBlob=blob(worker);
 return {lab,dest,proof,worker};
}
test('extracts strict canonical exports without executing Worker, outside LAB',t=>{const x=fixture(t);assert.deepEqual(extractLabStarterExports(x.lab,x.dest,x.proof),{blocks:7,link:2,workerBlob:x.proof.workerBlob});assert.equal(readFileSync(join(x.dest,'link/src/client-sdk.mjs'),'utf8'),'// fake fixture client-sdk.mjs');assert.throws(()=>extractLabStarterExports(x.lab,x.dest,x.proof),/EXPORT_TARGET_NOT_EMPTY/);assert.throws(()=>extractLabStarterExports(x.lab,join(x.lab,'out'),x.proof),/EXPORT_MUST_BE_OUTSIDE_LAB/)});
test('tampered Worker, canonical hash, blob and route fail before any export',t=>{const x=fixture(t);writeFileSync(join(x.lab,'dist/worker.mjs'),Buffer.concat([x.worker,Buffer.from('// tamper')]));assert.throws(()=>extractLabStarterExports(x.lab,x.dest,x.proof),/LAB_BLOB_MISMATCH/);writeFileSync(join(x.lab,'dist/worker.mjs'),x.worker);const bad=structuredClone(x.proof);bad.link.files['src/client-sdk.mjs']='c'.repeat(64);assert.throws(()=>extractLabStarterExports(x.lab,x.dest,bad),/LAB_EXPORT_INTEGRITY_MISMATCH/);bad.link.files['src/client-sdk.mjs']=x.proof.link.files['src/client-sdk.mjs'];bad.link.blobs['src/client-sdk.mjs']='c'.repeat(40);assert.throws(()=>extractLabStarterExports(x.lab,x.dest,bad),/LAB_EXPORT_INTEGRITY_MISMATCH/);assert.equal(existsSync(x.dest),false)});
