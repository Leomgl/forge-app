/* FORGE v2.0.6 — unified settings, modular cockpit and safe GitHub OAuth. */
(function () {
"use strict";
var REPO="Leomgl/forge-app", API="https://api.github.com/repos/"+REPO+"/issues", CACHE_KEY="forge-current-issues-v3", DRAFT_KEY="forge-draft-v3";
var issues=[],loading=false,saving=false,auth={configured:false,authenticated:false,login:null,edge:false,missing:[],clientIdFormat:"unknown"};
var GATEWAY="https://forge-hub.q9pfwtztsc.workers.dev/";
// FORGE_READ_TRANSPORT_START
// Same-origin authenticated GETs on the gateway; static/demo origins keep public fixtures.
// Queue and coalesce identical pending requests. Never switch identity after a rate limit.
(function installReadTransport(){
 const repoRoot='https://api.github.com/repos/Leomgl/forge-app';
 const gateway=/^(?:[a-f0-9]{8}-)?forge-hub\.q9pfwtztsc\.workers\.dev$/i.test(globalThis.location?.hostname||'')&&globalThis.location?.protocol==='https:';
 let queue=Promise.resolve(),blockedUntil=0,epoch=0;
 const pending=new Map();
 function stopUntil(r){
  if(r.status!==403&&r.status!==429)return;
  const now=Date.now(),retry=Number(r.headers.get('retry-after')||0),reset=Number(r.headers.get('x-ratelimit-reset')||0)*1000;
  blockedUntil=Math.max(blockedUntil,now+60000,retry>0?now+retry*1000:0,r.headers.get('x-ratelimit-remaining')==='0'?reset:0);
 }
 function paused(){return new Response(JSON.stringify({error:'GITHUB_RATE_LIMITED'}),{status:429,headers:{'Content-Type':'application/json','Retry-After':String(Math.max(1,Math.ceil((blockedUntil-Date.now())/1000)))}})}
 function read(url,init={}){
  if(!gateway||(init.method&&init.method!=='GET'))return fetch(url,init);
  const u=new URL(String(url),location.href);
  if(!u.href.startsWith(repoRoot+'/'))return fetch(url,init);
  if(init.signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
  const target='/api/read'+u.href.slice(repoRoot.length),key=epoch+':'+target;
  if(Date.now()<blockedUntil)return Promise.resolve(paused());
  let task=pending.get(key);
  if(!task){
   task=queue.then(async()=>{
    if(Date.now()<blockedUntil)return paused();
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
    try{
     const r=await fetch(target,{method:'GET',headers:{Accept:'application/json','X-Forge-Read':'1'},credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
     let response=r;
     // A truly signed-out browser may still read public data; no fallback if GitHub rejects the session or quota.
     if(r.status===401&&r.headers.get('x-forge-read-mode')==='anonymous')response=await fetch(u.href,{method:'GET',headers:{Accept:'application/vnd.github+json'},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
     stopUntil(response);
     return response;
    }finally{clearTimeout(timer)}
   });
   pending.set(key,task);
   queue=task.catch(()=>{});
   task.then(()=>pending.delete(key),()=>pending.delete(key));
  }
  return task.then(r=>{if(init.signal?.aborted)throw new DOMException('Aborted','AbortError');return r.clone()});
 }
 globalThis.forgeRead=read;
 globalThis.window?.addEventListener('forge-native-write',()=>{epoch++;pending.clear()});
})();
// FORGE_READ_TRANSPORT_END

var SCOPE_TYPES={all:"Toutes les apps",multiple:"Plusieurs apps",newapp:"Nouvelle app",other:"Projet / réflexion générale"};
var apps=[
 {id:"LINK",mark:"L",repo:"Leomgl/link-app",desc:"Noyau technique : communication, permissions, synchronisation et notifications communes."},
 {id:"FORGE",mark:"F",repo:"Leomgl/forge-app",desc:"Pilotage du rebuild, historique technique, tickets et évolutions."},
 {id:"CORTEX",mark:"C",repo:"Leomgl/Cortex-app",desc:"Manager personnel : agenda, rappels, notes, contacts et budget. PWA V0.1.1 en recette."}
];
function id(n){return document.getElementById(n);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function clean(s){return String(s||"").replace(/<!-- FORGE_META:[\s\S]*?-->/g,"").replace(/[#*_`>]/g,"").trim();}
function parseMeta(item){
 var m=String(item.body||"").match(/<!-- FORGE_META:\s*(\{[^\n]+\})\s*-->/);
 if(m){try {var x=JSON.parse(m[1]);if(x&&typeof x.project==="string")return x;}catch(e){}}
 var prefix=String(item.title||"").match(/^\[([A-Z]+)\]/);
 return {project:prefix?prefix[1]:"AUTRE",type:"ticket",priority:"normale"};
}
const WORKFLOW={todo:"À faire",doing:"En cours",done:"Terminé"};
function workflow(item){if(item.state==="closed")return "done";return parseMeta(item).workflow==="doing"?"doing":"todo";}
// First new-generation issue: #40. Earlier tickets remain archived on GitHub.
const NEW_ERA_FIRST_ISSUE=40;
function currentEra(item){return Number(item.number)>=NEW_ERA_FIRST_ISSUE&&(parseMeta(item).project==="GENERAL"||apps.some(a=>a.id===parseMeta(item).project));}
function updateWorkflowBody(item,target){
 var body=String(item.body||""),meta=parseMeta(item);
 meta.workflow=target;meta.format=Math.max(3,Number(meta.format)||0);
 var marker="<!-- FORGE_META: "+JSON.stringify(meta)+" -->";
 if(/<!-- FORGE_META:\s*\{[^\n]+\}\s*-->/.test(body))return body.replace(/<!-- FORGE_META:\s*\{[^\n]+\}\s*-->/,marker);
 return marker+"\n\n"+body;
}
function age(date){try{return new Date(date).toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"});}catch(e){return "—";}}
function setStatus(text){id("loadInfo").textContent=text;id("completedInfo").textContent=text;}
const PRIORITIES={critique:{label:"Critique",rank:0},haute:{label:"Haute",rank:1},normale:{label:"Normale",rank:2},basse:{label:"Basse",rank:3}};
function projectLabel(project){return project==="GENERAL"?"GÉNÉRAL":project;}
function scopeLabel(scope){return SCOPE_TYPES[scope]||SCOPE_TYPES.all;}
function priorityOf(item){var raw=String(parseMeta(item).priority||"normale").toLowerCase();return PRIORITIES[raw]?raw:"normale";}
function ticketCard(item){
 var m=parseMeta(item),published=item.html_url||("https://github.com/"+REPO+"/issues/"+item.number),state=workflow(item),priority=priorityOf(item);
 return '<article class="issue" data-issue="'+Number(item.number)+'">'
 +'<div class="issue-top"><span class="issue-num">#'+Number(item.number)+'</span><span class="pill priority '+priority+'">'+PRIORITIES[priority].label+'</span></div>'
 +'<a class="issue-title" href="#ticket/'+Number(item.number)+'" aria-label="Ouvrir le ticket #'+Number(item.number)+'">'+esc(item.title)+'</a>'
 +'<div class="issue-preview">'+esc(clean(item.body).slice(0,150))+'</div>'
 +(m.project==="GENERAL"?'<div class="issue-scope">'+esc(scopeLabel(m.scope))+'</div>':"")
 +'<div class="issue-meta"><span class="pill app '+(m.project==="GENERAL"?"general":"")+'">'+esc(projectLabel(m.project||"AUTRE"))+'</span><span class="pill">'+esc(m.type||"Ticket")+'</span><span class="age">'+esc(age(item.updated_at))+'</span></div>'
 +'<div class="issue-actions"><label class="status-label">État <select class="status-picker" data-number="'+Number(item.number)+'" aria-label="État du ticket '+Number(item.number)+'" '+(saving?"disabled":"")+'>'+
 ["todo","doing","done"].map(function(st){return '<option value="'+st+'" '+(st===state?'selected':'')+'>'+WORKFLOW[st]+'</option>';}).join("")
 +'</select></label><a class="issue-link" href="'+esc(published)+'" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div></article>';
}
function issueMatches(item,q,project,priority){
 var m=parseMeta(item);
 return (project==="all"||m.project===project)&&(priority==="all"||priorityOf(item)===priority)
   &&(!q||String(item.number).includes(q.replace("#",""))||[item.title,item.body,m.project].join(" ").toLocaleLowerCase("fr").includes(q));
}
function prioritySort(a,b){return PRIORITIES[priorityOf(a)].rank-PRIORITIES[priorityOf(b)].rank||new Date(b.updated_at)-new Date(a.updated_at);}
function render(){
 var q=id("search").value.toLocaleLowerCase("fr").trim(),project=id("projectFilter").value,status=id("statusFilter").value,priority=id("priorityFilter").value;
 var active=issues.filter(function(item){return currentEra(item)&&workflow(item)!=="done";});
 var scoped=active.filter(function(item){return issueMatches(item,q,project,priority);});
 var totals={todo:0,doing:0};scoped.forEach(function(item){totals[workflow(item)]++;});
 id("workflowSummary").innerHTML=["doing","todo"].map(function(st){
  return '<button type="button" class="statbox '+st+(status===st?' selected':'')+'" data-filter="'+st+'" aria-pressed="'+(status===st)+'"><span>'+WORKFLOW[st]+'</span><strong>'+totals[st]+'</strong></button>';
 }).join("");
 id("issueCount").textContent=active.length;
 id("navActiveCount").textContent=active.length;
 var states=status==="all"?["doing","todo"]:[status];
 id("issues").innerHTML=states.map(function(st){
  var group=scoped.filter(function(item){return workflow(item)===st;}).sort(prioritySort);
  return '<section class="issue-column col-'+st+'" aria-label="'+WORKFLOW[st]+'">'
   +'<div class="column-heading"><span class="column-indicator"></span><h3>'+WORKFLOW[st]+'</h3><span class="column-count">'+group.length+'</span></div>'
   +'<div class="column-list">'+(group.length?group.map(ticketCard).join(""):'<div class="column-empty">Aucun ticket ici.</div>')+'</div></section>';
 }).join("");
 var completed=issues.filter(function(item){return currentEra(item)&&workflow(item)==="done";});
 id("completedCount").textContent=completed.length;
 var cq=id("completedSearch").value.toLocaleLowerCase("fr").trim(),cp=id("completedProjectFilter").value,pr=id("completedPriorityFilter").value;
 var archived=completed.filter(function(item){return issueMatches(item,cq,cp,pr);}).sort(function(a,b){return new Date(b.updated_at)-new Date(a.updated_at);});
 id("completedIssues").innerHTML=archived.length?archived.map(ticketCard).join("")
  :'<div class="column-empty archive-empty">Aucun ticket terminé ne correspond aux filtres.</div>';
}
const VIEWS=["tickets","completed","composer","context","settings","control"];
let activeView="tickets";
function controlNav(hash){
 const path=String(hash).replace(/^#control\//,"");
 if(/^(?:roadmap|phase)\//.test(path)||path==="view/roadmaps")return "roadmaps";
 if(/^(?:ticket|filter)\//.test(path)||path==="view/tickets")return "tickets";
 if(path.startsWith("app/")||path==="view/apps")return "apps";
 return "cockpit";
}
function showView(name){
 if(!VIEWS.includes(name))return;
 activeView=name;
 VIEWS.forEach(function(view){id(view).hidden=view!==name;});
 id("homeIntro").hidden=name!=="tickets";
 document.querySelectorAll(".bottom-nav-item").forEach(function(link){
  var navName=name==="control"?controlNav(location.hash):name==="completed"||name==="composer"?"tickets":name==="context"?"apps":name;
  var selected=link.dataset.view===navName;
  link.classList.toggle("active",selected);
  if(selected)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
 });
 window.scrollTo(0,0);
}
function routeView(){
 var name=location.hash.slice(1);
 if(name.startsWith("control/")){showView("control");return;}
 if(VIEWS.includes(name)&&name!=="control"){showView(name);return;}
 if(/^ticket\/[1-9]\d*$/.test(name)){if(VIEWS.every(view=>id(view).hidden))showView("tickets");return;}
 if(!name){
  var preferred="control";
  try{preferred=localStorage.getItem("forge-start-view-v1")||"control";}catch(e){}
  if(preferred==="control"||!["tickets","completed","context"].includes(preferred)){location.hash="#control/view/cockpit";showView("control");}else showView(preferred);
 }
}
function initSettings(){
 var select=id("forge-start-view");
 if(select){
  try{
   var saved=localStorage.getItem("forge-start-view-v1");
   if(["control","tickets","completed","context"].includes(saved))select.value=saved;
  }catch(e){}
  select.addEventListener("change",function(){
   var chosen=select.value;
   if(!["control","tickets","completed","context"].includes(chosen))return;
   try{localStorage.setItem("forge-start-view-v1",chosen);}catch(e){}
  });
 }
 var search=id("forge-settings-search");
 if(search)search.addEventListener("input",function(){
  var query=search.value.trim().toLocaleLowerCase("fr"),matches=0;
  document.querySelectorAll(".forge-settings-group").forEach(function(group){
   var text=(group.dataset.settingsKeywords+" "+group.textContent).toLocaleLowerCase("fr");
   var visible=!query||text.includes(query);
   group.hidden=!visible;if(visible){matches++;if(query)group.open=true;}
  });
  id("forge-settings-search-status").textContent=query?matches+" catégorie(s) correspondante(s).":"";
 });
 id("forge-settings-auth")?.addEventListener("click",editClick);
 id("forge-check-update")?.addEventListener("click",async function(){
  var button=id("forge-check-update"),message=id("forge-update-status");
  button.disabled=true;message.textContent="Vérification de la mise à jour…";
  try{
   if(!navigator.onLine)throw Error("Connexion nécessaire pour vérifier la dernière version.");
   if("serviceWorker" in navigator){
    var registration=await navigator.serviceWorker.getRegistration();
    if(registration)await registration.update();
   }
   // No cache purge and no localStorage reset.
   message.textContent="Vérification terminée. Actualisation…";
   window.location.reload();
  }catch(e){message.textContent=e?.message||"La mise à jour n’a pas abouti.";}
  finally{if(button.isConnected)button.disabled=false;}
 });
}

async function load(){
 if(loading)return;loading=true;id("refresh").disabled=true;setStatus("Lecture des issues GitHub…");
 try {
  var results=[],n=1,more=true;
  while(more&&n<=4){
   var r=await globalThis.forgeRead(API+"?state=all&sort=created&direction=asc&per_page=100&page="+n,{headers:apiHeaders(false),cache:"no-store"});
   if(!r.ok)throw Error("GitHub a répondu "+r.status+(r.status===403?" (limite API possible)":""));
   var part=await r.json();
   if(!Array.isArray(part))throw Error("Réponse GitHub inattendue");
   results=results.concat(part.filter(function(x){return !x.pull_request;}));
   more=part.length===100;n++;
  }
  issues=results.sort(function(a,b){return new Date(b.updated_at)-new Date(a.updated_at);});
  try{localStorage.setItem(CACHE_KEY,JSON.stringify({at:Date.now(),issues:issues}));}catch(e){}
  setStatus(issues.length+" ticket(s) depuis GitHub. Source publique actualisée "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+".");
 }catch(err){
  var cached;try{cached=JSON.parse(localStorage.getItem(CACHE_KEY)||"null");}catch(e){}
  if(cached&&Array.isArray(cached.issues)){issues=cached.issues;setStatus("Hors ligne ou API indisponible : ancien instantané affiché. "+err.message);}
  else {issues=[];setStatus("Issues non accessibles pour le moment : "+err.message+". Ouvre GitHub directement.");}
 }finally{loading=false;id("refresh").disabled=false;render();}
}

function editMode(){
 id("editMode").textContent=auth.authenticated?(auth.login+" · Déconnexion"):auth.edge&&auth.configured?"Se connecter avec GitHub":auth.edge?"Vérifier la connexion":"Ouvrir FORGE sécurisé";
 id("editMode").classList.toggle("active",auth.authenticated);
 id("editInfo").textContent=auth.authenticated
  ?"Compte GitHub connecté : modifications enregistrées dans FORGE."
  :auth.configured?"Une connexion GitHub suffit pour créer et modifier tes tickets."
  :auth.edge?"Connexion GitHub non prête. Vérifie les variables Cloudflare indiquées ci-dessous."
  :"Tu utilises l'ancienne adresse GitHub Pages. L'édition directe se fait dans FORGE sur Cloudflare.";
 id("publish").textContent=auth.authenticated?"Créer le ticket":"Publier via GitHub ↗";
 const notice=id("authNotice");
 const params=new URL(location.href).searchParams;
 const authResult=params.get("auth");
 const errors={setup:"Configuration GitHub incomplète sur Cloudflare.",state:"Connexion expirée ou retour GitHub non reconnu : retente depuis FORGE.",exchange:"GitHub a refusé l'échange du code : vérifie Client ID, Client Secret et Callback URL.",account:"Tu t'es connecté avec un compte différent de Leomgl.",oauth:"Connexion GitHub interrompue. Relance la connexion.",profile:"GitHub a validé l’autorisation, mais FORGE n’a pas pu lire le profil utilisateur. Vérifie la configuration de l’application GitHub.",session:"GitHub a validé ton identité, mais FORGE n’a pas pu sécuriser la session. Le serveur doit être corrigé.",error:"Connexion GitHub non terminée.",ok:""};
 let message="";
 if(!auth.edge)message="Ancienne adresse détectée. Ouvre FORGE sur Cloudflare, puis ajoute cette nouvelle adresse à l'écran d'accueil de ton iPhone.";
 else if(!auth.configured){
  const missing=(auth.missing||[]).join(", ");
  message="Connexion GitHub indisponible : "+(missing?"variable(s) manquante(s) : "+missing+".":"vérifie la configuration de la GitHub App.");
 }else if(authResult&&errors[authResult])message=errors[authResult];
 else if(authResult==="ok"&&!auth.authenticated)message="Retour GitHub reçu, mais la session n'est pas reconnue sur cette installation. Rouvre FORGE depuis la même adresse Cloudflare.";
 if(auth.clientIdFormat==="check-client-id"&&auth.edge)message+=" Vérifie que GITHUB_CLIENT_ID contient bien le Client ID de la GitHub App.";
 notice.hidden=!message;
 notice.textContent=message;
 const cloud=id("cloudEntry");cloud.hidden=auth.edge;
}
async function authCheck(){
 try{
  const r=await fetch("/auth/status",{headers:{Accept:"application/json"},credentials:"same-origin",cache:"no-store"});
  if(!r.ok||!(r.headers.get("content-type")||"").includes("application/json"))throw Error("gateway missing");
  const v=await r.json();
  auth={configured:!!v.configured,authenticated:!!v.authenticated,login:v.login||null,edge:true,missing:Array.isArray(v.missing)?v.missing:[],clientIdFormat:v.clientIdFormat||"unknown"};
 }catch{auth={configured:false,authenticated:false,login:null,edge:false,missing:[],clientIdFormat:"unknown"};}
 editMode();
}
async function editClick(){
 if(auth.authenticated){
  if(!confirm("Déconnecter GitHub de FORGE sur cet appareil ?"))return;
  try{
   const r=await fetch("/auth/logout",{method:"POST",headers:{"Content-Type":"application/json","X-Forge-Action":"1"},credentials:"same-origin",body:"{}"});
   if(!r.ok)throw Error("Connexion indisponible");
   await authCheck();setStatus("Compte GitHub déconnecté.");
  }catch(e){setStatus("Déconnexion non confirmée : "+e.message);}
 }else if(!auth.edge){window.location.href=GATEWAY;}
 else if(!auth.configured){editMode();id("authNotice").scrollIntoView({behavior:"smooth",block:"center"});}
 else window.location.href="/auth/login";
}
function apiHeaders(write){
 const h={Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
 if(write){h["Content-Type"]="application/json";h["X-Forge-Action"]="1";}return h;
}
async function writeApi(endpoint,payload){
 const r=await fetch(endpoint,{method:"POST",headers:apiHeaders(true),credentials:"same-origin",cache:"no-store",body:JSON.stringify(payload)});
 const data=await r.json().catch(()=>({}));
 if(r.status===401){await authCheck();throw Error("Session expirée. Reconnecte-toi avec GitHub.");}
 if(!r.ok)throw Error(data.error||"GitHub a refusé ("+r.status+")");
 return data;
}
async function saveWorkflow(number,target){
 if(saving)return;
 const current=issues.find(x=>x.number===number);
 if(!current||!WORKFLOW[target]){setStatus("Ticket introuvable.");render();return;}
 if(workflow(current)===target){render();return;}
 if(!auth.authenticated){setStatus("Connecte-toi à GitHub pour modifier ce ticket.");editClick();render();return;}
 saving=true;render();setStatus("Enregistrement du ticket #"+number+"…");
 try{
  const data=await writeApi("/api/workflow",{number,target,updated_at:current.updated_at});
  const updated=data.issue;
  if(workflow(updated)!==target)throw Error("GitHub n'a pas confirmé le statut.");
  issues=issues.map(x=>x.number===number?updated:x).sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at));
  try{localStorage.setItem(CACHE_KEY,JSON.stringify({at:Date.now(),issues}));}catch{}
  setStatus("Ticket #"+number+" → "+WORKFLOW[target]+" : enregistré sur GitHub.");
  window.dispatchEvent(new Event("forge-native-write"));
  if(workflow(current)==="done"&&target!=="done")location.hash="#tickets";
 }catch(e){setStatus("Non enregistré : "+e.message);}
 finally{saving=false;render();}
}
function onStatusChange(e){
 if(!e.target.classList.contains("status-picker"))return;
 const number=Number(e.target.getAttribute("data-number")),target=e.target.value;
 if(Number.isSafeInteger(number)&&number>=1&&WORKFLOW[target])saveWorkflow(number,target);
}
function populateProjects(){
 ["projectFilter","completedProjectFilter","tProject"].forEach(function(key){
  var el=id(key),previous=el.value,all=key!=="tProject";
  el.innerHTML=(all?'<option value="all">Tous les tickets</option>':"")
    +'<option value="GENERAL">GÉNÉRAL · projets transversaux</option>'
    +apps.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(projectLabel(p.id))+'</option>';}).join("");
  el.value=previous&&Array.from(el.options).some(function(o){return o.value===previous;})?previous:(all?"all":"GENERAL");
 });
}
function makeApps(){
 id("apps").innerHTML=apps.map(function(p){
 return '<article class="appcard"><span class="appmark">'+p.mark+'</span><b>'+p.id+'</b><p>'+esc(p.desc)+'</p>'
 +'<a target="_blank" rel="noopener noreferrer" href="https://github.com/'+p.repo+'">Voir le dépôt ↗</a></article>';
 }).join("");
}
var fields=["tProject","tType","tPriority","tScope","tScopeDetails","tVersion","tTitle","tDescription","tSteps","tExpected","tConstraints"];
function toggleGeneral(){
 var general=id("tProject").value==="GENERAL",el=id("generalScopeFields");
 el.hidden=!general;
 id("tScope").disabled=!general;
 id("tScopeDetails").disabled=!general;
}
function draft(){
 var r={};fields.forEach(function(k){r[k]=id(k).value;});return r;
}
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft()));}catch(e){}}
function restore(){try{var d=JSON.parse(localStorage.getItem(DRAFT_KEY)||"{}");fields.forEach(function(k){if(typeof d[k]==="string"&&id(k))id(k).value=d[k];});if(!apps.some(a=>a.id===id("tProject").value)&&id("tProject").value!=="GENERAL")id("tProject").value="GENERAL";}catch(e){}}
function issueBody(d){
 var general=d.tProject==="GENERAL",p=apps.find(function(a){return a.id===d.tProject;});
 if(!general&&!p)throw Error("Application inconnue");
 var scope=SCOPE_TYPES[d.tScope]?d.tScope:"all",scopeDetails=String(d.tScopeDetails||"").trim();
 var data={project:d.tProject,type:d.tType,priority:d.tPriority,version:d.tVersion||null,workflow:"todo",format:3};
 if(general){data.scope=scope;if(scopeDetails)data.scopeDetails=scopeDetails;}
 var meta=JSON.stringify(data);
 return '<!-- FORGE_META: '+meta+' -->\n'
 +'## Demande / problème\n'+d.tDescription.trim()+'\n\n'
 +(general?'## Périmètre du chantier\n- Portée : '+scopeLabel(scope)+'\n'+(scopeDetails?'- Précisions : '+scopeDetails+'\n':'')+'\n':'')
 +'## Étapes de reproduction / vérification\n'+(d.tSteps.trim()||"Non renseignées")+'\n\n'
 +'## Résultat attendu / critères de recette\n'+(d.tExpected.trim()||"À préciser pendant le diagnostic")+'\n\n'
 +'## Contraintes / éléments à préserver\n'+(d.tConstraints.trim()||"Identifier pendant le diagnostic")+'\n\n'
 +'## Contexte technique et procédure pour l’assistant\n'
 +(general?'- Dépôts à identifier lors du diagnostic selon le périmètre ; une nouvelle app peut ne pas encore avoir de dépôt.\n'
   :'- Dépôt à analyser : https://github.com/'+p.repo+'\n')
 +'- Version observée : '+(d.tVersion.trim()||"Non fournie, vérifier la version réellement servie")+'\n'
 +'- Priorité exprimée : '+d.tPriority+'\n'
 +'- Point de départ : https://github.com/Leomgl/forge-app/blob/main/docs/AI-START-HERE.md\n'
 +'- Dépendances : https://github.com/Leomgl/forge-app/blob/main/docs/DEPENDENCIES.md\n'
 +(general?'- Identifier les apps réellement concernées et vérifier leurs dépôts, contrats LINK et déploiements Cloudflare avant intervention.\n'
   :'- Lire le README actuel, code concerné, tests et commits récents avant toute modification.\n')
 +'- Documenter l’impact sur les données/migrations, les régressions possibles, les tests réalisés et les tests iPhone restant à faire.\n\n'
 +'## Suivi de livraison (à remplir lors du traitement)\n'
 +'- [ ] Diagnostic confirmé\n- [ ] Changement limité et tests de non-régression\n'
 +'- [ ] Commit/PR et fichiers modifiés référencés\n- [ ] Recette iPhone explicitement indiquée\n'
 +'- [ ] Documentation et dépendances mises à jour si nécessaire\n';
}
async function publish(){
 var d=draft(),msg=id("composeMessage");
 if(!d.tTitle.trim()||!d.tDescription.trim()){msg.textContent="Ajoute au minimum un titre et une description.";id(!d.tTitle.trim()?"tTitle":"tDescription").focus();return;}
 var title="["+d.tProject+"]["+d.tType.toUpperCase()+"] "+d.tTitle.trim();
 var body=issueBody(d),url=new URL("https://github.com/"+REPO+"/issues/new");
 if(auth.authenticated&&d.tProject!=="CORTEX"){
  const btn=id("publish");btn.disabled=true;msg.textContent="Création du ticket dans GitHub…";
  try{
   const result=await writeApi("/api/issues",{title,body});
   resetAfterPublication();msg.textContent="Ticket #"+result.issue.number+" publié !";window.dispatchEvent(new Event("forge-native-write"));await load();
  }catch(e){msg.textContent="Publication non effectuée : "+e.message;}
  finally{btn.disabled=false;}return;
 }
 url.searchParams.set("title",title);url.searchParams.set("body",body);
 if(url.href.length>9000){msg.textContent="Le texte est trop long pour un formulaire GitHub prérempli fiable. Raccourcis le brouillon, ou copie-le dans GitHub.";return;}
 persist();
 msg.textContent="Ouverture de GitHub : connecte-toi et confirme « Submit new issue ». Ce brouillon seul n'est pas encore publié.";
 window.open(url.href,"_blank","noopener,noreferrer");
}
function resetAfterPublication(){fields.forEach(k=>{id(k).value=["tProject","tType","tPriority","tScope"].includes(k)?({tProject:"GENERAL",tType:"idee",tPriority:"normale",tScope:"newapp"}[k]):"";});try{localStorage.removeItem(DRAFT_KEY);}catch{}toggleGeneral();}
function reset(){
 if(!confirm("Effacer ton brouillon local ? Les tickets déjà publiés sur GitHub ne seront pas touchés."))return;
 fields.forEach(function(k){id(k).value=["tProject","tType","tPriority","tScope"].includes(k)?({tProject:"GENERAL",tType:"idee",tPriority:"normale",tScope:"newapp"}[k]):"";});
 try{localStorage.removeItem(DRAFT_KEY);}catch(e){}
 id("composeMessage").textContent="Brouillon effacé.";toggleGeneral();
}
function start(){
 populateProjects();makeApps();restore();toggleGeneral();editMode();authCheck();initSettings();
 window.addEventListener("hashchange",routeView);routeView();
 id("issues").addEventListener("change",onStatusChange);
 id("completedIssues").addEventListener("change",onStatusChange);
 id("workflowSummary").addEventListener("click",function(e){
  var btn=e.target.closest("[data-filter]");if(!btn)return;
  var next=btn.getAttribute("data-filter");if(!WORKFLOW[next])return;
  id("statusFilter").value=id("statusFilter").value===next?"all":next;render();
 });
 id("editMode").addEventListener("click",editClick);
 ["search","projectFilter","statusFilter","priorityFilter","completedSearch","completedProjectFilter","completedPriorityFilter"].forEach(function(k){id(k).addEventListener(k==="search"||k==="completedSearch"?"input":"change",render);});
 fields.forEach(function(k){id(k).addEventListener("input",persist);id(k).addEventListener("change",persist);});
 id("tProject").addEventListener("change",toggleGeneral);
 id("refresh").addEventListener("click",load);id("publish").addEventListener("click",publish);id("resetDraft").addEventListener("click",reset);
 load();
 if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js").catch(function(){});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
