/** Pure cooperative reservation engine; persistence uses the GitHub Contents API CAS. */
const id = x => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const sha = x => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x);
const positive = x => Number.isSafeInteger(x) && x >= 40;
const iso = x => typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(x) && Number.isFinite(Date.parse(x));
const exact = (x,k) => x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).length===k.length && k.every(i=>Object.hasOwn(x,i));
const repo = x => typeof x==='string' && /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/.test(x);
const path = x => typeof x==='string' && (x==='*' || /^[a-zA-Z0-9_.@ -]+(?:\/[a-zA-Z0-9_.@ -]+)*$/.test(x) && x.split('/').every(p=>p!=='.'&&p!=='..'&&p.trim()===p&&p.length));
const branch = x => typeof x==='string' && /^[a-zA-Z0-9][a-zA-Z0-9/_.-]{0,127}$/.test(x) && !x.includes('..') && !x.includes('//') && !x.endsWith('/') && !x.endsWith('.lock') && x!=='main' && x!=='master';
const text = (x,n=500) => typeof x==='string' && x.trim()===x && x.length>0 && x.length<=n && !/[\r\n]/.test(x);
const MAX_HOURS=8;
const fail = msg => {throw Error(msg)};
function validateClaim(c) {
 if(!exact(c,['id','ticket','owner','lane','repo','mode','paths','branch','baseSha','createdAt','expiresAt','purpose']) || !id(c.id)||!positive(c.ticket)||!id(c.owner)||!['BUILD','PATCH','CORE','QA'].includes(c.lane)||!repo(c.repo)||!['work','release','registry'].includes(c.mode)||!Array.isArray(c.paths)||c.paths.length===0||c.paths.length>100||!c.paths.every(path)||new Set(c.paths).size!==c.paths.length||c.paths.includes('*')&&c.paths.length!==1||!branch(c.branch)||!sha(c.baseSha)||!iso(c.createdAt)||!iso(c.expiresAt)||!text(c.purpose)||Date.parse(c.expiresAt)<=Date.parse(c.createdAt)||Date.parse(c.expiresAt)-Date.parse(c.createdAt)>MAX_HOURS*3600000)fail('INVALID_CLAIM');
 if(c.mode!=='work'&&JSON.stringify(c.paths)!=='["*"]')fail('EXCLUSIVE_SCOPE_REQUIRED');
 return c;
}
const overlap=(a,b)=>a==='*'||b==='*'||a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
export function conflicts(a,b){
 if(a.repo!==b.repo)return false;
 if(a.mode==='registry'||b.mode==='registry')return a.mode===b.mode;
 if(a.mode==='release'||b.mode==='release')return true;
 return a.branch===b.branch||a.paths.some(p=>b.paths.some(q=>overlap(p,q)));
}
export function validateLedger(l){
 if(!exact(l,['schema','revision','claims'])||l.schema!==1||!Number.isSafeInteger(l.revision)||l.revision<0||!Array.isArray(l.claims)||l.claims.length>200)fail('INVALID_LEDGER');
 l.claims.forEach(validateClaim);
 if(new Set(l.claims.map(c=>c.id)).size!==l.claims.length)fail('DUPLICATE_CLAIM');
 for(let i=0;i<l.claims.length;i++)for(let j=i+1;j<l.claims.length;j++)if(conflicts(l.claims[i],l.claims[j]))fail('CONFLICTING_LEDGER');
 return l;
}
export function claimStatus(c,now){if(!iso(now))fail('INVALID_TIME');return Date.parse(c.expiresAt)<=Date.parse(now)?'stale':'active'}
/** Expired claims still block: a deployment might have occurred after the last recorded update. */
export function apply(l,action,now){
 validateLedger(l);if(!iso(now)||!action||typeof action!=='object')fail('INVALID_ACTION');
 let claims=structuredClone(l.claims);
 if(action.type==='claim'){
  const c=validateClaim(action.claim);
  if(c.createdAt!==now||claimStatus(c,now)!=='active')fail('INVALID_CLAIM_TIME');
  if(claims.some(x=>x.id===c.id))fail('DUPLICATE_CLAIM');
  const blocked=claims.filter(x=>conflicts(x,c));
  if(blocked.length)fail('BLOCKED: '+blocked.map(x=>x.id+' ('+claimStatus(x,now)+')').join(', '));
  claims.push(c);
 }else if(['release','renew','reconcile'].includes(action.type)){
  const i=claims.findIndex(c=>c.id===action.id);if(i<0)fail('MISSING_CLAIM');
  const c=claims[i];
  if(action.type==='reconcile'){
   if(claimStatus(c,now)!=='stale'||!text(action.evidence,1000)||!id(action.operator))fail('STALE_RECONCILIATION_REQUIRED');
   claims.splice(i,1);
  }else{
   if(action.owner!==c.owner||action.ticket!==c.ticket)fail('WRONG_OWNER');
   if(claimStatus(c,now)==='stale')fail('STALE_RECONCILIATION_REQUIRED');
   if(action.type==='release'){
    if(!text(action.evidence,1000))fail('MISSING_HANDOFF');
    claims.splice(i,1);
   }else{
    if(!iso(action.expiresAt)||Date.parse(action.expiresAt)<=Date.parse(c.expiresAt)||Date.parse(action.expiresAt)-Date.parse(now)>MAX_HOURS*3600000)fail('INVALID_RENEWAL');
    claims[i]=validateClaim({...c,createdAt:now,expiresAt:action.expiresAt});
   }
  }
 }else fail('INVALID_ACTION');
 return validateLedger({schema:1,revision:l.revision+1,claims});
}
export function summarize(l,now){
 validateLedger(l);return l.claims.map(c=>({...c,status:claimStatus(c,now)})).sort((a,b)=>a.repo.localeCompare(b.repo)||a.id.localeCompare(b.id));
}
