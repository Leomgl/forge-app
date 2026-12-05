import {createHash} from 'node:crypto';

// Synthetic test data only. No production API, identity or real ticket content.
export function makeFixtures(now=new Date()){
 const at=now.toISOString(), stamp=offset=>new Date(+now+offset).toISOString();
 const issue=n=>({number:n,title:`[FORGE][TEST] Fixture ${n}`,body:'<!-- FORGE_META: {"project":"FORGE","workflow":"doing","priority":"normale"} -->',state:'open',created_at:at,updated_at:at,html_url:`https://github.com/Leomgl/forge-app/issues/${n}`});
 const issues=[146,195,196,197,198,199,200,201,202].map(issue);
 const roadmap={id:'fixture-roadmap-1',at,revision:1,previous:null,roadmaps:[{id:'prod',title:'PROD — Fixture uniquement',description:'Données fictives.',priority:'En parallèle',apps:['FORGE'],references:[195],next:'Qualification isolée.',phases:[{id:'prod-5',tag:'PROD-5',title:'Production Center',tickets:[200],references:[],dependsOn:[],gates:[{id:'ui',name:'Recette',status:'pending',evidence:null}]}]}]};
 const comments=[{id:100001,body:'<!-- FORGE_ROADMAP_V1: '+JSON.stringify(roadmap)+' -->',issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/146',user:{id:242448324,login:'FIXTURE'},created_at:at,updated_at:at}];
 const claim=(id,lane,repo,created,expires)=>({id,ticket:200,owner:'fixture-qa',lane,repo,mode:'work',paths:['production/browser'],branch:'candidate/fixture-'+id,baseSha:'a'.repeat(40),createdAt:stamp(created),expiresAt:stamp(expires),purpose:'Réservation fictive '+id});
 const envelope=claims=>{const bytes=Buffer.from(JSON.stringify({schema:1,revision:42,claims}));return {type:'file',path:'production/claims.json',encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')}};
 const active=envelope([claim('active','QA','fixture/alpha',-60000,3600000),claim('expired','BUILD','fixture/beta',-3600000,-60000)]),empty=envelope([]);
 return {issues,comments,ledger:{active,empty,tampered:{...empty,sha:'0'.repeat(40)}}};
}

// Executed before app scripts; all browser fetches outside loopback are denied except mock GETs.
// This is an isolation harness, not a proof of live OAuth or live API availability.
export function installFixtureFetch(data){
 const nativeFetch=window.fetch.bind(window);window.__qualifyMode='active';window.__qualifyDenied=[];
 const respond=(value,status=200)=>Promise.resolve(new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}}));
 window.fetch=(input,init={})=>{
  const u=new URL(typeof input==='string'||input instanceof URL?String(input):input.url,location.origin),method=String(init.method||(input instanceof Request?input.method:'GET')).toUpperCase();
  if(method!=='GET'){window.__qualifyDenied.push(method+' '+u.pathname);return respond({error:'Fixture blocked mutation'},403)}
  if(u.origin===location.origin)return nativeFetch(input,init);
  if(!navigator.onLine)return Promise.reject(new TypeError('Fixture offline'));
  if(u.origin!=='https://api.github.com'||!u.pathname.startsWith('/repos/Leomgl/forge-app/')){window.__qualifyDenied.push('external '+u.origin);return respond({error:'Fixture blocked external'},403)}
  const route=u.pathname.slice('/repos/Leomgl/forge-app/'.length),page=Number(u.searchParams.get('page')||1);
  if(route==='contents/production/claims.json'){
   if(u.searchParams.get('ref')!=='production/coordination-v1')return respond({error:'Wrong ref'},404);
   return window.__qualifyMode==='unavailable'?respond({error:'Simulated rate limit'},403):respond(data.ledger[window.__qualifyMode]||data.ledger.active);
  }
  if(route==='issues')return respond(page===1?data.issues:[]);
  if(route==='issues/comments'||route==='issues/146/comments')return respond(page===1?data.comments:[]);
  const issue=route.match(/^issues\/(\d+)$/);if(issue)return respond(data.issues.find(i=>i.number===Number(issue[1]))||{},data.issues.some(i=>i.number===Number(issue[1]))?200:404);
  if(/^issues\/\d+\/comments$/.test(route))return respond([]);
  window.__qualifyDenied.push('unknown '+route);return respond({error:'Fixture route not allowed'},403);
 };
}
