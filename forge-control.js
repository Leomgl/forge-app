(function(){
"use strict";
/** FORGE 2 candidate — deterministic, read-only roadmap projection. */
function ticketState(ticket) {
  if (!ticket || !Number.isSafeInteger(ticket.number) || ticket.pull_request) return 'unknown';
  if (ticket.state === 'closed') {
    // Older GitHub Issues may have no state_reason; do not infer missing data from a missing issue.
    return ['not_planned','duplicate'].includes(ticket.state_reason) ? 'cancelled' : 'done';
  }
  if (ticket.state !== 'open') return 'unknown';
  if (ticket.workflow === 'doing') return 'doing';
  return 'todo';
}
function normalizeIssue(issue) {
  if(!issue || !Number.isSafeInteger(issue.number) || issue.number < 40 || issue.pull_request) return null;
  let metadata = {};
  const markers = [...String(issue.body || '').matchAll(/<!-- FORGE_META:\s*(\{[^\n]+\})\s*-->/g)];
  if (markers.length === 1) {
    try {
      const parsed = JSON.parse(markers[0][1]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) metadata = parsed;
    } catch {}
  }
  return {number:issue.number,title:String(issue.title || ''),state:issue.state,state_reason:issue.state_reason,
    workflow:metadata.workflow,project:typeof metadata.project === 'string' ? metadata.project : 'GENERAL',
    updated_at:issue.updated_at};
}
function projectRoadmap(roadmap, tickets) {
  const phaseById = new Map(roadmap.phases.map(p => [p.id,p]));
  if (phaseById.size !== roadmap.phases.length) throw Error('DUPLICATE_PHASE');
  const issueById = new Map();
  for (const ticket of tickets) {
    if (issueById.has(ticket.number)) throw Error('DUPLICATE_TICKET');
    issueById.set(ticket.number,ticket);
  }
  const projections = new Map();
  const stack = new Set();
  function evaluate(id) {
    if (projections.has(id)) return projections.get(id);
    if (stack.has(id)) throw Error('DEPENDENCY_CYCLE');
    const p = phaseById.get(id);
    if (!p) throw Error('UNKNOWN_DEPENDENCY');
    stack.add(id);
    const dependencies = (p.dependsOn || []).map(evaluate);
    const blockedBy = dependencies.filter(dep => dep.status !== 'done').map(dep => dep.id);
    const refs = [...new Set(p.tickets || [])];
    if(refs.some(n => !Number.isSafeInteger(n) || n < 40)) throw Error('INVALID_TICKET_REF');
    const issueStates = refs.map(number => ({number,state:ticketState(issueById.get(number))}));
    const gates = p.gates || [];
    if(new Set(gates.map(g=>g.id)).size!==gates.length)throw Error('DUPLICATE_GATE');
    const passed = gates.filter(g=>g.status==='passed' && typeof g.evidence==='string' && g.evidence.trim().length>0).length;
    const completeTickets = issueStates.filter(t=>t.state==='done').length;
    const missing = issueStates.filter(t=>t.state==='unknown').length;
    const cancelled = issueStates.filter(t=>t.state==='cancelled').length;
    const total = refs.length+gates.length;
    const completed = completeTickets+passed;
    const hasWork = issueStates.some(t=>t.state==='doing'||t.state==='done') || passed>0;
    let status = 'todo';
    if (blockedBy.length || cancelled || gates.some(g=>g.status==='failed')) status='blocked';
    else if(missing || !total) status='unknown';
    else if(completed===total) status='done';
    else if(completeTickets===refs.length && gates.length>passed) status='review';
    else if(hasWork) status='doing';
    const result={...p,tickets:refs,issueStates,blockedBy,completed,total,completeTickets,passed,missing,cancelled,status};
    stack.delete(id);projections.set(id,result);return result;
  }
  const phases = roadmap.phases.map(p=>evaluate(p.id));
  const uniqueTickets=[...new Set(phases.flatMap(p=>p.tickets))];
  const uniqueDone=uniqueTickets.filter(n=>ticketState(issueById.get(n))==='done').length;
  const donePhases=phases.filter(p=>p.status==='done').length;
  const status=!phases.length?'unknown':donePhases===phases.length?'done':phases.some(p=>p.status==='doing' || p.status==='review')?'doing':phases.some(p=>p.status==='blocked')?'blocked':phases.some(p=>p.status==='unknown')?'unknown':'todo';
  return {...roadmap,phases,uniqueTickets,uniqueDone,donePhases,status,progress:phases.length?Math.round(donePhases/phases.length*100):null};
}
function projectAll(roadmaps,tickets) {
  if(new Set(roadmaps.map(r=>r.id)).size!==roadmaps.length)throw Error('DUPLICATE_ROADMAP');
  return roadmaps.map(r=>projectRoadmap(r,tickets));
}
function checkpoint(data) {
  const clean = value => String(value??'').trim();
  const required = ['id','at','ticket','summary','tests','decision','risks','reference','next'];
  const keys=['id','at','summary','tests','decision','risks','reference','next'];
  if(required.some(k=>!clean(data?.[k])) || !Number.isSafeInteger(data.ticket) || data.ticket<40 ||
      !Number.isFinite(Date.parse(data.at))) throw Error('INVALID_CHECKPOINT');
  if (keys.some(k=>clean(data[k]).length>2000)) throw Error('CHECKPOINT_TOO_LONG');
  return Object.freeze({ticket:data.ticket,...Object.fromEntries(keys.map(k=>[k,clean(data[k])]))});
}
function appendCheckpoint(existing, raw) {
  const item=checkpoint(raw);
  if(existing.some(e=>e.id===item.id))throw Error('CHECKPOINT_DUPLICATE');
  return [...existing,item];
}

/** FORGE 2 read-only candidate. No auth, mutations, runtime integration or persistence. */

const ISSUE_ENDPOINT='https://api.github.com/repos/Leomgl/forge-app/issues';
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
async function readPublicIssues({fetcher,now=()=>new Date(),maxPages=10,signal}={}){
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
function makeSnapshot(raw,{observedAt,complete=false,error=null,pages=0}={}){
 if(!Array.isArray(raw)||!safeDate(observedAt)||raw.some(x=>!isRawIssue(x)))throw Error('INVALID_SNAPSHOT');
 if(new Set(raw.map(x=>x.number)).size!==raw.length)throw Error('DUPLICATE_RAW_ISSUE');
 const tickets=raw.filter(t=>!t.pull_request&&t.number>=40).map(asTicket).filter(Boolean);
 return {source:'github-public',observedAt,complete:complete===true&&!error,error,pages,tickets,excluded:raw.length-tickets.length};
}
function snapshotHealth(snapshot,{now=new Date(),maxAgeMs=300000}={}){
 if(!snapshot||snapshot.source!=='github-public'||!safeDate(snapshot.observedAt))return 'unavailable';
 if(!snapshot.complete)return 'partial';
 const age=now.getTime()-Date.parse(snapshot.observedAt);
 if(age<0||age>maxAgeMs)return 'stale';
 return 'fresh';
}
function readOnlyProjection(snapshot,roadmaps,options={}){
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

/** Candidate descriptors, manually curated, not generated by guessing markdown checkboxes. */
const liveRoadmapCatalog=[
 {id:'blocks-rollout',title:'Déploiement BLOCKS',description:'Chantier commun 7A/7B/7C ; périmètre iPhone uniquement.',priority:'Prioritaire',apps:['BLOCKS','LINK','LAB','CORTEX','CENTER','ALLURE','RITUELS','REPÈRE','VAULT','FLUX','TABLE','ARCHIVES'],references:[141,145,135],next:'Suivre la dernière intervention de #141 ; les raccordements restent distincts des implantations.',phases:[
  {id:'7a',tag:'7A',title:'Première implantation et recette physique',tickets:[],references:[141],gates:[{id:'owner-first-rollout',name:'9/9 apps initiales validées par Léo',status:'passed',evidence:'FORGE #141 · périmètre actif du 03/12/2026 : première implantation V0.33.0 / DA01, 9/9 apps recettées ; ne couvre pas tous les blocs.'}]},
  {id:'7b',tag:'7B',title:'Refonte autonome de LINK',tickets:[145],dependsOn:['7a'],gates:[{id:'owner-validation',name:'Validation propriétaire',status:'passed',evidence:'FORGE #145 · statut de référence confirmé le 03/12/2026, 7B uniquement.'}]},
  {id:'7c',tag:'7C',title:'Compléments et raccordements',tickets:[141,135],dependsOn:['7b'],gates:[{id:'parity',name:'Parité et couverture métier',status:'pending'},{id:'iphone',name:'Recettes physiques et autorisations de bascule',status:'pending'}]},
  {id:'fin',tag:'8',title:'Finitions app par app',tickets:[],references:[141],dependsOn:['7c'],gates:[{id:'review',name:'Passe générale finale',status:'pending'}]}
 ]},
 {id:'forge-v2',title:'FORGE 2.0',description:'Rénovation en candidat isolé.',priority:'En parallèle',apps:['FORGE','STUDIO','LAB'],references:[146],next:'Renseigner les checkpoints structurés et qualifier la continuité dans LAB.',phases:[
  {id:'audit',tag:'0–1',title:'Audit et architecture de base',tickets:[],references:[146],gates:[{id:'audit',name:'Audit et moteur initial candidat',status:'passed',evidence:'FORGE #146 · checkpoint 01, commit 2da643a.'}]},
  {id:'design',tag:'2',title:'Direction artistique et cockpit A',tickets:[],references:[146],gates:[{id:'studio',name:'Variante A confirmée par Léo',status:'passed',evidence:'STUDIO V1.1.6 · app-decisions.json, forge-cockpit-r1 · a0c3ee724bf59fff1932c2833e4acc96239b99a2.'}]},
  {id:'reader',tag:'3',title:'Lecture seule et moteur de roadmaps',tickets:[],references:[146],dependsOn:['audit','design'],gates:[{id:'read',name:'Raccordement candidat et validation propriétaire',status:'passed',evidence:'FORGE #146 · checkpoint 04 : 29 tests candidats, STUDIO V1.1.7 ; Léo confirme « c’est PARFAIT » le 03/12/2026. Validation du candidat, pas autorisation de production ni détail de tous les sous-cas Safari.'}]},
  {id:'continuity',tag:'4–5',title:'Journal, décisions et fiches apps',tickets:[],references:[146],dependsOn:['reader'],gates:[{id:'append',name:'Journal structuré, conflits et persistance de la roadmap qualifiés',status:'pending'}]},
  {id:'release',tag:'6–7',title:'Recette iPhone et bascule',tickets:[146],dependsOn:['continuity'],gates:[{id:'lab',name:'Qualification LAB',status:'pending'},{id:'iphone',name:'Recette physique et bascule autorisée',status:'pending'}]}
 ]}
];
/** Notes are human-curated provenance, and only eligible if their referenced issues exist.
 * A missing reference cannot be made green solely by the static descriptor.
 */
function catalogForSnapshot(snapshot,catalog=liveRoadmapCatalog){
 const known=new Set((snapshot?.tickets||[]).map(t=>t.number));
 return catalog.map(r=>({...r,phases:r.phases.map(p=>{
  const refs=p.references||[];
  const valid=refs.every(n=>known.has(n));
  return {...p,gates:(p.gates||[]).map(g=>valid?{...g}:{...g,status:'pending',evidence:undefined})};
 })}));
}

/** Versioned, append-only registry in master issue #146. No mutations from the PWA. */

const REGISTRY_TICKET=146;
const REGISTRY_OWNER=242448324;
const R_MARK='FORGE_ROADMAP_V1',D_MARK='FORGE_RELEASE_V1';
const rId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const rText=(x,max=2000)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max;
// Narrative evidence is not an identifier: accept non-blank bounded text including incidental spaces. Preserve bytes for provenance and duplicate detection.
const rNarrative=x=>typeof x==='string'&&x.length<=16000&&x.trim().length>0;
const rTime=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const rIssue=x=>Number.isSafeInteger(x)&&x>=40;
const rKeys=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const rList=(a,f,max=100,min=0)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(f)&&new Set(a.map(x=>typeof x==='object'?x.id:x)).size===a.length;
// A pending gate may carry a progress note; only status=passed counts as evidence in the projection.
const rGate=g=>rKeys(g,['id','name','status','evidence'])&&rId(g.id)&&rText(g.name,200)&&['pending','passed','failed'].includes(g.status)&&(g.status==='pending'?(g.evidence===null||rNarrative(g.evidence)):rNarrative(g.evidence));
const rPhase=p=>rKeys(p,['id','tag','title','tickets','references','dependsOn','gates'])&&rId(p.id)&&rText(p.tag,20)&&rText(p.title,200)&&rList(p.tickets,rIssue,100)&&rList(p.references,rIssue,30)&&rList(p.dependsOn,rId,30)&&rList(p.gates,rGate,30)&&p.tickets.length+p.gates.length>0;
// Historic manifests include accumulated notes in next. The enclosing 64KB marker limit still applies.
const rRoadmap=r=>rKeys(r,['id','title','description','priority','apps','references','next','phases'])&&rId(r.id)&&rText(r.title,150)&&rText(r.description,1000)&&['Prioritaire','En parallèle','Stand-by','Archivée'].includes(r.priority)&&rList(r.apps,x=>rText(x,50),50,1)&&rList(r.references,rIssue,30,1)&&rNarrative(r.next)&&rList(r.phases,rPhase,40,1);
function stableRoadmap(r){return {id:r.id,title:r.title,description:r.description,priority:r.priority,apps:[...r.apps],references:[...r.references],next:r.next,phases:r.phases.map(p=>({id:p.id,tag:p.tag,title:p.title,tickets:[...p.tickets],references:[...p.references],dependsOn:[...p.dependsOn],gates:p.gates.map(g=>({id:g.id,name:g.name,status:g.status,evidence:g.evidence}))}))}}
function validateRegistry(x){
 if(!rKeys(x,['id','at','revision','previous','roadmaps'])||!rId(x.id)||!rTime(x.at)||!Number.isSafeInteger(x.revision)||x.revision<1||(x.revision===1?x.previous!==null:!rId(x.previous)||x.previous===x.id)||!rList(x.roadmaps,rRoadmap,30,1))throw Error('INVALID_REGISTRY');
 const roadmaps=x.roadmaps.map(stableRoadmap);
 projectAll(roadmaps,[]); // reject cycles and unknown dependency IDs, duplicate references
 return {id:x.id,at:x.at,revision:x.revision,previous:x.previous,roadmaps};
}
function normalizeCatalog(catalog){
 return catalog.map(r=>({...r,phases:r.phases.map(p=>({...p,tickets:p.tickets||[],references:p.references||[],dependsOn:p.dependsOn||[],gates:(p.gates||[]).map(g=>({...g,evidence:g.evidence??null}))}))}));
}
const releaseFields=['id','at','app','environment','version','commit','ticket','tests','acceptance','deployment','notes'];
const rProof=(p,states)=>rKeys(p,['status','evidence'])&&states.includes(p.status)&&(p.status==='unknown'||p.status==='pending'?p.evidence===null||rNarrative(p.evidence):rNarrative(p.evidence));
function validateRelease(x){
 if(!rKeys(x,releaseFields)||!rId(x.id)||!rTime(x.at)||!rText(x.app,50)||!['candidate','production'].includes(x.environment)||!rText(x.version,80)||typeof x.commit!=='string'||!/^[a-f0-9]{40}$/.test(x.commit)||!rIssue(x.ticket)||!rProof(x.tests,['passed','failed','pending','unknown'])||!rProof(x.acceptance,['passed','failed','pending','unknown'])||!rKeys(x.deployment,['status','observedAt','evidence'])||!rNarrative(x.notes))throw Error('INVALID_RELEASE');
 const d=x.deployment,allowed=x.environment==='production'?['observed','unknown']:['preview','not_deployed','unknown'];
 if(!allowed.includes(d.status)||(['observed','preview'].includes(d.status)?!rTime(d.observedAt)||Date.parse(d.observedAt)>Date.parse(x.at)||!rNarrative(d.evidence):d.observedAt!==null||!(d.evidence===null||rNarrative(d.evidence))))throw Error('INVALID_DEPLOYMENT_PROOF');
 return {id:x.id,at:x.at,app:x.app,environment:x.environment,version:x.version,commit:x.commit,ticket:x.ticket,tests:{status:x.tests.status,evidence:x.tests.evidence},acceptance:{status:x.acceptance.status,evidence:x.acceptance.evidence},deployment:{status:d.status,observedAt:d.observedAt,evidence:d.evidence},notes:x.notes};
}
function registryMarker(type,x){
 const value=type==='roadmap'?validateRegistry(x):type==='release'?validateRelease(x):null;
 if(!value)throw Error('INVALID_MARKER_TYPE');
 return '<!-- '+(type==='roadmap'?R_MARK:D_MARK)+': '+JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/--/g,'\\u002d\\u002d')+' -->';
}
function parseRegistryMarker(body,marker,validate){
 if(typeof body!=='string')return null;
 const n=body.split('<!-- '+marker+':').length-1;
 if(!n)return null;
 if(n!==1||body.length>64000)throw Error('INVALID_MARKER');
 const re=new RegExp('^<!-- '+marker+': (\\{[^\\r\\n]*\\}) -->\\s*$','gm');
 const matches=[...body.matchAll(re)];
 if(matches.length!==1)throw Error('INVALID_MARKER');
 return validate(JSON.parse(matches[0][1]));
}
const registrySource=c=>c.user?.id===REGISTRY_OWNER&&typeof c.issue_url==='string'&&/^https:\/\/api\.github\.com\/repos\/Leomgl\/forge-app\/issues\/146$/i.test(c.issue_url);
const rRef=id=>'https://github.com/Leomgl/forge-app/issues/146#issuecomment-'+id;
function hasProvenance(c,at){
 return rTime(c.created_at)&&rTime(c.updated_at)&&Date.parse(c.created_at)===Date.parse(c.updated_at)&&Math.abs(Date.parse(at)-Date.parse(c.created_at))<=86400000;
}
function noRemovedIds(old,next){
 return old.roadmaps.every(r=>{const n=next.roadmaps.find(x=>x.id===r.id);return n&&r.phases.every(p=>n.phases.some(q=>q.id===p.id));});
}
function projectRegistry(comments,knownTickets){
 const known=new Set(knownTickets.map(t=>t.number));const records=new Map(),deliveries=new Map(),roadmapErrors=[],deliveryErrors=[];
 for(const c of comments){
  if(!registrySource(c))continue;
  const url=rRef(c.id);
  for(const [marker,validate,map,errors] of [[R_MARK,validateRegistry,records,roadmapErrors],[D_MARK,validateRelease,deliveries,deliveryErrors]]){
   try{
    const data=parseRegistryMarker(c.body,marker,validate);if(!data)continue;
    if(!hasProvenance(c,data.at))throw Error('EDITED_OR_BAD_DATE');
    const old=map.get(data.id);
    if(old&&JSON.stringify(old.data)!==JSON.stringify(data))throw Error('ID_CONFLICT');
    if(!old||c.id<old.commentId)map.set(data.id,{data,url,commentId:c.id,createdAt:c.created_at});
   }catch(e){errors.push({url,reason:e.message});}
  }
 }
 const ordered=[...records.values()].sort((a,b)=>a.data.revision-b.data.revision);
 for(let i=0;i<ordered.length;i++){
  const cur=ordered[i],old=ordered[i-1];
  if(cur.data.revision!==i+1||(old&&(cur.data.previous!==old.data.id||Date.parse(cur.createdAt)<Date.parse(old.createdAt)||!noRemovedIds(old.data,cur.data))))roadmapErrors.push({url:cur.url,reason:'REVISION_CHAIN_CONFLICT'});
 }
 const latest=ordered.at(-1);
 // Missing ticket refs are not allowed to promote any gate.
 if(latest&&latest.data.roadmaps.some(r=>[...r.references,...r.phases.flatMap(p=>[...p.references,...p.tickets])].some(n=>!known.has(n))))roadmapErrors.push({url:latest.url,reason:'MISSING_TICKET_REFERENCE'});
 for(const d of deliveries.values())if(!known.has(d.data.ticket))deliveryErrors.push({url:d.url,reason:'MISSING_TICKET_REFERENCE'});
 return {catalog:roadmapErrors.length?null:latest?.data??null,revisionSource:roadmapErrors.length?null:latest?.url??null,history:ordered.map(x=>({revision:x.data.revision,id:x.data.id,url:x.url,at:x.createdAt})),roadmapErrors,
  releases:deliveryErrors.length?[]:[...deliveries.values()].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)||b.commentId-a.commentId),deliveryErrors};
}

/** FORGE journal candidate. Canonical append-only comments authored via authenticated GitHub tooling.
 * The PWA is strictly read-only. No Markdown rendering, credentials, or remote mutation. */

const JOURNAL_OWNER_ID=242448324;
const JOURNAL_ENDPOINT='https://api.github.com/repos/Leomgl/forge-app/issues';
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
function validateCheckpoint(raw){
 if(!exactKeys(raw,FIELDS)||typeof raw.id!=='string'||!ID.test(raw.id)||!timeOK(raw.at)||!issueOK(raw.ticket)||!KINDS.has(raw.kind)||TEXT_FIELDS.some(k=>!cleanText(raw[k])))throw Error('INVALID_CHECKPOINT');
 if(!Array.isArray(raw.phases)||raw.phases.length>12||raw.phases.some(p=>!exactKeys(p,['roadmap','phase'])||typeof p.roadmap!=='string'||!ID.test(p.roadmap)||typeof p.phase!=='string'||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(p.phase)))throw Error('INVALID_PHASES');
 if(new Set(raw.phases.map(p=>p.roadmap+':'+p.phase)).size!==raw.phases.length)throw Error('DUPLICATE_PHASE');
 if(raw.kind==='correction'?(typeof raw.supersedes!=='string'||!ID.test(raw.supersedes)||raw.supersedes===raw.id):raw.supersedes!==null)throw Error('INVALID_CORRECTION');
 // Preserve deterministic key ordering for deduplication.
 return Object.fromEntries(FIELDS.map(k=>[k,k==='phases'?raw.phases.map(p=>({roadmap:p.roadmap,phase:p.phase})):raw[k]]));
}
function checkpointMarker(raw){
 const value=validateCheckpoint(raw);
 const safe=JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/--/g,'\\u002d\\u002d');
 return '<!-- '+MARKER+': '+safe+' -->';
}
function parseCheckpoint(body){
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
function projectJournal(comments,knownTickets,{ticket=null}={}){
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
async function readJournal({fetcher,knownTickets,ticket=null,maxPages=ticket===null?3:10,now=()=>new Date(),signal}={}){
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
function journalHealth(snapshot,{now=new Date(),maxAgeMs=300000}={}){
 if(!snapshot||snapshot.source!=='github-comments'||!timeOK(snapshot.observedAt))return 'unavailable';
 if(snapshot.error)return 'error';
 const age=now.getTime()-Date.parse(snapshot.observedAt);
 if(age<0||age>maxAgeMs)return 'stale';
 return snapshot.complete?'fresh':'window';
}

/** Read-only projection of the PROD cooperative ledger (schema 1).
 * Validation matches production/coordination.mjs at e511f7742baa40e95f4b956bddfb46fc84abd13e.
 * No reconciliation, acquire, renew, release, write, local cache or mutation.
 */
const PRODUCTION_LEDGER_URL='https://api.github.com/repos/Leomgl/forge-app/contents/production/claims.json?ref=production%2Fcoordination-v1';
const PRODUCTION_LEDGER_SOURCE='https://github.com/Leomgl/forge-app/blob/production/coordination-v1/production/claims.json';
const PRODUCTION_LANES=['BUILD','PATCH','CORE','QA'];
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
function validateProductionLedger(l){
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
async function readProductionLedger({fetcher,now=()=>new Date(),signal}={}){
 if(typeof fetcher!=='function')throw Error('INVALID_READER_CONFIG');
 const observedAt=now().toISOString();
 try{
  const response=await fetcher(PRODUCTION_LEDGER_URL,{method:'GET',headers:{Accept:'application/vnd.github+json'},credentials:'omit',cache:'no-store',redirect:'error',signal});
  if(!response?.ok)return {source:'github-prod-ledger',observedAt,error:response?.status===403||response?.status===429?'rate_limited':'http_error',ledger:null,sha:null};
  try{return {source:'github-prod-ledger',observedAt,error:null,...await decodeProductionContent(await response.json())}}
  catch{return {source:'github-prod-ledger',observedAt,error:'invalid_response',ledger:null,sha:null}}
 }catch(e){return {source:'github-prod-ledger',observedAt,error:e?.name==='AbortError'?'aborted':'unavailable',ledger:null,sha:null}}
}
function productionProjection(snapshot,{now=new Date(),maxAgeMs=300000}={}){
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
function productionSignature(snapshot,now=new Date()){
 const p=productionProjection(snapshot,{now});
 return p.health+':'+p.revision+':'+p.claims.map(c=>c.id+'='+c.status).join(',');
}







const $=id=>document.getElementById(['source','main','refresh'].includes(id)?'forge-control-'+id:id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={done:'Validé',doing:'En cours',review:'À qualifier',blocked:'Bloqué',todo:'À faire',unknown:'À vérifier',cancelled:'Annulé',standby:'Stand-by'};
const navUnused=[['cockpit','⌘','Cockpit'],['roadmaps','⎇','Roadmaps'],['tickets','▤','Tickets'],['apps','▦','Apps'],['settings','⚙','Réglages']];
const modules=[['roadmaps','⎇','Roadmaps','Phases, preuves et dépendances'],['production','◈','Production','Lots, réservations et livraisons'],['tickets','▤','Tickets','Rechercher et filtrer'],['apps','▦','Applications','Chantiers par application'],['journal','◷','Journal','Checkpoints et reprise'],['decisions','✓','Décisions','Validations consignées'],['deliveries','⇧','Livraisons','Releases et recettes']];
const roles={FORGE:'Pilotage',STUDIO:'Design',LAB:'Qualification',BLOCKS:'Modules',LINK:'Infrastructure',CORTEX:'Organisation',CENTER:'Cockpit personnel',ALLURE:'Vestiaire',RITUELS:'Soins','REPÈRE':'Inventaire',VAULT:'Gaming',FLUX:'Budget',TABLE:'Cuisine',ARCHIVES:'Documents',HOME:'Foyer'};
const state={generation:'core',view:'cockpit',roadmap:null,phase:null,ticket:null,app:null,filter:'all',search:'',snapshot:null,loading:false,health:null,journal:null,journalLoading:false,journalState:null,ticketJournals:new Map(),journalSeq:0,checkpoint:null,production:null,productionLoading:false,productionState:null};
const badge=(s,label=labels[s])=>'<span class="badge '+esc(s)+'"><i></i>'+esc(label)+'</span>';
const button=(action,body,cls='action',extra='')=>'<button type="button" class="'+cls+'" data-action="'+esc(action)+'" '+extra+'>'+body+'</button>';
const linkIssue=(n,label='Ouvrir sur GitHub')=>Number.isSafeInteger(n)&&n>=40?'<a class="action issue-link" href="https://github.com/Leomgl/forge-app/issues/'+n+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
const h=(k,t,d='')=>'<section class="intro"><div class="eyebrow">'+esc(k)+'</div><h1>'+esc(t)+'</h1>'+(d?'<p>'+esc(d)+'</p>':'')+'</section>';
const section=(t,body)=>'<section class="section"><div class="section-title"><h2>'+esc(t)+'</h2></div>'+body+'</section>';
const back=(a,t)=>button(a,'‹ '+esc(t),'back');
const value=n=>n==null?'—':esc(n);
const fmt=at=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(new Date(at));
const registrySnapshot=()=>state.ticketJournals.get(REGISTRY_TICKET)?.snapshot;
const registryData=()=>journalHealth(registrySnapshot())==='fresh'?registrySnapshot()?.registry:null;
const fullProjection=()=>{const r=registryData();return readOnlyProjection(state.snapshot,catalogForSnapshot(state.snapshot,r?.catalog?.roadmaps),{catalogReady:!!r?.catalog});};
const projection=()=>workspaceProjection(fullProjection(),state.generation);

// Read-only generation filter: full registered roadmaps and tickets remain intact.
function workspaceProjection(p,generation){
 const core=p.roadmaps.find(r=>r.id==='core');
 if(!core||generation==='history')return p;
 const ids=new Set([...(core.references||[]),...core.phases.flatMap(ph=>[...(ph.references||[]),...(ph.tickets||[])])]);
 const tickets=p.tickets.filter(t=>ids.has(t.number)||t.project==='CORE');
 const counts=p.counts?{total:tickets.length,doing:tickets.filter(t=>!t.standby&&ticketState(t)==='doing').length,todo:tickets.filter(t=>!t.standby&&ticketState(t)==='todo').length,standby:tickets.filter(t=>t.standby).length,done:tickets.filter(t=>ticketState(t)==='done').length,cancelled:tickets.filter(t=>ticketState(t)==='cancelled').length}:null;
 return {...p,tickets,roadmaps:[core],counts};
}
function inWorkspaceTicket(n){return projection().tickets.some(t=>t.number===n);}
function workspaceSwitch(){return '<section class="card"><div class="eyebrow">GÉNÉRATION DE PRODUCTION</div><div class="tabbar" aria-label="Espace de travail">'+[['core','CORE'],['history','Historique / Écosystème']].map(([id,label])=>button('generation:'+id,label,'','aria-pressed="'+(state.generation===id)+'"')).join('')+'</div><p class="sub">'+(state.generation==='core'?'Nouveau cycle · roadmap et tickets CORE. L’historique reste accessible.':'Tous les chantiers et précédentes générations, sans changement de statut.')+'</p></section>';}

const isFresh=p=>!state.loading&&p.health==='fresh';
const available=p=>isFresh(p)?p.tickets:[];
const currentStatus=t=>t.standby?'standby':ticketState(t);
const ticketLabel=t=>currentStatus(t)==='done'?'Terminé':labels[currentStatus(t)];
const stats=(label,n,sub,action)=>button(action,'<span class="label">'+esc(label)+'</span><span class="value">'+value(n)+'</span><span class="foot">'+esc(sub)+'</span>','stat');
function registryNotice(){
 const s=registrySnapshot(),r=registryData(),busy=state.ticketJournals.get(REGISTRY_TICKET)?.loading;
 if(busy)return '<div class="notice">Lecture du registre des roadmaps…</div>';
 if(r?.catalog)return '<div class="source fresh">Registre GitHub · révision '+r.catalog.revision+' · '+fmt(s.observedAt)+' · '+commentAnchor(r.revisionSource,'Source de la révision')+'</div>';
 return '<div class="notice">'+esc(r?.roadmapErrors?.length?'Conflit ou référence invalide dans le registre.':journalHealth(s)==='stale'?'Registre périmé.':s?.error?errorMessages[s.error]||'Registre indisponible.':'Registre non confirmé.')+' Structure indicative uniquement · progression masquée.</div>';
}
const deliveriesFor=app=>{const r=registryData();return state.health==='fresh'&&r&&!r.deliveryErrors.length?r.releases.filter(d=>(!app||d.data.app===app)&&inWorkspaceTicket(d.data.ticket)):[];};
const proofLabels={passed:'Validé',failed:'Échec',pending:'En attente',unknown:'Non vérifié'};
function deliveryCard(e){
 const d=e.data,dep=d.deployment;
 return '<article class="card"><div class="hero-title"><div><div class="eyebrow">'+esc(d.app)+' · '+(d.environment==='candidate'?'CANDIDAT':'PRODUCTION')+'</div><h2>'+esc(d.version)+'</h2></div>'+badge(dep.status==='observed'?'done':dep.status==='preview'?'review':'unknown',dep.status==='observed'?'Déploiement constaté':dep.status==='preview'?'Preview uniquement':dep.status==='not_deployed'?'Non déployé':'Non vérifié')+'</div>'+
 '<div class="small-row"><span>Tests</span><span>'+esc(proofLabels[d.tests.status])+'</span></div><p class="sub">'+esc(d.tests.evidence||'Preuve attendue')+'</p>'+
 '<div class="small-row"><span>Recette propriétaire</span><span>'+esc(proofLabels[d.acceptance.status])+'</span></div><p class="sub">'+esc(d.acceptance.evidence||'Preuve attendue')+'</p>'+
 '<p class="sub">'+esc(dep.evidence||'Aucune preuve de déploiement')+(dep.observedAt?' · constat '+fmt(dep.observedAt):'')+'</p><p class="sub">Commit '+esc(d.commit.slice(0,12))+' · #'+d.ticket+'</p><p class="sub">'+esc(d.notes)+'</p>'+commentAnchor(e.url,'Preuve consignée')+button('ticket:'+d.ticket,'Voir le ticket ›')+'</article>';
}
function deliveriesPage(app=null){
 const r=registryData(),list=deliveriesFor(app);
 return (!app?h('Suivi des livraisons','Releases & recettes','Déploiement constaté à la date indiquée, distinct d’une recette ou de tests réussis.'):'')+
 (!r||state.health!=='fresh'?'<div class="notice">Registre des livraisons indisponible ou périmé.</div>':r.deliveryErrors.length?'<div class="notice">Preuves de livraison contradictoires ou invalides. Indicateurs masqués.</div>':list.length?list.map(deliveryCard).join(''):'<p class="sub">Aucune preuve structurée enregistrée pour cette application ; aucun état de production déduit.</p>');
}
function decisionsPage(){
 const j=state.journal;
 const list=state.health==='fresh'&&journalUsable(j)?j.entries.filter(e=>!e.superseded&&e.data.kind==='validation'):[];
 return h('Gouvernance','Décisions','Validations explicites consignées dans les checkpoints · elles ne déclenchent aucun déploiement.')+journalNotice(j,state.journalLoading)+checkpointRows(list)+button('view:journal','Ouvrir tout le journal ›');
}
function progress(r){return '<div class="progress-header"><span>'+value(r.donePhases)+' / '+r.phases.length+' phases validées</span><b>'+value(r.progress)+(r.progress==null?'':' %')+'</b></div>'+(r.progress==null?'<div class="progress unknown-progress" aria-label="Progression indisponible"></div>':'<progress class="progress" aria-label="Phases validées" value="'+r.progress+'" max="100"></progress>')}
function roadmapCard(r,expanded=false){return '<article class="card '+(expanded?'hero':'')+'"><div class="hero-title"><div><div class="eyebrow">'+esc(r.priority)+' · ROADMAP</div><h2>'+esc(r.title)+'</h2></div>'+badge(r.status)+'</div>'+progress(r)+(expanded?r.phases.map(p=>button('phase:'+r.id+':'+p.id,'<span class="tag">'+esc(p.tag)+'</span><span class="phase-name">'+esc(p.title)+'<small>'+value(p.completed)+'/'+p.total+' critères · '+labels[p.status]+'</small></span><span aria-hidden="true">›</span>','phase-row')).join(''):'<p class="sub">'+esc(r.description)+'</p>')+button('roadmap:'+r.id,'Ouvrir la roadmap ›')+'</article>'}
function ticketRows(list){return '<div class="list">'+(list.length?list.map(t=>button('ticket:'+t.number,'<div class="grow"><b>'+esc(t.title)+'</b><small>#'+t.number+' · '+esc(t.project)+' · '+esc(t.priority)+'</small></div>'+badge(currentStatus(t),ticketLabel(t))+'<span aria-hidden="true">›</span>','listrow')).join(''):'<p class="empty">'+(state.health==='fresh'&&!state.loading?'Aucun ticket correspondant.':'Tickets indisponibles · actualise la lecture.')+'</p>')+'</div>'}
function legacyLinks(){return '<div class="control-native-links"><a class="action" href="#tickets">Gestion des tickets ›</a><a class="action" href="#completed">Terminés ›</a><a class="action" href="#composer">Nouveau ticket ›</a><a class="action" href="#context">Contexte technique ›</a></div>'}
function moduleCards(){return '<div class="module-grid">'+modules.map(([id,ico,title,desc])=>button('view:'+id,'<span class="module-icon" aria-hidden="true">'+ico+'</span><b>'+title+'</b><small>'+desc+'</small>','module-card')).join('')+'</div>'}
const kinds={progress:'Avancée',validation:'Validation',blocked:'Blocage',release:'Livraison',correction:'Correction'};
const journalUsable=j=>['fresh','window'].includes(journalHealth(j));
function checkpointRows(entries){entries=entries.filter(e=>inWorkspaceTicket(e.data.ticket));return entries.length?'<div class="list">'+entries.map(e=>button('checkpoint:'+e.data.id,'<span class="grow"><small>'+esc(kinds[e.data.kind])+' · #'+e.data.ticket+' · '+fmt(e.createdAt)+'</small><b>'+esc(e.data.summary)+'</b><small>'+esc(e.superseded?'Corrigé par une autre entrée':e.data.next)+'</small></span><span aria-hidden="true">›</span>','listrow')).join('')+'</div>':'<p class="sub">Aucun checkpoint structuré dans cette lecture.</p>'}
function commentAnchor(url,label){return '<a class="action issue-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'}
function journalNotice(j,loading=false){
 const health=journalHealth(j);
 if(loading)return '<div class="notice">Lecture du journal en cours…</div>';
 if(!journalUsable(j))return '<div class="notice">'+esc(health==='stale'?'Journal périmé. Actualise pour revoir les checkpoints.':errorMessages[j?.error]||'Journal indisponible.')+'</div>';
 return '<p class="sub">'+(health==='window'?'Fenêtre des '+j.scanned+' commentaires récents, historique non exhaustif.':'Lecture complète des commentaires de ce périmètre.')+' · '+fmt(j.observedAt)+'</p>'+(j.conflicts.length||j.rejected.length?'<div class="notice">'+j.conflicts.length+' identifiant(s) en conflit · '+j.rejected.length+' entrée(s) invalide(s) ou modifiée(s). Aucun contenu ambigu affiché comme valide.</div>':'');
}
function recentCheckpoints(match=()=>true){
 if(state.health!=='fresh')return '<p class="sub">Actualise les tickets pour vérifier le journal.</p>';
 if(!journalUsable(state.journal))return journalNotice(state.journal,state.journalLoading);
 return checkpointRows(state.journal.entries.filter(match).slice(0,3))+(journalHealth(state.journal)==='window'?'<p class="sub">Parmi les commentaires récents uniquement.</p>':'');
}
function nextAction(r){
 if(state.health!=='fresh'||!registryData()?.catalog)return '<div class="notice">Prochaine intervention non confirmée. '+linkIssue(r.references[0],'Lire le ticket maître')+'</div>';
 const j=state.journal;
 const entry=state.health==='fresh'&&!!registryData()?.catalog&&journalUsable(j)&&!j.conflicts.length&&!j.rejected.length?j.entries.find(e=>!e.superseded&&e.data.phases.some(a=>a.roadmap===r.id&&r.phases.some(p=>p.id===a.phase))):null;
 if(entry)return '<article class="card next"><div><div class="eyebrow">DERNIER CHECKPOINT VISIBLE · #'+entry.data.ticket+'</div><p>'+esc(entry.data.next)+'</p>'+button('checkpoint:'+entry.data.id,'Voir la source ›')+'</div></article>';
 return '<article class="card next"><div><div class="eyebrow">À REPRENDRE · CATALOGUE</div><p>'+esc(r.next)+'</p>'+linkIssue(r.references[0],'Consulter le ticket maître #'+r.references[0])+'</div></article>';
}
function ticketJournal(t){
 const record=state.ticketJournals.get(t.number),j=record?.snapshot;
 return journalNotice(j,record?.loading)+
 (journalUsable(j)?checkpointRows(j.entries)+legacyRows(j.legacy):'')+
 button('load-journal:'+t.number,'Actualiser les checkpoints')+
 linkIssue(t.number,'Lire la discussion originale');
}
function legacyRows(entries){entries=entries.filter(e=>inWorkspaceTicket(e.ticket));return entries.length?section('Historique non structuré','<div class="card"><p class="sub">Commentaires préexistants, sans interprétation de leurs validations.</p>'+entries.map(e=>commentAnchor(e.url,'#'+e.ticket+' · '+e.title)).join('')+'</div>'):''}
function getCheckpoint(id){
 const sources=[state.journal,...[...state.ticketJournals.values()].map(x=>x.snapshot)].filter(journalUsable);
 const records=sources.flatMap(j=>j.entries.filter(e=>e.data.id===id));
 if(sources.some(j=>j.conflicts.includes(id))||new Set(records.map(e=>JSON.stringify(e.data))).size>1)return null;
 return records[0]||null;
}
function checkpointDetail(p,e){
 const d=e.data;
 return back('view:journal','Journal')+h(kinds[d.kind]+' · #'+d.ticket,d.summary,'Consigné le '+fmt(e.createdAt))+
 (e.superseded?'<div class="notice">Ce checkpoint a été corrigé par une entrée ultérieure. L’original est conservé.</div>':'')+
 [['Tests et preuves',d.tests],['Décision',d.decision],['Risques / limites',d.risks],['Références',d.reference],['Prochaine intervention',d.next]].map(([label,v])=>'<article class="card cp-field"><div class="eyebrow">'+label+'</div><p>'+esc(v)+'</p></article>').join('')+
 section('Phases liées',d.phases.map(a=>{const r=p.roadmaps.find(r=>r.id===a.roadmap);const ph=r?.phases.find(x=>x.id===a.phase);return ph?button('phase:'+r.id+':'+ph.id,esc(r.title)+' · '+esc(ph.tag)+' '+esc(ph.title)+' ›'):'<p class="sub">'+esc(a.roadmap+' / '+a.phase)+' · référence non résolue.</p>'}).join('')||'<p class="sub">Aucune phase déclarée.</p>')+
 button('ticket:'+d.ticket,'Ouvrir le ticket #'+d.ticket+' ›')+commentAnchor(e.url,'Commentaire GitHub original');
}
const laneLabels={BUILD:'Construction',PATCH:'Correctifs',CORE:'Infrastructure',QA:'Qualification'};
const modeLabels={work:'Lot de travail',release:'Livraison exclusive',registry:'Registre exclusif'};
function productionPage(p){
 const pr=productionProjection(state.production),roadmap=p.roadmaps.find(r=>r.id==='prod');
 const source=commentAnchor(PRODUCTION_LEDGER_SOURCE,'Source · production/coordination-v1');
 const sourceInfo=pr.observedAt&&Number.isFinite(Date.parse(pr.observedAt))?' · constat '+fmt(pr.observedAt):'';
 const notice=state.productionLoading?'<div class="notice" role="status">Lecture du registre des réservations…</div>':
 pr.health==='fresh'?'<div class="source fresh">Registre des réservations · r'+pr.revision+sourceInfo+' · blob '+esc(pr.sha.slice(0,12))+'</div>':
 '<div class="notice">'+esc(pr.health==='stale'?'Lecture des réservations périmée. Aucun statut confirmé.':(errorMessages[pr.error]||'Registre des réservations indisponible.'))+esc(sourceInfo)+' · indicateurs masqués.</div>';
 const laneCards=pr.health==='fresh'&&!state.productionLoading?pr.lanes.map(l=>'<div class="card prod-lane"><div><b>'+esc(l.lane)+'</b><small>'+esc(laneLabels[l.lane])+'</small></div><div>'+badge('doing',l.active+' actif'+(l.active===1?'':'s'))+' '+badge(l.stale?'blocked':'unknown',l.stale+' expiré'+(l.stale===1?'':'s'))+'</div></div>').join(''):'';
 const claims=pr.health==='fresh'&&!state.productionLoading?pr.claims.map(c=>'<article class="card prod-claim"><div class="hero-title"><div><div class="eyebrow">'+esc(c.lane)+' · '+esc(modeLabels[c.mode])+'</div><h2>'+esc(c.repo)+'</h2></div>'+badge(c.status==='active'?'doing':'blocked',c.status==='active'?'Actif':'Expiré · bloquant')+'</div><p>'+esc(c.purpose)+'</p><div class="small-row"><span>Lot</span><span>'+esc(c.id)+'</span></div><div class="small-row"><span>Responsable</span><span>'+esc(c.owner)+'</span></div><div class="small-row"><span>Branche</span><span>'+esc(c.branch)+'</span></div><div class="small-row"><span>Échéance</span><span>'+fmt(c.expiresAt)+'</span></div><p class="sub">Base '+esc(c.baseSha.slice(0,12))+' · réservé le '+fmt(c.createdAt)+'</p><p class="sub">Périmètre : '+esc(c.paths.join(' · '))+'</p>'+button('ticket:'+c.ticket,'Ticket #'+c.ticket+' ›')+'</article>').join(''):'';
 return back('view:cockpit','Cockpit')+h('Pilotage opérationnel','Production Center','Réservations coopératives · suivi des lots et des gates PROD.')+
 notice+source+button('refresh-production','Actualiser les réservations')+
 '<div class="notice">Un verrou expiré reste bloquant jusqu’à réconciliation. Aucun verrou natif GitHub : les anciens fils ne sont pas automatiquement empêchés d’agir. Cette vue est en lecture seule.</div>'+
 (pr.health==='fresh'&&!state.productionLoading?'<div class="grid"><div class="card prod-stat"><small>Actifs</small><b>'+pr.counts.active+'</b></div><div class="card prod-stat"><small>Expirés bloquants</small><b>'+pr.counts.stale+'</b></div></div>'+section('Chaînes de production',laneCards)+section('Réservations réelles',claims||'<p class="sub">Aucune réservation enregistrée à cet instant. Cela ne garantit pas l’absence de travaux non réservés.</p>'):'')+
 section('Industrialisation PROD',roadmap?(registryNotice()+roadmapCard(roadmap,true)):('<p class="sub">Roadmap PROD non confirmée dans le registre.</p>'+linkIssue(195,'Ticket maître PROD #195')))+
 section('Livraisons et décisions',button('view:deliveries','Voir les preuves de livraison ›')+button('view:decisions','Voir les validations consignées ›'));
}
async function loadProduction(){
 if(state.productionLoading)return;
 state.productionLoading=true;state.production=null;if(state.view==='production')render();
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),30000);
 let snapshot=null;
 try{snapshot=await readProductionLedger({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),signal:ctrl.signal});}catch{}
 finally{clearTimeout(timeout);state.productionLoading=false;state.production=snapshot;if(state.view==='production')render();}
}
function cockpit(p){
 const rs=p.roadmaps.filter(r=>r.priority!=='Archivée'), fresh=isFresh(p), count=fresh?p.counts:null, ready=p.catalogReady, done=ready?rs.reduce((n,r)=>n+r.donePhases,0):null, blocked=ready?rs.flatMap(r=>r.phases).filter(p=>p.status==='blocked').length:null;
 const priority=rs.find(r=>r.priority==='Prioritaire')||rs[0];
 return h('Development control','Cockpit','Vue opérationnelle · FORGE 2.0')+'<div class="grid">'+stats('Roadmaps',ready?rs.length:null,'Registre GitHub','view:roadmaps')+stats('Tickets en cours',count?.doing,'Hors stand-by','filter:doing')+stats('Phases validées',done==null?null:done+' / '+rs.reduce((n,r)=>n+r.phases.length,0),'Critères et preuves','view:roadmaps')+stats('Phases bloquées',blocked,'Dépendances ou critères','view:roadmaps')+'</div>'+section('Modules',moduleCards())+section('Actions historiques',legacyLinks())+registryNotice()+(priority?section('Chantier prioritaire',roadmapCard(priority,true))+section('Prochaine intervention',nextAction(priority)):'')+section('Autres roadmaps',rs.filter(r=>r!==priority).map(r=>roadmapCard(r)).join('')||'<p class="sub">Aucune autre roadmap active.</p>')+section('Derniers checkpoints',recentCheckpoints()+button('view:journal','Ouvrir le journal ›'));
}
function roadmapPage(p){
 const r=p.roadmaps.find(r=>r.id===state.roadmap);
 if(!r)return h('Planification','Roadmaps','Catalogue versionné · les états de tickets viennent de GitHub.')+registryNotice()+p.roadmaps.map(r=>roadmapCard(r)).join('')+(registryData()?.catalog?section('Historique des révisions',registryData().history.slice().reverse().map(v=>commentAnchor(v.url,'Révision '+v.revision+' · '+fmt(v.at))).join('')):'');
 const phase=r.phases.find(p=>p.id===state.phase);
 if(!phase)return back('view:roadmaps','Roadmaps')+h('Roadmap · '+r.priority,r.title,r.description)+registryNotice()+roadmapCard(r,true)+section('Références',r.references.map(n=>linkIssue(n,'Ticket #'+n)).join(''))+section('Prochaine intervention',nextAction(r))+section('Derniers checkpoints',recentCheckpoints(e=>e.data.phases.some(a=>a.roadmap===r.id)));
 const related=new Set([...(phase.tickets||[]),...(phase.references||[])]);
 const rows=available(p).filter(t=>related.has(t.number));
 return back('roadmap:'+r.id,r.title)+h('Phase '+phase.tag,phase.title)+badge(phase.status)+'<div class="card"><p>'+value(phase.completed)+' / '+phase.total+' critères satisfaits.</p>'+(phase.blockedBy.length&&isFresh(p)?'<p class="warning">Dépend de : '+esc(phase.blockedBy.map(id=>r.phases.find(q=>q.id===id).title).join(', '))+'</p>':'')+'</div>'+section('Critères et preuves','<div class="card">'+(phase.gates||[]).map(g=>'<div class="gate"><div>'+esc(g.name)+'<small>'+esc(p.catalogReady?(g.evidence||'Preuve attendue'):'Preuve non confirmée')+'</small></div>'+badge(p.catalogReady?(g.status==='passed'&&g.evidence?'done':g.status==='failed'?'blocked':'review'):'unknown')+'</div>').join('')+'</div>')+section('Checkpoints de la phase',recentCheckpoints(e=>e.data.phases.some(a=>a.roadmap===r.id&&a.phase===phase.id)))+section('Tickets d’exécution',ticketRows(rows.filter(t=>phase.tickets.includes(t.number))))+section('Références de suivi',(phase.references||[]).map(n=>linkIssue(n,'Ticket maître #'+n)).join('')||'<p class="sub">Aucune référence distincte.</p>')+(!isFresh(p)?'<div class="notice">Données non confirmées : les statuts restent indisponibles.</div>':'');
}
function matches(t){return (state.filter==='all'||currentStatus(t)===state.filter)&&(!state.search||[t.number,t.title,t.project].join(' ').toLocaleLowerCase('fr').includes(state.search.toLocaleLowerCase('fr')))}
function ticketPage(p){
 const t=available(p).find(t=>t.number===state.ticket);
 if(t){const refs=p.roadmaps.flatMap(r=>r.phases.filter(ph=>ph.tickets.includes(t.number)||(ph.references||[]).includes(t.number)).map(ph=>({r,ph})));return back('view:tickets','Tickets')+h('#'+t.number,t.title,t.project+' · '+t.priority)+badge(currentStatus(t),ticketLabel(t))+(t.updated_at&&Number.isFinite(Date.parse(t.updated_at))?'<p class="sub">Dernière modification GitHub : '+fmt(t.updated_at)+'</p>':'')+button('legacy-ticket:'+t.number,'Ouvrir la fiche et les commentaires ›')+linkIssue(t.number)+section('Roadmaps et phases liées',refs.length?refs.map(({r,ph})=>button('phase:'+r.id+':'+ph.id,esc(r.title)+' · '+esc(ph.tag)+' '+esc(ph.title)+' ›')).join(''):'<p class="sub">Pas encore rattaché à une roadmap.</p>')+section('Checkpoints',ticketJournal(t));}
 return h('GitHub · Lecture seule','Tickets','Vue complète · archives avant #40 et pull requests exclues.')+legacyLinks()+'<label class="search"><input id="ticket-search" type="search" aria-label="Rechercher un ticket" placeholder="Nom, app ou numéro" value="'+esc(state.search)+'"></label><div class="tabbar" aria-label="Filtres">'+[['all','Tous'],['doing','En cours'],['todo','À faire'],['done','Terminés'],['standby','Stand-by'],['cancelled','Annulés']].map(([id,t])=>button('filter:'+id,esc(t),'','aria-pressed="'+(state.filter===id)+'"')).join('')+'</div><div id="ticket-results">'+ticketRows(available(p).filter(matches).sort((a,b)=>b.number-a.number))+'</div>';
}
function appsPage(p){
 const known=[...new Set([...Object.keys(roles),...available(p).map(t=>t.project)])].sort((a,b)=>a.localeCompare(b,'fr'));
 if(state.app&&known.includes(state.app)){const app=state.app;return back('view:apps','Applications')+h('Fiche application',app,Object.hasOwn(roles,app)?roles[app]:'Catégorie GitHub')+section('Releases et recettes',deliveriesPage(app))+section('Tickets associés',ticketRows(available(p).filter(t=>t.project===app)))+section('Roadmaps',p.roadmaps.filter(r=>r.apps.includes(app)).map(r=>button('roadmap:'+r.id,esc(r.title)+' ›')).join('')||'<p class="sub">Aucune roadmap rattachée.</p>');}
 return h('Catalogue','Applications','Accéder aux chantiers par application ; aucun état de déploiement supposé.')+'<a class="action" href="#context">Fondations et guides historiques ›</a>'+'<div class="list">'+known.map(a=>button('app:'+a,'<span class="app-icon">'+esc(a.slice(0,2))+'</span><span class="grow"><b>'+esc(a)+'</b><small>'+esc(Object.hasOwn(roles,a)?roles[a]:'Catégorie GitHub')+'</small></span><span class="chip">'+value(isFresh(p)?p.tickets.filter(t=>t.project===a).length:null)+' tickets</span>','listrow')).join('')+'</div>';
}
function journal(p){
 if(state.checkpoint){const e=getCheckpoint(state.checkpoint);if(e&&isFresh(p))return checkpointDetail(p,e);return back('view:journal','Journal')+h('Checkpoint','Entrée indisponible','Actualise le journal ou consulte GitHub.');}
 const j=state.journal;
 return h('Continuité','Journal','Consigné par l’assistant directement dans GitHub. Aucune saisie manuelle requise.')+
 journalNotice(j,state.journalLoading)+(journalUsable(j)&&isFresh(p)?checkpointRows(j.entries)+legacyRows(j.legacy):!isFresh(p)?'<p class="sub">Actualise les tickets pour vérifier le périmètre du journal.</p>':'')+
 button('refresh-journal','Actualiser le journal')+
 section('Tickets maîtres',linkIssue(146,'FORGE 2.0 · #146')+linkIssue(141,'BLOCKS · #141')+linkIssue(145,'LINK · #145')+linkIssue(135,'Raccordements · #135'));
}
function settings(){return h('Hors production','Réglages','Candidat A · INFRA · logo définitif fourni par Léo')+'<div class="card"><img class="settings-logo" alt="Logo FORGE, enclume noire et canal orange" src="/forge-candidate/logo.webp"><div class="small-row"><span>Source</span><span>GitHub public · GET</span></div><div class="small-row"><span>Écriture</span><span>Assistant via GitHub</span></div><div class="small-row"><span>Catalogue</span><span>Versionné dans GitHub</span></div><div class="small-row"><span>Production</span><span>Intacte</span></div></div>'+button('refresh','Actualiser les tickets')+button('view:journal','Consulter le journal ›')+'<a class="action issue-link" href="/">Retour à STUDIO</a>'}
const errorMessages={rate_limited:'Limite GitHub atteinte.',http_error:'Réponse GitHub non disponible.',invalid_response:'Réponse invalide.',pagination_overlap:'Pagination incohérente.',invalid_pagination:'Pagination invalide.',page_limit:'Limite de lecture atteinte.',aborted:'Lecture interrompue.',unavailable:'GitHub inaccessible depuis cet appareil.'};
function render(scroll=false){
 const p=projection();state.health=p.health;state.journalState=journalHealth(state.journal)+':'+journalHealth(state.ticketJournals.get(state.ticket)?.snapshot)+':'+journalHealth(registrySnapshot());state.productionState=state.view==='production'?productionSignature(state.production):null;
 const fresh=isFresh(p);
 $('source').innerHTML=state.loading?'Lecture GitHub en cours…':fresh?'GitHub · Lecture seule · '+fmt(p.observedAt)+' · '+p.counts.total+' tickets (hors archives et PR)':p.health==='stale'?'Lecture périmée · Actualise pour revoir les indicateurs.':esc(errorMessages[state.snapshot?.error]||'Données non confirmées.')+' · Indicateurs masqués.';
 $('source').className='source '+(fresh?'fresh':'pending');
 $('refresh').disabled=state.loading;
 const view={cockpit:()=>cockpit(p),roadmaps:()=>roadmapPage(p),tickets:()=>ticketPage(p),apps:()=>appsPage(p),journal:()=>journal(p),decisions:decisionsPage,deliveries:deliveriesPage,production:()=>productionPage(p),settings}[state.view];
 $('main').innerHTML=workspaceSwitch()+view();
 if(scroll)window.scrollTo(0,0);
}
async function refresh(){
 if(state.loading)return;
 const observedEpoch=controlEpoch;state.loading=true;state.snapshot=null;state.journal=null;state.journalLoading=false;state.ticketJournals.clear();state.journalSeq++;render();
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),30000);
 try{state.snapshot=await readPublicIssues({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),signal:controller.signal});}
 catch{state.snapshot=null;}
 finally{clearTimeout(timeout);state.loading=false;if(observedEpoch!==controlEpoch){state.snapshot=null;render();if(!controlRoot.hidden)queueMicrotask(refresh);return;}render();}
 if(state.view==='production')loadProduction();
 if(snapshotHealth(state.snapshot)==='fresh'){loadJournal();loadJournal(REGISTRY_TICKET);if(state.view==='tickets'&&state.ticket&&state.ticket!==REGISTRY_TICKET)loadJournal(state.ticket);}
}
async function loadJournal(ticket=null){
 const p=fullProjection();if(!isFresh(p)||ticket!==null&&!p.tickets.some(t=>t.number===ticket))return;
 const seq=state.journalSeq;
 let entry=null;
 if(ticket===null){if(state.journalLoading)return;state.journalLoading=true;state.journal=null;}
 else{if(state.ticketJournals.get(ticket)?.loading)return;entry={loading:true,snapshot:null};state.ticketJournals.set(ticket,entry);}
 const shouldRender=()=>['cockpit','roadmaps','journal','apps','decisions','deliveries','production'].includes(state.view)||(state.view==='tickets'&&state.ticket!==null&&(ticket===null||ticket===state.ticket));
 if(shouldRender())render();
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),30000);
 let snapshot=null;
 try{snapshot=await readJournal({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),knownTickets:p.tickets,ticket,signal:ctrl.signal});}catch{}
 finally{clearTimeout(timeout);}
 if(seq!==state.journalSeq)return;
 if(ticket===null){state.journal=snapshot;state.journalLoading=false;}
 else{entry.snapshot=snapshot;entry.loading=false;}
 if(shouldRender())render();
}
function action(raw){
 const [kind,...args]=raw.split(':'),a=args.join(':');
 if(kind==='generation'&&['core','history'].includes(a)){state.generation=a;state.view='cockpit';state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;state.filter='all';state.search='';render(true);return;}
 if(kind==='refresh')return refresh();
 if(kind==='refresh-production')return loadProduction();
 if(kind==='refresh-journal')return isFresh(projection())?loadJournal():refresh();
 if(kind==='load-journal')return loadJournal(Number(a));
 if(kind==='view'&&['cockpit','roadmaps','tickets','apps','settings','journal','decisions','deliveries','production'].includes(a)){state.view=a;state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;state.filter='all';state.search='';}
 else if(kind==='roadmap'){state.view='roadmaps';state.roadmap=a;state.phase=null;}
 else if(kind==='phase'){state.view='roadmaps';[state.roadmap,state.phase]=args;}
 else if(kind==='ticket'){state.view='tickets';state.ticket=Number(a);}
 else if(kind==='checkpoint'){state.view='journal';state.checkpoint=a;}
 else if(kind==='filter'&&['all','doing','todo','done','standby','cancelled'].includes(a)){state.view='tickets';state.ticket=null;state.filter=a;state.search='';}
 else if(kind==='app'){state.view='apps';state.app=a;}
 else return;
 render(true);
 if(kind==='ticket'&&!state.ticketJournals.has(state.ticket))loadJournal(state.ticket);
 if(kind==='view'&&a==='production'&&productionProjection(state.production).health!=='fresh')loadProduction();
}
function checkFreshness(){const j=journalHealth(state.journal),t=state.ticketJournals.get(state.ticket)?.snapshot;const signature=j+':'+journalHealth(t)+':'+journalHealth(registrySnapshot());const prodChanged=state.view==='production'&&state.productionState!==productionSignature(state.production);if(!state.loading&&(snapshotHealth(state.snapshot)!==state.health||state.journalState!==signature||prodChanged)){state.journalState=signature;render();}}

/** Host routes: preserve old hash routes and native dialogs; no writes in control reader. */
let controlEpoch=0;
const controlRoot=document.getElementById('control');
const ctlHash=raw=>'#control/'+raw.split(':').map(encodeURIComponent).join('/');
const controlActions={
 generation:a=>a.length===1&&['core','history'].includes(a[0]),
 view:a=>['cockpit','roadmaps','tickets','apps','journal','decisions','deliveries','production'].includes(a[0])&&a.length===1,
 roadmap:a=>a.length===1&&/^[a-z0-9-]{1,80}$/.test(a[0]),
 phase:a=>a.length===2&&a.every(x=>/^[a-z0-9-]{1,80}$/.test(x)),
 ticket:a=>a.length===1&&/^[1-9]\d{0,8}$/.test(a[0])&&Number(a[0])>=40,
 checkpoint:a=>a.length===1&&/^[a-z0-9-]{1,80}$/.test(a[0]),
 filter:a=>a.length===1&&['all','doing','todo','done','standby','cancelled'].includes(a[0]),
 app:a=>a.length===1&&a[0].length>0&&a[0].length<=50&&!/[\x00-\x1f:/]/.test(a[0])
};
function controlRoute(){
 if(!location.hash.startsWith('#control/'))return;
 let raw;try{raw=location.hash.slice(9).split('/').map(decodeURIComponent)}catch{return}
 const [kind,...args]=raw;
 if(!Object.hasOwn(controlActions,kind)||!controlActions[kind](args)){state.view='cockpit';state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;render();return;}
 // On return from native detail preserve a query/filter already open.
 if(kind==='ticket'&&state.view==='tickets'&&state.ticket===Number(args[0]))render();
 else action([kind,...args].join(':'));
 if(!state.loading&&(!state.snapshot||snapshotHealth(state.snapshot)==='stale'))refresh();
}
function navigateControl(raw){
 const [kind,...args]=raw.split(':');
 if(kind==='legacy-ticket'){
  if(args.length===1&&/^[1-9]\d{0,8}$/.test(args[0])&&Number(args[0])>=40)location.hash='#ticket/'+args[0];
 }else if(['refresh','refresh-journal','load-journal','refresh-production'].includes(kind))action(raw);
 else if(Object.hasOwn(controlActions,kind)&&controlActions[kind](args)){
  const next=ctlHash(raw);if(location.hash===next)controlRoute();else location.hash=next;
 }
}
controlRoot.addEventListener('click',e=>{const el=e.target.closest('button[data-action]');if(el&&controlRoot.contains(el))navigateControl(el.dataset.action)});
controlRoot.addEventListener('input',e=>{if(e.target.id==='ticket-search'){state.search=e.target.value;$('ticket-results').innerHTML=ticketRows(available(projection()).filter(matches).sort((a,b)=>b.number-a.number));}});
document.addEventListener('visibilitychange',()=>{if(!controlRoot.hidden)checkFreshness()});
setInterval(()=>{if(!controlRoot.hidden)checkFreshness()},1000);
window.addEventListener('hashchange',controlRoute);
window.addEventListener('forge-native-write',()=>{controlEpoch++;state.snapshot=null;state.ticketJournals.clear();state.journal=null;state.journalSeq++;if(!controlRoot.hidden)refresh()});
if(!location.hash&& !controlRoot.hidden)location.hash='#control/view/cockpit';
controlRoute();

})();
