import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('preview.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
function harness(){
 const elements=new Map(), listeners={};
 const el=id=>{
   if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',open:false,scrollTop:0,handlers:{},
     showModal(){this.open=true},close(){this.open=false},addEventListener(n,f){this.handlers[n]=f}});
   return elements.get(id);
 };
 const sandbox={document:{getElementById:el,addEventListener(n,f){listeners[n]=f}},window:{scrollTo(){}},
  console,Intl,Date,FormData:function(target){return Object.entries(target.fields)}};
 vm.createContext(sandbox);vm.runInContext(script,sandbox);
 return {el,click:action=>listeners.click({target:{closest:()=>({dataset:{action}})}}),
  input:value=>listeners.input({target:{id:'ticket-search',value}}),
  submit:fields=>el('checkpoint-form').handlers.submit({preventDefault(){},target:{fields}})};
}
test('render cockpit and the five navigation routes without network',()=>{
 const h=harness(); assert.match(h.el('main').innerHTML,/Vue d’ensemble/);assert.match(h.el('main').innerHTML,/2 \/ 4 phases validées/);
 assert.equal((h.el('nav').innerHTML.match(/data-action="view:/g)||[]).length,5);
 for(const [view,label] of [['roadmap','Roadmaps'],['ticket','Tickets'],['apps','Applications'],['settings','Réglages']]){
  h.click('view:'+view);assert.match(h.el('main').innerHTML,new RegExp('<h1>'+label+'</h1>'));
 }
 assert.match(html,/connect-src 'none'/);assert.doesNotMatch(script,/\b(fetch|XMLHttpRequest|localStorage|indexedDB|serviceWorker)\s*\(/);
});
test('roadmap and phase details display dependencies and related tickets',()=>{
 const h=harness();h.click('roadmap:blocks');assert.match(h.el('main').innerHTML,/Implantation des BLOCKS/);
 h.click('phase:blocks:fin');assert.equal(h.el('detail').open,true);assert.match(h.el('dialog-content').innerHTML,/Bloquée par : Raccordements et compléments/);
 h.click('phase:blocks:7c');assert.match(h.el('dialog-content').innerHTML,/Démo #9004/);assert.match(h.el('dialog-content').innerHTML,/Parité des échanges/);
 h.click('ticket:9004');assert.match(h.el('dialog-content').innerHTML,/Roadmaps associées/);
});
test('filter and search update ticket results; no markup injection',()=>{
 const h=harness();h.click('view:ticket');h.click('filter:doing');assert.match(h.el('main').innerHTML,/Démo #9004/);assert.doesNotMatch(h.el('main').innerHTML,/Démo #9001/);
 h.input('agenda');assert.match(h.el('ticket-results').innerHTML,/Démo #9004/);assert.doesNotMatch(h.el('ticket-results').innerHTML,/Démo #9009/);
 h.input('<script>');assert.match(h.el('ticket-results').innerHTML,/Aucun ticket correspondant/);
});
test('simulated checkpoint append, invalid input, journal and reset',()=>{
 const h=harness();h.click('ticket:9004');h.click('new-checkpoint:9004');
 const raw={summary:'<img src=x>',tests:'ok',decision:'ok',risks:'none',reference:'fixture',next:'go'};
 h.submit({...raw,next:''});assert.match(h.el('form-error').textContent,/incomplet/);
 h.submit(raw);assert.match(h.el('dialog-content').innerHTML,/&lt;img src=x&gt;/);assert.doesNotMatch(h.el('dialog-content').innerHTML,/<img src=x>/);
 h.click('journal');assert.match(h.el('dialog-content').innerHTML,/&lt;img src=x&gt;/);
 h.click('reset');h.click('journal');assert.doesNotMatch(h.el('dialog-content').innerHTML,/&lt;img src=x&gt;/);
});
