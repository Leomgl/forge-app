import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
const path=p=>new URL(p,import.meta.url),read=p=>readFileSync(path(p),'utf8');
const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const lib=['engine.mjs','live-source.mjs','registry.mjs','journal.mjs','production-ledger.mjs'].map(p=>strip(read(p))).join('\n');
const catalog=strip(read('roadmap-catalog.mjs')).replace(/const liveRoadmapCatalog=\[[\s\S]*?\n\];/,'const liveRoadmapCatalog=labCatalog;');
if(!catalog.includes('const liveRoadmapCatalog=labCatalog;'))throw Error('LAB_CATALOG_SEAM');
let ui=strip(read('candidate-ui.mjs'));
if((ui.match(/globalThis\.fetch\.bind\(globalThis\)/g)||[]).length!==3)throw Error('LAB_FETCH_SEAM');
ui=ui.replace(/globalThis\.fetch\.bind\(globalThis\)/g,'labFetch,now:labClock')
 .replace(/^const linkIssue=.*$/m,"const linkIssue=(n,label='Ticket de simulation')=>'<span class=\"action\">'+esc(label.replace('GitHub','simulation'))+' · fictif</span>';")
 .replace(/^function commentAnchor\(url,label\)\{.*\}$/m,"function commentAnchor(url,label){return '<span class=\"action\">'+esc(label)+' · source fictive</span>'}")
 .replace(/^const roles=.*$/m,"const roles={ALPHA:'Prototype fictif',BETA:'Prototype fictif'};")
 .replace("$('refresh').disabled=state.loading;","$('refresh').disabled=state.loading;$('lab-scenario').disabled=state.loading;")
 .replace(/Consigné par l’assistant directement dans GitHub/g,'Checkpoints fictifs générés par LAB')
 .replace(/Assistant via GitHub/g,'Aucune écriture')
 .replace(/Versionné dans GitHub/g,'Fixture locale')
 .replace(/GitHub public · GET/g,'Fixtures locales · aucun réseau')
 .replace(/GitHub · Lecture seule/g,'LAB · Simulation')
 .replace(/Registre GitHub · révision/g,'Registre fictif · révision')
 .replace(/les états de tickets viennent de GitHub/g,'les états proviennent de fixtures')
 .replace(/Registre GitHub/g,'Registre fictif')
 .replace(/Registre des réservations indisponible/g,'Registre PROD réel non consulté en LAB')
 .replace(/Commentaire GitHub original/g,'Commentaire fictif')
 .replace(/Retour à STUDIO/g,'Retour à LAB').replace(/\/forge-candidate\//g,'/forge-qualification/');
if(ui.includes('globalThis.fetch')||ui.includes('href="https://github.com'))throw Error('LAB_UNSAFE_TRANSPORT_OR_LINK');
const controls="document.getElementById('lab-scenario').addEventListener('change',e=>{if(!labScenarios.includes(e.target.value))return;labScenario=e.target.value;state.view='cockpit';state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;refresh();});";
const js=lib+'\n'+read('lab-fixtures.mjs')+'\n'+catalog+'\n'+ui+'\n'+controls;
const html=read('candidate.html').replaceAll('/forge-candidate/','/forge-qualification/').replace('FORGE 2.0 · Candidat A','LAB — Feuille 27 · FORGE 2.0').replace('← STUDIO','← LAB').replace('CONTROL CENTER','LAB · FEUILLE 27').replace('CANDIDAT A','SIMULATION').replace('<div id="source"','<div class="lab-banner"><strong>LAB · données entièrement fictives</strong><p>Aucun appel réseau, aucune écriture. Les identifiants sont des clés de test ; aucun lien vers les tickets réels.</p><label for="lab-scenario">Scénario de qualification</label><select id="lab-scenario"><option value="nominal">Nominal · registre et journal</option><option value="fork">Conflit de révisions</option><option value="missing">Ticket manquant</option><option value="offline">Hors ligne</option><option value="rate">Limite API simulée</option><option value="journal-conflict">Checkpoint contradictoire</option><option value="stale">Lecture périmée</option><option value="injection">Contenu hostile / auteur non autorisé</option></select></div><div id="source"');
mkdirSync(path('lab-dist/'),{recursive:true});
writeFileSync(path('lab-dist/index.html'),html);
writeFileSync(path('lab-dist/candidate.js'),js);
writeFileSync(path('lab-dist/candidate.css'),read('styles.css')+'\n'+read('candidate.css')+'\n.lab-banner{display:grid;gap:8px;padding:12px;border:1px solid #32676b;background:#183033;border-radius:12px;margin:0 0 12px;color:#b5eff1;font-size:12px}.lab-banner select{color:#fff;background:#1a2229;border:1px solid #52787a;padding:12px;border-radius:8px;font-size:16px;min-height:44px;width:100%}.lab-banner p{line-height:1.4}');
copyFileSync(path('assets/forge-192.webp'),path('lab-dist/logo.webp'));
