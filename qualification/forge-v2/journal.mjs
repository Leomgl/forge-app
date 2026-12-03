/** FORGE journal candidate. Canonical append-only comments authored via authenticated GitHub tooling.
 * The PWA is strictly read-only. No Markdown rendering, credentials, or remote mutation. */
import {projectRegistry,REGISTRY_TICKET} from './registry.mjs';
export const JOURNAL_OWNER_ID=242448324;
export const JOURNAL_ENDPOINT='https://api.github.com/repos/Leomgl/forge-app/issues';
const MARKER='FORGE_CHECKPOINT_V1';
const ID=/^[a-z0-9][a-z0-9-]{2,79}$/;
const TIME=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/;
const FIELDS=['id','at','ticket','kind','summary','tests','decision','risks','reference','next','phases','supersedes'];
const KINDS=new Set(['progress','validation','blocked','release','correction']);
const TEXT_FIELDS=['summary','tests','decision','risks','reference','next'];
const timeOK=x=>typeof x==='string'&&TIME.test(x)&&Number.isFinite(Date.parse(x));
const issueOK=x=>Number.isSafeInteger(x)&&x>=40;
const cleanText=x=>typeof x==='string'&&x.trim().length>0&&x.trim()===x&&x.length<=2000;
function exactKeys(v,keys){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));}
export function validateCheckpoint(raw){
 if(!exactKeys(raw,FIELDS)||typeof raw.id!=='string'||!ID.test(raw.id)||!timeOK(raw.at)||!issueOK(raw.ticket)||!KINDS.has(raw.kind)||TEXT_FIELDS.some(k=>!cleanText(raw[k])))throw Error('INVALID_CHECKPOINT');
 if(!Array.isArray(raw.phases)||raw.phases.length>12||raw.phases.some(p=>!exactKeys(p,['roadmap','phase'])||typeof p.roadmap!=='string'||!ID.test(p.roadmap)||typeof p.phase!=='string'||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(p.phase)))throw Error('INVALID_PHASES');
 if(new Set(raw.phases.map(p=>p.roadmap+':'+p.phase)).size!==raw.phases.length)throw Error('DUPLICATE_PHASE');
 if(raw.kind==='correction'?(typeof raw.supersedes!=='string'||!ID.test(raw.supersedes)||raw.supersedes===raw.id):raw.supersedes!==null)throw Error('INVALID_CORRECTION');
 // Preserve deterministic key ordering for deduplication.
 return Object.fromEntries(FIELDS.map(k=>[k,k==='phases'?raw.phases.map(p=>({roadmap:p.roadmap,phase:p.phase})):raw[k]]));
}
export function checkpointMarker(raw){
 const value=validateCheckpoint(raw);
 const safe=JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/--/g,'\\u002d\\u002d');
 return '<!-- '+MARKER+': '+safe+' -->';
}
export function parseCheckpoint(body){
 if(typeof body!=='string'||body.length>64000)return null;
 // Reject ambiguous markers rather than select one arbitrarily.
 const matches=[...body.matchAll(/^<!-- FORGE_CHECKPOINT_V1: (\{[^\r\n]*\}) -->\s*$/gm)];
 const markerCount=body.split('<!-- '+MARKER+':').length-1;
 if(markerCount===0)return null;
 if(markerCount!==1||matches.length!==1)throw Error('INVALID_MARKER');
 return validateCheckpoint(JSON.parse(matches[0][1]));
}
const issueNum=url=>{
 const m=typeof url==='string'&&url.match(/^https:\/\/api\.github\.com\/repos\/Leomgl\/forge-app\/issues\/(\d+)$/i);
 const n=m?Number(m[1]):NaN;return issueOK(n)?n:null;
};
const commentLink=(ticket,id)=>'https://github.com/Leomgl/forge-app/issues/'+ticket+'#issuecomment-'+id;
export function projectJournal(comments,knownTickets,{ticket=null}={}){
 const known=new Set(knownTickets.map(t=>t.number));const entries=new Map(),legacy=[],conflicts=new Set(),rejected=[];
 for(const raw of comments){
  const n=issueNum(raw.issue_url);
  // Public comments can be authored by anyone. Only the known authenticated account is allowed.
  if(!n||!known.has(n)||(ticket!==null&&ticket!==n)||raw.user?.id!==JOURNAL_OWNER_ID)continue;
  const url=commentLink(n,raw.id);
  try{
   const cp=parseCheckpoint(raw.body);
   if(cp){
    // Structured record must belong to the actual issue; date/time provenance from GitHub.
    if(cp.ticket!==n||!timeOK(raw.created_at)||!timeOK(raw.updated_at)||Date.parse(raw.created_at)!==Date.parse(raw.updated_at)||Math.abs(Date.parse(cp.at)-Date.parse(raw.created_at))>86400000)throw Error('SOURCE_MISMATCH_OR_EDIT');
    const old=entries.get(cp.id);
    if(old){
     if(JSON.stringify(old.data)!==JSON.stringify(cp)){conflicts.add(cp.id);}
     else if(raw.id<old.commentId){entries.set(cp.id,{data:cp,url,commentId:raw.id,createdAt:raw.created_at});}
    }else entries.set(cp.id,{data:cp,url,commentId:raw.id,createdAt:raw.created_at});
   }else{
    // Legacy text never becomes a structured decision or gate.
    const head=String(raw.body||'').match(/^##\s+Checkpoint\s+\d+[^\r\n]{0,220}/i)?.[0];
    if(head&&timeOK(raw.created_at))legacy.push({title:head.replace(/^##\s+/,''),ticket:n,url,commentId:raw.id,createdAt:raw.created_at});
   }
  }catch{rejected.push({ticket:n,url,commentId:raw.id});}
 }
 const valid=[...entries.values()].filter(e=>!conflicts.has(e.data.id));
 // Corrections remain in chronological history; no destructive overwrite.
 const resolved=new Set(valid.filter(e=>e.data.kind==='correction'&&valid.some(old=>old.data.id===e.data.supersedes&&old.data.ticket===e.data.ticket&&Date.parse(old.createdAt)<=Date.parse(e.createdAt))).map(e=>e.data.supersedes));
 return {entries:valid.map(e=>({...e,superseded:resolved.has(e.data.id)})).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)||b.commentId-a.commentId),legacy:legacy.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)||b.commentId-a.commentId),conflicts:[...conflicts],rejected};
}
export async function readJournal({fetcher,knownTickets,ticket=null,maxPages=ticket===null?3:10,now=()=>new Date(),signal}={}){
 if(typeof fetcher!=='function'||!Array.isArray(knownTickets)||!Number.isInteger(maxPages)||maxPages<1||maxPages>20||(ticket!==null&&(!issueOK(ticket)||!knownTickets.some(t=>t.number===ticket))))throw Error('INVALID_JOURNAL_CONFIG');
 const observedAt=now().toISOString();const seen=new Set(),comments=[];let pages=0,complete=false,error=null;
 const endpoint=ticket===null?JOURNAL_ENDPOINT+'/comments':JOURNAL_ENDPOINT+'/'+ticket+'/comments';
 try{
  for(let page=1;page<=maxPages;page++){
   const url=endpoint+'?'+(ticket===null?'sort=created&direction=desc&':'')+'per_page=100&page='+page;
   const res=await fetcher(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/vnd.github+json'},signal});
   if(!res?.ok){error=res?.status===403||res?.status===429?'rate_limited':'http_error';break}
   const part=await res.json();pages++;
   if(!Array.isArray(part)||part.length>100||part.some(c=>!c||!Number.isSafeInteger(c.id)||c.id<=0||typeof c.body!=='string'||typeof c.issue_url!=='string')){error='invalid_response';break}
   for(const c of part){if(seen.has(c.id)){error='pagination_overlap';break}seen.add(c.id);comments.push(c)}
   if(error)break;
   const next=/<[^>]+>\s*;\s*rel="next"/.test(res.headers?.get?.('link')||'');
   if(part.length<100&&!next){complete=true;break}
   if(part.length===0&&next){error='invalid_pagination';break}
  }
 }catch(err){error=err?.name==='AbortError'?'aborted':'unavailable'}
 // Only a bounded global window may be rendered with an explicit label. Per-ticket pagination must be exhaustive.
 if(!complete&&!error&&ticket!==null)error='page_limit';
 return {source:'github-comments',observedAt,ticket,pages,complete,error,scanned:comments.length,registry:!error&&complete&&ticket===REGISTRY_TICKET?projectRegistry(comments,knownTickets):null,...(!error?projectJournal(comments,knownTickets,{ticket}):{entries:[],legacy:[],conflicts:[],rejected:[]})};
}
export function journalHealth(snapshot,{now=new Date(),maxAgeMs=300000}={}){
 if(!snapshot||snapshot.source!=='github-comments'||!timeOK(snapshot.observedAt))return 'unavailable';
 if(snapshot.error)return 'error';
 const age=now.getTime()-Date.parse(snapshot.observedAt);
 if(age<0||age>maxAgeMs)return 'stale';
 return snapshot.complete?'fresh':'window';
}
