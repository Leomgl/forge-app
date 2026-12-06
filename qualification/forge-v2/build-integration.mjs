/** Deterministic production candidate build. No npm dependency; compiled assets are checked in. */
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
const path=p=>new URL(p,import.meta.url),read=p=>readFileSync(path(p),'utf8'),strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const lib=['engine.mjs','live-source.mjs','roadmap-catalog.mjs','registry.mjs','journal.mjs','production-ledger.mjs'].map(p=>strip(read(p))).join('\n');
let ui=strip(read('candidate-ui.mjs'));
function swap(from,to){if(!ui.includes(from))throw Error('Missing integration seam: '+from);ui=ui.replace(from,to)}
swap("const $=id=>document.getElementById(id);","const $=id=>document.getElementById(['source','main','refresh'].includes(id)?'forge-control-'+id:id);");
swap("const nav=", "const navUnused=");
ui=ui.replace(/^.*\$\('nav'\)\.innerHTML=.*\n/m,'');
swap("const modules=[", "const modules=[");
swap("function moduleCards(){return", "function legacyLinks(){return '<div class=\"control-native-links\"><a class=\"action\" href=\"#tickets\">Gestion des tickets ›</a><a class=\"action\" href=\"#completed\">Terminés ›</a><a class=\"action\" href=\"#composer\">Nouveau ticket ›</a><a class=\"action\" href=\"#context\">Contexte technique ›</a></div>'}\nfunction moduleCards(){return");
swap("section('Modules',moduleCards())","section('Modules',moduleCards())+section('Actions historiques',legacyLinks())");
swap("return h('GitHub · Lecture seule','Tickets','Archives avant #40 et pull requests exclues.')+", "return h('GitHub · Lecture seule','Tickets','Vue complète · archives avant #40 et pull requests exclues.')+legacyLinks()+");
swap("+linkIssue(t.number)+section('Roadmaps et phases liées'", "+button('legacy-ticket:'+t.number,'Ouvrir la fiche et les commentaires ›')+linkIssue(t.number)+section('Roadmaps et phases liées'");
swap("return h('Catalogue','Applications','Accéder aux chantiers par application ; aucun état de déploiement supposé.')+", "return h('Catalogue','Applications','Accéder aux chantiers par application ; aucun état de déploiement supposé.')+'<a class=\"action\" href=\"#context\">Fondations et guides historiques ›</a>'+");
swap("<div class=\"progress\" role=\"progressbar\" aria-label=\"Phases validées\" aria-valuenow=\"'+r.progress+'\" aria-valuemin=\"0\" aria-valuemax=\"100\"><i style=\"width:'+r.progress+'%\"></i></div>", "<progress class=\"progress\" aria-label=\"Phases validées\" value=\"'+r.progress+'\" max=\"100\"></progress>");
swap("state.loading=true;state.snapshot=null;", "const observedEpoch=controlEpoch;state.loading=true;state.snapshot=null;");
swap("finally{clearTimeout(timeout);state.loading=false;render();}", "finally{clearTimeout(timeout);state.loading=false;if(observedEpoch!==controlEpoch){state.snapshot=null;render();if(!controlRoot.hidden)queueMicrotask(refresh);return;}render();}");
ui=ui.replace(/document\.addEventListener\('click',[\s\S]*?function checkFreshness\(\)/,"function checkFreshness()").replace(/document\.addEventListener\('visibilitychange',[\s\S]*$/,'');
if(ui.includes("render();refresh();")||ui.includes("document.addEventListener('click'")||ui.includes("style=\"width:"))throw Error('Unsafe integration seam');
writeFileSync(path('../../forge-control.js'),'(function(){\n"use strict";\n'+lib+'\n'+ui+'\n'+read('integration-adapter.mjs')+'\n})();\n');
let css=(read('styles.css')+'\n'+read('candidate.css')).replace(/\/\*[\s\S]*?\*\//g,'');
function scope(s){
 let out='',i=0;
 while(i<s.length){const a=s.indexOf('{',i);if(a<0){out+=s.slice(i);break}let d=1,j=a+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}if(d)throw Error('Invalid CSS');const sel=s.slice(i,a).trim(),body=s.slice(a+1,j-1);
  if(sel.startsWith('@media'))out+=sel+'{'+scope(body)+'}';
  else if(sel.startsWith('@'))throw Error('Unsupported CSS at rule '+sel);
  else {const scoped=sel.split(',').map(x=>{x=x.trim();if(x===':root'||x==='body')return '#control';if(x==='main')return '#control #forge-control-main';return '#control '+x;}).join(',');out+=scoped+'{'+body+'}';}i=j;
 }return out;
}
css=scope(css);
css+='\n#control{padding:0;margin:0 auto;width:min(100%,520px);min-height:0;background:transparent}#control #forge-control-main{display:grid;gap:20px}#control .section,#control .intro{padding:0;margin:0}#control .intro{display:grid;gap:7px;min-height:0}#control .intro h1,#control .intro p{margin:0}#control .intro h1{font-size:31px}#control .section-title{margin:0}#control .control-native-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#control a.action{text-decoration:none}#control progress.progress{display:block;width:100%;border:0;appearance:none;height:6px;border-radius:999px;background:#34404f;overflow:hidden}#control progress.progress::-webkit-progress-bar{background:#34404f}#control progress.progress::-webkit-progress-value{background:linear-gradient(90deg,#c7794e,#ffb389);border-radius:999px}#control progress.progress::-moz-progress-bar{background:#ffac82}#control button{min-width:0}#control button.stat{width:100%;color:var(--text)}#control .listrow{overflow-wrap:anywhere}#control .candidate-toolbar{margin:0 0 8px}#control .search input{padding:12px;width:100%;min-width:0}#control .tabbar button{flex-shrink:0} .forge-brand-logo{width:44px;height:44px;object-fit:cover;border-radius:12px;border:1px solid #70503e}\n';
writeFileSync(path('../../forge-control.css'),css);
copyFileSync(path('assets/forge-192.webp'),path('../../forge-logo.webp'));
