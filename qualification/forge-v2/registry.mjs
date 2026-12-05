/** Versioned, append-only registry in master issue #146. No mutations from the PWA. */
import {projectAll} from './engine.mjs';
export const REGISTRY_TICKET=146;
export const REGISTRY_OWNER=242448324;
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
export function validateRegistry(x){
 if(!rKeys(x,['id','at','revision','previous','roadmaps'])||!rId(x.id)||!rTime(x.at)||!Number.isSafeInteger(x.revision)||x.revision<1||(x.revision===1?x.previous!==null:!rId(x.previous)||x.previous===x.id)||!rList(x.roadmaps,rRoadmap,30,1))throw Error('INVALID_REGISTRY');
 const roadmaps=x.roadmaps.map(stableRoadmap);
 projectAll(roadmaps,[]); // reject cycles and unknown dependency IDs, duplicate references
 return {id:x.id,at:x.at,revision:x.revision,previous:x.previous,roadmaps};
}
export function normalizeCatalog(catalog){
 return catalog.map(r=>({...r,phases:r.phases.map(p=>({...p,tickets:p.tickets||[],references:p.references||[],dependsOn:p.dependsOn||[],gates:(p.gates||[]).map(g=>({...g,evidence:g.evidence??null}))}))}));
}
const releaseFields=['id','at','app','environment','version','commit','ticket','tests','acceptance','deployment','notes'];
const rProof=(p,states)=>rKeys(p,['status','evidence'])&&states.includes(p.status)&&(p.status==='unknown'||p.status==='pending'?p.evidence===null||rNarrative(p.evidence):rNarrative(p.evidence));
export function validateRelease(x){
 if(!rKeys(x,releaseFields)||!rId(x.id)||!rTime(x.at)||!rText(x.app,50)||!['candidate','production'].includes(x.environment)||!rText(x.version,80)||typeof x.commit!=='string'||!/^[a-f0-9]{40}$/.test(x.commit)||!rIssue(x.ticket)||!rProof(x.tests,['passed','failed','pending','unknown'])||!rProof(x.acceptance,['passed','failed','pending','unknown'])||!rKeys(x.deployment,['status','observedAt','evidence'])||!rNarrative(x.notes))throw Error('INVALID_RELEASE');
 const d=x.deployment,allowed=x.environment==='production'?['observed','unknown']:['preview','not_deployed','unknown'];
 if(!allowed.includes(d.status)||(['observed','preview'].includes(d.status)?!rTime(d.observedAt)||Date.parse(d.observedAt)>Date.parse(x.at)||!rNarrative(d.evidence):d.observedAt!==null||!(d.evidence===null||rNarrative(d.evidence))))throw Error('INVALID_DEPLOYMENT_PROOF');
 return {id:x.id,at:x.at,app:x.app,environment:x.environment,version:x.version,commit:x.commit,ticket:x.ticket,tests:{status:x.tests.status,evidence:x.tests.evidence},acceptance:{status:x.acceptance.status,evidence:x.acceptance.evidence},deployment:{status:d.status,observedAt:d.observedAt,evidence:d.evidence},notes:x.notes};
}
export function registryMarker(type,x){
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
export function projectRegistry(comments,knownTickets){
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
