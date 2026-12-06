import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifySnapshot,runSnapshotProfile} from '../snapshot-preflight.mjs';
const digest=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
const commit='a'.repeat(40);
function fixture(t,withBlobs=true){
 const top=mkdtempSync(join(tmpdir(),'prod-exact-src-'));t.after(()=>rmSync(top,{recursive:true,force:true}));const root=join(top,'app'),external=join(top,'blocks');mkdirSync(root);mkdirSync(join(external,'src'),{recursive:true});
 const bytes=Buffer.from('canonical fixture');writeFileSync(join(external,'src/module.mjs'),bytes);
 const lock={repository:'Fake/blocks',commit,files:{'src/module.mjs':digest(bytes)}};
 if(withBlobs)lock.blobs={'src/module.mjs':digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')};
 writeFileSync(join(root,'blocks.lock.json'),JSON.stringify(lock));writeFileSync(join(root,'app.mjs'),'console.log("fixture")');
 execFileSync('git',['init','-q',root]);execFileSync('git',['-C',root,'add','.']);execFileSync('git',['-C',root,'-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture']);
 const tree=execFileSync('git',['-C',root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim(),local=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const profile={schema:1,commands:[{name:'syntax',argv:['node','--check','app.mjs']}],locks:['blocks.lock.json'],artifacts:['app.mjs'],nonPwaReason:'fixture library'};
 const source={schema:1,repository:'Fake/app',commit:'b'.repeat(40),tree,exports:[{lock:'blocks.lock.json',repository:'Fake/blocks',commit,directory:external,variable:'BLOCKS_EXPORT_DIR'}]};
 return {root,external,source,profile,local};
}
test('exact source tree + dependency exports validated, remote SHA distinct from local checkout',t=>{const x=fixture(t),p=runSnapshotProfile(x.root,x.profile,x.source);assert.equal(p.remoteCommit,x.source.commit);assert.equal(p.localCheckoutCommit,x.local);assert.notEqual(p.remoteCommit,p.localCheckoutCommit);assert.equal(p.sourceTree,x.source.tree);assert.equal(p.remoteCI,'not-attested');assert.equal(p.dependencyExports[0].integrity,'sha256+git-blob');assert.match(p.artifacts[0].sha256,/^[a-f0-9]{64}$/)});
test('bad tree and dirty checkout block; no false proof',t=>{const x=fixture(t);assert.throws(()=>verifySnapshot(x.root,x.profile,{...x.source,tree:'c'.repeat(40)}),/REMOTE_TREE_MISMATCH/);writeFileSync(join(x.root,'app.mjs'),'tampered');assert.throws(()=>verifySnapshot(x.root,x.profile,x.source),/DIRTY/)});
test('tampered export blocks before any build',t=>{const x=fixture(t);writeFileSync(join(x.external,'src/module.mjs'),'tamper');assert.throws(()=>runSnapshotProfile(x.root,x.profile,x.source),/EXPORT_SHA256_MISMATCH/)});
test('export must match repository, commit, and cover every lock',t=>{const x=fixture(t);assert.throws(()=>verifySnapshot(x.root,x.profile,{...x.source,exports:[]}),/EXPORT_COVERAGE/);assert.throws(()=>verifySnapshot(x.root,x.profile,{...x.source,exports:[{...x.source.exports[0],commit:'c'.repeat(40)}]}),/EXPORT_LOCK_MISMATCH/);assert.throws(()=>verifySnapshot(x.root,x.profile,{...x.source,exports:[{...x.source.exports[0],variable:'GITHUB_TOKEN'}]}),/INVALID_EXPORT_DECLARATION/)});
test('legacy SHA256-only lock explicitly labelled and supports BLOCKS_DIR',t=>{const x=fixture(t,false);x.source.exports[0].variable='BLOCKS_DIR';assert.equal(verifySnapshot(x.root,x.profile,x.source).exports[0].integrity,'sha256')});
test('environment overrides restored after success/failure',t=>{const x=fixture(t);const saved=process.env.BLOCKS_DIR;process.env.BLOCKS_DIR='not-the-source';try{runSnapshotProfile(x.root,x.profile,x.source);assert.equal(process.env.BLOCKS_DIR,'not-the-source')}finally{if(saved===undefined)delete process.env.BLOCKS_DIR;else process.env.BLOCKS_DIR=saved}});
test('nested directory cannot masquerade as repository root',t=>{
 const x=fixture(t),nested=join(x.root,'sub');mkdirSync(nested);
 assert.throws(()=>verifySnapshot(nested,x.profile,x.source),/NOT_REPOSITORY_ROOT/)
})
test('optional LINK export has independent exact pin and no inherited SDK override',t=>{
 const x=fixture(t),bytes=Buffer.from('link fixture'),link=join(x.external,'link');mkdirSync(join(link,'src'),{recursive:true});writeFileSync(join(link,'src/client-sdk.mjs'),bytes);
 const lock={repository:'Leomgl/link-app',commit:'d'.repeat(40),files:{'src/client-sdk.mjs':digest(bytes)},blobs:{'src/client-sdk.mjs':digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')}};
 writeFileSync(join(x.root,'link.lock.json'),JSON.stringify(lock));execFileSync('git',['-C',x.root,'add','link.lock.json']);execFileSync('git',['-C',x.root,'-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','link lock']);
 x.profile.locks.push('link.lock.json');x.source.tree=execFileSync('git',['-C',x.root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();x.source.exports.push({lock:'link.lock.json',repository:lock.repository,commit:lock.commit,directory:link,variable:'LINK_EXPORT_DIR'});
 const before=process.env.LINK_DIR;process.env.LINK_DIR='not-an-approved-checkout';
 try{const p=runSnapshotProfile(x.root,x.profile,x.source);assert.equal(p.dependencyExports.length,2);assert.equal(p.dependencyExports[1].integrity,'sha256+git-blob');assert.equal(process.env.LINK_DIR,'not-an-approved-checkout')}finally{if(before===undefined)delete process.env.LINK_DIR;else process.env.LINK_DIR=before}
 x.source.exports[1].variable='BLOCKS_DIR';assert.throws(()=>verifySnapshot(x.root,x.profile,x.source),/INVALID_LINK_EXPORT_DECLARATION/);
});
