import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRegistry,registryMarker,normalizeCatalog,validateRegistry,validateRelease} from './registry.mjs';
import {liveRoadmapCatalog} from './roadmap-catalog.mjs';
import {projectAll} from './engine.mjs';
const at='2026-12-03T20:30:00Z',known=[141,145,135,146].map(number=>({number}));
const manifest=(extra={})=>({id:'roadmaps-r1',at,revision:1,previous:null,roadmaps:normalizeCatalog(liveRoadmapCatalog),...extra});
const raw=(id,data,type='roadmap',extra={})=>({id,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:242448324},created_at:at,updated_at:at,body:registryMarker(type,data),...extra});
const delivery=(extra={})=>({id:'forge-candidate-test',at,app:'FORGE',environment:'candidate',version:'Candidat A',commit:'a'.repeat(40),ticket:146,tests:{status:'passed',evidence:'Fixture 39 tests'},acceptance:{status:'pending',evidence:null},deployment:{status:'preview',observedAt:at,evidence:'Fixture Studio'},notes:'Pas une publication FORGE',...extra});
test('catalog validated, only matching signed-in author and master issue read',()=>{
 const r=projectRegistry([raw(1,manifest()),raw(2,manifest({id:'fake'}),'roadmap',{user:{id:1}}),raw(3,manifest({id:'fake2'}),'roadmap',{issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/141'})],known);
 assert.equal(r.catalog.revision,1);assert.equal(r.history.length,1);assert.equal(r.roadmapErrors.length,0);assert.match(r.revisionSource,/issuecomment-1$/);
});
test('append-only sequential revision preserves older phase IDs',()=>{
 const m=manifest(),n=manifest({id:'roadmaps-r2',revision:2,previous:m.id});n.roadmaps[1].next='Nouvelle action';
 const r=projectRegistry([raw(1,m),raw(2,n),raw(3,n)],known);assert.equal(r.catalog.revision,2);assert.equal(r.catalog.roadmaps[1].next,'Nouvelle action');assert.equal(r.history.length,2);
});
test('parallel revisions or missing previous history cannot show an authoritative roadmap',()=>{
 const m=manifest();const r2=manifest({id:'roadmaps-r2',revision:2,previous:m.id}),fork=manifest({id:'roadmaps-r2-fork',revision:2,previous:m.id});
 assert.equal(projectRegistry([raw(1,m),raw(2,r2),raw(3,fork)],known).catalog,null);
 assert.equal(projectRegistry([raw(2,r2)],known).catalog,null);
 const changed=manifest();changed.roadmaps[0].next='Autre';assert.equal(projectRegistry([raw(1,m),raw(2,changed)],known).catalog,null);
});
test('removed phase, missing ticket, edited record, unknown dependency fail safely',()=>{
 const m=manifest(),n=manifest({id:'roadmaps-r2',revision:2,previous:m.id});n.roadmaps[0].phases.pop();assert.equal(projectRegistry([raw(1,m),raw(2,n)],known).catalog,null);
 assert.equal(projectRegistry([raw(1,m)],known.filter(t=>t.number!==141)).catalog,null);
 assert.equal(projectRegistry([raw(1,m,'roadmap',{updated_at:'2026-12-03T20:31:00Z'})],known).catalog,null);
 const bad=manifest();bad.roadmaps[0].phases[0].dependsOn=['missing'];assert.throws(()=>validateRegistry(bad));
});
test('release proof separates candidate/production and actual evidence',()=>{
 const d=delivery();assert.equal(validateRelease(d).deployment.status,'preview');
 assert.throws(()=>validateRelease({...d,environment:'production'}));
 assert.throws(()=>validateRelease({...d,deployment:{status:'preview',observedAt:null,evidence:null}}));
 assert.throws(()=>validateRelease({...d,tests:{status:'passed',evidence:null}}));
 const p=projectRegistry([raw(1,manifest()),raw(2,d,'release')],known);assert.equal(p.catalog.revision,1);assert.equal(p.releases.length,1);assert.equal(p.releases[0].data.acceptance.status,'pending');
});
test('delivery conflicts distinct from roadmap conflicts',()=>{
 const d=delivery();const r=projectRegistry([raw(1,manifest()),raw(2,d,'release'),raw(3,{...d,version:'Autre'},'release')],known);
 assert.equal(r.catalog.revision,1);assert.equal(r.releases.length,0);assert.equal(r.deliveryErrors.length,1);
});
test('pending progress notes and historical long next are read without promoting gates',()=>{
 const m=manifest(),n=manifest({id:'roadmaps-r2',revision:2,previous:m.id});
 const phase=n.roadmaps[0].phases[0];
 phase.tickets=[];phase.dependsOn=[];
 phase.gates=[{id:'owner-check',name:'Recette iPhone',status:'pending',evidence:'Qualification technique passée ; recette propriétaire en attente.'}];
 n.roadmaps[0].next='Note de suivi '.repeat(270).trim();
 const r=projectRegistry([raw(1,m),raw(2,n)],known);
 assert.equal(r.catalog.revision,2);
 assert.equal(r.roadmapErrors.length,0);
 assert.equal(r.catalog.roadmaps[0].phases[0].gates[0].status,'pending');
 assert.equal(r.catalog.roadmaps[0].next,n.roadmaps[0].next);
 const projected=projectAll(r.catalog.roadmaps,known).find(x=>x.id===n.roadmaps[0].id).phases[0];
 assert.equal(projected.passed,0);
 assert.equal(projected.completed,0);
 assert.notEqual(projected.status,'done');
});
test('compatibility remains bounded and does not accept invalid evidence or forged passes',()=>{
 const m=manifest(),phase=m.roadmaps[0].phases[0];
 phase.gates=[{id:'owner-check',name:'Recette',status:'pending',evidence:null}];
 m.roadmaps[0].next='x'.repeat(16000);
 assert.doesNotThrow(()=>validateRegistry(m));
 m.roadmaps[0].next+='x';
 assert.throws(()=>validateRegistry(m),/INVALID_REGISTRY/);
 m.roadmaps[0].next='Suite';
 phase.gates[0].evidence='x'.repeat(16001);
 assert.throws(()=>validateRegistry(m),/INVALID_REGISTRY/);
 phase.gates[0].evidence='';
 assert.throws(()=>validateRegistry(m),/INVALID_REGISTRY/);
 phase.gates[0].evidence=null;phase.gates[0].status='passed';
 assert.throws(()=>validateRegistry(m),/INVALID_REGISTRY/);
 const tooLarge=raw(4,manifest());tooLarge.body='x'.repeat(64000)+'\n'+tooLarge.body;
 assert.equal(projectRegistry([tooLarge],known).catalog,null);
});
test('historical microsecond UTC release timestamps are accepted without changing proof states',()=>{
 const precise='2026-12-03T20:30:00.702745Z';
 const d=delivery({at:precise,deployment:{status:'preview',observedAt:precise,evidence:'Fixture source horodatée'}});
 const d2=delivery({id:'updated-acceptance',at:'2026-12-03T20:31:00.134Z',deployment:d.deployment});
 const r=projectRegistry([raw(1,manifest()),raw(2,d,'release'),raw(3,d2,'release')],known);
 assert.equal(r.deliveryErrors.length,0);
 assert.equal(r.releases.length,2);
 assert.ok(r.releases.every(x=>x.data.acceptance.status==='pending'));
 assert.throws(()=>validateRelease({...d,at:'2026-12-03T20:30:00.702745+01:00'}));
 assert.throws(()=>validateRelease({...d,deployment:{...d.deployment,observedAt:'2026-12-03T20:30:01.000001Z'}}));
});

test('long ECO gate evidence and trailing whitespace in historical release proofs remain valid and exact',()=>{
 const m=manifest(),n=manifest({id:'roadmaps-r2',revision:2,previous:m.id});
 const phase=n.roadmaps[0].phases[0];
 phase.tickets=[];phase.dependsOn=[];
 const evidence='x'.repeat(2143)+' ';
 phase.gates=[{id:'owner-check',name:'Recette iPhone',status:'pending',evidence}];
 const d=delivery({id:'eco-release',environment:'production',version:'0.3.9',deployment:{status:'observed',observedAt:at,evidence:'Source du déploiement. '},notes:'Recette restant à effectuer. '});
 const p=projectRegistry([raw(1,m),raw(2,n),raw(3,d,'release')],known);
 assert.equal(p.catalog.revision,2);assert.equal(p.roadmapErrors.length,0);assert.equal(p.deliveryErrors.length,0);
 assert.equal(p.catalog.roadmaps[0].phases[0].gates[0].evidence,evidence);
 assert.equal(p.releases[0].data.notes,d.notes);assert.equal(p.releases[0].data.deployment.evidence,d.deployment.evidence);
 assert.equal(projectAll(p.catalog.roadmaps,known)[0].phases[0].passed,0);
 assert.equal(p.releases[0].data.acceptance.status,'pending');
});
test('narrative tolerance keeps provenance, bounds, identifiers and proof rules strict',()=>{
 const d=delivery();
 assert.throws(()=>validateRelease({...d,notes:'   '}),/INVALID_RELEASE/);
 assert.throws(()=>validateRelease({...d,notes:'x'.repeat(16001)}),/INVALID_RELEASE/);
 assert.throws(()=>validateRelease({...d,app:'FORGE '}),/INVALID_RELEASE/);
 assert.throws(()=>validateRelease({...d,tests:{status:'passed',evidence:'  '}}),/INVALID_RELEASE/);
 assert.throws(()=>validateRelease({...d,deployment:{...d.deployment,evidence:' '.repeat(5)}}),/INVALID_DEPLOYMENT_PROOF/);
 const m=manifest();m.roadmaps[0].phases[0].gates=[{id:'owner-check',name:'Recette',status:'pending',evidence:'x'.repeat(16000)}];
 assert.doesNotThrow(()=>validateRegistry(m));
 m.roadmaps[0].phases[0].gates[0].evidence+=' ';
 assert.throws(()=>validateRegistry(m),/INVALID_REGISTRY/);
 const v=delivery({notes:'preuve '});
 assert.equal(projectRegistry([raw(1,v,'release'),raw(2,{...v,notes:'preuve'},'release')],known).deliveryErrors[0].reason,'ID_CONFLICT');
});
