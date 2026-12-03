import {projectAll,ticketState,appendCheckpoint} from './engine.mjs';
import {tickets,roadmaps,apps,checkpoints} from './fixtures.mjs';

const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 roadmap:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h7a4 4 0 0 1 0 8H9a4 4 0 0 0 0 4h7"/>',
 ticket:'<path d="M3 8a3 3 0 0 0 0 6v4h18v-4a3 3 0 0 1 0-6V6H3z"/><path d="M13 6v2m0 4v2m0 2v2"/>',
 apps:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 lock:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 circle:'<circle cx="12" cy="12" r="9"/>',
 alert:'<circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 3v1"/>',
 arrow:'<path d="m9 18 6-6-6-6"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-8z"/>',
 journal:'<path d="M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 plus:'<path d="M12 5v14m-7-7h14"/>',
 layers:'<path d="m12 3 10 5-10 5-10-5zM2 13l10 5 10-5M2 18l10 5 10-5"/>'
};
const icon=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
const statusNames={done:'Validé',doing:'En cours',review:'À qualifier',blocked:'Bloqué',todo:'À faire',unknown:'À vérifier',cancelled:'Annulé'};
const statusIcon={done:'check',doing:'clock',review:'alert',blocked:'lock',todo:'circle',unknown:'alert',cancelled:'alert'};
const badge=(status,label=statusNames[status])=>'<span class="badge '+status+'"><i></i>'+esc(label)+'</span>';
const projections=()=>projectAll(roadmaps,tickets);
let state={view:'dashboard',roadmap:null,ticketFilter:'all',search:'',journal:[...checkpoints]};
const views=[['dashboard','Cockpit'],['roadmap','Roadmaps'],['ticket','Tickets'],['apps','Apps'],['settings','Réglages']];
const ticketByNum=n=>tickets.find(t=>t.number===n);
const ticketLabel=t=>t.state==='closed'&&ticketState(t)==='done'?'Terminé':statusNames[ticketState(t)];
const formatDate=at=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(new Date(at));
const btn=(action,body,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+attrs+'>'+body+'</button>';
const heading=(label,title,desc)=>'<section class="intro"><div class="eyebrow">'+esc(label)+'</div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></section>';
const section=(name,body,extra='')=>'<section class="section"><div class="section-title"><h2>'+esc(name)+'</h2>'+extra+'</div>'+body+'</section>';
const link=(action,label)=>btn(action,esc(label)+icon('arrow'),'linkbtn');
const progress=r=>'<div class="progress-header"><span>'+r.donePhases+' / '+r.phases.length+' phases validées</span><b>'+ (r.progress===null?'—':r.progress+' %')+'</b></div><div class="progress" role="progressbar" aria-label="Phases validées" aria-valuenow="'+(r.progress??0)+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+(r.progress??0)+'%"></i></div>';
const chips=r=>'<div class="tagrow">'+r.apps.map(a=>'<span class="chip">'+esc(a)+'</span>').join('')+'</div>';
function phaseRows(r){return '<div class="phase-list">'+r.phases.map(p=>btn('phase:'+r.id+':'+p.id,icon(statusIcon[p.status],p.status)+'<div class="phase-name">'+esc(p.title)+'<small>'+p.completed+'/'+p.total+' critères · '+statusNames[p.status]+'</small></div><span class="tag">'+esc(p.tag)+'</span>','phase-row')).join('')+'</div>'}
function roadmapCard(r,expanded=false){return '<article class="card '+(expanded?'hero':'')+'"><div class="hero-title"><div><div class="eyebrow">'+esc(r.priority)+' · ROADMAP</div><h2>'+esc(r.title)+'</h2></div>'+badge(r.status)+'</div>'+progress(r)+(expanded?phaseRows(r):'<p class="sub">'+esc(r.description)+'</p>')+btn('roadmap:'+r.id, (expanded?'Ouvrir la roadmap':'Voir les phases')+icon('arrow'),'action')+'</article>'}
function ticketRows(list){return '<div class="list">'+(list.length?list.map(t=>btn('ticket:'+t.number,icon(statusIcon[ticketState(t)],ticketState(t))+'<div class="grow"><b>'+esc(t.title)+'</b><small>Démo #'+t.number+' · '+esc(t.project)+'</small></div>'+badge(ticketState(t),ticketLabel(t))+icon('arrow','chev'),'listrow')).join(''):'<p class="empty">Aucun ticket correspondant.</p>')+'</div>'}
function journalEvents(list=state.journal){return '<div class="timeline">'+[...list].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).map(e=>'<article class="event"><time>'+formatDate(e.at)+' · Démo #'+e.ticket+'</time>'+btn('checkpoint:'+e.id,esc(e.summary))+ '<p>'+esc(e.next)+'</p></article>').join('')+'</div>'}
function stat(label,value,foot,ico,action){return btn(action,'<span class="label">'+esc(label)+icon(ico)+'</span><span class="value">'+value+'</span><span class="foot">'+esc(foot)+'</span>','stat')}
function dashboard(){
 const [r,f]=projections();const active=tickets.filter(t=>ticketState(t)==='doing');const waiting=projections().flatMap(rd=>rd.phases).filter(p=>p.blockedBy.length>0);
 return heading('Espace de développement','Vue d’ensemble','Pilote tes chantiers, sans perdre le fil.')+
 '<div class="grid">'+stat('Roadmaps','2','Chantiers en parallèle','roadmap','view:roadmap')+stat('Tickets actifs',active.length+'<span>en cours</span>','Tickets fictifs','ticket','filter:doing')+stat('Phases validées',r.donePhases+f.donePhases+'<span>/ '+(r.phases.length+f.phases.length)+'</span>','Critères et validations','check','view:roadmap')+stat('Dépendances',waiting.length+'<span>bloquées</span>','À traiter avant livraison','lock','view:roadmap')+'</div>'+
 section('Chantier prioritaire',roadmapCard(r,true),link('view:roadmap','Tout voir'))+
 section('Prochain geste','<div class="card next"><div class="nexticon">'+icon('bolt')+'</div><div><span class="eyebrow">À REPRENDRE</span><p>'+esc(r.next)+'</p>'+link('ticket:9004','Ouvrir le ticket')+'</div></div>')+
 section('Chantier parallèle',roadmapCard(f))+
 section('Derniers checkpoints',journalEvents(),link('journal','Journal'));
}
function roadmapView(){
 const r=projections().find(x=>x.id===state.roadmap);
 if(!r)return heading('Planification','Roadmaps','Une phase n’est verte que lorsque ses critères et preuves sont validés.')+projections().map(r=>roadmapCard(r)).join('');
 return btn('roadmaps-back',icon('back')+' Toutes les roadmaps','back')+heading('Roadmap · '+r.priority,r.title,r.description)+
 '<article class="card hero">'+chips(r)+progress(r)+'<div class="summary-grid"><div class="sub">Tickets terminés<b>'+r.uniqueDone+' / '+r.uniqueTickets.length+'</b></div><div class="sub">Dépendances bloquées<b>'+r.phases.filter(p=>p.blockedBy.length).length+'</b></div></div></article>'+
 section('Phases',r.phases.map(p=>'<article class="card"><div class="title-row"><h3>'+esc(p.tag)+' · '+esc(p.title)+'</h3>'+badge(p.status)+'</div><div class="sub">'+p.completed+' / '+p.total+' critères • '+p.completeTickets+' / '+p.tickets.length+' tickets terminés</div>'+(p.blockedBy.length?'<p class="warning">Dépend de : '+esc(p.blockedBy.map(id=>r.phases.find(q=>q.id===id).title).join(', '))+'</p>':'')+btn('phase:'+r.id+':'+p.id,'Ouvrir la phase'+icon('arrow'),'action')+'</article>').join(''))+
 section('Prochain geste','<div class="card"><p class="sub">'+esc(r.next)+'</p></div>');
}
function matches(t){return (state.ticketFilter==='all'||ticketState(t)===state.ticketFilter)&&(!state.search||[t.number,t.title,t.project].join(' ').toLocaleLowerCase('fr').includes(state.search.toLocaleLowerCase('fr')))}
function ticketView(){return heading('GitHub · Aperçu fictif','Tickets','Retrouve les interventions et leurs roadmaps associées.')+
 '<label class="search">'+icon('search')+'<input id="ticket-search" type="search" aria-label="Rechercher un ticket" placeholder="Nom, app ou numéro" value="'+esc(state.search)+'"></label><div class="tabbar" aria-label="Filtrer les tickets">'+[['all','Tous'],['doing','En cours'],['todo','À faire'],['done','Terminés']].map(([key,l])=>btn('filter:'+key,esc(l),'','aria-pressed="'+(state.ticketFilter===key)+'"')).join('')+'</div><div id="ticket-results">'+ticketRows(tickets.filter(matches))+'</div>'}
function appsView(){return heading('Catalogue · Aperçu fictif','Applications','Les chantiers, les versions et les rôles dans l’écosystème.')+section('Outils et applications','<div class="list">'+apps.map(a=>btn('app:'+a.id,'<span class="app-icon '+esc(a.color)+'">'+esc(a.name.substring(0,2))+'</span><div class="grow"><b>'+esc(a.name)+'</b><small>'+esc(a.role)+' · '+esc(a.version)+'</small></div><span class="chip">'+tickets.filter(t=>t.project===a.id).length+' tickets</span>'+icon('arrow','chev'),'listrow')).join('')+'</div>')}
function settingsView(){return heading('Environnement isolé','Réglages','Candidat FORGE 2.0 · aucune connexion réelle.')+
 '<div class="notice"><b>PROTOTYPE HORS PRODUCTION</b><br>Tout est fictif. Aucun appel réseau, compte, stockage persistant ni mutation GitHub.</div>'+section('Informations','<div class="card"><div class="small-row"><span>Version</span><span>Prototype 01</span></div><div class="small-row"><span>Origine des données</span><span>Fixtures locales</span></div><div class="small-row"><span>Direction artistique</span><span>Graphite / acier · à valider</span></div><div class="small-row"><span>Écriture</span><span>Simulation mémoire</span></div></div>')+section('Journal de travail','<div class="card">'+btn('journal','Consulter le journal'+icon('arrow'),'action')+btn('reset','Réinitialiser les simulations','secondary')+'</div>')}
function render({scroll=true}={}){
 $('nav').innerHTML=views.map(([key,label])=>btn('view:'+key,icon(key)+esc(label),'','aria-current="'+(state.view===key?'page':'false')+'"')).join('');
 $('main').innerHTML=({dashboard,roadmap:roadmapView,ticket:ticketView,apps:appsView,settings:settingsView})[state.view]();
 if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
function openDialog(title,html){$('dialog-title').textContent=title;$('dialog-content').innerHTML='<div class="dialog-grid">'+html+'</div>';if(!$('detail').open)$('detail').showModal();$('detail').scrollTop=0;}
function closeDialog(){if($('detail').open)$('detail').close()}
function phaseDetail(r,p){
 const gates=p.gates||[];
 const gateStatus=g=>g.status==='failed'?'blocked':g.status==='passed'&&typeof g.evidence==='string'&&g.evidence.trim()?'done':'review';
 openDialog(p.tag+' · '+p.title,badge(p.status)+'<p>'+p.completed+' / '+p.total+' critères validés.</p>'+
 (p.blockedBy.length?'<div class="notice">Bloquée par : '+esc(p.blockedBy.map(id=>r.phases.find(q=>q.id===id).title).join(', '))+'</div>':'')+
 section('Tickets liés',ticketRows(p.tickets.map(ticketByNum).filter(Boolean))+(p.missing?'<p class="warning">'+p.missing+' ticket(s) non récupéré(s) : la phase reste à vérifier.</p>':''))+
 section('Validations',gates.length?'<div class="card">'+gates.map(g=>'<div class="gate">'+icon(statusIcon[gateStatus(g)],gateStatus(g))+'<div>'+esc(g.name)+'<small>'+esc(g.evidence??'Preuve attendue')+'</small></div>'+badge(gateStatus(g))+'</div>').join('')+'</div>':'<p class="sub">Pas de validation supplémentaire.</p>')+
 btn('roadmap:'+r.id,'Voir la roadmap'+icon('arrow'),'action'))
}
function ticketDetail(t){
 const refs=projections().flatMap(r=>r.phases.filter(p=>p.tickets.includes(t.number)).map(p=>({r,p})));
 const events=state.journal.filter(e=>e.ticket===t.number);
 openDialog('Démo #'+t.number,badge(ticketState(t),ticketLabel(t))+'<h3>'+esc(t.title)+'</h3><p>'+esc(t.project)+' · Ticket fictif, aucune écriture distante.</p>'+
 section('Roadmaps associées',refs.length?'<div class="list">'+refs.map(({r,p})=>btn('phase:'+r.id+':'+p.id,'<div class="grow"><b>'+esc(r.title)+'</b><small>'+esc(p.title)+'</small></div>'+icon('arrow','chev'),'listrow')).join('')+'</div>':'<p>Non rattaché.</p>')+
 section('Checkpoints',events.length?journalEvents(events):'<p>Pas encore de checkpoint.</p>')+btn('new-checkpoint:'+t.number,icon('plus')+' Simuler un checkpoint','action'))
}
function checkpointDetail(e){openDialog('Checkpoint · Démo #'+e.ticket,'<h3>'+esc(e.summary)+'</h3><p>'+formatDate(e.at)+'</p>'+[['Tests',e.tests],['Décision',e.decision],['Risques / limites',e.risks],['Référence',e.reference],['Prochaine action',e.next]].map(([label,v])=>'<div class="card"><div class="eyebrow">'+esc(label)+'</div><p>'+esc(v)+'</p></div>').join('')+btn('ticket:'+e.ticket,'Retour au ticket'+icon('arrow'),'action'))}
function newCheckpoint(n){
 const fields=[['summary','Avancée'],['tests','Tests et résultats'],['decision','Décisions'],['risks','Risques et limites'],['reference','Référence fictive'],['next','Prochaine action']];
 openDialog('Nouveau checkpoint','<div class="notice">Simulation uniquement · conservée en mémoire jusqu’au rechargement.</div><form class="form-grid" id="checkpoint-form">'+fields.map(([name,label])=>'<div class="field"><label for="cp-'+name+'">'+esc(label)+'</label><textarea id="cp-'+name+'" name="'+name+'" required maxlength="2000" rows="2"></textarea></div>').join('')+'<div id="form-error" class="error" role="alert"></div><button class="action" type="submit">Ajouter à la chronologie '+icon('check')+'</button></form>');
 $('checkpoint-form').addEventListener('submit',e=>{e.preventDefault();try{const fields=Object.fromEntries(new FormData(e.target));state.journal=appendCheckpoint(state.journal,{...fields,id:'sim-'+Date.now()+'-'+state.journal.length,at:new Date().toISOString(),ticket:n});ticketDetail(ticketByNum(n));render({scroll:false});}catch(err){$('form-error').textContent='Le checkpoint est incomplet ou invalide.'}});
}
function openJournal(){openDialog('Journal des chantiers', '<p>Chronologie fictive et simulations de cette session.</p>'+journalEvents())}
function onAction(action){
 const [kind,a,b]=action.split(':');
 if(kind==='view'){closeDialog();state.view=a;if(a==='roadmap')state.roadmap=null;if(a==='ticket'){state.ticketFilter='all';state.search=''}render();}
 else if(kind==='roadmap'){closeDialog();state.view='roadmap';state.roadmap=a;render();}
 else if(kind==='roadmaps-back'){state.roadmap=null;render()}
 else if(kind==='phase'){const r=projections().find(x=>x.id===a);const p=r?.phases.find(x=>x.id===b);if(p)phaseDetail(r,p)}
 else if(kind==='ticket'){const t=ticketByNum(Number(a));if(t)ticketDetail(t)}
 else if(kind==='filter'){closeDialog();state.view='ticket';state.ticketFilter=a;render();}
 else if(kind==='app'){const app=apps.find(x=>x.id===a);if(app)openDialog(app.name,'<div class="card"><h3>'+esc(app.role)+'</h3><p>'+esc(app.version)+'</p><p>Version illustrative ; la vérification réelle de release sera raccordée ultérieurement.</p></div>'+section('Tickets',ticketRows(tickets.filter(t=>t.project===a)))+section('Roadmaps associées',projections().filter(r=>r.apps.includes(a)).map(r=>btn('roadmap:'+r.id,esc(r.title)+icon('arrow'),'action')).join('')||'<p>Aucune roadmap.</p>'))}
 else if(kind==='checkpoint'){const e=state.journal.find(x=>x.id===a);if(e)checkpointDetail(e)}
 else if(kind==='new-checkpoint')newCheckpoint(Number(a));
 else if(kind==='journal')openJournal();
 else if(kind==='reset'){state.journal=[...checkpoints];render();openDialog('Simulation réinitialisée','<p>Les checkpoints fictifs initiaux ont été restaurés. Aucun élément réel n’a été modifié.</p>')}
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-action]');if(el)onAction(el.dataset.action)});
document.addEventListener('input',e=>{if(e.target.id==='ticket-search'){state.search=e.target.value;$('ticket-results').innerHTML=ticketRows(tickets.filter(matches))}});
$('close').addEventListener('click',closeDialog);
$('detail').addEventListener('click',e=>{if(e.target===$('detail'))closeDialog()});
render();
