/** Fail-closed release readiness. This validates declared evidence, not the live provider. */
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const note=x=>typeof x==='string'&&x.trim().length>0&&x.length<=2000;
const proof=x=>x?.status==='passed'&&note(x.evidence);
export function releaseReadiness(p){
 const reasons=[];
 if(!p||typeof p!=='object')return {ready:false,reasons:['MISSING_PLAN']};
 if(!Number.isSafeInteger(p.ticket)||p.ticket<40)reasons.push('TICKET');
 if(!['green','orange','red'].includes(p.risk))reasons.push('RISK');
 if(!sha(p.targetSha)||p.targetSha!==p.testedSha)reasons.push('SHA_MATCH');
 if(!digest(p.artifactSha256))reasons.push('ARTIFACT_INTEGRITY');
 if(!proof(p.tests)||!proof(p.build))reasons.push('CI_BUILD');
 if(!proof(p.preview)&&!(p.preview?.status==='not-applicable'&&note(p.preview.evidence)&&p.risk==='green'))reasons.push('PREVIEW');
 if(!note(p.authority))reasons.push('AUTHORIZED_SCOPE');
 if((p.risk==='orange'||p.risk==='red')&&!proof(p.ownerGate))reasons.push('OWNER_GATE');
 if(!['unchanged','compatible','migration'].includes(p.dataChange))reasons.push('DATA_CHANGE');
 if(p.dataChange==='migration'&&(p.risk!=='red'||!proof(p.backup)||!proof(p.migration)))reasons.push('MIGRATION_GATE');
 if(p.rollback?.compatible!==true||!note(p.rollback.evidence)||!note(p.rollback.target))reasons.push('COMPATIBLE_ROLLBACK');
 if(!note(p.productionTarget)||!note(p.smokePlan))reasons.push('DEPLOY_SMOKE_PLAN');
 if(p.externalCosts!==0)reasons.push('COST_ZERO');
 if(p.otherTicketGates!=='satisfied')reasons.push('EXISTING_GATES');
 return {ready:reasons.length===0,reasons};
}
