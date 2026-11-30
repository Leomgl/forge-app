const HOME="https://home-concept.q9pfwtztsc.workers.dev",CENTER="https://center-app.q9pfwtztsc.workers.dev",DAY=86400000;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,"0")).join("");
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");
const validToken=s=>typeof s==="string"&&/^[a-f0-9]{48}$/.test(s);
const response=(body,status=200,cors=false)=>new Response(body===null?null:JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff",...(cors?{"Access-Control-Allow-Origin":CENTER,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Vary":"Origin"}:{})}});
const error=(message,status,cors=false)=>response({error:message},status,cors);
const one=(db,q,...args)=>db.prepare(q).bind(...args).first();
const run=(db,q,...args)=>db.prepare(q).bind(...args).run();
const validDay=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const utcDay=s=>Date.parse(s+"T00:00:00Z");
export function projectHome(data,day){
 if(!validDay(day)||!Array.isArray(data?.tasks)||!Array.isArray(data?.projects))throw Error("INVALID_HOME_DATA");
 let total=0,today=0,overdue=0,active=0,planned=0;
 for(const task of data.tasks){
  let due=task.due;
  if(task.done){
   if(!Number.isInteger(task.repeat)||task.repeat<=0||!validDay(task.completedAt)||task.completedAt>=day||!validDay(due))continue;
   // Same effective recurrence as HOME; never mutate source data.
   const days=Math.max(1,Math.ceil((utcDay(day)-utcDay(due))/(task.repeat*DAY)));
   due=new Date(utcDay(due)+days*task.repeat*DAY).toISOString().slice(0,10);
  }
  total++;
  if(validDay(due)){if(due<day)overdue++;else if(due===day)today++;}
 }
 for(const p of data.projects){if(p.status==="En cours")active++;else if(p.status==="À prévoir")planned++;}
 return {schema:"link.household.center.v1",day,tasks:{total,today,overdue},projects:{active,planned}};
}
// Same-origin HOME actions, authenticated by the existing HttpOnly member session.
export async function centerAccountAction(action,db,member,body){
 if(!body||typeof body!=="object"||Object.keys(body).length)return error("Requête invalide.",400);
 const now=Date.now();
 if(action==="centerstatus"){
  const row=await one(db,`SELECT a.pairing_expires,a.reader_expires FROM household_center_access a JOIN sessions s ON s.hash=a.session_hash AND s.member_id=a.member_id WHERE a.member_id=? AND s.expires>?`,member.id,now);
  return response({state:row?.reader_expires>now?"paired":row?.pairing_expires>now?"pending":"none"});
 }
 if(action==="centerrevoke"){
  await run(db,"DELETE FROM household_center_access WHERE member_id=?",member.id);
  return response({state:"none"});
 }
 if(action==="centerpair"){
  const code=random(),expires=Math.min(member.expires,now+600000);
  const result=await run(db,`INSERT INTO household_center_access(member_id,session_hash,pairing_hash,pairing_expires,reader_hash,reader_expires)
   SELECT member_id,hash,?,?,NULL,NULL FROM sessions WHERE hash=? AND member_id=? AND expires>?
   ON CONFLICT(member_id) DO UPDATE SET session_hash=excluded.session_hash,pairing_hash=excluded.pairing_hash,pairing_expires=excluded.pairing_expires,reader_hash=NULL,reader_expires=NULL`,await hash(code),expires,member.hash,member.id,now);
  if(result?.meta?.changes!==1)return error("Connexion requise.",401);
  return response({state:"pending",code,expires});
 }
 return error("Route inconnue.",404);
}
async function smallBody(request){
 if(!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")||Number(request.headers.get("Content-Length")||0)>256)return null;
 const reader=request.body?.getReader();if(!reader)return null;
 let size=0;const chunks=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>256){await reader.cancel();return null;}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{return null;}
}
// Separate cross-origin route. No HOME cookie accepted, no ordinary HOME API privileges.
export async function centerExternal(request,env){
 const u=new URL(request.url),action=u.pathname.split("/").pop();
 if(u.origin!==HOME||request.headers.get("Origin")!==CENTER||!["centerclaim","centerread","centerforget"].includes(action))return error("Accès refusé.",403);
 if(request.method==="OPTIONS")return response(null,204,true);
 if(!env.HOUSEHOLD_DB)return error("Service indisponible.",503,true);
 const db=env.HOUSEHOLD_DB,now=Date.now();
 try{
  if(action==="centerclaim"&&request.method==="POST"){
   const body=await smallBody(request);
   if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||!validToken(body.code))return error("Code invalide.",400,true);
   const reader=random();
   const row=await one(db,`UPDATE household_center_access SET pairing_hash=NULL,pairing_expires=NULL,reader_hash=?,
    reader_expires=(SELECT expires FROM sessions s WHERE s.hash=household_center_access.session_hash AND s.member_id=household_center_access.member_id)
    WHERE pairing_hash=? AND pairing_expires>? AND EXISTS(SELECT 1 FROM sessions s WHERE s.hash=household_center_access.session_hash AND s.member_id=household_center_access.member_id AND s.expires>?)
    RETURNING reader_expires`,await hash(reader),await hash(body.code),now,now);
   if(!row)return error("Code utilisé, expiré ou invalide.",401,true);
   return response({schema:"link.household.center.credential.v1",credential:reader,expiresAt:new Date(row.reader_expires).toISOString()},200,true);
  }
  const auth=request.headers.get("Authorization"),credential=auth?.startsWith("Bearer ")?auth.slice(7):"";
  if(!validToken(credential))return error("Accès non autorisé.",401,true);
  const fingerprint=await hash(credential);
  if(action==="centerforget"&&request.method==="POST"){
   await run(db,"DELETE FROM household_center_access WHERE reader_hash=?",fingerprint);
   return response({revoked:true},200,true);
  }
  if(action==="centerread"&&request.method==="GET"){
   const day=u.searchParams.get("day");if(!validDay(day)||Math.abs(utcDay(day)-now)>2*DAY)return error("Jour invalide.",400,true);
   // One authoritative D1 read; no mirrored snapshots, IDs or member names.
   const row=await one(db,`SELECT h.data FROM household_center_access a
    JOIN sessions s ON s.hash=a.session_hash AND s.member_id=a.member_id AND s.expires>?
    JOIN members m ON m.id=a.member_id JOIN household h ON h.id=m.household_id
    WHERE a.reader_hash=? AND a.reader_expires>?`,now,fingerprint,now);
   if(!row)return error("Accès non autorisé.",401,true);
   return response(projectHome(JSON.parse(row.data),day),200,true);
  }
  return error("Méthode non autorisée.",405,true);
 }catch{return error("Service temporairement indisponible.",503,true);}
}
