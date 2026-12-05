/** Read-only-infrastructure QA; commands are explicitly declared by a trusted repository profile. */
import {readFileSync,statSync,realpathSync,existsSync} from 'node:fs';
import {resolve,relative,isAbsolute,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const within=(root,p)=>{
 if(typeof p!=='string'||!p||isAbsolute(p))throw Error('INVALID_PATH');
 const result=realpathSync(resolve(root,p)),rel=relative(root,result);
 if(rel==='..'||rel.startsWith('../')||isAbsolute(rel))throw Error('PATH_ESCAPE');
 return result;
};
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
export function inspectPwa(root,p){
 const m=json(within(root,p.manifest)),v=json(within(root,p.version)),sw=readFileSync(within(root,p.serviceWorker),'utf8');
 if(typeof m.name!=='string'||!m.name||typeof m.start_url!=='string'||!m.start_url||!Array.isArray(m.icons)||!m.icons.length)throw Error('PWA_MANIFEST');
 if(typeof v.version!=='string'||!/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(v.version))throw Error('PWA_VERSION');
 if(!sw.includes(v.version))throw Error('PWA_SW_VERSION');
 for(const icon of m.icons){if(typeof icon.src!=='string'||/^(https?:|\/\/|data:)/i.test(icon.src))throw Error('NON_LOCAL_ICON');const iconPath=icon.src.replace(/^\//,'').split(/[?#]/)[0];const assetRoot=icon.src.startsWith('/')?within(root,p.assetRoot||'.'):dirname(within(root,p.manifest));if(!statSync(within(assetRoot,iconPath)).isFile())throw Error('PWA_ICON')}
 return v.version;
}
export function inspectLocks(root,locks){
 for(const path of locks){
  const value=json(within(root,path));if(!value||typeof value!=='object')throw Error('INVALID_LOCK: '+path);
  const versions=[value.commit,value.sha,value.ref,value.revision,value.source?.commit,value.source?.sha];
  if(!versions.some(v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)))throw Error('LOCK_NOT_PINNED: '+path);
 }return locks.length;
}
export function runProfile(root,profile,{run=spawnSync,requireClean=true}={}){
 root=realpathSync(root);
 if(requireClean){
  const status=run('git',['status','--porcelain','--untracked-files=normal'],{cwd:root,encoding:'utf8'});
  if(status.status!==0||status.stdout.trim())throw Error('DIRTY_OR_UNKNOWN_CHECKOUT');
 }
 const head=run('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'});
 if(head.status!==0||!/^([a-f0-9]{40})$/.test(head.stdout.trim()))throw Error('UNKNOWN_SHA');
 if(!profile||profile.schema!==1||!Array.isArray(profile.commands)||!profile.commands.length||!Array.isArray(profile.locks)||!Array.isArray(profile.artifacts))throw Error('INVALID_PROFILE');
 const proof={schema:1,sha:head.stdout.trim(),at:new Date().toISOString(),checks:[],artifacts:[]};
 for(const c of profile.commands){
  if(typeof c.name!=='string'||!Array.isArray(c.argv)||!['node','npm','npx'].includes(c.argv[0])||!c.argv.slice(1).every(a=>typeof a==='string')||c.argv.length<2)throw Error('INVALID_COMMAND');
  const r=run(c.argv[0],c.argv.slice(1),{cwd:root,stdio:'inherit',timeout:300000,shell:false,env:process.env});
  proof.checks.push({name:c.name,status:r.status===0?'passed':'failed'});
  if(r.status!==0)throw Error('FAILED: '+c.name);
 }
 if(requireClean){
  const tracked=run('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'});
  const final=run('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'});
  if(tracked.status!==0||tracked.stdout.trim()||final.status!==0||final.stdout.trim()!==proof.sha)throw Error('SOURCE_CHANGED_DURING_TEST');
 }
 const locks=inspectLocks(root,profile.locks);proof.checks.push({name:'Pinned locks',status:'passed',count:locks});
 if(profile.pwa){proof.version=inspectPwa(root,profile.pwa);proof.checks.push({name:'PWA version / manifest / icons',status:'passed'})}
 else if(typeof profile.nonPwaReason!=='string'||!profile.nonPwaReason.trim())throw Error('PWA_CHECK_OR_REASON_REQUIRED');
 for(const p of profile.artifacts){const file=within(root,p);if(!statSync(file).isFile())throw Error('INVALID_ARTIFACT');proof.artifacts.push({path:p,sha256:hash(file)})}
 return proof;
}
