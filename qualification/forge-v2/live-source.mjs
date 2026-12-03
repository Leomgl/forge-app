/** FORGE 2 read-only candidate. No auth, mutations, runtime integration or persistence. */
import {normalizeIssue,projectAll,ticketState} from './engine.mjs';
export const ISSUE_ENDPOINT='https://api.github.com/repos/Leomgl/forge-app/issues';
const PER_PAGE=100;
const safeDate=value=>typeof value==='string' && Number.isFinite(Date.parse(value));
const isRawIssue=x=>x&&Number.isSafeInteger(x.number)&&x.number>0&&typeof x.title==='string'&&(x.state==='open'||x.state==='closed');
function asTicket(raw){
 const t=normalizeIssue(raw);
 if(!t)return null;
 // Legacy FORGE titles use [PROJECT]; no change to the original body or state.
 if(t.project==='GENERAL'&&!String(raw.body||'').includes('FORGE_META:')){
  const m=raw.title.match(/^\[([A-ZÉÈÀ]+)\]/u);
  t.project=m?.[1]||'AUTRE';
 }
 return {...t,priority:priority(raw),standby:raw.state==='open'&&/^\[STAND-BY\]/i.test(raw.title),url:'https://github.com/Leomgl/forge-app/issues/'+t.number};
}
function priority(raw){
 const marker=[...String(raw.body||'').matchAll(/<!-- FORGE_META:\s*(\{[^\n]+\})\s*-->/g)];
 if(marker.length===1){try{const p=JSON.parse(marker[0][1])?.priority;if(['critique','haute','normale','basse'].includes(p))return p;}catch{}}
 return 'normale';
}
export async function readPublicIssues({fetcher,now=()=>new Date(),maxPages=10,signal}={}){
 if(typeof fetcher!=='function'||!Number.isInteger(maxPages)||maxPages<1||maxPages>20)throw Error('INVALID_READER_CONFIG');
 const raw=new Map();let pages=0,complete=false,error=null;
 const observedAt=now().toISOString();
 try{
  for(let page=1;page<=maxPages;page++){
   const url=ISSUE_ENDPOINT+'?state=all&sort=created&direction=asc&per_page='+PER_PAGE+'&page='+page;
   const response=await fetcher(url,{method:'GET',headers:{Accept:'application/vnd.github+json'},credentials:'omit',cache:'no-store',redirect:'error',signal});
   if(!response?.ok){error=response?.status===403||response?.status===429?'rate_limited':'http_error';break}
   const part=await response.json();pages++;
   if(!Array.isArray(part)||part.length>PER_PAGE||part.some(x=>!isRawIssue(x))){error='invalid_response';break}
   for(const issue of part){
    if(raw.has(issue.number)){error='pagination_overlap';break}
    raw.set(issue.number,issue);
   }
   if(error)break;
   // A missing Link header does not prove a full page is the last; request next page.
   const link=response.headers?.get?.('link')||'';
   const hasNext=/<[^>]+>\s*;\s*rel="next"/.test(link);
   if(part.length<PER_PAGE&&!hasNext){complete=true;break}
   if(part.length===0&&hasNext){error='invalid_pagination';break}
  }
 }catch(err){error=err?.name==='AbortError'?'aborted':'unavailable'}
 if(!complete&&!error)error='page_limit';
 return makeSnapshot([...raw.values()],{observedAt,complete,error,pages});
}
export function makeSnapshot(raw,{observedAt,complete=false,error=null,pages=0}={}){
 if(!Array.isArray(raw)||!safeDate(observedAt)||raw.some(x=>!isRawIssue(x)))throw Error('INVALID_SNAPSHOT');
 if(new Set(raw.map(x=>x.number)).size!==raw.length)throw Error('DUPLICATE_RAW_ISSUE');
 const tickets=raw.filter(t=>!t.pull_request&&t.number>=40).map(asTicket).filter(Boolean);
 return {source:'github-public',observedAt,complete:complete===true&&!error,error,pages,tickets,excluded:raw.length-tickets.length};
}
export function snapshotHealth(snapshot,{now=new Date(),maxAgeMs=300000}={}){
 if(!snapshot||snapshot.source!=='github-public'||!safeDate(snapshot.observedAt))return 'unavailable';
 if(!snapshot.complete)return 'partial';
 const age=now.getTime()-Date.parse(snapshot.observedAt);
 if(age<0||age>maxAgeMs)return 'stale';
 return 'fresh';
}
export function readOnlyProjection(snapshot,roadmaps,options={}){
 const health=snapshotHealth(snapshot,options);
 const tickets=Array.isArray(snapshot?.tickets)?snapshot.tickets:[];
 // Counts only authoritative on a fresh and exhaustive snapshot; no fixture fallback.
 const counts=health==='fresh'?{
  total:tickets.length,doing:tickets.filter(t=>!t.standby&&ticketState(t)==='doing').length,
  todo:tickets.filter(t=>!t.standby&&ticketState(t)==='todo').length,
  standby:tickets.filter(t=>t.standby).length,done:tickets.filter(t=>ticketState(t)==='done').length,
  cancelled:tickets.filter(t=>ticketState(t)==='cancelled').length
 }:null;
 const projected=projectAll(roadmaps,tickets);
 const catalogReady=options.catalogReady!==false&&health==='fresh';
 return {source:'github-public',health,observedAt:snapshot?.observedAt??null,counts,tickets,catalogReady,
  roadmaps:projected.map(r=>catalogReady?r:{...r,progress:null,donePhases:null,uniqueDone:null,status:'unknown',phases:r.phases.map(p=>({...p,status:'unknown',completed:null,completeTickets:null,passed:null}))})};
}
