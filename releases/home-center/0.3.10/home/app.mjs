import {createCenterControl} from "./center-control.mjs";
import {createHomeMigrationAdapter,readHomeLocal,hasHomeLocal,readRestoredHomeMigration,LOCAL_KEY} from './migration-adapter.mjs';
import {mountMigrationPanel} from './blocks/migration-ui.mjs';
import {loadHomePreferences,saveHomePreferences,applyHomePreferences,watchHomeAppearance,mountHomeSettings,applyPWAUpdate} from './home-settings.mjs';
(function appClient(){
const $=s=>document.querySelector(s), el=$('#app'), nav=$('#nav'), dialog=$('#editor'), form=$('#form');
const projectDialog=$('#project-detail');
const KEY=LOCAL_KEY, VERSION='0.3.10';
const paths={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',room:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v9m4 0v9"/>',task:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 11l2 2 5-5m-7 9h6"/>',shop:'<path d="m3 9 2 11h14l2-11zM7 9l5-6 5 6M9 13v3m6-3v3"/>',more:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',budget:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9V6l13-3 3 3m2 5h-6v5h6m-4-2.5h.01"/>',stock:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 5V2m6 3V2m-5 12h4"/>',project:'<path d="M4 20h6L21 9l-6-6L4 14zM12 6l6 6M4 14l6 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="17" r="2" fill="currentColor"/>',chev:'<path d="m9 6 6 6-6 6"/>',edit:'<path d="m4 20 4-1L20 7l-4-4L4 15zM13 6l5 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4 4L19 6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',link:'<path d="m10 13 4-4m-6 6-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 2 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 1) scale(.9)"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'};
const ic=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[n]||paths.home)+'</svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const date=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>date(), offset=(d,n)=>{let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return date(x);};
const uid=()=>crypto.randomUUID(), EUR=v=>Number(v||0).toLocaleString('fr-FR',{style:'currency',currency:'EUR'}), fmtDay=d=>d?new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'Sans date';
const demo=()=>({schema:1,house:'Notre appartement',people:['Moi','Mon +1'],actor:0,rooms:[{id:'r1',title:'Salon',note:'Détente et vie commune'},{id:'r2',title:'Cuisine',note:'Courses et repas'},{id:'r3',title:'Chambre',note:'Espace repos'},{id:'r4',title:'Salle de bain',note:'Entretien quotidien'}],tasks:[{id:'t1',title:'Faire la lessive',room:'r4',who:'1',due:today(),repeat:7,done:true,completedAt:today()},{id:'t2',title:'Nettoyer la cuisine',room:'r2',who:'both',due:today(),repeat:1,done:false},{id:'t3',title:'Passer l’aspirateur',room:'r1',who:'0',due:today(),repeat:7,done:false},{id:'t4',title:'Changer les draps',room:'r3',who:'both',due:offset(today(),2),repeat:7,done:false}],shopping:['Café','Lait','Pain','Lessive','Papier toilette','Tomates','Pâtes','Huile d’olive'].map((title,i)=>({id:'s'+i,title,qty:1,category:i===3||i===4?'Maison':'Alimentation',done:false})),stocks:[{id:'k1',title:'Lessive',qty:1,min:1},{id:'k2',title:'Papier toilette',qty:6,min:2}],projects:[{id:'p1',title:'Éclairage du salon',note:'Une ambiance lumineuse plus douce',room:'r1',status:'À prévoir'}],budget:[{id:'b1',title:'Courses du week-end',amount:56.8,who:'0',due:today()}],log:[{id:'l1',title:'Lessive terminée',actor:1,at:new Date().toISOString(),type:'task'},{id:'l2',title:'Café ajouté aux courses',actor:0,at:new Date(Date.now()-60000).toISOString(),type:'shop'}]});
let state,restoredMigration=null,localReadFailed=false,localWriteFailed=false,prefsWriteFailed=false;
try{restoredMigration=readRestoredHomeMigration();const raw=readHomeLocal();if(raw!==null&&(raw.schema!==1||!['rooms','tasks','shopping','stocks','projects','budget','log','people'].every(k=>Array.isArray(raw[k]))))throw Error('Données locales incompatibles');state=raw??demo();}catch{localReadFailed=true;state=demo();}
 let localState=state,shared=null,checking=true,busy=false,offline=false,pending=null,recovery='',invitation='',authMode=restoredMigration?.reconnect?'recover':'create',authError='';
let sessionStatus='unknown',migrationCommitting=false;
const migrationPanelOpen=()=>page==='settings'&&!!document.querySelector('.bk-settings-section[open] .bk-migration');
const migrationIdle=()=>!checking&&!busy&&!pending&&!previewing&&!updating&&!dialog.open&&!projectDialog?.open&&!recovery&&!localReadFailed&&!localWriteFailed&&!prefsWriteFailed;
let page='home',filter='all',editing=null,toastTimer,settingsView=null,moduleContext=false;
const expandedRooms=new Set();
let selectedProject=null,previewing=false;
let liveSocket=null,liveReady=false,liveTimer=null,liveAttempts=0,refreshNeeded=false;
const visible=()=>document.visibilityState!=='hidden';
const editingInline=()=>!!document.activeElement?.closest?.('#household-form, #home-center-panel input');
// A single inexpensive version check on launch / foreground / reconnect.
// Never reset the page or the shared household merely to display the notice.
let updateVersion='',updating=false,updateStatus='',versionCheck=null,lastVersionCheck=0;
function isNewerVersion(candidate,current){
 const parse=v=>typeof v==='string'&&/^V?\d+\.\d+\.\d+$/.test(v)?v.replace(/^V/,'').split('.').map(Number):null;
 const a=parse(candidate),b=parse(current);if(!a||!b)return false;
 for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
}
function updateBanner(){
 const host=$('#home-update-banner');if(!host)return;
 host.hidden=!updateVersion;if(!updateVersion){host.innerHTML='';return;}
 host.innerHTML='<div class="home-update-banner"><span class="activity-icon">'+ic('download')+'</span><div class="home-update-copy" role="status"><strong>Une mise à jour est disponible</strong><span>'+esc(updateStatus||'HOME V'+updateVersion)+'</span></div><button type="button" class="home-update-button" data-action="install-update" '+(updating?'disabled':'')+'>'+(updating?'Installation…':'Mettre à jour')+'</button></div>';
}
function checkForUpdate(force=false){
 if(!visible()||navigator.onLine===false||updating)return;
 if(versionCheck)return versionCheck;
 if(!force&&Date.now()-lastVersionCheck<10000)return;
 lastVersionCheck=Date.now();
 versionCheck=(async()=>{
  try{
   const r=await fetch('/version.json',{cache:'no-store',headers:{Accept:'application/json'}});
   if(!r.ok)return;
   const manifest=await r.json(),latest=manifest?.version;
   if(isNewerVersion(latest,VERSION)){updateVersion=latest.replace(/^V/,'');}
   else if(typeof latest==='string'&&/^V?\d+\.\d+\.\d+$/.test(latest)){updateVersion='';}
   updateBanner();
  }catch{/* keep the current version and any previously known update available */}
  finally{versionCheck=null;}
 })();
 return versionCheck;
}
async function installUpdate({currentVersion=VERSION,report=()=>{}}={}){
 if(updating)throw new Error('Installation déjà en cours.');
 if(migrationCommitting||migrationPanelOpen()||busy||checking||pending||dialog.open||previewing||editingInline())throw new Error('Termine la modification en cours avant la mise à jour.');
 if(recovery)throw new Error('Sauvegarde ton code de récupération avant la mise à jour.');
 updating=true;updateStatus='Préparation…';updateBanner();
 try{return await applyPWAUpdate({currentVersion,report:message=>{updateStatus=message;updateBanner();report(message);}});}
 finally{updating=false;updateStatus='';updateBanner();flushRefresh();}
}

function stopLive(){clearTimeout(liveTimer);liveTimer=null;liveReady=false;const socket=liveSocket;liveSocket=null;if(socket)try{socket.close(1000,'Inactive');}catch{}}
function startLive(reset=false){
 if(reset){liveAttempts=0;clearTimeout(liveTimer);liveTimer=null;}
 if(!shared||!visible()||navigator.onLine===false||typeof WebSocket==='undefined'||liveSocket||liveTimer!==null||liveAttempts>=4)return;
 let socket;try{const url=new URL('/api/household/live',location.href);url.protocol='wss:';socket=new WebSocket(url.href);}catch{return;}
 liveSocket=socket;liveReady=false;
 socket.addEventListener('message',e=>{
  if(liveSocket!==socket||!shared||!visible())return;
  if(e.data==='ready'){liveReady=true;liveAttempts=0;queueRefresh();}
  else if(e.data==='change')queueRefresh();
 });
 socket.addEventListener('close',e=>{
  if(liveSocket!==socket)return;liveSocket=null;liveReady=false;
  if(!shared||!visible()||navigator.onLine===false)return;
  if(e.code===1008){queueRefresh();return;}
  if(!migrationCommitting&&!migrationPanelOpen()&&!busy&&!pending&&!dialog.open&&!editingInline())render();
  if(++liveAttempts<4)liveTimer=setTimeout(()=>{liveTimer=null;startLive();},Math.min(30000,1000*2**(liveAttempts-1)));
 });
 socket.addEventListener('error',()=>{/* close drives bounded reconnect */});
}
function queueRefresh(){refreshNeeded=true;flushRefresh();}
function flushRefresh(){
 if(!refreshNeeded||migrationCommitting||migrationPanelOpen()||updating||busy||pending||dialog.open||editingInline()||!visible())return;
 refreshNeeded=false;refreshHousehold();
}

const collections=['rooms','tasks','shopping','stocks','projects','budget'];
const copy=v=>JSON.parse(JSON.stringify(v));
const payload=()=>Object.fromEntries(['house',...collections].map(k=>[k,copy(state[k])]));
function applyShared(s){sessionStatus='connected';shared=s;centerControl.setOwner(s.householdId+':'+s.actor);state={schema:1,...copy(s.data),people:[s.members.find(m=>m.slot===0)?.name||'Membre',s.members.find(m=>m.slot===1)?.name||'À inviter'],actor:s.actor,log:copy(s.log)};offline=false;}
function leaveShared(){sessionStatus='none';centerControl.setOwner(null);if(projectDialog?.open)projectDialog.close();selectedProject=null;stopLive();refreshNeeded=false;shared=null;state=localState;pending=null;recovery='';invitation='';offline=false;}
async function api(action,data={},signal){
 const r=await fetch('/api/household/'+action,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',signal,body:JSON.stringify(data)});
 const value=await r.json();if(!r.ok)throw Object.assign(new Error(value.error||'Connexion impossible.'),{status:r.status,value});return value;
}
function connectionLabel(){return checking?'Connexion LINK…':shared?(busy?'Synchronisation…':offline?'Hors connexion · lecture seule':pending?'Modification à confirmer':shared.members.length===2?(liveReady?'Foyer partagé · Temps réel':'Foyer partagé · LINK'):'Foyer privé · invitation en attente'):restoredMigration?.reconnect?'Foyer partagé à récupérer · profil personnel':'Prototype local · données d’exemple modifiables';}
function guard(){if(migrationCommitting){toast('Restauration en cours.');return false;}if(!shared&&localReadFailed){toast('Données locales incompatibles : modification bloquée pour les préserver.');return false;}if(previewing){toast('Recherche de l’image en cours.');return false;}if(updating){toast('Installation de la mise à jour en cours.');return false;}if(checking||busy){toast('Synchronisation en cours, un instant.');return false;}if(shared&&(offline||pending)){toast('Reconnecte-toi ou termine la modification en attente.');return false;}return true;}
async function refreshHousehold(){
 if(migrationCommitting||migrationPanelOpen()||updating||busy||pending||dialog.open||editingInline()){refreshNeeded=true;return;}
 refreshNeeded=false;busy=true;try{const s=await api('status');applyShared(s);startLive();}
 catch(e){if(e.status===401){sessionStatus='none';if(shared){leaveShared();toast('Session expirée. Reconnecte ton profil.');}}else{sessionStatus='unknown';if(shared)offline=true;}}
 finally{checking=false;busy=false;if(shared&&!offline&&advanceRecurring()){mutate('Entretiens récurrents replanifiés','task');}else{render();flushRefresh();}}
}
async function syncPending(){
 if(!pending||busy||updating)return;
 busy=true;offline=false;render();
 try{applyShared(await api('mutate',pending.request));const title=pending.request.title;pending=null;toast(title);}
 catch(e){if(e.status===409&&e.value?.snapshot){applyShared(e.value.snapshot);pending.conflict=true;toast('Modification non envoyée : le foyer a changé.');}
 else if(e.status===401){offline=true;toast('Session expirée. Exporte le brouillon avant de te reconnecter.');}
 else if(e.status&&e.status<500){pending.conflict=true;toast(e.message);}
 else{offline=true;toast('Non synchronisé. Ton brouillon est disponible.');}
 if(shared)applyShared(shared);if(!e.status||e.status===401||e.status>=500)offline=true;}
 finally{busy=false;render();flushRefresh();}
}
function changeShared(msg,type){
 const draft=payload();pending={request:{data:draft,baseRevision:shared.revision,mutationId:uid(),title:msg||'Foyer personnalisé',type:type||'settings'},conflict:false};
 applyShared(shared);syncPending();
}
function downloadJSON(value,name){const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function pendingPanel(){if(!pending)return '';return '<div class="notice"><b>'+(pending.conflict?'Conflit de synchronisation':'Modification en attente')+'</b>'+esc(pending.request.title)+'<div class="household-actions">'+(!pending.conflict?'<button class="soft-btn" data-action="retry" '+(busy?'disabled':'')+'>Réessayer</button>':'')+'<button class="soft-btn" data-action="draft">Exporter le brouillon</button><button class="soft-btn" data-action="discard">Abandonner</button></div></div>';}
async function accountAction(action,body={}){
 if(migrationCommitting||busy||updating)return;busy=true;authError='';render();
 try{const v=await api(action,body);
 if(action==='invite'){invitation=v.invitation;}
 else if(action==='rotate'){recovery=v.recovery;}
 else if(action==='logout'){leaveShared();authMode='recover';}
 else{applyShared(v);if(v.recovery)recovery=v.recovery;authMode='profile';startLive(true);}
 toast(action==='invite'?'Invitation créée':action==='logout'?'Déconnecté':action==='profile'?'Profil enregistré':'Profil connecté');
 }catch(e){authError=e.message||'Connexion impossible.';}finally{busy=false;checking=false;render();flushRefresh();}
}
async function centerApi(action){
 const c=new AbortController();let timeout;
 try{return await Promise.race([api(action,{},c.signal),new Promise((_,reject)=>{timeout=setTimeout(()=>{c.abort();reject(Error('HOME ne répond pas. Réessaie.'));},12000);})]);}
 finally{clearTimeout(timeout);}
}
const centerControl=createCenterControl({api:centerApi,change:paintCenterPanel});
function refreshCenterStatus(){
 if(!shared)return;
 return centerControl.refresh();
}
function centerPanelContents(){
 const c=centerControl.read(),hasCode=c.code&&c.expires>Date.now(),status=c.checking?'Vérification en cours…':c.status==='paired'?'Accès en lecture autorisé':c.status==='pending'?'Code à utiliser dans CENTER':c.status==='none'?'Aucun accès autorisé':'État à vérifier';
 const button=(id,label,primary=false,disabled=false)=>'<button type="button" class="'+(primary?'primary':'soft-btn')+'" data-action="'+id+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 const confirm=c.confirm?'<div class="notice center-confirm"><b>'+esc(c.confirm==='centerpair'?'Créer un code CENTER ?':'Révoquer CENTER ?')+'</b><p class="meta">'+esc(c.confirm==='centerpair'?'CENTER lira seulement les compteurs. Un nouveau code remplace ton accès CENTER précédent.':'Le résumé HOME disparaîtra de CENTER. Le foyer et les autres membres restent inchangés.')+'</p><div class="household-actions">'+button('center-confirm',c.confirm==='centerpair'?'Créer mon code':'Confirmer la révocation',true)+button('center-cancel','Annuler')+'</div></div>':'';
 const code=hasCode?'<div class="household-secret center-code-box"><h3>Code CENTER</h3><p class="meta">Valable 10 minutes, usage unique. Copie-le dans CENTER → Réglages → Connexion HOME.</p><input id="home-center-code" aria-label="Code CENTER à copier" type="text" readonly autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(c.code)+'"><div class="household-actions">'+button('copy-center','Copier le code',true)+button('select-center','Sélectionner')+'</div><p id="center-copy-feedback" class="meta" role="status" aria-live="polite"></p></div>':c.code?'<p class="meta">Ce code a expiré. Crée un nouveau code.</p>':'';
 return '<h3>CENTER · Aperçu</h3><p class="meta">'+esc(status)+'</p><p class="meta">Seulement les nombres de tâches et de projets. Aucun titre, nom, budget ni détail du foyer. Accès lié à ton profil, révocable ici.</p><div class="household-actions">'+button('centerpair',c.status==='pending'?'Nouveau code CENTER':'Générer le code CENTER',true,c.busy||!!c.confirm)+button('centerrevoke','Révoquer CENTER',false,c.busy||!!c.confirm)+button('centerstatus',c.checking?'Vérification…':'Vérifier',false,c.busy||c.checking||!!c.confirm)+'</div>'+confirm+(c.notice?'<p class="'+(c.error?'notice':'meta')+'" role="status" aria-live="polite">'+esc(c.notice)+'</p>':'')+code;
}
function paintCenterPanel(){
 const panel=$('#home-center-panel');if(panel&&shared)panel.innerHTML=centerPanelContents();
}
function selectCenterCode(){
 const c=centerControl.read(),input=$('#home-center-code'),feedback=$('#center-copy-feedback');
 if(!input||!c.code||c.expires<=Date.now()){if(feedback)feedback.textContent='Code expiré. Génère un nouveau code.';return null;}
 try{input.focus({preventScroll:true});input.select();input.setSelectionRange(0,input.value.length);}catch{}
 return {input,code:c.code,feedback};
}
async function copyCenterCode(){
 const selected=selectCenterCode();if(!selected)return;
 const {code,input,feedback}=selected;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(code);if(feedback)feedback.textContent='Code copié ! Ouvre CENTER.';return;}}catch{}
 try{input.focus();input.select();input.setSelectionRange(0,code.length);if(document.execCommand?.('copy')){if(feedback)feedback.textContent='Code copié ! Ouvre CENTER.';return;}}catch{}
 if(feedback)feedback.textContent='Code sélectionné. Maintiens ton doigt sur le champ puis touche Copier.';
}
function household(){
 const status='<div class="demo"><span class="dot"></span> '+esc(connectionLabel())+'</div>';
 const error=authError?'<p class="notice" role="alert">'+esc(authError)+'</p>':'';
 const dis=busy||checking?' disabled':'';
 const action=(id,label)=>'<button type="button" class="soft-btn" data-action="'+id+'"'+dis+'>'+esc(label)+'</button>';
 const secret=(title,value,detail,id)=>'<div class="card household-secret"><h3>'+esc(title)+'</h3><p class="meta">'+esc(detail)+'</p><code>'+esc(value)+'</code><div class="household-actions">'+action(id,'Copier')+(id==='copy-recovery'?action('hide-recovery','J’ai sauvegardé mon code'):'')+'</div></div>';
 if(!shared){
 const choices=[['create','Créer'],['join','Rejoindre'],['recover','Récupérer']].map(([id,label])=>'<button class="pill '+(authMode===id?'active':'')+'" data-auth-mode="'+id+'"'+dis+'>'+label+'</button>').join('');
 return head('Notre foyer','Deux profils, un seul chez-nous.','',false)+status+'<div class="card"><div class="pill-row">'+choices+'</div><h3>'+({create:'Créer notre foyer',join:'Rejoindre notre foyer',recover:'Retrouver mon profil'}[authMode]||'Créer notre foyer')+'</h3><p class="meta">'+({create:'Crée ton espace privé avec le code d’activation HOME.',join:'Demande à l’autre membre son invitation à usage unique.',recover:'Utilise ton code personnel pour retrouver ton profil sur cet appareil.'}[authMode]||'')+'</p><form id="household-form" data-mode="'+esc(authMode)+'">'+(authMode==='create'?inp('house','Nom du foyer','Notre chez-nous','text','required maxlength="50"'):'')+(authMode!=='recover'?inp('name','Ton prénom','','text','required maxlength="25" autocomplete="given-name"'):'')+inp('code',authMode==='recover'?'Code de récupération':authMode==='join'?'Code d’invitation':'Code d’activation','','password','required minlength="48" maxlength="48" autocomplete="off" autocapitalize="none" spellcheck="false"')+error+'<button class="primary full" type="submit"'+dis+'>'+ (authMode==='create'?'Créer mon foyer':authMode==='join'?'Rejoindre le foyer':'Récupérer mon profil')+'</button></form></div><div class="small-note">Ton espace de démonstration reste sur cet appareil. Aucune donnée n’est transférée automatiquement.</div>';
 }
 return head('Notre foyer','Les personnes qui font de HOME votre chez-vous.','',false)+status+error+(recovery?secret('Ton code de récupération',recovery,'Garde-le dans un gestionnaire de mots de passe. Il permet de retrouver ton compte et ne sera plus affiché après fermeture. Ne le partage pas.','copy-recovery'):'')+'<div class="card household-members">'+shared.members.map(m=>'<div class="household-member">'+avatar(m.slot)+'<div><strong>'+esc(m.name)+'</strong><div class="meta">'+(m.slot===shared.actor?'Ton profil': 'Membre du foyer')+(m.slot===0?' · Créateur':'')+'</div></div></div>').join('')+(shared.members.length===1?'<div class="household-member">'+avatar(1)+'<div><strong>Une place pour ton +1</strong><div class="meta">En attente d’invitation</div></div></div>':'')+'</div>'+(shared.actor===0&&shared.members.length===1?'<div class="card"><h3>Inviter ton +1</h3><p class="meta">Un code privé, valable 24 h et utilisable une seule fois. Un nouveau code annule le précédent.</p>'+action('invite',invitation?'Renouveler le code':'Créer une invitation')+'</div>':'')+(invitation&&shared.members.length===1?secret('Code d’invitation',invitation,'Envoie ce code uniquement à la personne qui doit rejoindre le foyer.','copy-invite'):'')+'<div class="card"><h3>Mon profil</h3><form id="household-form" data-mode="profile">'+inp('name','Prénom',state.people[state.actor],'text','required maxlength="25"')+'<button class="primary full" type="submit"'+dis+'>Enregistrer mon profil</button></form></div><div class="card" id="home-center-panel">'+centerPanelContents()+'</div>'+'<div class="household-actions">'+action('refresh','Actualiser le foyer')+action('rotate','Nouveau code personnel')+action('logout','Me déconnecter')+'</div><p class="small-note">Les tâches, courses, espaces, projets et dépenses appartiennent au foyer. L’apparence reste personnelle à cet appareil. Aucun accès aux autres applications LINK.</p>';
}

let preferences=loadHomePreferences();
applyHomePreferences(preferences);
watchHomeAppearance(systemDark=>{applyHomePreferences(preferences,document.documentElement,systemDark);settingsView?.refreshAppearance();});
const save=()=>{if(shared||localReadFailed||migrationCommitting)return;try{localStorage.setItem(KEY,JSON.stringify(localState));localWriteFailed=false;}catch{localWriteFailed=true;toast('Stockage local indisponible');}};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);};
const log=(title,type)=>{state.log.unshift({id:uid(),title,actor:state.actor,at:new Date().toISOString(),type});state.log=state.log.slice(0,300);};
const mutate=(msg,type)=>{if(shared){changeShared(msg,type);return;}if(msg)log(msg,type);save();render();if(msg)toast(msg);};
const person=i=>i==='both'?'À deux':state.people[Number(i)]||'Membre';
const room=id=>state.rooms.find(x=>x.id===id)?.title||'Sans pièce';
const bubble=n=>'<span class="bubble">'+ic(n)+'</span>';
const avatar=(i)=>'<span class="avatar '+(i?'alt':'')+'">'+esc((state.people[i]||'?').trim().slice(0,1).toUpperCase())+'</span>';
const navigate=(p,fromModule=false)=>{if(migrationCommitting)return;page=p;moduleContext=fromModule;filter='all';render();if(p==='household')void refreshCenterStatus();flushRefresh();window.scrollTo({top:0,behavior:'auto'});};
const btn=(action,label,attrs='')=>'<button type="button" class="primary" data-action="'+action+'" '+attrs+'>'+ic('plus')+esc(label)+'</button>';
const go=(p,label)=>'<button class="link" data-page="'+p+'">'+esc(label)+' →</button>';
const section=(title,p,label='Voir tout')=>'<div class="section-head"><h2>'+esc(title)+'</h2>'+(p?go(p,label):'')+'</div>';
const head=(title,sub,type,add=true)=>'<div class="page-head"><div><div class="eyebrow">Notre chez-nous</div><h1>'+esc(title)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+(add?btn('add','Ajouter','data-type="'+type+'"'):'')+'</div>';
const empty=(txt)=>'<div class="empty">'+esc(txt)+'</div>';
const group=items=>'<div class="group">'+items+'</div>';
const tile=(p,n,val,label,meta,primary=false,progress=null)=>'<button class="tile '+(primary?'primary-tile':'')+'" data-page="'+p+'"><div class="tile-top">'+bubble(n)+'<span class="chev">'+ic('chev')+'</span></div><div class="metric">'+esc(val)+'</div><div class="tile-label">'+esc(label)+'</div><div class="meta">'+esc(meta)+'</div>'+(progress===null?'':'<div class="progress" aria-hidden="true"><span style="width:'+progress+'%"></span></div>')+'</button>';
const logRows=(arr)=>arr.length?arr.map(x=>'<div class="row"><span class="activity-icon">'+ic(x.type)+'</span><div class="row-copy"><h3>'+esc(x.title)+'</h3><p class="meta">'+esc(person(String(x.actor)))+' · '+esc(new Date(x.at).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+'</p></div></div>').join(''):empty('Aucune activité pour le moment.');
const edit=(type,id)=>'<button class="row-action" data-action="edit" data-type="'+type+'" data-id="'+esc(id)+'" aria-label="Modifier">'+ic('edit')+'</button>';
const check=(type,x)=>'<button class="check '+(x.done?'on':'')+'" data-action="toggle" data-type="'+type+'" data-id="'+esc(x.id)+'" aria-label="'+(x.done?'Décocher':'Cocher')+' '+esc(x.title)+'" aria-pressed="'+Boolean(x.done)+'">'+(x.done?ic('check'):'')+'</button>';
const listRow=(type,x,details,extra='')=>'<div class="row '+(x.done?'done':'')+'">'+(['tasks','shopping'].includes(type)?check(type,x):bubble({stocks:'stock',budget:'budget',projects:'project'}[type]||'room'))+'<div class="row-copy"><h3>'+esc(x.title)+'</h3><div class="meta">'+esc(details)+'</div></div>'+extra+edit(type,x.id)+'</div>';
function home(){
 const tasks=state.tasks.filter(x=>x.due<=today()),done=tasks.filter(x=>x.done).length, shopping=state.shopping.filter(x=>!x.done).length,low=state.stocks.filter(x=>x.qty<=x.min).length, hour=new Date().getHours(), greeting=hour<12?'Bonjour':hour<18?'Bon après-midi':'Bonsoir';
 return '<div class="greet"><div><div class="eyebrow">Notre chez-nous</div><h1>'+greeting+', '+esc(state.people[state.actor])+'</h1><p class="sub">'+esc(state.house)+'</p></div><div class="avatars">'+avatar(0)+avatar(1)+'</div></div><div class="hero"><div class="hero-copy"><div class="eyebrow">Un espace à deux</div><h2>On est bien<br>chez nous.</h2><div class="sub">Les petites choses font les grands foyers.</div></div></div><div class="demo"><span class="dot"></span> '+esc(connectionLabel())+' <button class="link" data-page="household">'+(shared?'Notre foyer →':'Connecter →')+'</button></div>'+section('Aujourd’hui')+'<div class="tiles">'+tile('tasks','task',done+'/'+tasks.length,'Entretien du jour',tasks.length-done+' à faire',true,tasks.length?Math.round(done/tasks.length*100):0)+tile('shopping','shop',shopping,'À acheter','Liste de courses')+tile('rooms','room',state.rooms.length,'Nos espaces','Pièces du logement')+tile('budget','budget',EUR(state.budget.reduce((s,x)=>s+x.amount,0)),'Notre budget','Total des dépenses saisies')+'</div>'+section('À la maison')+'<div class="tiles">'+tile('stocks','stock',low,'Stocks à surveiller','Consommables')+tile('projects','project',state.projects.filter(x=>x.status!=='Terminé').length,'Nos projets','Aménagement et déco')+'</div>'+section('La vie du foyer','journal','Journal')+group(logRows(state.log.slice(0,3)));
}
// Compact room overview. All relationships use existing household IDs.
const roomCount=(n,singular,plural)=>n+' '+(n===1?singular:plural);
function roomTaskLine(x){
 const meta=[dueStatus(x),person(x.who)].filter(Boolean).join(' · ');
 return '<div class="room-detail-line '+(x.done?'is-done':'')+'">'+check('tasks',x)+'<button type="button" class="room-detail-copy" data-action="edit" data-type="tasks" data-id="'+esc(x.id)+'"><span class="room-detail-title">'+esc(x.title)+'</span><span class="room-detail-meta '+(!x.done&&x.due<today()?'overdue':'')+'">'+esc(meta)+'</span></button></div>';
}
function roomProjectLine(x){
 return '<button type="button" class="room-detail-line room-project-line '+(x.status==='Terminé'?'is-done':'')+'" data-action="project-detail" data-id="'+esc(x.id)+'"><span class="room-project-icon">'+ic('project')+'</span><span class="room-detail-copy"><span class="room-detail-title">'+esc(x.title)+'</span><span class="room-detail-meta">'+esc(x.status)+'</span></span><span class="room-project-status '+(x.status==='En cours'?'active':'')+'" aria-hidden="true"></span></button>';
}
function roomLine(x){
 const linkedTasks=state.tasks.filter(t=>t.room===x.id).sort((a,b)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due));
 const linkedProjects=state.projects.filter(p=>p.room===x.id).sort((a,b)=>['En cours','À prévoir','Terminé'].indexOf(a.status)-['En cours','À prévoir','Terminé'].indexOf(b.status));
 const tasks=linkedTasks.filter(t=>!t.done),projects=linkedProjects.filter(p=>p.status!=='Terminé');
 const expanded=expandedRooms.has(x.id),total=linkedTasks.length+linkedProjects.length;
 const counts=[tasks.length?roomCount(tasks.length,'tâche à faire','tâches à faire'):'',projects.length?roomCount(projects.length,'projet actif','projets actifs'):''].filter(Boolean).join(' · ')||'Tout est en ordre';
 const previewTasks=expanded?linkedTasks:tasks.slice(0,2),previewProjects=expanded?linkedProjects:projects.slice(0,1);
 const hidden=total-previewTasks.length-previewProjects.length;
 const body=(previewTasks.length?'<div class="room-detail-section"><div class="room-detail-label">Entretien'+(expanded&&linkedTasks.length-tasks.length?' <span>· '+roomCount(linkedTasks.length-tasks.length,'terminée','terminées')+'</span>':'')+'</div>'+previewTasks.map(roomTaskLine).join('')+'</div>':'')+
 (previewProjects.length?'<div class="room-detail-section"><div class="room-detail-label">Projets</div>'+previewProjects.map(roomProjectLine).join('')+'</div>':'');
 const id='room-info-'+esc(x.id);
 return '<article class="room-line"><div class="room-line-head"><button type="button" class="room-line-toggle" data-action="room-expand" data-id="'+esc(x.id)+'" aria-expanded="'+expanded+'" aria-controls="'+id+'">'+bubble('room')+'<span class="room-line-copy"><span class="room-line-title">'+esc(x.title)+'</span>'+(x.note?'<span class="room-line-note">'+esc(x.note)+'</span>':'')+'<span class="room-line-count">'+esc(counts)+'</span></span><span class="room-line-chevron '+(expanded?'open':'')+'">'+ic('chev')+'</span></button>'+edit('rooms',x.id)+'</div><div id="'+id+'" class="room-line-details">'+body+(expanded&&!total?'<p class="room-detail-empty">Aucune tâche ni projet associé pour le moment.</p>':'')+(!expanded&&hidden>0?'<button type="button" class="room-detail-more" data-action="room-expand" data-id="'+esc(x.id)+'">Voir '+hidden+' autre'+(hidden===1?' élément':'s éléments')+' '+ic('chev')+'</button>':'')+'</div></article>';
}
function rooms(){
 return head('Nos pièces','L’entretien et les projets, pièce par pièce.','rooms')+
 (state.rooms.length?'<div class="group room-list">'+state.rooms.map(roomLine).join('')+'</div>':empty('Ajoute ta première pièce.'))+
 '<div class="notice"><b>Équipements</b>La connexion à REPÈRE viendra après la recette. Aucun inventaire en double.</div>';
}
const dueStatus=x=>x.done?'Terminé':x.due<today()?'En retard':x.due===today()?'Aujourd’hui':fmtDay(x.due);
function pills(opts){return '<div class="pill-row">'+opts.map(([id,n])=>'<button class="pill '+(filter===id?'active':'')+'" data-filter="'+id+'">'+esc(n)+'</button>').join('')+'</div>';}
function tasks(){let list=state.tasks.filter(x=>filter==='all'||(filter==='today'&&x.due<=today())||(filter==='todo'&&!x.done)||(filter==='done'&&x.done)).sort((a,b)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due));return head('Entretien','Les petites missions du quotidien.','tasks')+pills([['all','Tout'],['today','Aujourd’hui'],['todo','À faire'],['done','Terminé']])+group(list.length?list.map(x=>listRow('tasks',x,[dueStatus(x),room(x.room),person(x.who),x.repeat?('Tous les '+x.repeat+' j'):'Ponctuel'].join(' · '))).join(''):empty('Aucun entretien dans cette vue.'))+'<div class="small-note">Les tâches récurrentes sont replanifiées au démarrage suivant, après la date d’échéance. Les notifications LINK ne sont pas encore actives.</div>';}
function shopping(){let list=state.shopping.filter(x=>filter==='all'||(filter==='todo'&&!x.done)||(filter==='done'&&x.done)).sort((a,b)=>Number(a.done)-Number(b.done)||a.category.localeCompare(b.category));return head('Les courses',state.shopping.filter(x=>!x.done).length+' article(s) à acheter.','shopping')+pills([['all','Tout'],['todo','À acheter'],['done','Acheté']])+group(list.length?list.map(x=>listRow('shopping',x,x.category+' · Quantité '+x.qty)).join(''):empty('La liste est vide.'));}
function stocks(){return head('Consommables','Ce qu’il reste dans les placards.','stocks')+group(state.stocks.length?state.stocks.map(x=>listRow('stocks',x,'Seuil : '+x.min+' · '+(x.qty<=x.min?'À renouveler':'Stock suffisant'),'<span class="amount '+(x.qty<=x.min?'stock-low':'stock-ok')+'">'+esc(x.qty)+'</span>')).join(''):empty('Aucun produit en stock.'))+'<div class="notice"><b>Astuce</b>Ouvre la fiche d’un produit pour modifier sa quantité ou l’ajouter à la liste de courses.</div>';}
function projectURL(value){
 if(typeof value!=='string'||!value.trim()||value.length>1500)return '';
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(u.hostname)||!/[a-z]/i.test(u.hostname.split('.').at(-1))||/\.(localhost|local|internal|test|invalid|example)$/i.test(u.hostname)||u.href.length>1500)return '';return u.href;}catch{return '';}
}
function projectDate(value){const d=new Date(value);return value&&!isNaN(d.getTime())?d.toLocaleString('fr-FR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Non renseignée';}
function projectAuthor(value){return (value===0||value===1)?person(String(value)):'Non renseigné';}
function projectStatus(x){return '<span class="project-status '+(x.status==='En cours'?'active':x.status==='Terminé'?'complete':'')+'">'+esc(x.status)+'</span>';}
const hasReference=x=>!!(x.link||x.imageUrl||x.estimatedPrice!=null);
const projectOptions=x=>[...(hasReference(x)?[{id:'reference',title:'Proposition initiale',link:x.link,imageUrl:x.imageUrl,price:x.estimatedPrice,likedBy:x.referenceLikedBy,createdBy:x.createdBy,createdAt:x.createdAt}]:[]),...(x.proposals||[])];
function projectEstimate(x){
 const all=projectOptions(x),selected=all.find(p=>p.id===x.selectedProposal);
 if(selected)return selected.price!=null?EUR(selected.price):'Prix non renseigné';
 const prices=all.filter(p=>p.price!=null).map(p=>p.price);
 if(!prices.length)return '';
 const min=Math.min(...prices),max=Math.max(...prices);
 return min===max?EUR(min):EUR(min)+' – '+EUR(max);
}
function projectRow(x){
 const total=projectOptions(x).length,estimate=projectEstimate(x);
 return '<button type="button" class="row project-row" data-action="project-detail" data-id="'+esc(x.id)+'" aria-label="Ouvrir '+esc(x.title)+'">'+bubble('project')+'<span class="row-copy"><strong>'+esc(x.title)+'</strong><span class="meta">'+esc(room(x.room)+(total?' · '+total+' proposition'+(total===1?'':'s'):'')+(estimate?' · '+estimate:''))+'</span></span>'+projectStatus(x)+'<span class="chev">'+ic('chev')+'</span></button>';
}
function projects(){return head('Nos projets','Des idées pour un chez-nous qui nous ressemble.','projects')+group(state.projects.length?state.projects.map(projectRow).join(''):empty('Aucun projet en cours.'));}
const proposalButton=(action,projectId,optionId,content,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+esc(projectId)+'" data-option="'+esc(optionId)+'" '+attrs+'>'+content+'</button>';
function proposalLine(x,p){
 const link=projectURL(p.link),img=projectURL(p.imageUrl),liked=(p.likedBy||[]).includes(state.actor),chosen=x.selectedProposal===p.id;
 const whoLikes=(p.likedBy||[]).map(i=>projectAuthor(i)).join(' et ');
 const source=link?new URL(link).hostname:'Sans lien';
 return '<div class="proposal-line '+(chosen?'chosen':'')+'"><div class="proposal-main"><div class="proposal-thumb">'+ic('project')+(img?'<img class="project-hero-img" src="'+esc(img)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+'</div><div class="proposal-copy"><strong>'+esc(p.title)+'</strong><small>'+esc(source)+' · '+esc(projectAuthor(p.createdBy))+'</small><span class="proposal-price">'+(p.price!=null?esc(EUR(p.price)):'Prix à préciser')+'</span></div>'+proposalButton('proposal-like',x.id,p.id,'<span aria-hidden="true">'+(liked?'♥':'♡')+'</span>','proposal-heart '+(liked?'liked':''),'aria-pressed="'+liked+'" aria-label="'+(liked?'Retirer mon favori':'Ajouter à mes favoris')+'"')+'</div><div class="proposal-vote">'+(whoLikes?esc(whoLikes)+' '+((p.likedBy||[]).length===2?'aiment':'aime')+' cette idée':'Aucun favori pour le moment')+'</div><div class="proposal-actions">'+(link?'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+ic('link')+' Voir</a>':'')+proposalButton(p.id==='reference'?'project-edit':'proposal-edit',x.id,p.id,ic('edit')+' Modifier','proposal-action')+proposalButton('proposal-choose',x.id,p.id,chosen?ic('check')+' Retenu':'Choisir','proposal-choose'+(chosen?' active':''),'aria-pressed="'+chosen+'"')+'</div></div>';
}
function renderProjectDetail(){
 if(!selectedProject||!projectDialog?.open)return;
 const x=state.projects.find(p=>p.id===selectedProject);if(!x){projectDialog.close();selectedProject=null;return;}
 const options=projectOptions(x),chosen=options.find(p=>p.id===x.selectedProposal),hero=chosen||options[0];
 const link=projectURL(hero?.link),image=projectURL(hero?.imageUrl),estimate=projectEstimate(x);
 $('#project-detail-title').textContent=x.title;
 $('#project-detail-body').innerHTML='<div class="project-visual"><span class="project-visual-placeholder">'+ic('project')+'<small>'+(link?'Aperçu du projet':'Notre projet')+'</small></span>'+(image?'<img class="project-hero-img" src="'+esc(image)+'" alt="Aperçu de '+esc(hero?.title||x.title)+'" referrerpolicy="no-referrer" loading="lazy">':'')+'</div><div class="project-detail-head">'+projectStatus(x)+'<span class="meta">'+ic('room')+' '+esc(room(x.room))+'</span></div><div class="project-detail-section"><div class="room-detail-label">Description</div><p class="project-note">'+esc(x.note||'Aucune description pour le moment.')+'</p></div><div class="project-detail-section"><div class="room-detail-label">À l’origine du projet</div><div class="project-info-line"><span>Créé par</span><strong>'+esc(projectAuthor(x.createdBy))+'</strong></div><div class="project-info-line"><span>Créé le</span><strong>'+esc(projectDate(x.createdAt))+'</strong></div>'+(x.updatedAt&&x.updatedAt!==x.createdAt?'<div class="project-info-line"><span>Dernière modification</span><strong>'+esc(projectAuthor(x.updatedBy))+' · '+esc(projectDate(x.updatedAt))+'</strong></div>':'')+'</div><div class="project-estimate"><span>'+(chosen?'Budget prévisionnel':'Estimation des propositions')+'</span><strong>'+esc(estimate||'À définir')+'</strong><small>'+esc(chosen?'Choix retenu : '+chosen.title:'Prix indicatifs · aucun achat enregistré')+'</small></div><div class="project-detail-section"><div class="proposal-heading"><div class="room-detail-label">Propositions · '+options.length+'</div>'+proposalButton('proposal-add',x.id,'',ic('plus')+' Ajouter','proposal-add',((x.proposals||[]).length>=20?'disabled':''))+'</div>'+(options.length?'<div class="proposal-list">'+options.map(p=>proposalLine(x,p)).join('')+'</div>':'<p class="small-note">Ajoutez vos idées, comparez les prix et choisissez à deux.</p>')+'</div>'+(link?'<a class="project-link" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+ic('link')+'<span><strong>Voir l’objet'+(chosen?' retenu':'')+'</strong><small>'+esc(new URL(link).hostname)+'</small></span><span class="chev">'+ic('chev')+'</span></a>':'')+'<button type="button" data-action="project-edit" data-id="'+esc(x.id)+'" class="soft-btn full project-edit-button">'+ic('edit')+' Modifier le projet</button>';
}
function openProjectDetail(id){
 if(!state.projects.some(x=>x.id===id)||!projectDialog)return;
 selectedProject=id;if(!projectDialog.open)projectDialog.showModal();renderProjectDetail();
}
async function getProjectImage(link){
 if(!shared||offline||!link)return '';
 try{const preview=await api('preview',{link});return projectURL(preview.imageUrl);}catch{return '';}
}
function budget(){return head('Notre budget','Uniquement les dépenses du foyer saisies ici.','budget')+'<div class="card budget-total"><div class="meta">TOTAL DES DÉPENSES</div><div class="metric">'+EUR(state.budget.reduce((s,x)=>s+x.amount,0))+'</div><div class="meta">'+state.budget.length+' dépense(s) · '+(shared?'foyer partagé':'démo locale')+'</div></div>'+group(state.budget.length?state.budget.slice().sort((a,b)=>b.due.localeCompare(a.due)).map(x=>listRow('budget',x,fmtDay(x.due)+' · Payé par '+person(x.who),'<span class="amount">'+EUR(x.amount)+'</span>')).join(''):empty('Aucune dépense enregistrée.'))+'<div class="small-note">Le budget personnel de CORTEX n’est pas accessible depuis HOME.</div>';}
function journal(){return head('Journal du foyer','Le fil des petites choses faites à deux.','',false)+group(logRows(state.log));}
// HOME's module catalogue follows the established 3-column CORTEX pattern.
const homeModules=[
 {title:'Le quotidien',modules:[
  ['rooms','Espaces','room','Les pièces du foyer'],
  ['tasks','Entretien','task','Tâches et routines'],
  ['shopping','Courses','shop','Liste de courses']]},
 {title:'La maison',modules:[
  ['stocks','Consommables','stock','Stocks et seuils'],
  ['projects','Projets','project','Aménagement et décoration'],
  ['budget','Budget','budget','Dépenses communes']]},
 {title:'La vie à deux',modules:[
  ['journal','Journal','clock','Activités du foyer'],
  ['household','Notre foyer','user','Profils et connexion LINK']]}
];
function more(){
 return head('Notre espace','Tout ce qui fait vivre notre chez-nous.','',false)+
 homeModules.map(group=>'<section class="home-module-section"><div class="section-head"><h2>'+esc(group.title)+'</h2></div><div class="home-module-grid">'+group.modules.map(([id,title,icon,description])=>'<button type="button" class="home-module-card" data-module="'+id+'" aria-label="Ouvrir '+esc(title)+' — '+esc(description)+'"><span class="home-module-icon">'+ic(icon)+'</span><strong>'+esc(title)+'</strong></button>').join('')+'</div></section>').join('');
}
function settings(){return '<div id="home-blocks-settings"></div>'; }
function mountHomeMigration(body){
 const adapter=createHomeMigrationAdapter({
  sourceStatus:()=>({ready:migrationIdle()&&sessionStatus!=='unknown'&&!offline&&navigator.onLine!==false,connected:!!shared}),
  targetReady:()=>migrationIdle()&&sessionStatus==='none'&&!shared&&navigator.onLine!==false,
  confirmNoSession:async()=>{
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
   try{await api('status',{},controller.signal);return false;}
   catch(e){return e.status===401;}
   finally{clearTimeout(timeout);}
  }
 });
 const commit=adapter.commitIfEmpty;
 adapter.commitIfEmpty=async snapshot=>{
  if(migrationCommitting||!migrationIdle())throw Error('Une autre opération est en cours.');
  migrationCommitting=true;
  const others=[...el.querySelectorAll('.bk-settings-section')].filter(s=>!s.contains(body));
  for(const section of others)section.inert=true;
  try{
   const result=await commit(snapshot);
   // New data are read from the one migration record; no historical key is overwritten.
   restoredMigration=structuredClone(snapshot);localState=snapshot.local===null?demo():structuredClone(snapshot.local);state=localState;
   preferences=structuredClone(snapshot.preferences);if(snapshot.reconnect)authMode='recover';
   try{applyHomePreferences(preferences);}catch{location.reload();}
   return result;
  }finally{migrationCommitting=false;for(const section of others)section.inert=false;}
 };
 const detail=body.closest('details'),onToggle=()=>{if(!detail?.open)flushRefresh();};
 detail?.addEventListener('toggle',onToggle);
 const panel=mountMigrationPanel(body,{adapter,
  description:'Transfert local chiffré, vérifiable, sans écrasement.',
  scope:'Les quatre réglages personnels et les éventuelles données locales sont inclus. Les tâches, courses, projets, stocks et budget partagés restent dans votre foyer LINK. Les codes personnels, sessions, invitations et accès CENTER ne sont jamais exportés. Avant la migration, garde ton code de récupération personnel : l’utiliser sur la nouvelle installation renouvelle ce code et ferme tes anciennes sessions (pas celles de l’autre membre). Ne recrée pas le foyer. Si un brouillon est en attente, synchronise-le avant de sauvegarder.',
  formatSummary:s=>s.preferences+' réglages · '+s.rooms+' pièces locales · '+s.tasks+' tâches locales · '+s.shopping+' articles · '+s.stocks+' stocks · '+s.projects+' projets · '+s.proposals+' propositions · '+s.budget+' dépenses · '+s.log+' entrées journal'+(s.reconnect?' · Foyer existant à récupérer':' · Pas de session foyer exportée'),
  onRestored:()=>{if(restoredMigration?.reconnect){navigate('household');toast('Récupère ton profil HOME avec ton code personnel.');}else{navigate('home');toast('Sauvegarde restaurée.');}}
 });
 return {destroy(){detail?.removeEventListener('toggle',onToggle);panel.destroy();}};
}
function render(){
 const savedCenter=page==='household'&&shared?$('#home-center-panel'):null;
 if(settingsView){settingsView.destroy();settingsView=null;}
 const pageFns={home,rooms,tasks,shopping,more,stocks,projects,budget,journal,settings,household};
 const tabs=[['home','Accueil','home'],['rooms','Espaces','room'],['tasks','Entretien','task'],['more','Notre espace','more'],['settings','Réglages','settings']];
 const activeTab=moduleContext||!tabs.some(t=>t[0]===page)?'more':page;
 const moduleBack=activeTab==='more'&&page!=='more'?'<button type="button" class="module-back" data-page="more">'+ic('chev')+' Notre espace</button>':'';
 el.innerHTML='<div class="top"><div class="brand"><span class="brandmark">'+ic('home')+'</span><div><div class="word">HOME</div><div class="meta">L’art de vivre à deux</div></div></div><button class="profile" data-page="household" aria-label="Mon profil et notre foyer">'+avatar(state.actor)+esc(state.people[state.actor])+'</button></div><div id="home-update-banner" hidden></div>'+pendingPanel()+moduleBack+pageFns[page]();
 if(savedCenter&&$('#home-center-panel'))$('#home-center-panel').replaceWith(savedCenter);
 updateBanner();
 nav.innerHTML='<div class="nav-wrap">'+tabs.map(([id,n,i])=>{let active=activeTab===id;return '<button class="nav-item '+(active?'active':'')+'" data-page="'+id+'" '+(active?'aria-current="page"':'')+'><span class="nav-icon">'+ic(i)+'</span>'+n+'</button>';}).join('')+'</div>';
 renderProjectDetail();
 if(page==='settings')settingsView=mountHomeSettings($('#home-blocks-settings'),{preferences,version:VERSION,house:state.house,people:state.people,actor:state.actor,onPreferences:next=>{if(migrationCommitting)return;preferences=next;applyHomePreferences(preferences);prefsWriteFailed=!saveHomePreferences(preferences);if(prefsWriteFailed)toast('Préférences non sauvegardées');},connected:!!shared,connection:connectionLabel(),onLink:()=>navigate('household'),onHouse:openHouse,onSwitch:switchProfile,onExport:exportData,onUpdate:installUpdate,onMigration:mountHomeMigration});
}
const inp=(name,label,value='',type='text',extra='')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const sel=(name,label,value,opts)=>'<label>'+esc(label)+'<select name="'+name+'">'+opts.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
const txt=(name,label,value)=>'<label>'+esc(label)+'<textarea name="'+name+'" maxlength="300">'+esc(value)+'</textarea></label>';
const labels={rooms:'Pièce',tasks:'Entretien',shopping:'Article',stocks:'Consommable',projects:'Projet',budget:'Dépense'}, icons={rooms:'room',tasks:'task',shopping:'shop',stocks:'stock',projects:'project',budget:'budget'};
const priceInput=(name,label,value)=>inp(name,label,value??'','number','min="0" max="99999" step="0.01" inputmode="decimal" placeholder="Non renseigné"');
const ideaFields=(x={})=>inp('link','Lien de l’objet (facultatif)',x.link,'url','maxlength="1500" placeholder="https://…" inputmode="url"')+inp('imageUrl','Lien de l’image (facultatif)',x.imageUrl,'url','maxlength="1500" placeholder="Automatique si disponible" inputmode="url"')+'<p class="small-note">HOME essaiera de récupérer l’image du site lors de l’enregistrement. Tu peux aussi renseigner une image manuellement. Les images externes sont chargées depuis leur site.</p>';
function openProposal(projectId,id=null){
 if(!guard())return;
 const proj=state.projects.find(x=>x.id===projectId);if(!proj)return;
 const x=id?(proj.proposals||[]).find(p=>p.id===id):{};if(!x||(!id&&(proj.proposals||[]).length>=20))return;
 editing={type:'proposal',id,projectId};
 $('#form-title').textContent=id?'Modifier · Proposition':'Ajouter · Proposition';
 $('#fields').innerHTML=inp('title','Nom de l’objet',x.title,'text','required maxlength="80"')+priceInput('price','Prix estimé (€)',x.price)+ideaFields(x)+(id?'<button type="button" class="danger" data-action="proposal-delete">Supprimer cette proposition</button>':'');
 dialog.showModal();
}
function open(type,id=null){if(!guard())return;
 editing={type,id};const x=id?state[type].find(x=>x.id===id):{};if(!x)return;
 $('#form-title').textContent=id?'Modifier · '+labels[type]:'Ajouter · '+labels[type];
 let fields=inp('title','Nom',x.title,'text','required maxlength="80"');const rooms=[['','Sans pièce'],...state.rooms.map(r=>[r.id,r.title])], people=[['both','À deux'],['0',state.people[0]],['1',state.people[1]]];
 if(type==='rooms')fields+=txt('note','À propos',x.note);
 if(type==='tasks')fields+=sel('room','Pièce',x.room,rooms)+sel('who','Responsable',x.who||'both',people)+inp('due','Date',x.due||today(),'date','required')+sel('repeat','Fréquence',x.repeat||0,[[0,'Ponctuel'],[1,'Tous les jours'],[7,'Toutes les semaines'],[14,'Toutes les deux semaines'],[30,'Tous les 30 jours']]);
 if(type==='shopping')fields+=inp('qty','Quantité',x.qty??1,'number','required min="1" max="999" step="1"')+sel('category','Catégorie',x.category||'Alimentation',[['Alimentation','Alimentation'],['Maison','Maison'],['Hygiène','Hygiène'],['Autre','Autre']]);
 if(type==='stocks')fields+=inp('qty','Quantité restante',x.qty??0,'number','required min="0" max="999" step="1"')+inp('min','Seuil de réapprovisionnement',x.min??1,'number','required min="0" max="999" step="1"');
 if(type==='projects')fields+=sel('room','Pièce',x.room,rooms)+txt('note','Description',x.note)+sel('status','État',x.status||'À prévoir',[['À prévoir','À prévoir'],['En cours','En cours'],['Terminé','Terminé']])+priceInput('estimatedPrice','Prix estimé de l’objet de référence (€)',x.estimatedPrice)+ideaFields(x);
 if(type==='budget')fields+=inp('amount','Montant (€)',x.amount??'','number','required min="0.01" max="99999" step="0.01"')+sel('who','Payé par',x.who||String(state.actor),people.slice(1))+inp('due','Date',x.due||today(),'date','required');
 if(id&&type==='stocks')fields+='<button class="soft-btn full" type="button" data-action="restock" data-id="'+esc(id)+'">Ajouter aux courses</button>';
 if(id)fields+='<button type="button" class="danger" data-action="delete">Supprimer cet élément</button>';
 $('#fields').innerHTML=fields;dialog.showModal();
}
function openHouse(){if(!guard())return;editing={type:'house'};$('#form-title').textContent='Notre foyer';$('#fields').innerHTML=inp('house','Nom du foyer',state.house,'text','required maxlength="50"')+(shared?'':inp('p0','Prénom du premier membre',state.people[0],'text','required maxlength="25"')+inp('p1','Prénom du second membre',state.people[1],'text','required maxlength="25"'));dialog.showModal();}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!editing||!form.reportValidity()||!guard())return;let v=Object.fromEntries(new FormData(form)),{type,id}=editing;
 if(type==='house'){if(!v.house.trim()||(!shared&&(!v.p0.trim()||!v.p1.trim())))return;state.house=v.house.trim();if(!shared)state.people=[v.p0.trim(),v.p1.trim()];dialog.close();mutate('Foyer personnalisé','settings');return;}
 if(!v.title.trim())return;v.title=v.title.trim();
 ['qty','min','repeat','amount'].forEach(k=>{if(k in v)v[k]=Number(v[k]);});let proj=type==='proposal'?state.projects.find(x=>x.id===editing.projectId):null;
 if(type==='proposal'&&!proj)return;
 let old=id?(type==='proposal'?(proj.proposals||[]).find(x=>x.id===id):state[type].find(x=>x.id===id)):null;if(id&&!old)return;
 if(type==='projects'||type==='proposal'){
  const key=type==='proposal'?'price':'estimatedPrice';
  if(Object.hasOwn(v,key)){const raw=String(v[key]).trim(),price=raw===''?null:Number(raw);if(price!==null&&(!Number.isFinite(price)||price<0||price>99999||Math.abs(price*100-Math.round(price*100))>1e-6)){toast('Indique un prix valide, avec deux décimales maximum.');return;}v[key]=price;}

  const rawLink=(v.link||'').trim(),rawImage=(v.imageUrl||'').trim(),link=projectURL(rawLink),image=projectURL(rawImage);
  if((rawLink&&!link)||(rawImage&&!image)){toast('Utilise un lien HTTPS public valide.');return;}
  v.link=link;v.imageUrl=image;
  if(link!==(old?.link||'')&&image=== (old?.imageUrl||''))v.imageUrl='';
  if(link&&!v.imageUrl&&shared&&!offline){
   const currentEditing=editing;previewing=true;toast('Recherche de l’image…');
   try{v.imageUrl=await getProjectImage(link);}finally{previewing=false;}
   if(editing!==currentEditing||!dialog.open){flushRefresh();return;}
  }
 }
 let item={...old,...v,id:id||uid()};if(['tasks','shopping'].includes(type)&&!id)item.done=false;
 if((type==='projects'||type==='proposal')&&!shared){const now=new Date().toISOString();if(!old){item.createdAt=now;item.createdBy=state.actor;}item.updatedAt=now;item.updatedBy=state.actor;}
 if(type==='proposal'){
  proj.proposals=old?(proj.proposals||[]).map(p=>p.id===id?item:p):[...(proj.proposals||[]),item];
  dialog.close();mutate(item.title+(id?' modifié':' proposé'),'project');return;
 }
 if(type==='projects'&&!hasReference(item)){if(item.selectedProposal==='reference')item.selectedProposal='';if(item.referenceLikedBy)item.referenceLikedBy=[];}
 if(old)state[type]=state[type].map(x=>x.id===id?item:x);else state[type].push(item);
 dialog.close();mutate(item.title+(id?' modifié':' ajouté'),icons[type]);
});
function switchProfile(){if(shared||!guard())return;state.actor=1-state.actor;save();render();toast('Profil de démo : '+state.people[state.actor]);}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='home-sauvegarde-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||migrationCommitting)return;
 if(b.dataset.authMode&&!busy){authMode=b.dataset.authMode;authError='';render();return;}
 const aa=b.dataset.action;
 if(aa==='project-detail'){openProjectDetail(b.dataset.id);return;}
 if(aa==='project-close'){projectDialog.close();selectedProject=null;return;}
 if(aa==='project-edit'){if(!guard())return;const id=b.dataset.id;projectDialog.close();selectedProject=null;open('projects',id);return;}
 if(aa==='proposal-add'||aa==='proposal-edit'){openProposal(b.dataset.id,aa==='proposal-edit'?b.dataset.option:null);return;}
 if(aa==='proposal-like'||aa==='proposal-choose'){
  if(!guard())return;
  const p=state.projects.find(x=>x.id===b.dataset.id),option=p&&projectOptions(p).find(x=>x.id===b.dataset.option);if(!option)return;
  if(aa==='proposal-like'){
   const liked=(option.likedBy||[]).includes(state.actor),votes=liked?(option.likedBy||[]).filter(x=>x!==state.actor):[...(option.likedBy||[]),state.actor].sort();
   if(option.id==='reference')p.referenceLikedBy=votes;else option.likedBy=votes;
   mutate(option.title+(liked?' retiré des favoris':' ajouté aux favoris'),'project');
  }else{const chosen=p.selectedProposal===option.id;p.selectedProposal=chosen?'':option.id;mutate(option.title+(chosen?' : choix retiré':' : choix retenu'),'project');}
  return;
 }
 if(aa==='proposal-delete'){
  if(!guard()||editing?.type!=='proposal'||!editing.id)return;
  const p=state.projects.find(x=>x.id===editing.projectId),option=p?.proposals?.find(x=>x.id===editing.id);if(!option||!confirm('Supprimer « '+option.title+' » ?'))return;
  p.proposals=p.proposals.filter(x=>x.id!==option.id);if(p.selectedProposal===option.id)p.selectedProposal='';
  dialog.close();mutate(option.title+' supprimé','project');return;
 }
 if(aa==='room-expand'){const id=b.dataset.id;if(!state.rooms.some(r=>r.id===id))return;if(expandedRooms.has(id))expandedRooms.delete(id);else expandedRooms.add(id);render();return;}
 if(aa==='install-update'){installUpdate().catch(e=>toast(e.message||'Mise à jour impossible. Réessaie.'));return;}
 if(aa==='retry'){if(!pending?.conflict)syncPending();return;}
 if(aa==='draft'){if(pending)downloadJSON(pending.request.data,'home-brouillon-'+today()+'.json');return;}
 if(aa==='discard'){if(pending&&!busy&&confirm('Abandonner cette modification non synchronisée ?')){pending=null;refreshHousehold();}return;}
 if(aa==='centerstatus'){void refreshCenterStatus();return;}
 if(aa==='centerpair'||aa==='centerrevoke'){if(shared)centerControl.ask(aa);else toast('Reconnecte ton profil HOME.');return;}
 if(aa==='center-confirm'){void centerControl.execute();return;}
 if(aa==='center-cancel'){centerControl.cancel();return;}
 if(aa==='copy-center'){void copyCenterCode();return;}
 if(aa==='select-center'){const selected=selectCenterCode();if(selected?.feedback)selected.feedback.textContent='Code sélectionné. Maintiens ton doigt dessus et touche Copier.';return;}
 if(aa==='refresh'){startLive(true);refreshHousehold();return;}
 if(aa==='invite'){if(!pending)accountAction('invite');return;}
 if(aa==='rotate'){if(!pending&&confirm('Créer un nouveau code de récupération ? L’ancien code sera invalidé.'))accountAction('rotate');return;}
 if(aa==='logout'){if(pending){toast('Traite le brouillon avant de te déconnecter.');return;}if(recovery&&!confirm('As-tu sauvegardé ton code personnel ?'))return;accountAction('logout');return;}
 if(aa==='hide-recovery'){if(confirm('Confirme que ton code est sauvegardé.')){recovery='';render();}return;}
 if(aa==='copy-recovery'||aa==='copy-invite'){navigator.clipboard.writeText(aa==='copy-recovery'?recovery:invitation).then(()=>toast('Code copié')).catch(()=>toast('Sélectionne le code pour le copier.'));return;}
 if(['toggle','restock','delete'].includes(aa)&&!guard())return;
 if(b.dataset.module){navigate(b.dataset.module,true);return;}
 if(b.dataset.page){navigate(b.dataset.page);return;}if(b.dataset.filter){filter=b.dataset.filter;render();return;}
 const {action,type,id}=b.dataset;
 if(action==='add'||action==='edit'){open(type,id);return;}if(action==='close'){dialog.close();return;}if(action==='house'){openHouse();return;}
 if(action==='switch'){switchProfile();return;}
 if(action==='toggle'){const x=state[type]?.find(x=>x.id===id);if(!x)return;x.done=!x.done;if(type==='tasks'){x.completedAt=x.done?today():null;}mutate(x.title+(x.done?' terminé':' réouvert'),icons[type]);return;}
 if(action==='restock'){const p=state.stocks.find(x=>x.id===id);if(!p)return;if(state.shopping.some(x=>!x.done&&x.title.trim().toLocaleLowerCase()===p.title.trim().toLocaleLowerCase())){toast('Déjà sur la liste');return;}state.shopping.push({id:uid(),title:p.title,qty:Math.max(1,p.min+1-p.qty),category:'Maison',done:false});dialog.close();mutate(p.title+' ajouté aux courses','shop');return;}
 if(action==='delete'&&editing?.id){const {type:t,id:i}=editing,x=state[t].find(x=>x.id===i);if(!x||!confirm('Supprimer « '+x.title+' » ?'))return;state[t]=state[t].filter(x=>x.id!==i);if(t==='rooms'){state.tasks.forEach(t=>{if(t.room===i)t.room='';});state.projects.forEach(p=>{if(p.room===i)p.room='';});}dialog.close();mutate(x.title+' supprimé',icons[t]);return;}
 if(action==='export'){exportData();return;}
});
document.addEventListener('submit',e=>{if(e.target.id!=='household-form')return;e.preventDefault();if(migrationCommitting||busy||checking||pending||updating)return;const data=Object.fromEntries(new FormData(e.target));accountAction(e.target.dataset.mode,data);});
function advanceRecurring(){let changed=false;for(let x of state.tasks){if(x.done&&x.repeat&&x.completedAt&&x.completedAt<today()){let due=offset(x.due,x.repeat);while(due<today())due=offset(due,x.repeat);x.due=due;x.done=false;x.completedAt=null;changed=true;}}if(changed&&!shared&&!localReadFailed){try{if(hasHomeLocal())save();}catch{/* preserve unrecognized storage */}}return changed;}
if(!localReadFailed)advanceRecurring();render();refreshHousehold();checkForUpdate(true);
document.addEventListener('visibilitychange',()=>{if(visible()){checkForUpdate();startLive(true);if(shared){queueRefresh();if(page==='household')void refreshCenterStatus();}else{if(!migrationCommitting&&!migrationPanelOpen()&&!localReadFailed)advanceRecurring();refreshHousehold();}}else stopLive();});
dialog.addEventListener('close',()=>setTimeout(flushRefresh,0));
projectDialog?.addEventListener('close',()=>{if(!projectDialog.open)selectedProject=null;});
document.addEventListener('error',e=>{if(e.target?.classList?.contains?.('project-hero-img'))e.target.hidden=true;},true);
document.addEventListener('focusout',()=>setTimeout(flushRefresh,0));
window.addEventListener('online',()=>{checkForUpdate(true);startLive(true);if(pending&&!pending.conflict)syncPending();else refreshHousehold();});
window.addEventListener('offline',()=>stopLive());
window.addEventListener('focus',()=>{checkForUpdate();if(shared&&!liveReady&&visible()){startLive(true);queueRefresh();}});
window.addEventListener('pageshow',e=>{if(e.persisted){checkForUpdate();startLive(true);queueRefresh();}});
window.addEventListener('pagehide',stopLive);
if('serviceWorker'in navigator){
 navigator.serviceWorker.addEventListener('controllerchange',()=>checkForUpdate(true));
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(registration=>{
  registration.addEventListener('updatefound',()=>checkForUpdate(true));
 }).catch(()=>{});
}
})();