/** Read-only projection of the PROD cooperative ledger (schema 1).
 * Validation matches production/coordination.mjs at e511f7742baa40e95f4b956bddfb46fc84abd13e.
 * No reconciliation, acquire, renew, release, write, local cache or mutation.
 */
export const PRODUCTION_LEDGER_URL='https://api.github.com/repos/Leomgl/forge-app/contents/production/claims.json?ref=production%2Fcoordination-v1';
export const PRODUCTION_LEDGER_SOURCE='https://github.com/Leomgl/forge-app/blob/production/coordination-v1/production/claims.json';
export const PRODUCTION_LANES=['BUILD','PATCH','CORE','QA'];
const prodId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const prodSha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const prodTicket=x=>Number.isSafeInteger(x)&&x>=40;
const prodIso=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const prodExact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(i=>Object.hasOwn(x,i));
const prodRepo=x=>typeof x==='string'&&/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/.test(x);
const prodPath=x=>typeof x==='string'&&(x==='*'||/^[a-zA-Z0-9_.@ -]+(?:\/[a-zA-Z0-9_.@ -]+)*$/.test(x)&&x.split('/').every(p=>p!=='.'&&p!=='..'&&p.trim()===p&&p.length));
const prodBranch=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9/_.-]{0,127}$/.test(x)&&!x.includes('..')&&!x.includes('//')&&!x.endsWith('/')&&!x.endsWith('.lock')&&x!=='main'&&x!=='master';
const prodText=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=500&&!/[\r\n]/.test(x);
const prodOverlap=(a,b)=>a==='*'||b==='*'||a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
const prodConflict=(a,b)=>{
 if(a.repo!==b.repo)return false;
 if(a.mode==='registry'||b.mode==='registry')return a.mode===b.mode;
 if(a.mode==='release'||b.mode==='release')return true;
 return a.branch===b.branch||a.paths.some(p=>b.paths.some(q=>prodOverlap(p,q)));
};
export function validateProductionLedger(l){
 if(!prodExact(l,['schema','revision','claims'])||l.schema!==1||!Number.isSafeInteger(l.revision)||l.revision<0||!Array.isArray(l.claims)||l.claims.length>200)throw Error('INVALID_LEDGER');
 for(const c of l.claims){
  if(!prodExact(c,['id','ticket','owner','lane','repo','mode','paths','branch','baseSha','createdAt','expiresAt','purpose'])||!prodId(c.id)||!prodTicket(c.ticket)||!prodId(c.owner)||!PRODUCTION_LANES.includes(c.lane)||!prodRepo(c.repo)||!['work','release','registry'].includes(c.mode)||!Array.isArray(c.paths)||c.paths.length===0||c.paths.length>100||!c.paths.every(prodPath)||new Set(c.paths).size!==c.paths.length||c.paths.includes('*')&&c.paths.length!==1||!prodBranch(c.branch)||!prodSha(c.baseSha)||!prodIso(c.createdAt)||!prodIso(c.expiresAt)||!prodText(c.purpose)||Date.parse(c.expiresAt)<=Date.parse(c.createdAt)||Date.parse(c.expiresAt)-Date.parse(c.createdAt)>8*3600000)throw Error('INVALID_CLAIM');
  if(c.mode!=='work'&&JSON.stringify(c.paths)!=='["*"]')throw Error('EXCLUSIVE_SCOPE_REQUIRED');
 }
 if(new Set(l.claims.map(c=>c.id)).size!==l.claims.length)throw Error('DUPLICATE_CLAIM');
 for(let i=0;i<l.claims.length;i++)for(let j=i+1;j<l.claims.length;j++)if(prodConflict(l.claims[i],l.claims[j]))throw Error('CONFLICTING_LEDGER');
 return l;
}
async function decodeProductionContent(raw){
 if(!raw||raw.type!=='file'||raw.path!=='production/claims.json'||!prodSha(raw.sha)||raw.encoding!=='base64'||typeof raw.content!=='string'||raw.content.length>1500000||!Number.isSafeInteger(raw.size)||raw.size<0)throw Error('INVALID_CONTENT');
 const binary=atob(raw.content.replace(/\s/g,''));
 if(binary.length!==raw.size)throw Error('INVALID_SIZE');
 // UTF-8 strictly decoded, including accented purpose strings.
 const payload=Uint8Array.from(binary,x=>x.charCodeAt(0));
 const prefix=new TextEncoder().encode('blob '+payload.length+'\0');
 const bytes=new Uint8Array(prefix.length+payload.length);
 bytes.set(prefix);bytes.set(payload,prefix.length);
 const verified=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-1',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(verified!==raw.sha)throw Error('INVALID_BLOB_HASH');
 const decoded=new TextDecoder('utf-8',{fatal:true}).decode(payload);
 return {ledger:validateProductionLedger(JSON.parse(decoded)),sha:raw.sha};
}
export async function readProductionLedger({fetcher,now=()=>new Date(),signal}={}){
 if(typeof fetcher!=='function')throw Error('INVALID_READER_CONFIG');
 const observedAt=now().toISOString();
 try{
  const response=await fetcher(PRODUCTION_LEDGER_URL,{method:'GET',headers:{Accept:'application/vnd.github+json'},credentials:'omit',cache:'no-store',redirect:'error',signal});
  if(!response?.ok)return {source:'github-prod-ledger',observedAt,error:response?.status===403||response?.status===429?'rate_limited':'http_error',ledger:null,sha:null};
  try{return {source:'github-prod-ledger',observedAt,error:null,...await decodeProductionContent(await response.json())}}
  catch{return {source:'github-prod-ledger',observedAt,error:'invalid_response',ledger:null,sha:null}}
 }catch(e){return {source:'github-prod-ledger',observedAt,error:e?.name==='AbortError'?'aborted':'unavailable',ledger:null,sha:null}}
}
export function productionProjection(snapshot,{now=new Date(),maxAgeMs=300000}={}){
 const unavailable={health:'unavailable',observedAt:snapshot?.observedAt??null,error:snapshot?.error??null,revision:null,sha:null,claims:[],counts:null,lanes:[]};
 if(!snapshot||snapshot.source!=='github-prod-ledger'||snapshot.error||!prodIso(snapshot.observedAt)||!prodSha(snapshot.sha)||!Number.isFinite(now.getTime()))return unavailable;
 let l;try{l=validateProductionLedger(snapshot.ledger)}catch{return {...unavailable,error:'invalid_response'}}
 const age=now.getTime()-Date.parse(snapshot.observedAt);
 if(age<0||age>maxAgeMs)return {...unavailable,health:'stale'};
 // Future-created claims reveal a clock skew or invalid source; do not infer a lock status.
 if(l.claims.some(c=>Date.parse(c.createdAt)>now.getTime()+60000))return {...unavailable,error:'invalid_response'};
 const claims=l.claims.map(c=>({...c,status:Date.parse(c.expiresAt)<=now.getTime()?'stale':'active'})).sort((a,b)=>a.repo.localeCompare(b.repo)||a.id.localeCompare(b.id));
 const counter=rows=>({active:rows.filter(c=>c.status==='active').length,stale:rows.filter(c=>c.status==='stale').length,total:rows.length});
 return {health:'fresh',observedAt:snapshot.observedAt,error:null,revision:l.revision,sha:snapshot.sha,claims,counts:counter(claims),lanes:PRODUCTION_LANES.map(lane=>({lane,...counter(claims.filter(c=>c.lane===lane))}))};
}
export function productionSignature(snapshot,now=new Date()){
 const p=productionProjection(snapshot,{now});
 return p.health+':'+p.revision+':'+p.claims.map(c=>c.id+'='+c.status).join(',');
}
