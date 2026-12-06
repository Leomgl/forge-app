/** Qualified source-export fallback: exact Git tree + SHA-256 lock exports, never a remote CI proof. */
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {runProfile} from './preflight.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const repo=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const relPath=(p)=>typeof p==='string'&&p.length>0&&!isAbsolute(p)&&!p.includes('\\')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
function within(root,path) {
 if(!relPath(path))throw Error('UNSAFE_EXPORT_PATH');
 const result=realpathSync(resolve(root,path)),rel=relative(root,result);
 if(rel==='..'||rel.startsWith('../')||isAbsolute(rel)||!statSync(result).isFile())throw Error('UNSAFE_EXPORT_PATH');
 return result;
}
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
function git(root,args){
 const r=spawnSync('git',args,{cwd:root,encoding:'utf8'});
 if(r.status!==0)throw Error('UNKNOWN_SOURCE_TREE');
 return r.stdout.trim();
}
/** The operator must obtain commit -> tree and exports from the authenticated GitHub response.
 * This code validates local byte identity; it does not authenticate remote claims. */
export function verifySnapshot(root,profile,source) {
 root=realpathSync(root);
 if(!exact(source,['schema','repository','commit','tree','exports'])||source.schema!==1||!repo(source.repository)||!sha(source.commit)||!sha(source.tree)||!Array.isArray(source.exports)||!Array.isArray(profile?.locks))throw Error('INVALID_SNAPSHOT_SOURCE');
 if(realpathSync(git(root,['rev-parse','--show-toplevel']))!==root)throw Error('NOT_REPOSITORY_ROOT');
 if(git(root,['status','--porcelain','--untracked-files=normal']))throw Error('DIRTY_OR_UNKNOWN_CHECKOUT');
 const localTree=git(root,['rev-parse','HEAD^{tree}']);
 if(localTree!==source.tree)throw Error('REMOTE_TREE_MISMATCH');
 if(source.exports.length!==profile.locks.length||new Set(source.exports.map(x=>x.lock)).size!==source.exports.length||profile.locks.some(x=>!source.exports.some(y=>y.lock===x)))throw Error('EXPORT_COVERAGE');
 const env={},exports=[];
 for(const item of source.exports){
  if(!exact(item,['lock','repository','commit','directory','variable'])||!relPath(item.lock)||!repo(item.repository)||!sha(item.commit)||typeof item.directory!=='string'||!item.directory||!['BLOCKS_EXPORT_DIR','BLOCKS_DIR','LINK_EXPORT_DIR'].includes(item.variable)||Object.hasOwn(env,item.variable))throw Error('INVALID_EXPORT_DECLARATION');
  const lock=json(within(root,item.lock));
  if((item.variable==='LINK_EXPORT_DIR')!==(item.repository==='Leomgl/link-app')||item.variable==='LINK_EXPORT_DIR'&&!item.lock.endsWith('link.lock.json'))throw Error('INVALID_LINK_EXPORT_DECLARATION');
  if(lock.repository!==item.repository||lock.commit!==item.commit||!lock.files||typeof lock.files!=='object'||Array.isArray(lock.files)||!Object.keys(lock.files).length)throw Error('EXPORT_LOCK_MISMATCH');
  const exportRoot=realpathSync(resolve(item.directory));
  if(!statSync(exportRoot).isDirectory())throw Error('EXPORT_DIR_NOT_FOUND');
  for(const [path,expected] of Object.entries(lock.files)) {
   if(!digest(expected))throw Error('INVALID_HASH_IN_LOCK: '+path);
   const bytes=readFileSync(within(exportRoot,path));
   if(hash(bytes)!==expected)throw Error('EXPORT_SHA256_MISMATCH: '+path);
   if(lock.blobs&&(typeof lock.blobs!=='object'||!sha(lock.blobs[path])||hash(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')!==lock.blobs[path]))throw Error('EXPORT_GIT_BLOB_MISMATCH: '+path);
  }
  env[item.variable]=exportRoot;exports.push({lock:item.lock,repository:item.repository,commit:item.commit,files:Object.keys(lock.files).length,integrity:lock.blobs?'sha256+git-blob':'sha256'});
 }
 return {root,env,exports,sourceTree:localTree};
}
export function runSnapshotProfile(root,profile,source,{run=spawnSync}={}) {
 const checked=verifySnapshot(root,profile,source);
 const previous={};
 // Remove inherited mode overrides so a source cannot be silently built against another dependency.
 for(const variable of ['BLOCKS_EXPORT_DIR','BLOCKS_DIR','LINK_EXPORT_DIR','LINK_DIR']){
  previous[variable]=process.env[variable];
  delete process.env[variable];
 }
 for(const [variable,value] of Object.entries(checked.env))process.env[variable]=value;
 try{
  const result=runProfile(checked.root,profile,{run});
  verifySnapshot(checked.root,profile,source);
  return {
   schema:1,kind:'local-exact-source-snapshot',repository:source.repository,remoteCommit:source.commit,
   sourceTree:checked.sourceTree,localCheckoutCommit:result.sha,observedAt:result.at,
   version:result.version,checks:result.checks,dependencyExports:checked.exports,artifacts:result.artifacts,
   remoteCI:'not-attested',browserAcceptance:'not-attested',deployment:'not-performed'
  };
 }finally{
  for(const [key,value] of Object.entries(previous)){
   if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
 }
}
