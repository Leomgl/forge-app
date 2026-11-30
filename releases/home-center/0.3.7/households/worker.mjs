import {centerAccountAction,centerExternal} from "./center-access.mjs";
// LINK household service v1. Dedicated database; no access to owner LINK credentials/apps.
const ORIGIN='https://home-concept.q9pfwtztsc.workers.dev';
const COOKIE='__Host-homeSession', DAY=86400000, MAX=100000;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const code=s=>typeof s==='string'&&/^[a-f0-9]{48}$/.test(s.trim().toLowerCase())?s.trim().toLowerCase():null;
const str=(v,max,empty=false)=>typeof v==='string'&&v.length<=max&&(empty||v.trim().length>0);
const validName=(v,max)=>str(v,max)&&v.trim()===v;
const cookie=(t,max=90*86400)=>COOKIE+'='+t+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+max;
const res=(body,status=200,session)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(session!==undefined?{'Set-Cookie':session}:{})}});
const fail=(message,status=400)=>res({error:message},status);
const empty=house=>({house,rooms:[],tasks:[],shopping:[],stocks:[],projects:[],budget:[]});
const one=(db,sql,...params)=>db.prepare(sql).bind(...params).first();
const all=async(db,sql,...params)=>(await db.prepare(sql).bind(...params).all()).results;
const run=(db,sql,...params)=>db.prepare(sql).bind(...params).run();
const stmt=(db,sql,...params)=>db.prepare(sql).bind(...params);
const success=r=>r?.meta?.changes===1;
const keys=['rooms','tasks','shopping','stocks','projects','budget'];
const isObj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const fields=(o,allowed)=>isObj(o)&&Object.keys(o).every(k=>allowed.includes(k));
const ID=v=>typeof v==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(v);
const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const integer=(v,min,max)=>num(v,min,max)&&Number.isInteger(v);
const dates=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v+'T12:00:00Z'));
const who=v=>['0','1','both'].includes(v);
// URLs are HTTPS, public DNS names, no credentials or alternate ports.
function safeWebURL(value,base){
 if(typeof value!=='string'||!value.trim()||value.length>1500)return null;
 try{const u=base?new URL(value,base):new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(u.hostname)||!/[a-z]/i.test(u.hostname.split('.').at(-1))||/\.(localhost|local|internal|test|invalid|example)$/i.test(u.hostname)||u.href.length>1500)return null;
  return u;
 }catch{return null;}
}
const optionalURL=v=>v===undefined||v===''||!!safeWebURL(v);
const projectKeys=['id','title','room','note','status','link','imageUrl','estimatedPrice','proposals','referenceLikedBy','selectedProposal'];
const provenance=['createdAt','createdBy','updatedAt','updatedBy'];
const proposalKeys=['id','title','link','imageUrl','price','likedBy'];
const priceValid=v=>v==null||(num(v,0,99999)&&Math.abs(v*100-Math.round(v*100))<1e-6);
const votesValid=v=>v===undefined||(Array.isArray(v)&&v.length<=2&&new Set(v).size===v.length&&v.every(x=>x===0||x===1));
const hasReference=x=>!!(x.link||x.imageUrl||x.estimatedPrice!=null);
function validProposals(item){
 if(!priceValid(item.estimatedPrice)||!votesValid(item.referenceLikedBy))return false;
 const proposals=item.proposals;
 if(proposals!==undefined&&(!Array.isArray(proposals)||proposals.length>20))return false;
 const ids=new Set();
 for(const p of proposals||[]){
  if(!fields(p,[...proposalKeys,...provenance])||!ID(p.id)||p.id==='reference'||ids.has(p.id)||!validName(p.title,80)||!optionalURL(p.link)||!optionalURL(p.imageUrl)||!priceValid(p.price)||!votesValid(p.likedBy))return false;
  ids.add(p.id);
 }
 return item.selectedProposal===undefined||item.selectedProposal===''||item.selectedProposal==='reference'||ID(item.selectedProposal);
}
function stampVotes(incoming,old,actor){
 const votes=new Set(old||[]);
 if(incoming!==undefined){if(incoming.includes(actor))votes.add(actor);else votes.delete(actor);}
 return [...votes].sort();
}
function stampProposals(incoming,previous,actor,now){
 const existing=new Map((previous||[]).map(p=>[p.id,p]));
 return incoming.map(item=>{
  const old=existing.get(item.id),next=Object.fromEntries(proposalKeys.filter(k=>Object.hasOwn(item,k)).map(k=>[k,item[k]]));
  next.likedBy=stampVotes(item.likedBy,old?.likedBy,actor);
  if(!old)return {...next,createdAt:now,createdBy:actor,updatedAt:now,updatedBy:actor};
  for(const k of provenance)if(old[k]!==undefined)next[k]=old[k];
  if(proposalKeys.some(k=>JSON.stringify(next[k]??null)!==JSON.stringify(old[k]??null))){next.updatedAt=now;next.updatedBy=actor;}
  return next;
 });
}
function stampProjects(incoming,previous,actor,now){
 const existing=new Map(previous.map(p=>[p.id,p]));
 return incoming.map(item=>{
  const old=existing.get(item.id),next=Object.fromEntries(projectKeys.filter(k=>Object.hasOwn(item,k)).map(k=>[k,item[k]]));
  // Older clients that omit new optional data must not erase it.
  for(const k of ['link','imageUrl','estimatedPrice','proposals','referenceLikedBy','selectedProposal'])if(!Object.hasOwn(next,k)&&old?.[k]!==undefined)next[k]=old[k];
  if(item.proposals!==undefined)next.proposals=stampProposals(item.proposals,old?.proposals,actor,now);
  if(item.referenceLikedBy!==undefined)next.referenceLikedBy=stampVotes(item.referenceLikedBy,old?.referenceLikedBy,actor);
  if(!hasReference(next)){if(next.selectedProposal==='reference')next.selectedProposal='';if(next.referenceLikedBy!==undefined)next.referenceLikedBy=[];}
  if(next.selectedProposal&&next.selectedProposal!=='reference'&&!next.proposals?.some(p=>p.id===next.selectedProposal))next.selectedProposal='';
  if(!old)return {...next,createdAt:now,createdBy:actor,updatedAt:now,updatedBy:actor};
  for(const k of provenance)if(old[k]!==undefined)next[k]=old[k];
  if(projectKeys.some(k=>JSON.stringify(next[k]??null)!==JSON.stringify(old[k]??null))){next.updatedAt=now;next.updatedBy=actor;}
  return next;
 });
}
// Preview is an explicit authenticated action; never a general outbound proxy.
// Links outside these public retailers still work, with optional manual image.
const PREVIEW_SITES=['ikea.com','leroymerlin.fr','castorama.fr','maisonsdumonde.com','but.fr','conforama.fr','laredoute.fr','alinea.com','habitat.fr','boulanger.com','darty.com','fnac.com','manomano.fr','decathlon.fr','etsy.com','cdiscount.com','action.com','amazon.fr','amazon.com','bricodepot.fr','bricorama.fr','mr-bricolage.fr','carrefour.fr','auchan.fr','zara.com','hm.com'];
const allowedPreview=u=>!!u&&PREVIEW_SITES.some(d=>u.hostname===d||u.hostname.endsWith('.'+d));
function decodeMeta(value){return value.replace(/&(?:amp|quot|apos|lt|gt|#x[0-9a-f]+|#\d+);/gi,m=>{const v=m.slice(1,-1).toLowerCase(),named={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'};if(v in named)return named[v];const n=v.startsWith('#x')?parseInt(v.slice(2),16):Number(v.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff?String.fromCodePoint(n):'';});}
export function extractPreviewImage(html,base){
 const found={};
 for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
  const attrs={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g))attrs[m[1].toLowerCase()]=decodeMeta(m[2]??m[3]??m[4]??'');
  const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();
  if(['og:image:secure_url','og:image','og:image:url','twitter:image','twitter:image:src','image'].includes(key)&&!found[key]){
   const u=safeWebURL(attrs.content||'',base);if(u)found[key]=u.href;
  }
 }
 return found['og:image:secure_url']||found['og:image']||found['og:image:url']||found['twitter:image']||found['twitter:image:src']||found.image||'';
}
export async function projectPreview(value,fetchFn=fetch){
 let url=safeWebURL(value);if(!url)return {imageUrl:'',reason:'invalid'};
 if(!allowedPreview(url))return {imageUrl:'',reason:'unsupported'};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
 try{
  for(let i=0;i<3;i++){
   const r=await fetchFn(url.href,{method:'GET',redirect:'manual',signal:controller.signal,headers:{Accept:'text/html,application/xhtml+xml'}});
   if([301,302,303,307,308].includes(r.status)){await r.body?.cancel();url=safeWebURL(r.headers.get('Location')||'',url.href);if(!allowedPreview(url))return {imageUrl:'',reason:'unsupported'};continue;}
   if(!r.ok||!/text\/html|application\/xhtml\+xml/i.test(r.headers.get('Content-Type')||'')){await r.body?.cancel();return {imageUrl:'',reason:'unavailable'};}
   const reader=r.body?.getReader();if(!reader)return {imageUrl:'',reason:'unavailable'};
   const decoder=new TextDecoder();let html='',size=0;const limit=262144;
   try{while(size<limit){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;html+=decoder.decode(value.subarray(0,Math.max(0,limit-(size-value.byteLength))),{stream:true});if(/<\/head\s*>/i.test(html))break;}}finally{await reader.cancel().catch(()=>{});}
   const imageUrl=extractPreviewImage(html,url.href);return {imageUrl,reason:imageUrl?'ok':'no-image'};
  }
  return {imageUrl:'',reason:'unavailable'};
 }catch{return {imageUrl:'',reason:'unavailable'};}finally{clearTimeout(timer);}
}
const options={rooms:['note'],tasks:['room','who','due','repeat','done','completedAt'],shopping:['qty','category','done'],stocks:['qty','min'],projects:['room','note','status','link','imageUrl','estimatedPrice','proposals','referenceLikedBy','selectedProposal',...provenance],budget:['amount','who','due']};
function validData(d){
 if(!fields(d,['house',...keys])||!validName(d.house,50))return false;
 for(const k of keys){
  if(!Array.isArray(d[k])||d[k].length>200)return false;
  const seen=new Set();
  for(const x of d[k]){
   if(!fields(x,['id','title',...options[k]])||!ID(x.id)||seen.has(x.id)||!validName(x.title,80))return false;
   seen.add(x.id);
   if(k==='rooms'&&!str(x.note,300,true))return false;
   if(k==='tasks'&&(!str(x.room,80,true)||!who(x.who)||!dates(x.due)||![0,1,7,14,30].includes(x.repeat)||typeof x.done!=='boolean'||(x.completedAt!=null&&!dates(x.completedAt))))return false;
   if(k==='shopping'&&(!integer(x.qty,1,999)||!['Alimentation','Maison','Hygiène','Autre'].includes(x.category)||typeof x.done!=='boolean'))return false;
   if(k==='stocks'&&(!integer(x.qty,0,999)||!integer(x.min,0,999)))return false;
   if(k==='projects'&&(!str(x.room,80,true)||!str(x.note,300,true)||!['À prévoir','En cours','Terminé'].includes(x.status)||!optionalURL(x.link)||!optionalURL(x.imageUrl)||!validProposals(x)))return false;
   if(k==='budget'&&(!num(x.amount,.01,99999)||!['0','1'].includes(x.who)||!dates(x.due)))return false;
  }
 }
 const ids=new Set(d.rooms.map(x=>x.id));return [...d.tasks,...d.projects].every(x=>!x.room||ids.has(x.room));
}
async function auth(request,db){
 const raw=request.headers.get('Cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
 if(!code(raw))return null;
 return one(db,'SELECT m.id,m.household_id,m.slot,m.name,s.hash,s.expires FROM sessions s JOIN members m ON m.id=s.member_id WHERE s.hash=? AND s.expires>?',await hash(raw),Date.now());
}
async function snapshot(db,m){
 const h=await one(db,'SELECT id,data,revision,journal FROM household WHERE id=?',m.household_id);
 const members=await all(db,'SELECT id,slot,name FROM members WHERE household_id=? ORDER BY slot',m.household_id);
 return {householdId:h.id,revision:h.revision,data:JSON.parse(h.data),log:JSON.parse(h.journal),members,actor:m.slot};
}
async function enroll(db,action,b,env){
 const c=code(b.code),name=typeof b.name==='string'?b.name.trim():null,house=typeof b.house==='string'?b.house.trim():null;
 if(!c||!validName(name,25)||(action==='create'&&!validName(house,50)))return fail('Code ou prénom invalide.');
 const now=Date.now(),h=await hash(c),member=crypto.randomUUID(),household=crypto.randomUUID(),recovery=token(),session=token(),rh=await hash(recovery),sh=await hash(session);
 let result;
 if(action==='create'){
  result=await db.batch([
   stmt(db,'INSERT OR IGNORE INTO household(id,singleton,data) SELECT ?,1,? FROM bootstrap WHERE id=1 AND code_hash=? AND used_at IS NULL AND expires>?',household,JSON.stringify(empty(house)),h,now),
   stmt(db,'INSERT INTO members(id,household_id,slot,name,recovery_hash) SELECT ?,id,0,?,? FROM household WHERE id=?',member,name,rh,household),
   stmt(db,'UPDATE bootstrap SET used_at=? WHERE id=1 AND code_hash=? AND EXISTS(SELECT 1 FROM members WHERE id=?)',now,h,member),
   stmt(db,'INSERT INTO sessions(hash,member_id,expires) SELECT ?,id,? FROM members WHERE id=?',sh,now+90*DAY,member)
  ]);
 }else{
  result=await db.batch([
   stmt(db,'INSERT OR IGNORE INTO members(id,household_id,slot,name,recovery_hash) SELECT ?,household_id,1,?,? FROM invitations WHERE hash=? AND used_at IS NULL AND expires>?',member,name,rh,h,now),
   stmt(db,'UPDATE invitations SET used_at=? WHERE hash=? AND EXISTS(SELECT 1 FROM members WHERE id=?)',now,h,member),
   stmt(db,'INSERT INTO sessions(hash,member_id,expires) SELECT ?,id,? FROM members WHERE id=?',sh,now+90*DAY,member)
  ]);
 }
 if(!success(result[0]))return fail('Code invalide, utilisé ou expiré.',403);
 const m=await one(db,'SELECT * FROM members WHERE id=?',member);
 if(action==='join')await signal(env,m.household_id);
 return res({...await snapshot(db,m),recovery},200,cookie(session));
}
async function recover(db,b,env){
 const c=code(b.code);if(!c)return fail('Code de récupération invalide.');
 const m=await one(db,'SELECT * FROM members WHERE recovery_hash=?',await hash(c));
 if(!m)return fail('Code de récupération invalide.',403);
 const recovery=token(),session=token(),rh=await hash(recovery),sh=await hash(session),old=await hash(c);
 const result=await db.batch([
  stmt(db,'UPDATE members SET recovery_hash=? WHERE id=? AND recovery_hash=?',rh,m.id,old),
  stmt(db,'DELETE FROM sessions WHERE member_id=? AND EXISTS(SELECT 1 FROM members WHERE id=? AND recovery_hash=?)',m.id,m.id,rh),
  stmt(db,'INSERT INTO sessions(hash,member_id,expires) SELECT ?,id,? FROM members WHERE id=? AND recovery_hash=?',sh,Date.now()+90*DAY,m.id,rh)
 ]);
 if(!success(result[0]))return fail('Code déjà utilisé.',403);
 await signal(env,m.household_id,'revoke',m.id);
 return res({...await snapshot(db,m),recovery},200,cookie(session));
}

// Live invalidation is deliberately data-free: D1 remains the authoritative
// source and each client re-authenticates through status to read a snapshot.
const liveStub=(env,household)=>env.HOUSEHOLD_LIVE?.getByName(household);
async function signal(env,household,kind='change',member=null,session=null){
 try{const stub=liveStub(env,household);if(stub)await stub.fetch('https://household-live.internal/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,member,session})});}catch{/* committed data must not be reported as failed */}
}
export class HouseholdLive {
 constructor(ctx){this.ctx=ctx;}
 async fetch(request){
  const path=new URL(request.url).pathname;
  if(path==='/connect'&&request.method==='GET'&&request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   const member=request.headers.get('X-Live-Member'),session=request.headers.get('X-Live-Session'),expires=Number(request.headers.get('X-Live-Expires'));
   if(!member||!session||!Number.isFinite(expires)||expires<=Date.now())return new Response('Unauthorized',{status:401});
   const pair=new WebSocketPair(),[client,server]=Object.values(pair);
   const existing=this.ctx.getWebSockets();
   if(existing.length>=12)return new Response('Too many connections',{status:429});
   this.ctx.acceptWebSocket(server);server.serializeAttachment({member,session,expires});
   server.send('ready');
   return new Response(null,{status:101,webSocket:client});
  }
  if(path==='/signal'&&request.method==='POST'){
   const {kind,member,session}=await request.json();
   if(!['change','revoke'].includes(kind))return new Response('Bad request',{status:400});
   for(const ws of this.ctx.getWebSockets()){
    try{const a=ws.deserializeAttachment();
     if(!a||a.expires<=Date.now()||(kind==='revoke'&&(session?a.session===session:a.member===member))){ws.close(1008,'Session ended');continue;}
     if(kind==='change')ws.send('change');
    }catch{/* socket disconnected */}
   }
   return new Response(null,{status:204});
  }
  return new Response('Not found',{status:404});
 }
 webSocketMessage(ws){try{ws.close(1008,'Read-only channel');}catch{}}
 webSocketClose(){}
 webSocketError(ws){try{ws.close(1011,'Connection error');}catch{}}
}
async function connectLive(request,env){
 if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail('WebSocket requis.',426);
 const m=await auth(request,env.HOUSEHOLD_DB);if(!m)return fail('Connexion requise.',401);
 const stub=liveStub(env,m.household_id);if(!stub)return fail('Service indisponible.',503);
 const headers=new Headers(request.headers);headers.delete('Cookie');headers.set('X-Live-Member',m.id);headers.set('X-Live-Session',m.hash);headers.set('X-Live-Expires',String(m.expires));
 return stub.fetch(new Request('https://household-live.internal/connect',{method:'GET',headers}));
}

export default {async fetch(request,env){
 try{
  const u=new URL(request.url), action=u.pathname.split('/').pop();
  if(['centerclaim','centerread','centerforget'].includes(action)&&u.pathname==='/api/household/'+action)return centerExternal(request,env);
  if(u.origin!==ORIGIN||!/^\/api\/household\/[a-z]+$/.test(u.pathname)||request.headers.get('Origin')!==ORIGIN)return fail('Accès refusé.',403);
  if(action==='live')return await connectLive(request,env);
  if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json'))return fail('Accès refusé.',403);
  if(Number(request.headers.get('Content-Length')||0)>MAX)return fail('Données trop volumineuses.',413);
  const reader=request.body?.getReader();if(!reader)return fail('Requête invalide.');
  let size=0;const chunks=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX){await reader.cancel();return fail('Données trop volumineuses.',413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length;}
  let b;try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return fail('Requête invalide.');}if(!isObj(b))return fail('Requête invalide.');
  const db=env.HOUSEHOLD_DB,m=await auth(request,db);
  if(['create','join','recover'].includes(action)){
   if(m)return fail('Déconnecte-toi avant de changer de compte.',409);
   return action==='recover'?await recover(db,b,env):await enroll(db,action,b,env);
  }
  if(!m)return fail('Connexion requise.',401);
  if(['centerstatus','centerpair','centerrevoke'].includes(action))return centerAccountAction(action,db,m,b);
  if(action==='status')return res(await snapshot(db,m));
  if(action==='preview')return res(await projectPreview(b.link));
  if(action==='logout'){await run(db,'DELETE FROM sessions WHERE hash=?',m.hash);await signal(env,m.household_id,'revoke',m.id,m.hash);return res({ok:true},200,cookie('',0));}
  if(action==='invite'){
   if(m.slot!==0)return fail('Seul le membre créateur peut inviter.',403);
   if(await one(db,'SELECT id FROM members WHERE household_id=? AND slot=1',m.household_id))return fail('Le foyer compte déjà deux membres.',409);
   const invitation=token(),now=Date.now(),expires=now+DAY;
   await db.batch([stmt(db,'DELETE FROM invitations WHERE household_id=?',m.household_id),stmt(db,'INSERT INTO invitations(hash,household_id,expires) VALUES(?,?,?)',await hash(invitation),m.household_id,expires)]);
   return res({invitation,expires});
  }
  if(action==='rotate'){const recovery=token();await run(db,'UPDATE members SET recovery_hash=? WHERE id=?',await hash(recovery),m.id);return res({recovery});}
  if(action==='profile'){
   const name=typeof b.name==='string'?b.name.trim():null;if(!validName(name,25))return fail('Prénom invalide.');
   await run(db,'UPDATE members SET name=? WHERE id=?',name,m.id);await signal(env,m.household_id);return res(await snapshot(db,m));
  }
  if(action==='mutate'){
   if(!validData(b.data)||!integer(b.baseRevision,0,Number.MAX_SAFE_INTEGER)||!ID(b.mutationId)||!str(b.title,110)||!['home','room','task','shop','stock','project','budget','settings'].includes(b.type))return fail('Données du foyer invalides.');
   const previous=await one(db,'SELECT member_id FROM receipts WHERE household_id=? AND mutation_id=?',m.household_id,b.mutationId);
   if(previous){if(previous.member_id!==m.id)return fail('Identifiant déjà utilisé.',409);await signal(env,m.household_id);return res(await snapshot(db,m));}
   const h=await one(db,'SELECT revision,journal,data FROM household WHERE id=?',m.household_id);
   if(h.revision!==b.baseRevision)return res({error:'Le foyer a changé sur un autre appareil.',snapshot:await snapshot(db,m)},409);
   const now=new Date().toISOString(),oldData=JSON.parse(h.data);
   b.data.projects=stampProjects(b.data.projects,oldData.projects,m.slot,now);
   const journal=[{id:b.mutationId,title:b.title,actor:m.slot,at:now,type:b.type},...JSON.parse(h.journal)].slice(0,100);
   const result=await db.batch([
    stmt(db,'UPDATE household SET data=?,revision=revision+1,journal=?,last_mutation=? WHERE id=? AND revision=?',JSON.stringify(b.data),JSON.stringify(journal),b.mutationId,m.household_id,b.baseRevision),
    stmt(db,'INSERT OR IGNORE INTO receipts(household_id,mutation_id,member_id,revision) SELECT id,?,?,revision FROM household WHERE id=? AND last_mutation=? AND revision=?',b.mutationId,m.id,m.household_id,b.mutationId,b.baseRevision+1),
    stmt(db,'DELETE FROM receipts WHERE household_id=? AND revision < ?',m.household_id,Math.max(0,b.baseRevision-200))
   ]);
   if(!success(result[0])){const receipt=await one(db,'SELECT member_id FROM receipts WHERE household_id=? AND mutation_id=?',m.household_id,b.mutationId);if(receipt?.member_id===m.id)return res(await snapshot(db,m));return res({error:'Le foyer a changé sur un autre appareil.',snapshot:await snapshot(db,m)},409);}
   await signal(env,m.household_id);
   return res(await snapshot(db,m));
  }
  return fail('Route inconnue.',404);
 }catch{return fail('Service temporairement indisponible.',503);}
}};
