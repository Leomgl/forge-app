/** Host routes: preserve old hash routes and native dialogs; no writes in control reader. */
let controlEpoch=0;
const controlRoot=document.getElementById('control');
const ctlHash=raw=>'#control/'+raw.split(':').map(encodeURIComponent).join('/');
const controlActions={
 generation:a=>a.length===1&&['core','history'].includes(a[0]),
 view:a=>['cockpit','roadmaps','tickets','apps','journal','decisions','deliveries','production'].includes(a[0])&&a.length===1,
 roadmap:a=>a.length===1&&/^[a-z0-9-]{1,80}$/.test(a[0]),
 phase:a=>a.length===2&&a.every(x=>/^[a-z0-9-]{1,80}$/.test(x)),
 ticket:a=>a.length===1&&/^[1-9]\d{0,8}$/.test(a[0])&&Number(a[0])>=40,
 checkpoint:a=>a.length===1&&/^[a-z0-9-]{1,80}$/.test(a[0]),
 filter:a=>a.length===1&&['all','doing','todo','done','standby','cancelled'].includes(a[0]),
 app:a=>a.length===1&&a[0].length>0&&a[0].length<=50&&!/[\x00-\x1f:/]/.test(a[0])
};
function controlRoute(){
 if(!location.hash.startsWith('#control/'))return;
 let raw;try{raw=location.hash.slice(9).split('/').map(decodeURIComponent)}catch{return}
 const [kind,...args]=raw;
 if(!Object.hasOwn(controlActions,kind)||!controlActions[kind](args)){state.view='cockpit';state.roadmap=state.phase=state.ticket=state.app=state.checkpoint=null;render();return;}
 // On return from native detail preserve a query/filter already open.
 if(kind==='ticket'&&state.view==='tickets'&&state.ticket===Number(args[0]))render();
 else action([kind,...args].join(':'));
 if(!state.loading&&(!state.snapshot||snapshotHealth(state.snapshot)==='stale'))refresh();
}
function navigateControl(raw){
 const [kind,...args]=raw.split(':');
 if(kind==='legacy-ticket'){
  if(args.length===1&&/^[1-9]\d{0,8}$/.test(args[0])&&Number(args[0])>=40)location.hash='#ticket/'+args[0];
 }else if(['refresh','refresh-journal','load-journal','refresh-production'].includes(kind))action(raw);
 else if(Object.hasOwn(controlActions,kind)&&controlActions[kind](args)){
  const next=ctlHash(raw);if(location.hash===next)controlRoute();else location.hash=next;
 }
}
controlRoot.addEventListener('click',e=>{const el=e.target.closest('button[data-action]');if(el&&controlRoot.contains(el))navigateControl(el.dataset.action)});
controlRoot.addEventListener('input',e=>{if(e.target.id==='ticket-search'){state.search=e.target.value;$('ticket-results').innerHTML=ticketRows(available(projection()).filter(matches).sort((a,b)=>b.number-a.number));}});
document.addEventListener('visibilitychange',()=>{if(!controlRoot.hidden)checkFreshness()});
setInterval(()=>{if(!controlRoot.hidden)checkFreshness()},1000);
window.addEventListener('hashchange',controlRoute);
window.addEventListener('forge-native-write',()=>{controlEpoch++;state.snapshot=null;state.ticketJournals.clear();state.journal=null;state.journalSeq++;if(!controlRoot.hidden)refresh()});
if(!location.hash&& !controlRoot.hidden)location.hash='#control/view/cockpit';
controlRoute();
