/** Extract already-compiled LAB distribution into disposable verified exports.
 * No Worker execution, private checkout, credential, app edit or publication.
 * The operator must independently verify the supplied Worker and canonical lock blob references. */
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync,readdirSync,realpathSync} from 'node:fs';
import {resolve,join,dirname,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const digest=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
const blob=bytes=>digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1');
const hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const readJson=p=>JSON.parse(readFileSync(p,'utf8'));
const linkFiles=['src/client-sdk.mjs','src/notification-client-sdk.mjs'];
const required=['src/settings.mjs','src/theme.mjs','src/density.mjs','src/appearance.mjs','src/pwa-update.mjs','src/blocks.css','src/palettes.css'];
export function extractLabStarterExports(lab,dest,proof){
 lab=realpathSync(lab);dest=resolve(dest);
 if(!record(proof)||proof.schema!==1||!hex(proof.workerBlob,40)||!hex(proof.blocksLabLockBlob,40)||!hex(proof.linkLabLockBlob,40))throw Error('INVALID_LAB_PROOF');
 let parent=dirname(dest);while(!existsSync(parent))parent=dirname(parent);if(realpathSync(parent)!==parent)throw Error('UNSAFE_EXPORT_PARENT');
 const rel=relative(lab,dest);
 if(rel===''||!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('../'))throw Error('EXPORT_MUST_BE_OUTSIDE_LAB');
 if(existsSync(dest)&&(!lstatSync(dest).isDirectory()||realpathSync(dest)!==dest||readdirSync(dest).length))throw Error('EXPORT_TARGET_NOT_EMPTY');
 const labFile=(path,expected)=>{const bytes=readFileSync(join(lab,path));if(blob(bytes)!==expected)throw Error('LAB_BLOB_MISMATCH '+path);return bytes};
 const worker=labFile('dist/worker.mjs',proof.workerBlob).toString('utf8');
 const blockRef=JSON.parse(labFile('blocks.lock.json',proof.blocksLabLockBlob)),linkRef=JSON.parse(labFile('link.lock.json',proof.linkLabLockBlob));
 const lines=worker.split('\n'),matches=lines.filter(x=>x.startsWith('const ASSETS='));
 if(matches.length!==1||!matches[0].endsWith(';'))throw Error('INVALID_LAB_BUNDLE');
 const assets=JSON.parse(matches[0].slice('const ASSETS='.length,-1));
 const all=[];
 for(const [kind,labLock,lock,requiredFiles,marker] of [['blocks',blockRef,proof.blocks,required,'BLOCKS_COMMIT'],['link',linkRef,proof.link,linkFiles,'LINK_SDK_COMMIT']]){
  if(!record(lock)||lock.repository!==labLock.repository||lock.repository!==('Leomgl/'+kind+'-app')||lock.commit!==labLock.commit||!hex(lock.commit,40)||!lines.includes('// '+marker+'='+lock.commit)||!record(lock.files)||!record(lock.blobs)||Object.keys(lock.files).length!==Object.keys(lock.blobs).length||!requiredFiles.every(p=>Object.hasOwn(lock.files,p)&&Object.hasOwn(lock.blobs,p))||kind==='link'&&Object.keys(lock.files).length!==linkFiles.length)throw Error('LAB_DEPENDENCY_PIN_MISMATCH '+kind);
  for(const [path,expected] of Object.entries(lock.files)){
   if(!/^src\/[\w-]+\.(mjs|css)$/.test(path)||!hex(expected,64)||!hex(lock.blobs[path],40)||kind==='link'&&!linkFiles.includes(path))throw Error('INVALID_LAB_EXPORT_PATH '+path);
   const routes=Object.entries(labLock.routes).filter(([r,p])=>p===path);
   if(routes.length!==1||routes[0][0]!=='/'+kind+'/'+path.split('/').at(-1))throw Error('INVALID_LAB_LOCK_ROUTE '+path);
   const route=routes[0][0],entry=assets[route];
   if(!entry||typeof entry.body!=='string'||kind==='blocks'&&labLock.integrity?.[route]!==expected)throw Error('LAB_LOCK_INTEGRITY_MISMATCH '+path);
   const bytes=Buffer.from(entry.body,'utf8');if(digest(bytes)!==expected||blob(bytes)!==lock.blobs[path])throw Error('LAB_EXPORT_INTEGRITY_MISMATCH '+path);
   all.push({kind,path,bytes});
  }
 }
 // Validate every byte before creating files. Destination is outside the LAB checkout.
 mkdirSync(dest,{recursive:true});
 for(const {kind,path,bytes} of all){const p=join(dest,kind,path);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,bytes,{flag:'wx'})}
 return {blocks:all.filter(x=>x.kind==='blocks').length,link:all.filter(x=>x.kind==='link').length,workerBlob:proof.workerBlob};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{const [lab,dest,proof]=process.argv.slice(2);if(!lab||!dest||!proof)throw Error('usage: node lab-starter-exports.mjs lab-snapshot empty-export-dir proof.json');console.log(JSON.stringify(extractLabStarterExports(lab,dest,readJson(proof)),null,2))}catch(e){console.error(e.message);process.exitCode=1}
}
