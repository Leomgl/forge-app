import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('lab-dist/candidate.js',import.meta.url),'utf8');
async function harness(){
 const els=new Map(), listeners={};let requests=0;
 const el=id=>{if(!els.has(id))els.set(id,{innerHTML:'',className:'',disabled:false,addEventListener:(k,fn)=>listeners[id+':'+k]=fn});return els.get(id)};
 const ctx={document:{getElementById:el,addEventListener:(k,fn)=>listeners[k]=fn},window:{scrollTo(){}},Intl,Date,URL,structuredClone,AbortController,setTimeout,clearTimeout,setInterval:()=>{},fetch:()=>{requests++;throw Error('NETWORK_FORBIDDEN')}};
 vm.createContext(ctx);vm.runInContext(script,ctx);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));await flush();
 return {el,click:action=>listeners.click({target:{closest:()=>({dataset:{action}})}}),scene:async value=>{listeners['lab-scenario:change']({target:{value}});await flush()},requests:()=>requests};
}
test('nominal local registry, journal, deliveries and navigation',async()=>{
 const x=await harness();assert.match(x.el('source').innerHTML,/6 tickets/);assert.match(x.el('main').innerHTML,/Projet Alpha/);assert.match(x.el('main').innerHTML,/Registre fictif · révision 1/);assert.match(x.el('main').innerHTML,/Journal Alpha\/Bêta/);
 x.click('roadmap:lab-alpha');assert.match(x.el('main').innerHTML,/1 \/ 3 phases validées/);x.click('phase:lab-alpha:work');assert.match(x.el('main').innerHTML,/Recette fictive/);
 x.click('view:deliveries');assert.match(x.el('main').innerHTML,/Preview uniquement/);x.click('view:apps');assert.match(x.el('main').innerHTML,/ALPHA/);assert.doesNotMatch(x.el('main').innerHTML,/CORTEX/);assert.equal(x.requests(),0);
});
test('fork masks roadmap progress but keeps independently observed ticket totals',async()=>{
 const x=await harness();await x.scene('fork');assert.match(x.el('source').innerHTML,/6 tickets/);assert.match(x.el('main').innerHTML,/Conflit/);assert.doesNotMatch(x.el('main').innerHTML,/aria-valuenow=/);assert.equal(x.requests(),0);
});
test('missing ticket cannot count phase as validated',async()=>{
 const x=await harness();await x.scene('missing');x.click('roadmap:lab-alpha');assert.doesNotMatch(x.el('main').innerHTML,/1 \/ 3 phases validées/);x.click('phase:lab-alpha:init');assert.match(x.el('main').innerHTML,/À vérifier|inconnu|manquant|absent/i);
});
for(const scene of ['offline','rate','stale'])test(scene+' masks unconfirmed totals and can recover',async()=>{
 const x=await harness();await x.scene(scene);assert.match(x.el('source').innerHTML,/Indicateurs masqués|périmée/);assert.doesNotMatch(x.el('main').innerHTML,/aria-valuenow=/);await x.scene('nominal');assert.match(x.el('source').innerHTML,/6 tickets/);assert.equal(x.requests(),0);
});
test('journal conflict hides contradictory checkpoint',async()=>{
 const x=await harness();await x.scene('journal-conflict');x.click('view:journal');assert.match(x.el('main').innerHTML,/1 identifiant\(s\) en conflit/);assert.doesNotMatch(x.el('main').innerHTML,/data-action="checkpoint:lab-checkpoint-01"/);assert.equal(x.requests(),0);
});
test('injection escapes markup and excludes untrusted author',async()=>{
 const x=await harness();await x.scene('injection');x.click('view:journal');assert.match(x.el('main').innerHTML,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.doesNotMatch(x.el('main').innerHTML,/<img src=x|ENTRÉE NON AUTORISÉE|href="https:\/\/github.com/);assert.equal(x.requests(),0);
});
