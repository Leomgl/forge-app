import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRegistry,registryMarker,normalizeCatalog,validateRegistry,validateRelease} from './registry.mjs';
import {liveRoadmapCatalog} from './roadmap-catalog.mjs';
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
