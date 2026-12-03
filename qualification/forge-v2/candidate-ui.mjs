import {readPublicIssues,readOnlyProjection,snapshotHealth} from './live-source.mjs';
import {catalogForSnapshot} from './roadmap-catalog.mjs';
import {ticketState} from './engine.mjs';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={done:'Validé',doing:'En cours',review:'À qualifier',blocked:'Bloqué',todo:'À faire',unknown:'À vérifier',cancelled:'Annulé',standby:'Stand-by'};
const nav=[['cockpit','⌘','Cockpit'],['roadmaps','⎇','Roadmaps'],['tickets','▤','Tickets'],['apps','▦','Apps'],['settings','⚙','Réglages']];
const modules=[['roadmaps','⎇','Roadmaps','Phases, preuves et dépendances'],['tickets','▤','Tickets','Rechercher et filtrer'],['apps','▦','Applications','Chantiers par application'],['journal','◷','Journal','Historique sur GitHub']];
const roles={FORGE:'Pilotage',STUDIO:'Design',LAB:'Qualification',BLOCKS:'Modules',LINK:'Infrastructure',CORTEX:'Organisation',CENTER:'Cockpit personnel',ALLURE:'Vestiaire',RITUELS:'Soins','REPÈRE':'Inventaire',VAULT:'Gaming',FLUX:'Budget',TABLE:'Cuisine',ARCHIVES:'Documents',HOME:'Foyer'};
const state={view:'cockpit',roadmap:null,phase:null,ticket:null,app:null,filter:'all',search:'',snapshot:null,loading:false,health:null};
const badge=(s,label=labels[s])=>'<span class="badge '+esc(s)+'"><i></i>'+esc(label)+'</span>';
const button=(action,body,cls='action',extra='')=>'<button type="button" class="'+cls+'" data-action="'+esc(action)+'" '+extra+'>'+body+'</button>';
const linkIssue=(n,label='Ouvrir sur GitHub')=>Number.isSafeInteger(n)&&n>=40?'<a class="action issue-link" href="https://github.com/Leomgl/forge-app/issues/'+n+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
const h=(k,t,d='')=>'<section class="intro"><div class="eyebrow">'+esc(k)+'</div><h1>'+esc(t)+'</h1>'+(d?'<p>'+esc(d)+'</p>':'')+'</section>';
const section=(t,body)=>'<section class="section"><div class="section-title"><h2>'+esc(t)+'</h2></div>'+body+'</section>';
const back=(a,t)=>button(a,'‹ '+esc(t),'back');
const value=n=>n==null?'—':esc(n);
const fmt=at=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(new Date(at));
const projection=()=>readOnlyProjection(state.snapshot,catalogForSnapshot(state.snapshot));
const isFresh=p=>!state.loading&&p.health==='fresh';
const available=p=>isFresh(p)?p.tickets:[];
const currentStatus=t=>t.standby?'standby':ticketState(t);
const ticketLabel=t=>currentStatus(t)==='done'?'Terminé':labels[currentStatus(t)];
const stats=(label,n,sub,action)=>button(action,'<span class="label">'+esc(label)+'</span><span class="value">'+value(n)+'</span><span class="foot">'+esc(sub)+'</span>','stat');
function progress(r){return '<div class="progress-header"><span>'+value(r.donePhases)+' / '+r.phases.length+' phases validées</span><b>'+value(r.progress)+(r.progress==null?'':' %')+'</b></div>'+(r.progress==null?'<div class="progress unknown-progress" aria-label="Progression indisponible"></div>':'<div class="progress" role="progressbar" aria-label="Phases validées" aria-valuenow="'+r.progress+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+r.progress+'%"></i></div>')}
function roadmapCard(r,expanded=false){return '<article class="card '+(expanded?'hero':'')+'"><div class="hero-title"><div><div class="eyebrow">'+esc(r.priority)+' · ROADMAP</div><h2>'+esc(r.title)+'</h2></div>'+badge(r.status)+'</div>'+progress(r)+(expanded?r.phases.map(p=>button('phase:'+r.id+':'+p.id,'<span class="tag">'+esc(p.tag)+'</span><span class="phase-name">'+esc(p.title)+'<small>'+value(p.completed)+'/'+p.total+' critères · '+labels[p.status]+'</small></span><span aria-hidden="true">›</span>','phase-row')).join(''):'<p class="sub">'+esc(r.description)+'</p>')+button('roadmap:'+r.id,'Ouvrir la roadmap ›')+'</article>'}
function ticketRows(list){return '<div class="list">'+(list.length?list.map(t=>button('ticket:'+t.number,'<div class="grow"><b>'+esc(t.title)+'</b><small>#'+t.number+' · '+esc(t.project)+' · '+esc(t.priority)+'</small></div>'+badge(currentStatus(t),ticketLabel(t))+'<span aria-hidden="true">›</span>','listrow')).join(''):'<p class="empty">'+(state.health==='fresh'&&!state.loading?'Aucun ticket correspondant.':'Tickets indisponibles · actualise la lecture.')+'</p>')+'</div>'}
function moduleCards(){return '<div class="module-grid">'+modules.map(([id,ico,title,desc])=>button('view:'+id,'<span class="module-icon" aria-hidden="true">'+ico+'</span><b>'+title+'</b><small>'+desc+'</small>','module-card')).join('')+'</div>'}
function cockpit(p){
 const rs=p.roadmaps, fresh=isFresh(p), count=fresh?p.counts:null, done=fresh?rs.reduce((n,r)=>n+r.donePhases,0):null, blocked=fresh?rs.flatMap(r=>r.phases).filter(p=>p.status==='blocked').length:null;
 return h('Development control','Cockpit','Vue opérationnelle · FORGE 2.0')+'<div class="grid">'+stats('Roadmaps',rs.length,'Catalogue candidat','view:roadmaps')+stats('Tickets en cours',count?.doing,'Hors stand-by','filter:doing')+stats('Phases validées',done==null?null:done+' / '+rs.reduce((n,r)=>n+r.phases.length,0),'Critères et preuves','view:roadmaps')+stats('Phases bloquées',blocked,'Dépendances ou critères','view:roadmaps')+'</div>'+section('Modules',moduleCards())+section('Chantier prioritaire',roadmapCard(rs[0],true))+section('Prochaine intervention','<article class="card next"><div><div class="eyebrow">À REPRENDRE · CATALOGUE</div><p>'+esc(rs[0].next)+'</p>'+linkIssue(141,'Consulter le ticket maître #141')+'</div></article>')+section('En parallèle',roadmapCard(rs[1]))+section('Journal',button('view:journal','Consulter les fils de développement ›'));
}
function roadmapPage(p){
 const r=p.roadmaps.find(r=>r.id===state.roadmap);
 if(!r)return h('Planification','Roadmaps','Catalogue initial maintenu manuellement · les états de tickets viennent de GitHub.')+p.roadmaps.map(r=>roadmapCard(r)).join('');
 const phase=r.phases.find(p=>p.id===state.phase);
 if(!phase)return back('view:roadmaps','Roadmaps')+h('Roadmap · '+r.priority,r.title,r.description)+roadmapCard(r,true)+section('Références',r.references.map(n=>linkIssue(n,'Ticket #'+n)).join(''))+section('Prochaine intervention','<article class="card"><p class="sub">'+esc(r.next)+'</p></article>');
 const related=new Set([...(phase.tickets||[]),...(phase.references||[])]);
 const rows=available(p).filter(t=>related.has(t.number));
 return back('roadmap:'+r.id,r.title)+h('Phase '+phase.tag,phase.title)+badge(phase.status)+'<div class="card"><p>'+value(phase.completed)+' / '+phase.total+' critères satisfaits.</p>'+(phase.blockedBy.length&&isFresh(p)?'<p class="warning">Dépend de : '+esc(phase.blockedBy.map(id=>r.phases.find(q=>q.id===id).title).join(', '))+'</p>':'')+'</div>'+section('Critères et preuves','<div class="card">'+(phase.gates||[]).map(g=>'<div class="gate"><div>'+esc(g.name)+'<small>'+esc(g.evidence||'Preuve attendue')+'</small></div>'+badge(isFresh(p)?(g.status==='passed'&&g.evidence?'done':g.status==='failed'?'blocked':'review'):'unknown')+'</div>').join('')+'</div>')+section('Tickets d’exécution',ticketRows(rows.filter(t=>phase.tickets.includes(t.number))))+section('Références de suivi',(phase.references||[]).map(n=>linkIssue(n,'Ticket maître #'+n)).join('')||'<p class="sub">Aucune référence distincte.</p>')+(!isFresh(p)?'<div class="notice">Données non confirmées : les statuts restent indisponibles.</div>':'');
}
function matches(t){return (state.filter==='all'||currentStatus(t)===state.filter)&&(!state.search||[t.number,t.title,t.project].join(' ').toLocaleLowerCase('fr').includes(state.search.toLocaleLowerCase('fr')))}
function ticketPage(p){
 const t=available(p).find(t=>t.number===state.ticket);
 if(t){const refs=p.roadmaps.flatMap(r=>r.phases.filter(ph=>ph.tickets.includes(t.number)||(ph.references||[]).includes(t.number)).map(ph=>({r,ph})));return back('view:tickets','Tickets')+h('#'+t.number,t.title,t.project+' · '+t.priority)+badge(currentStatus(t),ticketLabel(t))+(t.updated_at&&Number.isFinite(Date.parse(t.updated_at))?'<p class="sub">Dernière modification GitHub : '+fmt(t.updated_at)+'</p>':'')+linkIssue(t.number)+section('Roadmaps et phases liées',refs.length?refs.map(({r,ph})=>button('phase:'+r.id+':'+ph.id,esc(r.title)+' · '+esc(ph.tag)+' '+esc(ph.title)+' ›')).join(''):'<p class="sub">Pas encore rattaché à une roadmap.</p>')+section('Checkpoints','<article class="card"><p class="sub">Le journal historique reste dans GitHub. Les checkpoints structurés seront raccordés dans la prochaine phase.</p>'+linkIssue(t.number,'Lire la discussion originale')+'</article>');}
 return h('GitHub · Lecture seule','Tickets','Archives avant #40 et pull requests exclues.')+'<label class="search"><input id="ticket-search" type="search" aria-label="Rechercher un ticket" placeholder="Nom, app ou numéro" value="'+esc(state.search)+'"></label><div class="tabbar" aria-label="Filtres">'+[['all','Tous'],['doing','En cours'],['todo','À faire'],['done','Terminés'],['standby','Stand-by'],['cancelled','Annulés']].map(([id,t])=>button('filter:'+id,esc(t),'','aria-pressed="'+(state.filter===id)+'"')).join('')+'</div><div id="ticket-results">'+ticketRows(available(p).filter(matches).sort((a,b)=>b.number-a.number))+'</div>';
}
function appsPage(p){
 const known=[...new Set([...Object.keys(roles),...available(p).map(t=>t.project)])].sort((a,b)=>a.localeCompare(b,'fr'));
 if(state.app&&known.includes(state.app)){const app=state.app;return back('view:apps','Applications')+h('Fiche application',app,Object.hasOwn(roles,app)?roles[app]:'Catégorie GitHub')+'<div class="notice">Versions et déploiements non vérifiés dans ce candidat.</div>'+section('Tickets associés',ticketRows(available(p).filter(t=>t.project===app)))+section('Roadmaps',p.roadmaps.filter(r=>r.apps.includes(app)).map(r=>button('roadmap:'+r.id,esc(r.title)+' ›')).join('')||'<p class="sub">Aucune roadmap rattachée.</p>');}
 return h('Catalogue','Applications','Accéder aux chantiers par application ; aucun état de déploiement supposé.')+'<div class="list">'+known.map(a=>button('app:'+a,'<span class="app-icon">'+esc(a.slice(0,2))+'</span><span class="grow"><b>'+esc(a)+'</b><small>'+esc(Object.hasOwn(roles,a)?roles[a]:'Catégorie GitHub')+'</small></span><span class="chip">'+value(isFresh(p)?p.tickets.filter(t=>t.project===a).length:null)+' tickets</span>','listrow')).join('')+'</div>';
}
function journal(){return h('Continuité','Journal','Accès aux fils originaux : aucun checkpoint fictif dans ce candidat.')+section('Tickets maîtres',linkIssue(146,'FORGE 2.0 · #146')+linkIssue(141,'BLOCKS · #141')+linkIssue(145,'LINK · #145')+linkIssue(135,'Raccordements · #135'))+'<div class="notice">Lecture du journal structuré et édition de checkpoints : prochaine étape. Aucun formulaire d’écriture actif.</div>'}
function settings(){return h('Hors production','Réglages','Candidat A · INFRA · logo définitif fourni par Léo')+'<div class="card"><img class="settings-logo" alt="Logo FORGE, enclume noire et canal orange" src="/forge-candidate/logo.webp"><div class="small-row"><span>Source</span><span>GitHub public · GET</span></div><div class="small-row"><span>Écriture</span><span>Désactivée</span></div><div class="small-row"><span>Catalogue</span><span>Révision manuelle</span></div><div class="small-row"><span>Production</span><span>Intacte</span></div></div>'+button('refresh','Actualiser les tickets')+button('view:journal','Consulter le journal ›')+'<a class="action issue-link" href="/">Retour à STUDIO</a>'}
const errorMessages={rate_limited:'Limite GitHub atteinte.',http_error:'Réponse GitHub non disponible.',invalid_response:'Réponse invalide.',pagination_overlap:'Pagination incohérente.',invalid_pagination:'Pagination invalide.',page_limit:'Limite de lecture atteinte.',aborted:'Lecture interrompue.',unavailable:'GitHub inaccessible depuis cet appareil.'};
function render(scroll=false){
 const p=projection();state.health=p.health;
 const fresh=isFresh(p);
 $('source').innerHTML=state.loading?'Lecture GitHub en cours…':fresh?'GitHub · Lecture seule · '+fmt(p.observedAt)+' · '+p.counts.total+' tickets (hors archives et PR)':p.health==='stale'?'Lecture périmée · Actualise pour revoir les indicateurs.':esc(errorMessages[state.snapshot?.error]||'Données non confirmées.')+' · Indicateurs masqués.';
 $('source').className='source '+(fresh?'fresh':'pending');
 $('refresh').disabled=state.loading;
 $('nav').innerHTML=nav.map(([id,ico,title])=>button('view:'+id,'<span aria-hidden="true" class="nav-glyph">'+ico+'</span>'+title,'','aria-current="'+(state.view===id?'page':'false')+'"')).join('');
 const view={cockpit:()=>cockpit(p),roadmaps:()=>roadmapPage(p),tickets:()=>ticketPage(p),apps:()=>appsPage(p),journal,settings}[state.view];
 $('main').innerHTML=view();
 if(scroll)window.scrollTo(0,0);
}
async function refresh(){
 if(state.loading)return;
 state.loading=true;state.snapshot=null;render();
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
 try{state.snapshot=await readPublicIssues({fetcher:globalThis.fetch.bind(globalThis),signal:controller.signal});}
 catch{state.snapshot=null;}
 finally{clearTimeout(timeout);state.loading=false;render();}
}
function action(raw){
 const [kind,...args]=raw.split(':'),a=args.join(':');
 if(kind==='refresh')return refresh();
 if(kind==='view'&&['cockpit','roadmaps','tickets','apps','settings','journal'].includes(a)){state.view=a;state.roadmap=state.phase=state.ticket=state.app=null;state.filter='all';state.search='';}
 else if(kind==='roadmap'){state.view='roadmaps';state.roadmap=a;state.phase=null;}
 else if(kind==='phase'){state.view='roadmaps';[state.roadmap,state.phase]=args;}
 else if(kind==='ticket'){state.view='tickets';state.ticket=Number(a);}
 else if(kind==='filter'&&['all','doing','todo','done','standby','cancelled'].includes(a)){state.view='tickets';state.ticket=null;state.filter=a;state.search='';}
 else if(kind==='app'){state.view='apps';state.app=a;}
 else return;
 render(true);
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-action]');if(el)action(el.dataset.action)});
document.addEventListener('input',e=>{if(e.target.id==='ticket-search'){state.search=e.target.value;$('ticket-results').innerHTML=ticketRows(available(projection()).filter(matches).sort((a,b)=>b.number-a.number));}});
function checkFreshness(){if(!state.loading&&snapshotHealth(state.snapshot)!==state.health)render();}
document.addEventListener('visibilitychange',checkFreshness);
setInterval(checkFreshness,1000);
render();refresh();
