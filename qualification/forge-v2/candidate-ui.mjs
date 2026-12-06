import {readPublicIssues,readOnlyProjection,snapshotHealth} from './live-source.mjs';
import {catalogForSnapshot} from './roadmap-catalog.mjs';
import {ticketState} from './engine.mjs';
import {readJournal,journalHealth} from './journal.mjs';
import {REGISTRY_TICKET} from './registry.mjs';
import {readProductionLedger,productionProjection,productionSignature,PRODUCTION_LEDGER_SOURCE} from './production-ledger.mjs';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={done:'Validé',doing:'En cours',review:'À qualifier',blocked:'Bloqué',todo:'À faire',unknown:'À vérifier',cancelled:'Annulé',standby:'Stand-by'};
const nav=[['cockpit','⌘','Cockpit'],['roadmaps','⎇','Roadmaps'],['tickets','▤','Tickets'],['apps','▦','Apps'],['settings','⚙','Réglages']];
const modules=[['roadmaps','⎇','Roadmaps','Phases, preuves et dépendances'],['production','◈','Production','Lots, réservations et livraisons'],['tickets','▤','Tickets','Rechercher et filtrer'],['apps','▦','Applications','Chantiers par application'],['journal','◷','Journal','Checkpoints et reprise'],['decisions','✓','Décisions','Validations consignées'],['deliveries','⇧','Livraisons','Releases et recettes']];
const roles={FORGE:'Pilotage',STUDIO:'Design',LAB:'Qualification',BLOCKS:'Modules',LINK:'Infrastructure',CORTEX:'Organisation',CENTER:'Cockpit personnel',ALLURE:'Vestiaire',RITUELS:'Soins','REPÈRE':'Inventaire',VAULT:'Gaming',FLUX:'Budget',TABLE:'Cuisine',ARCHIVES:'Documents',HOME:'Foyer'};
const state={generation:'core',view:'cockpit',roadmap:null,phase:null,ticket:null,app:null,filter:'all',search:'',snapshot:null,loading:false,health:null,journal:null,journalLoading:false,journalState:null,ticketJournals:new Map(),journalSeq:0,checkpoint:null,production:null,productionLoading:false,productionState:null};
const badge=(s,label=labels[s])=>'<span class="badge '+esc(s)+'"><i></i>'+esc(label)+'</span>';
const button=(action,body,cls='action',extra='')=>'<button type="button" class="'+cls+'" data-action="'+esc(action)+'" '+extra+'>'+body+'</button>';
const linkIssue=(n,label='Ouvrir sur GitHub')=>Number.isSafeInteger(n)&&n>=40?'<a class="action issue-link" href="https://github.com/Leomgl/forge-app/issues/'+n+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
const h=(k,t,d='')=>'<section class="intro"><div class="eyebrow">'+esc(k)+'</div><h1>'+esc(t)+'</h1>'+(d?'<p>'+esc(d)+'</p>':'')+'</section>';
const section=(t,body)=>'<section class="section"><div class="section-title"><h2>'+esc(t)+'</h2></div>'+body+'</section>';
const back=(a,t)=>button(a,'‹ '+esc(t),'back');
const value=n=>n==null?'—':esc(n);
const fmt=at=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(new Date(at));
const registrySnapshot=()=>state.ticketJournals.get(REGISTRY_TICKET)?.snapshot;
const registryData=()=>journalHealth(registrySnapshot())==='fresh'?registrySnapshot()?.registry:null;
const fullProjection=()=>{const r=registryData();return readOnlyProjection(state.snapshot,catalogForSnapshot(state.snapshot,r?.catalog?.roadmaps),{catalogReady:!!r?.catalog});};
const projection=()=>workspaceProjection(fullProjection(),state.generation);

// Read-only generation filter: full registered roadmaps and tickets remain intact.
function workspaceProjection(p,generation){
 const core=p.roadmaps.find(r=>r.id==='core');
 if(!core||generation==='history')return p;
 const ids=new Set([...(core.references||[]),...core.phases.flatMap(ph=>[...(ph.references||[]),...(ph.tickets||[])])]);
 const tickets=p.tickets.filter(t=>ids.has(t.number)||t.project==='CORE');
 const counts=p.counts?{total:tickets.length,doing:tickets.filter(t=>!t.standby&&ticketState(t)==='doing').length,todo:tickets.filter(t=>!t.standby&&ticketState(t)==='todo').length,standby:tickets.filter(t=>t.standby).length,done:tickets.filter(t=>ticketState(t)==='done').length,cancelled:tickets.filter(t=>ticketState(t)==='cancelled').length}:null;
 return {...p,tickets,roadmaps:[core],counts};
}
function inWorkspaceTicket(n){return projection().tickets.some(t=>t.number===n);}
function workspaceSwitch(){return '<section class="card"><div class="eyebrow">GÉNÉRATION DE PRODUCTION</div><div class="tabbar" aria-label="Espace de travail">'+[['core','CORE'],['history','Historique / Écosystème']].map(([id,label])=>button('generation:'+id,label,'','aria-pressed="'+(state.generation===id)+'"')).join('')+'</div><p class="sub">'+(state.generation==='core'?'Nouveau cycle · roadmap et tickets CORE. L’historique reste accessible.':'Tous les chantiers et précédentes générations, sans changement de statut.')+'</p></section>';}

const isFresh=p=>!state.loading&&p.health==='fresh';
const available=p=>isFresh(p)?p.tickets:[];
const currentStatus=t=>t.standby?'standby':ticketState(t);
const ticketLabel=t=>currentStatus(t)==='done'?'Terminé':labels[currentStatus(t)];
const stats=(label,n,sub,action)=>button(action,'<span class="label">'+esc(label)+'</span><span class="value">'+value(n)+'</span><span class="foot">'+esc(sub)+'</span>','stat');
function registryNotice(){
 const s=registrySnapshot(),r=registryData(),busy=state.ticketJournals.get(REGISTRY_TICKET)?.loading;
 if(busy)return '<div class="notice">Lecture du registre des roadmaps…</div>';
 if(r?.catalog)return '<div class="source fresh">Registre GitHub · révision '+r.catalog.revision+' · '+fmt(s.observedAt)+' · '+commentAnchor(r.revisionSource,'Source de la révision')+'</div>';
 return '<div class="notice">'+esc(r?.roadmapErrors?.length?'Conflit ou référence invalide dans le registre.':journalHealth(s)==='stale'?'Registre périmé.':s?.error?errorMessages[s.error]||'Registre indisponible.':'Registre non confirmé.')+' Structure indicative uniquement · progression masquée.</div>';
}
const deliveriesFor=app=>{const r=registryData();return state.health==='fresh'&&r&&!r.deliveryErrors.length?r.releases.filter(d=>(!app||d.data.app===app)&&inWorkspaceTicket(d.data.ticket)):[];};
const proofLabels={passed:'Validé',failed:'Échec',pending:'En attente',unknown:'Non vérifié'};
function deliveryCard(e){
 const d=e.data,dep=d.deployment;
 return '<article class="card"><div class="hero-title"><div><div class="eyebrow">'+esc(d.app)+' · '+(d.environment==='candidate'?'CANDIDAT':'PRODUCTION')+'</div><h2>'+esc(d.version)+'</h2></div>'+badge(dep.status==='observed'?'done':dep.status==='preview'?'review':'unknown',dep.status==='observed'?'Déploiement constaté':dep.status==='preview'?'Preview uniquement':dep.status==='not_deployed'?'Non déployé':'Non vérifié')+'</div>'+
 '<div class="small-row"><span>Tests</span><span>'+esc(proofLabels[d.tests.status])+'</span></div><p class="sub">'+esc(d.tests.evidence||'Preuve attendue')+'</p>'+
 '<div class="small-row"><span>Recette propriétaire</span><span>'+esc(proofLabels[d.acceptance.status])+'</span></div><p class="sub">'+esc(d.acceptance.evidence||'Preuve attendue')+'</p>'+
 '<p class="sub">'+esc(dep.evidence||'Aucune preuve de déploiement')+(dep.observedAt?' · constat '+fmt(dep.observedAt):'')+'</p><p class="sub">Commit '+esc(d.commit.slice(0,12))+' · #'+d.ticket+'</p><p class="sub">'+esc(d.notes)+'</p>'+commentAnchor(e.url,'Preuve consignée')+button('ticket:'+d.ticket,'Voir le ticket ›')+'</article>';
}
function deliveriesPage(app=null){
 const r=registryData(),list=deliveriesFor(app);
 return (!app?h('Suivi des livraisons','Releases & recettes','Déploiement constaté à la date indiquée, distinct d’une recette ou de tests réussis.'):'')+
 (!r||state.health!=='fresh'?'<div class="notice">Registre des livraisons indisponible ou périmé.</div>':r.deliveryErrors.length?'<div class="notice">Preuves de livraison contradictoires ou invalides. Indicateurs masqués.</div>':list.length?list.map(deliveryCard).join(''):'<p class="sub">Aucune preuve structurée enregistrée pour cette application ; aucun état de production déduit.</p>');
}
function decisionsPage(){
 const j=state.journal;
 const list=state.health==='fresh'&&journalUsable(j)?j.entries.filter(e=>!e.superseded&&e.data.kind==='validation'):[];
 return h('Gouvernance','Décisions','Validations explicites consignées dans les checkpoints · elles ne déclenchent aucun déploiement.')+journalNotice(j,state.journalLoading)+checkpointRows(list)+button('view:journal','Ouvrir tout le journal ›');
}
function progress(r){return '<div class="progress-header"><span>'+value(r.donePhases)+' / '+r.phases.length+' phases validées</span><b>'+value(r.progress)+(r.progress==null?'':' %')+'</b></div>'+(r.progress==null?'<div class="progress unknown-progress" aria-label="Progression indisponible"></div>':'<div class="progress" role="progressbar" aria-label="Phases validées" aria-valuenow="'+r.progress+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+r.progress+'%"></i></div>')}
function roadmapCard(r,expanded=false){return '<article class="card '+(expanded?'hero':'')+'"><div class="hero-title"><div><div class="eyebrow">'+esc(r.priority)+' · ROADMAP</div><h2>'+esc(r.title)+'</h2></div>'+badge(r.status)+'</div>'+progress(r)+(expanded?r.phases.map(p=>button('phase:'+r.id+':'+p.id,'<span class="tag">'+esc(p.tag)+'</span><span class="phase-name">'+esc(p.title)+'<small>'+value(p.completed)+'/'+p.total+' critères · '+labels[p.status]+'</small></span><span aria-hidden="true">›</span>','phase-row')).join(''):'<p class="sub">'+esc(r.description)+'</p>')+button('roadmap:'+r.id,'Ouvrir la roadmap ›')+'</article>'}
function ticketRows(list){return '<div class="list">'+(list.length?list.map(t=>button('ticket:'+t.number,'<div class="grow"><b>'+esc(t.title)+'</b><small>#'+t.number+' · '+esc(t.project)+' · '+esc(t.priority)+'</small></div>'+badge(currentStatus(t),ticketLabel(t))+'<span aria-hidden="true">›</span>','listrow')).join(''):'<p class="empty">'+(state.health==='fresh'&&!state.loading?'Aucun ticket correspondant.':'Tickets indisponibles · actualise la lecture.')+'</p>')+'</div>'}
function moduleCards(){return '<div class="module-grid">'+modules.map(([id,ico,title,desc])=>button('view:'+id,'<span class="module-icon" aria-hidden="true">'+ico+'</span><b>'+title+'</b><small>'+desc+'</small>','module-card')).join('')+'</div>'}
const kinds={progress:'Avancée',validation:'Validation',blocked:'Blocage',release:'Livraison',correction:'Correction'};
const journalUsable=j=>['fresh','window'].includes(journalHealth(j));
function checkpointRows(entries){entries=entries.filter(e=>inWorkspaceTicket(e.data.ticket));return entries.length?'<div class="list">'+entries.map(e=>button('checkpoint:'+e.data.id,'<span class="grow"><small>'+esc(kinds[e.data.kind])+' · #'+e.data.ticket+' · '+fmt(e.createdAt)+'</small><b>'+esc(e.data.summary)+'</b><small>'+esc(e.superseded?'Corrigé par une autre entrée':e.data.next)+'</small></span><span aria-hidden="true">›</span>','listrow')).join('')+'</div>':'<p class="sub">Aucun checkpoint structuré dans cette lecture.</p>'}
function commentAnchor(url,label){return '<a class="action issue-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'}
function journalNotice(j,loading=false){
 const health=journalHealth(j);
 if(loading)return '<div class="notice">Lecture du journal en cours…</div>';
 if(!journalUsable(j))return '<div class="notice">'+esc(health==='stale'?'Journal périmé. Actualise pour revoir les checkpoints.':errorMessages[j?.error]||'Journal indisponible.')+'</div>';
 return '<p class="sub">'+(health==='window'?'Fenêtre des '+j.scanned+' commentaires récents, historique non exhaustif.':'Lecture complète des commentaires de ce périmètre.')+' · '+fmt(j.observedAt)+'</p>'+(j.conflicts.length||j.rejected.length?'<div class="notice">'+j.conflicts.length+' identifiant(s) en conflit · '+j.rejected.length+' entrée(s) invalide(s) ou modifiée(s). Aucun contenu ambigu affiché comme valide.</div>':'');
}
function recentCheckpoints(match=()=>true){
 if(state.health!=='fresh')return '<p class="sub">Actualise les tickets pour vérifier le journal.</p>';
 if(!journalUsable(state.journal))return journalNotice(state.journal,state.journalLoading);
 return checkpointRows(state.journal.entries.filter(match).slice(0,3))+(journalHealth(state.journal)==='window'?'<p class="sub">Parmi les commentaires récents uniquement.</p>':'');
}
function nextAction(r){
 if(state.health!=='fresh'||!registryData()?.catalog)return '<div class="notice">Prochaine intervention non confirmée. '+linkIssue(r.references[0],'Lire le ticket maître')+'</div>';
 const j=state.journal;
 const entry=state.health==='fresh'&&!!registryData()?.catalog&&journalUsable(j)&&!j.conflicts.length&&!j.rejected.length?j.entries.find(e=>!e.superseded&&e.data.phases.some(a=>a.roadmap===r.id&&r.phases.some(p=>p.id===a.phase))):null;
 if(entry)return '<article class="card next"><div><div class="eyebrow">DERNIER CHECKPOINT VISIBLE · #'+entry.data.ticket+'</div><p>'+esc(entry.data.next)+'</p>'+button('checkpoint:'+entry.data.id,'Voir la source ›')+'</div></article>';
 return '<article class="card next"><div><div class="eyebrow">À REPRENDRE · CATALOGUE</div><p>'+esc(r.next)+'</p>'+linkIssue(r.references[0],'Consulter le ticket maître #'+r.references[0])+'</div></article>';
}
function ticketJournal(t){
 const record=state.ticketJournals.get(t.number),j=record?.snapshot;
 return journalNotice(j,record?.loading)+
 (journalUsable(j)?checkpointRows(j.entries)+legacyRows(j.legacy):'')+
 button('load-journal:'+t.number,'Actualiser les checkpoints')+
 linkIssue(t.number,'Lire la discussion originale');
}
function legacyRows(entries){entries=entries.filter(e=>inWorkspaceTicket(e.ticket));return entries.length?section('Historique non structuré','<div class="card"><p class="sub">Commentaires préexistants, sans interprétation de leurs validations.</p>'+entries.map(e=>commentAnchor(e.url,'#'+e.ticket+' · '+e.title)).join('')+'</div>'):''}
function getCheckpoint(id){
 const sources=[state.journal,...[...state.ticketJournals.values()].map(x=>x.snapshot)].filter(journalUsable);
 const records=sources.flatMap(j=>j.entries.filter(e=>e.data.id===id));
 if(sources.some(j=>j.conflicts.includes(id))||new Set(records.map(e=>JSON.stringify(e.data))).size>1)return null;
 return records[0]||null;
}
function checkpointDetail(p,e){
 const d=e.data;
 return back('view:journal','Journal')+h(kinds[d.kind]+' · #'+d.ticket,d.summary,'Consigné le '+fmt(e.createdAt))+
 (e.superseded?'<div class="notice">Ce checkpoint a été corrigé par une entrée ultérieure. L’original est conservé.</div>':'')+
 [['Tests et preuves',d.tests],['Décision',d.decision],['Risques / limites',d.risks],['Références',d.reference],['Prochaine intervention',d.next]].map(([label,v])=>'<article class="card cp-field"><div class="eyebrow">'+label+'</div><p>'+esc(v)+'</p></article>').join('')+
 section('Phases liées',d.phases.map(a=>{const r=p.roadmaps.find(r=>r.id===a.roadmap);const ph=r?.phases.find(x=>x.id===a.phase);return ph?button('phase:'+r.id+':'+ph.id,esc(r.title)+' · '+esc(ph.tag)+' '+esc(ph.title)+' ›'):'<p class="sub">'+esc(a.roadmap+' / '+a.phase)+' · référence non résolue.</p>'}).join('')||'<p class="sub">Aucune phase déclarée.</p>')+
 button('ticket:'+d.ticket,'Ouvrir le ticket #'+d.ticket+' ›')+commentAnchor(e.url,'Commentaire GitHub original');
}
const laneLabels={BUILD:'Construction',PATCH:'Correctifs',CORE:'Infrastructure',QA:'Qualification'};
const modeLabels={work:'Lot de travail',release:'Livraison exclusive',registry:'Registre exclusif'};
function productionPage(p){
 const pr=productionProjection(state.production),roadmap=p.roadmaps.find(r=>r.id==='prod');
 const source=commentAnchor(PRODUCTION_LEDGER_SOURCE,'Source · production/coordination-v1');
 const sourceInfo=pr.observedAt&&Number.isFinite(Date.parse(pr.observedAt))?' · constat '+fmt(pr.observedAt):'';
 const notice=state.productionLoading?'<div class="notice" role="status">Lecture du registre des réservations…</div>':
 pr.health==='fresh'?'<div class="source fresh">Registre des réservations · r'+pr.revision+sourceInfo+' · blob '+esc(pr.sha.slice(0,12))+'</div>':
 '<div class="notice">'+esc(pr.health==='stale'?'Lecture des réservations périmée. Aucun statut confirmé.':(errorMessages[pr.error]||'Registre des réservations indisponible.'))+esc(sourceInfo)+' · indicateurs masqués.</div>';
 const laneCards=pr.health==='fresh'&&!state.productionLoading?pr.lanes.map(l=>'<div class="card prod-lane"><div><b>'+esc(l.lane)+'</b><small>'+esc(laneLabels[l.lane])+'</small></div><div>'+badge('doing',l.active+' actif'+(l.active===1?'':'s'))+' '+badge(l.stale?'blocked':'unknown',l.stale+' expiré'+(l.stale===1?'':'s'))+'</div></div>').join(''):'';
 const claims=pr.health==='fresh'&&!state.productionLoading?pr.claims.map(c=>'<article class="card prod-claim"><div class="hero-title"><div><div class="eyebrow">'+esc(c.lane)+' · '+esc(modeLabels[c.mode])+'</div><h2>'+esc(c.repo)+'</h2></div>'+badge(c.status==='active'?'doing':'blocked',c.status==='active'?'Actif':'Expiré · bloquant')+'</div><p>'+esc(c.purpose)+'</p><div class="small-row"><span>Lot</span><span>'+esc(c.id)+'</span></div><div class="small-row"><span>Responsable</span><span>'+esc(c.owner)+'</span></div><div class="small-row"><span>Branche</span><span>'+esc(c.branch)+'</span></div><div class="small-row"><span>Échéance</span><span>'+fmt(c.expiresAt)+'</span></div><p class="sub">Base '+esc(c.baseSha.slice(0,12))+' · réservé le '+fmt(c.createdAt)+'</p><p class="sub">Périmètre : '+esc(c.paths.join(' · '))+'</p>'+button('ticket:'+c.ticket,'Ticket #'+c.ticket+' ›')+'</article>').join(''):'';
 return back('view:cockpit','Cockpit')+h('Pilotage opérationnel','Production Center','Réservations coopératives · suivi des lots et des gates PROD.')+
 notice+source+button('refresh-production','Actualiser les réservations')+
 '<div class="notice">Un verrou expiré reste bloquant jusqu’à réconciliation. Aucun verrou natif GitHub : les anciens fils ne sont pas automatiquement empêchés d’agir. Cette vue est en lecture seule.</div>'+
 (pr.health==='fresh'&&!state.productionLoading?'<div class="grid"><div class="card prod-stat"><small>Actifs</small><b>'+pr.counts.active+'</b></div><div class="card prod-stat"><small>Expirés bloquants</small><b>'+pr.counts.stale+'</b></div></div>'+section('Chaînes de production',laneCards)+section('Réservations réelles',claims||'<p class="sub">Aucune réservation enregistrée à cet instant. Cela ne garantit pas l’absence de travaux non réservés.</p>'):'')+
 section('Industrialisation PROD',roadmap?(registryNotice()+roadmapCard(roadmap,true)):('<p class="sub">Roadmap PROD non confirmée dans le registre.</p>'+linkIssue(195,'Ticket maître PROD #195')))+
 section('Livraisons et décisions',button('view:deliveries','Voir les preuves de livraison ›')+button('view:decisions','Voir les validations consignées ›'));
}
async function loadProduction(){
 if(state.productionLoading)return;
 state.productionLoading=true;state.production=null;if(state.view==='production')render();
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),30000);
 let snapshot=null;
 try{snapshot=await readProductionLedger({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),signal:ctrl.signal});}catch{}
 finally{clearTimeout(timeout);state.productionLoading=false;state.production=snapshot;if(state.view==='production')render();}
}
function cockpit(p){
 const rs=p.roadmaps.filter(r=>r.priority!=='Archivée'), fresh=isFresh(p), count=fresh?p.counts:null, ready=p.catalogReady, done=ready?rs.reduce((n,r)=>n+r.donePhases,0):null, blocked=ready?rs.flatMap(r=>r.phases).filter(p=>p.status==='blocked').length:null;
 const priority=rs.find(r=>r.priority==='Prioritaire')||rs[0];
 return h('Development control','Cockpit','Vue opérationnelle · FORGE 2.0')+'<div class="grid">'+stats('Roadmaps',ready?rs.length:null,'Registre GitHub','view:roadmaps')+stats('Tickets en cours',count?.doing,'Hors stand-by','filter:doing')+stats('Phases validées',done==null?null:done+' / '+rs.reduce((n,r)=>n+r.phases.length,0),'Critères et preuves','view:roadmaps')+stats('Phases bloquées',blocked,'Dépendances ou critères','view:roadmaps')+'</div>'+section('Modules',moduleCards())+registryNotice()+(priority?section('Chantier prioritaire',roadmapCard(priority,true))+section('Prochaine intervention',nextAction(priority)):'')+section('Autres roadmaps',rs.filter(r=>r!==priority).map(r=>roadmapCard(r)).join('')||'<p class="sub">Aucune autre roadmap active.</p>')+section('Derniers checkpoints',recentCheckpoints()+button('view:journal','Ouvrir le journal ›'));
}
function roadmapPage(p){
 const r=p.roadmaps.find(r=>r.id===state.roadmap);
 if(!r)return h('Planification','Roadmaps','Catalogue versionné · les états de tickets viennent de GitHub.')+registryNotice()+p.roadmaps.map(r=>roadmapCard(r)).join('')+(registryData()?.catalog?section('Historique des révisions',registryData().history.slice().reverse().map(v=>commentAnchor(v.url,'Révision '+v.revision+' · '+fmt(v.at))).join('')):'');
 const phase=r.phases.find(p=>p.id===state.phase);
 if(!phase)return back('view:roadmaps','Roadmaps')+h('Roadmap · '+r.priority,r.title,r.description)+registryNotice()+roadmapCard(r,true)+section('Références',r.references.map(n=>linkIssue(n,'Ticket #'+n)).join(''))+section('Prochaine intervention',nextAction(r))+section('Derniers checkpoints',recentCheckpoints(e=>e.data.phases.some(a=>a.roadmap===r.id)));
 const related=new Set([...(phase.tickets||[]),...(phase.references||[])]);
 const rows=available(p).filter(t=>related.has(t.number));
 return back('roadmap:'+r.id,r.title)+h('Phase '+phase.tag,phase.title)+badge(phase.status)+'<div class="card"><p>'+value(phase.completed)+' / '+phase.total+' critères satisfaits.</p>'+(phase.blockedBy.length&&isFresh(p)?'<p class="warning">Dépend de : '+esc(phase.blockedBy.map(id=>r.phases.find(q=>q.id===id).title).join(', '))+'</p>':'')+'</div>'+section('Critères et preuves','<div class="card">'+(phase.gates||[]).map(g=>'<div class="gate"><div>'+esc(g.name)+'<small>'+esc(p.catalogReady?(g.evidence||'Preuve attendue'):'Preuve non confirmée')+'</small></div>'+badge(p.catalogReady?(g.status==='passed'&&g.evidence?'done':g.status==='failed'?'blocked':'review'):'unknown')+'</div>').join('')+'</div>')+section('Checkpoints de la phase',recentCheckpoints(e=>e.data.phases.some(a=>a.roadmap===r.id&&a.phase===phase.id)))+section('Tickets d’exécution',ticketRows(rows.filter(t=>phase.tickets.includes(t.number))))+section('Références de suivi',(phase.references||[]).map(n=>linkIssue(n,'Ticket maître #'+n)).join('')||'<p class="sub">Aucune référence distincte.</p>')+(!isFresh(p)?'<div class="notice">Données non confirmées : les statuts restent indisponibles.</div>':'');
}
function matches(t){return (state.filter==='all'||currentStatus(t)===state.filter)&&(!state.search||[t.number,t.title,t.project].join(' ').toLocaleLowerCase('fr').includes(state.search.toLocaleLowerCase('fr')))}
function ticketPage(p){
 const t=available(p).find(t=>t.number===state.ticket);
 if(t){const refs=p.roadmaps.flatMap(r=>r.phases.filter(ph=>ph.tickets.includes(t.number)||(ph.references||[]).includes(t.number)).map(ph=>({r,ph})));return back('view:tickets','Tickets')+h('#'+t.number,t.title,t.project+' · '+t.priority)+badge(currentStatus(t),ticketLabel(t))+(t.updated_at&&Number.isFinite(Date.parse(t.updated_at))?'<p class="sub">Dernière modification GitHub : '+fmt(t.updated_at)+'</p>':'')+linkIssue(t.number)+section('Roadmaps et phases liées',refs.length?refs.map(({r,ph})=>button('phase:'+r.id+':'+ph.id,esc(r.title)+' · '+esc(ph.tag)+' '+esc(ph.title)+' ›')).join(''):'<p class="sub">Pas encore rattaché à une roadmap.</p>')+section('Checkpoints',ticketJournal(t));}
 return h('GitHub · Lecture seule','Tickets','Archives avant #40 et pull requests exclues.')+'<label class="search"><input id="ticket-search" type="search" aria-label="Rechercher un ticket" placeholder="Nom, app ou numéro" value="'+esc(state.search)+'"></label><div class="tabbar" aria-label="Filtres">'+[['all','Tous'],['doing','En cours'],['todo','À faire'],['done','Terminés'],['standby','Stand-by'],['cancelled','Annulés']].map(([id,t])=>button('filter:'+id,esc(t),'','aria-pressed="'+(state.filter===id)+'"')).join('')+'</div><div id="ticket-results">'+ticketRows(available(p).filter(matches).sort((a,b)=>b.number-a.number))+'</div>';
}
function appsPage(p){
 const known=[...new Set([...Object.keys(roles),...available(p).map(t=>t.project)])].sort((a,b)=>a.localeCompare(b,'fr'));
 if(state.app&&known.includes(state.app)){const app=state.app;return back('view:apps','Applications')+h('Fiche application',app,Object.hasOwn(roles,app)?roles[app]:'Catégorie GitHub')+section('Releases et recettes',deliveriesPage(app))+section('Tickets associés',ticketRows(available(p).filter(t=>t.project===app)))+section('Roadmaps',p.roadmaps.filter(r=>r.apps.includes(app)).map(r=>button('roadmap:'+r.id,esc(r.title)+' ›')).join('')||'<p class="sub">Aucune roadmap rattachée.</p>');}
 return h('Catalogue','Applications','Accéder aux chantiers par application ; aucun état de déploiement supposé.')+'<div class="list">'+known.map(a=>button('app:'+a,'<span class="app-icon">'+esc(a.slice(0,2))+'</span><span class="grow"><b>'+esc(a)+'</b><small>'+esc(Object.hasOwn(roles,a)?roles[a]:'Catégorie GitHub')+'</small></span><span class="chip">'+value(isFresh(p)?p.tickets.filter(t=>t.project===a).length:null)+' tickets</span>','listrow')).join('')+'</div>';
}
function journal(p){
 if(state.checkpoint){const e=getCheckpoint(state.checkpoint);if(e&&isFresh(p))return checkpointDetail(p,e);return back('view:journal','Journal')+h('Checkpoint','Entrée indisponible','Actualise le journal ou consulte GitHub.');}
 const j=state.journal;
 return h('Continuité','Journal','Consigné par l’assistant directement dans GitHub. Aucune saisie manuelle requise.')+
 journalNotice(j,state.journalLoading)+(journalUsable(j)&&isFresh(p)?checkpointRows(j.entries)+legacyRows(j.legacy):!isFresh(p)?'<p class="sub">Actualise les tickets pour vérifier le périmètre du journal.</p>':'')+
 button('refresh-journal','Actualiser le journal')+
 section('Tickets maîtres',linkIssue(146,'FORGE 2.0 · #146')+linkIssue(141,'BLOCKS · #141')+linkIssue(145,'LINK · #145')+linkIssue(135,'Raccordements · #135'));
}
function settings(){return h('Hors production','Réglages','Candidat A · INFRA · logo définitif fourni par Léo')+'<div class="card"><img class="settings-logo" alt="Logo FORGE, enclume noire et canal orange" src="/forge-candidate/logo.webp"><div class="small-row"><span>Source</span><span>GitHub public · GET</span></div><div class="small-row"><span>Écriture</span><span>Assistant via GitHub</span></div><div class="small-row"><span>Catalogue</span><span>Versionné dans GitHub</span></div><div class="small-row"><span>Production</span><span>Intacte</span></div></div>'+button('refresh','Actualiser les tickets')+button('view:journal','Consulter le journal ›')+'<a class="action issue-link" href="/">Retour à STUDIO</a>'}
const errorMessages={rate_limited:'Limite GitHub atteinte.',http_error:'Réponse GitHub non disponible.',invalid_response:'Réponse invalide.',pagination_overlap:'Pagination incohérente.',invalid_pagination:'Pagination invalide.',page_limit:'Limite de lecture atteinte.',aborted:'Lecture interrompue.',unavailable:'GitHub inaccessible depuis cet appareil.'};
function render(scroll=false){
 const p=projection();state.health=p.health;state.journalState=journalHealth(state.journal)+':'+journalHealth(state.ticketJournals.get(state.ticket)?.snapshot)+':'+journalHealth(registrySnapshot());state.productionState=state.view==='production'?productionSignature(state.production):null;
 const fresh=isFresh(p);
 $('source').innerHTML=state.loading?'Lecture GitHub en cours…':fresh?'GitHub · Lecture seule · '+fmt(p.observedAt)+' · '+p.counts.total+' tickets (hors archives et PR)':p.health==='stale'?'Lecture périmée · Actualise pour revoir les indicateurs.':esc(errorMessages[state.snapshot?.error]||'Données non confirmées.')+' · Indicateurs masqués.';
 $('source').className='source '+(fresh?'fresh':'pending');
 $('refresh').disabled=state.loading;
 $('nav').innerHTML=nav.map(([id,ico,title])=>button('view:'+id,'<span aria-hidden="true" class="nav-glyph">'+ico+'</span>'+title,'','aria-current="'+(state.view===id?'page':'false')+'"')).join('');
 const view={cockpit:()=>cockpit(p),roadmaps:()=>roadmapPage(p),tickets:()=>ticketPage(p),apps:()=>appsPage(p),journal:()=>journal(p),decisions:decisionsPage,deliveries:deliveriesPage,production:()=>productionPage(p),settings}[state.view];
 $('main').innerHTML=workspaceSwitch()+view();
 if(scroll)window.scrollTo(0,0);
}
async function refresh(){
 if(state.loading)return;
 state.loading=true;state.snapshot=null;state.journal=null;state.journalLoading=false;state.ticketJournals.clear();state.journalSeq++;render();
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),30000);
 try{state.snapshot=await readPublicIssues({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),signal:controller.signal});}
 catch{state.snapshot=null;}
 finally{clearTimeout(timeout);state.loading=false;render();}
 if(state.view==='production')loadProduction();
 if(snapshotHealth(state.snapshot)==='fresh'){loadJournal();loadJournal(REGISTRY_TICKET);if(state.view==='tickets'&&state.ticket&&state.ticket!==REGISTRY_TICKET)loadJournal(state.ticket);}
}
async function loadJournal(ticket=null){
 const p=fullProjection();if(!isFresh(p)||ticket!==null&&!p.tickets.some(t=>t.number===ticket))return;
 const seq=state.journalSeq;
 let entry=null;
 if(ticket===null){if(state.journalLoading)return;state.journalLoading=true;state.journal=null;}
 else{if(state.ticketJournals.get(ticket)?.loading)return;entry={loading:true,snapshot:null};state.ticketJournals.set(ticket,entry);}
 const shouldRender=()=>['cockpit','roadmaps','journal','apps','decisions','deliveries','production'].includes(state.view)||(state.view==='tickets'&&state.ticket!==null&&(ticket===null||ticket===state.ticket));
 if(shouldRender())render();
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),30000);
 let snapshot=null;
 try{snapshot=await readJournal({fetcher:globalThis.forgeRead||globalThis.fetch.bind(globalThis),knownTickets:p.tickets,ticket,signal:ctrl.signal});}catch{}
 finally{clearTimeout(timeout);}
 if(seq!==state.journalSeq)return;
 if(ticket===null){state.journal=snapshot;state.journalLoading=false;}
 else{entry.snapshot=snapshot;entry.loading=false;}
 if(shouldRender())render();
}
function action(raw){
 const [kind,...args]=raw.split(':'),a=args.join(':');
 if(kind==='generation'&&['core','history'].includes(a)){state.generation=a;state.view='cockpit';state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;state.filter='all';state.search='';render(true);return;}
 if(kind==='refresh')return refresh();
 if(kind==='refresh-production')return loadProduction();
 if(kind==='refresh-journal')return isFresh(projection())?loadJournal():refresh();
 if(kind==='load-journal')return loadJournal(Number(a));
 if(kind==='view'&&['cockpit','roadmaps','tickets','apps','settings','journal','decisions','deliveries','production'].includes(a)){state.view=a;state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;state.filter='all';state.search='';}
 else if(kind==='roadmap'){state.view='roadmaps';state.roadmap=a;state.phase=null;}
 else if(kind==='phase'){state.view='roadmaps';[state.roadmap,state.phase]=args;}
 else if(kind==='ticket'){state.view='tickets';state.ticket=Number(a);}
 else if(kind==='checkpoint'){state.view='journal';state.checkpoint=a;}
 else if(kind==='filter'&&['all','doing','todo','done','standby','cancelled'].includes(a)){state.view='tickets';state.ticket=null;state.filter=a;state.search='';}
 else if(kind==='app'){state.view='apps';state.app=a;}
 else return;
 render(true);
 if(kind==='ticket'&&!state.ticketJournals.has(state.ticket))loadJournal(state.ticket);
 if(kind==='view'&&a==='production'&&productionProjection(state.production).health!=='fresh')loadProduction();
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-action]');if(el)action(el.dataset.action)});
document.addEventListener('input',e=>{if(e.target.id==='ticket-search'){state.search=e.target.value;$('ticket-results').innerHTML=ticketRows(available(projection()).filter(matches).sort((a,b)=>b.number-a.number));}});
function checkFreshness(){const j=journalHealth(state.journal),t=state.ticketJournals.get(state.ticket)?.snapshot;const signature=j+':'+journalHealth(t)+':'+journalHealth(registrySnapshot());const prodChanged=state.view==='production'&&state.productionState!==productionSignature(state.production);if(!state.loading&&(snapshotHealth(state.snapshot)!==state.health||state.journalState!==signature||prodChanged)){state.journalState=signature;render();}}
document.addEventListener('visibilitychange',checkFreshness);
setInterval(checkFreshness,1000);
render();refresh();
