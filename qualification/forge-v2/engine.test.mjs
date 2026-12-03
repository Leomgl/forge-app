import test from 'node:test';
import assert from 'node:assert/strict';
import {ticketState,normalizeIssue,projectRoadmap,projectAll,appendCheckpoint} from './engine.mjs';
import {tickets,roadmaps,checkpoints} from './fixtures.mjs';
const phase=(id,t=[],g=[],d=[])=>({id,title:id,tickets:t,gates:g,dependsOn:d});
const roadmap=(...phases)=>({id:'rd',phases});
const done={number:50,state:'closed',state_reason:'completed'}, doing={number:51,state:'open',workflow:'doing'};
test('fixture projections; no premature completion',()=>{
 const [b,f]=projectAll(roadmaps,tickets);
 assert.equal(b.progress,50);assert.equal(b.donePhases,2);assert.equal(b.phases[2].status,'doing');assert.equal(b.phases[3].status,'blocked');assert.equal(f.progress,25);
});
test('closed issue does not override cancelled or duplicate',()=>{
 assert.equal(ticketState({...done,state_reason:'not_planned'}),'cancelled');
 assert.equal(ticketState({...done,state_reason:'duplicate'}),'cancelled');
 assert.equal(ticketState({...done, pull_request:{}}),'unknown');
 assert.equal(ticketState({...doing,workflow:'done'}),'todo');
});
test('closed tickets before validation show review',()=>{
 const r=projectRoadmap(roadmap(phase('a',[50],[{id:'g',status:'pending'}])),[done]);
 assert.equal(r.phases[0].status,'review');assert.equal(r.progress,0);
});
test('gate needs evidence to count',()=>{
 const p=phase('a',[50],[{id:'g',status:'passed',evidence:'  '}]);
 assert.equal(projectRoadmap(roadmap(p),[done]).phases[0].status,'review');
 p.gates[0].evidence='test run';
 assert.equal(projectRoadmap(roadmap(p),[done]).progress,100);
});
test('missing issue and empty phase cannot count as done',()=>{
 const r=projectRoadmap(roadmap(phase('a',[50,51]),phase('b')), [done]);
 assert.equal(r.phases[0].status,'unknown');assert.equal(r.phases[1].status,'unknown');
 assert.equal(r.progress,0);
});
test('dependent phase stays blocked despite its completed tickets',()=>{
 const r=projectRoadmap(roadmap(phase('a',[51]),phase('b',[50],[],['a'])),[done,doing]);
 assert.equal(r.phases[1].status,'blocked');assert.deepEqual(r.phases[1].blockedBy,['a']);
});
test('duplicate ticket reference is counted once per phase and roadmap',()=>{
 const r=projectRoadmap(roadmap(phase('a',[50,50]),phase('b',[50])),[done]);
 assert.equal(r.uniqueDone,1);assert.equal(r.phases[0].total,1);
});
test('cycle, missing dependency and duplicate IDs rejected',()=>{
 assert.throws(()=>projectRoadmap(roadmap(phase('a',[],[],['a'])),[]),/CYCLE/);
 assert.throws(()=>projectRoadmap(roadmap(phase('a',[],[],['b'])),[]),/UNKNOWN_DEPENDENCY/);
 assert.throws(()=>projectRoadmap(roadmap(phase('a'),phase('a')),[]),/DUPLICATE_PHASE/);
 assert.throws(()=>projectRoadmap(roadmap(phase('a',[50])),[done,done]),/DUPLICATE_TICKET/);
});
test('failed gate or cancelled ticket blocks the phase',()=>{
 assert.equal(projectRoadmap(roadmap(phase('a',[50],[{id:'g',status:'failed'}])),[done]).phases[0].status,'blocked');
 assert.equal(projectRoadmap(roadmap(phase('a',[50])),[{...done,state_reason:'not_planned'}]).phases[0].status,'blocked');
});
test('legacy issue metadata remains safely readable; archives and PRs excluded',()=>{
 const i={number:50,state:'open',title:'test',body:'<!-- FORGE_META: {"workflow":"doing","unknown":4} -->\nText'};
 assert.equal(ticketState(normalizeIssue(i)),'doing');
 assert.equal(normalizeIssue({...i,number:39}),null);
 assert.equal(normalizeIssue({...i,pull_request:{}}),null);
 assert.equal(ticketState(normalizeIssue({...i,body:'<!-- FORGE_META: {bad} -->'})),'todo');
 assert.equal(ticketState(normalizeIssue({...i,body:i.body+'\n'+i.body})),'todo');
 assert.match(i.body,/unknown/);
});
test('checkpoint append-only, duplicates and invalid records refused',()=>{
 const raw={...checkpoints[0],id:'unique'};
 const before=JSON.stringify(checkpoints);
 const after=appendCheckpoint(checkpoints,raw);
 assert.equal(after.length,3); assert.equal(JSON.stringify(checkpoints),before);
 assert.throws(()=>appendCheckpoint(after,raw),/DUPLICATE/);
 assert.throws(()=>appendCheckpoint(after,{...raw,id:'x',next:''}),/INVALID/);
 assert.throws(()=>appendCheckpoint(after,{...raw,id:'x',tests:'a'.repeat(2001)}),/TOO_LONG/);
});
