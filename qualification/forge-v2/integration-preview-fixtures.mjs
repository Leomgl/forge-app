/** LAB-hosted preview: synthetic in-memory GitHub + OAuth. Never delegates to real fetch. */
(function(){
 let authOn=true,issues=null,comments=null,next=2000,seedPromise=null;
 const seed=()=>seedPromise??=(async()=>{
  const [a,b]=await Promise.all([labFetch('https://api.github.com/repos/Leomgl/forge-app/issues?state=all',{method:'GET',credentials:'omit'}),labFetch('https://api.github.com/repos/Leomgl/forge-app/issues/comments?per_page=100',{method:'GET',credentials:'omit'})]);
  const date=new Date().toISOString();
  issues=(await a.json()).map(t=>({...t,updated_at:date,created_at:date,html_url:'#control/ticket/'+t.number}));
  issues.push(...[201,202].map((number,i)=>({number,title:'[SIMULATION] Ticket historique '+(i?'terminé':'actif'),state:i?'closed':'open',body:'<!-- FORGE_META: '+JSON.stringify({project:'GENERAL',workflow:i?'done':'doing',priority:'normale',scope:'all'})+' -->\nTicket inventé pour le test des actions natives.',updated_at:date,created_at:date,html_url:'#control/ticket/'+number})));
  comments=(await b.json()).map(c=>({...c,user:{...c.user,login:'LAB-FICTIF'},html_url:'#control/view/journal'}));
 })();
 const res=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 const safeIssue=n=>issues.find(t=>t.number===n&&!t.pull_request);
 const time=()=>new Date().toISOString();
 window.forgeLabCatalog=structuredClone(labCatalog);
 window.forgeLabLogin=()=>{authOn=true};
 window.fetch=async (input,opts={})=>{
  const u=new URL(String(input),location.origin),method=String(opts.method||'GET').toUpperCase();
  await seed();
  if(u.origin===location.origin&&u.pathname==='/auth/status'&&method==='GET')return res({configured:true,authenticated:authOn,login:authOn?'LAB-FICTIF':null,missing:[],clientIdFormat:'ok'});
  if(u.origin===location.origin&&u.pathname==='/auth/logout'&&method==='POST'){authOn=false;return res({ok:true})}
  if(u.origin===location.origin&&u.pathname.startsWith('/api/')&&method==='POST'){
   if(!authOn)return res({error:'Session fictive expirée'},401);
   if(opts.headers?.['X-Forge-Action']!=='1')return res({error:'Requête fictive refusée'},403);
   let data;try{data=JSON.parse(opts.body)}catch{return res({error:'JSON invalide'},400)}
   if(u.pathname==='/api/workflow'){
    const t=safeIssue(data.number);if(!t||!['todo','doing','done'].includes(data.target))return res({error:'Ticket fictif introuvable'},404);
    if(t.updated_at!==data.updated_at)return res({error:'Conflit de simulation'},409);
    const m=String(t.body||'').match(/<!-- FORGE_META: (.+) -->/);let meta={project:'GENERAL',priority:'normale'};try{if(m)meta=JSON.parse(m[1])}catch{}
    meta.workflow=data.target;t.body='<!-- FORGE_META: '+JSON.stringify(meta)+' -->\n'+String(t.body||'').replace(/<!-- FORGE_META: (.+) -->/,'');t.state=data.target==='done'?'closed':'open';t.updated_at=time();
    return res({issue:t,changed:true});
   }
   if(u.pathname==='/api/issues'){
    const n=next++,t={number:n,title:'[SIMULATION] '+String(data.title||'Nouveau ticket'),body:String(data.body||''),state:'open',updated_at:time(),created_at:time(),html_url:'#control/ticket/'+n};issues.push(t);return res({issue:t,changed:true});
   }
   if(u.pathname==='/api/comments'){
    const t=safeIssue(data.number);if(!t)return res({error:'Ticket fictif introuvable'},404);
    const c={id:next++,body:String(data.body||''),issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/'+t.number,user:{id:1,login:'LAB-FICTIF'},created_at:time(),updated_at:time(),html_url:'#control/ticket/'+t.number};comments.push(c);return res({comment:c,changed:true});
   }
   return res({error:'Simulation : endpoint non prévu'},404);
  }
  if(method!=='GET'||u.origin!=='https://api.github.com'||!u.pathname.startsWith('/repos/Leomgl/forge-app/issues'))return res({error:'LAB : aucun accès réseau'},403);
  const rest=u.pathname.slice('/repos/Leomgl/forge-app/issues'.length),page=Number(u.searchParams.get('page')||1),per=Number(u.searchParams.get('per_page')||100),slice=a=>a.slice((page-1)*per,page*per);
  if(rest==='')return res(slice(issues));
  if(rest==='/comments')return res(slice(comments));
  const m=rest.match(/^\/(\d+)(\/comments)?$/);if(!m)return res({error:'Route fictive inconnue'},404);
  const t=safeIssue(Number(m[1]));if(!t)return res({error:'Ticket fictif introuvable'},404);
  return m[2]?res(slice(comments.filter(c=>c.issue_url.endsWith('/'+t.number)))):res(t);
 };
 // Prevent navigation to any real ticket, repository, OAuth page or external form.
 document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if((h.startsWith('#')&&h!=='#preview-disabled')||h==='/forge-qualification/')return;e.preventDefault();const n=document.getElementById('preview-notice');if(n)n.textContent='LAB : lien externe désactivé dans la simulation.'},true);
 // All draft/preference/cache operations in preview use this ephemeral store.
 const mem=new Map();
 window.forgeLabStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
})();
