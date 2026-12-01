// HOME migration: local device data only. Household data and credentials stay at LINK Foyer.
// A single new localStorage record is committed, with synchronous emptiness/re-read checks.
import {THEMES} from './blocks/theme.mjs';
export const LOCAL_KEY='home-concept-v0.1', PREFS_KEY='home-display-preferences-v1', MIGRATION_KEY='home-migration-restored-v1';
export const DEFAULTS=Object.freeze({style:'home',palette:'sage',appearance:'system',density:'normal'});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const fields=(x,required,allowed)=>object(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>allowed.includes(k));
const str=x=>typeof x==='string', nonempty=x=>str(x)&&x.trim().length>0;
const finite=x=>typeof x==='number'&&Number.isFinite(x), num=x=>finite(x)&&x>=0;
const actor=x=>x===0||x===1, who=x=>['0','1','both'].includes(x);
const iso=x=>str(x)&&Number.isFinite(Date.parse(x)), day=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&iso(x);
const optional=(x,k,fn)=>!Object.hasOwn(x,k)||fn(x[k]);
const nullable=fn=>x=>x===null||fn(x);
const votes=x=>Array.isArray(x)&&x.every(actor)&&new Set(x).size===x.length;
const uniq=(xs,validate)=>Array.isArray(xs)&&xs.every(x=>validate(x)&&nonempty(x.id))&&new Set(xs.map(x=>x.id)).size===xs.length;
const link=x=>{if(x==='')return true;if(!str(x)||x.length>1500)return false;try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(u.hostname)&&/[a-z]/i.test(u.hostname.split('.').at(-1))&&!/\.(localhost|local|internal|test|invalid|example)$/i.test(u.hostname);}catch{return false;}};
const metadata=['createdAt','createdBy','updatedAt','updatedBy'];
const metaOK=x=>optional(x,'createdAt',nullable(iso))&&optional(x,'updatedAt',nullable(iso))&&optional(x,'createdBy',nullable(actor))&&optional(x,'updatedBy',nullable(actor));
const ideaOK=x=>optional(x,'link',link)&&optional(x,'imageUrl',link)&&metaOK(x);
const proposal=x=>fields(x,['id','title'],['id','title','price','link','imageUrl','likedBy',...metadata])&&nonempty(x.title)&&ideaOK(x)&&optional(x,'price',nullable(num))&&optional(x,'likedBy',votes);
const project=x=>fields(x,['id','title','room','status'],['id','title','room','status','note','estimatedPrice','link','imageUrl','proposals','selectedProposal','referenceLikedBy',...metadata])&&nonempty(x.title)&&str(x.room)&&['À prévoir','En cours','Terminé'].includes(x.status)&&optional(x,'note',str)&&ideaOK(x)&&optional(x,'estimatedPrice',nullable(num))&&optional(x,'proposals',a=>uniq(a,proposal)&&a.every(p=>p.id!=='reference'))&&optional(x,'selectedProposal',v=>str(v)&&(v===''||v==='reference'||(x.proposals??[]).some(p=>p.id===v)))&&optional(x,'referenceLikedBy',votes);
export function validateHomeLocal(s){
 if(!exact(s,['schema','house','people','actor','rooms','tasks','shopping','stocks','projects','budget','log'])||s.schema!==1||!nonempty(s.house)||!Array.isArray(s.people)||s.people.length!==2||!s.people.every(nonempty)||!actor(s.actor))return false;
 const title=x=>nonempty(x.title);
 return uniq(s.rooms,x=>fields(x,['id','title'],['id','title','note'])&&title(x)&&optional(x,'note',str))&&
 uniq(s.tasks,x=>fields(x,['id','title','room','who','due','repeat','done'],['id','title','room','who','due','repeat','done','completedAt'])&&title(x)&&str(x.room)&&who(x.who)&&day(x.due)&&[0,1,7,14,30].includes(x.repeat)&&typeof x.done==='boolean'&&optional(x,'completedAt',nullable(day)))&&
 uniq(s.shopping,x=>exact(x,['id','title','qty','category','done'])&&title(x)&&num(x.qty)&&str(x.category)&&typeof x.done==='boolean')&&
 uniq(s.stocks,x=>exact(x,['id','title','qty','min'])&&title(x)&&num(x.qty)&&num(x.min))&&
 uniq(s.projects,project)&&
 uniq(s.budget,x=>exact(x,['id','title','amount','who','due'])&&title(x)&&num(x.amount)&&['0','1'].includes(x.who)&&day(x.due))&&
 uniq(s.log,x=>exact(x,['id','title','actor','at','type'])&&title(x)&&actor(x.actor)&&iso(x.at)&&str(x.type));
}
export function validateHomePreferences(p){return exact(p,Object.keys(DEFAULTS))&&['home','blocks'].includes(p.style)&&Object.hasOwn(THEMES,p.palette)&&['system','dark','light'].includes(p.appearance)&&['normal','compact','spacious'].includes(p.density);}
export function validateHomeSnapshot(s){return exact(s,['local','preferences','reconnect'])&&(s.local===null||validateHomeLocal(s.local))&&validateHomePreferences(s.preferences)&&typeof s.reconnect==='boolean';}
const parse=(raw,label)=>{try{return JSON.parse(raw);}catch{throw Error(label+' : format inconnu. Aucune donnée modifiée.');}};
export function readRestoredHomeMigration(storage=globalThis.localStorage){
 const raw=storage.getItem(MIGRATION_KEY);if(raw===null)return null;
 const s=parse(raw,'Migration HOME');if(!validateHomeSnapshot(s))throw Error('Sauvegarde HOME locale incompatible.');return s;
}
export function readHomeLocal(storage=globalThis.localStorage){
 const raw=storage.getItem(LOCAL_KEY);return raw===null?readRestoredHomeMigration(storage)?.local??null:parse(raw,'Données locales HOME');
}
export function readHomeDisplay(storage=globalThis.localStorage){
 const raw=storage.getItem(PREFS_KEY);return raw===null?readRestoredHomeMigration(storage)?.preferences??{...DEFAULTS}:parse(raw,'Réglages HOME');
}
export function hasHomeLocal(storage=globalThis.localStorage){return storage.getItem(LOCAL_KEY)!==null||readRestoredHomeMigration(storage)?.local!=null;}
export function emptyHomeTarget(storage=globalThis.localStorage){
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(typeof k!=='string'||k.startsWith('home-'))return false;}
 return true;
}
export function createHomeMigrationAdapter({storage,sourceStatus=()=>({ready:false}),targetReady=()=>false,confirmNoSession=async()=>false}={}){
 const get=()=>storage??globalThis.localStorage;
 const isEmpty=async()=>targetReady()===true&&emptyHomeTarget(get());
 return {appId:'home',schema:1,validate:validateHomeSnapshot,
  summary(s){const local=s.local;return {rooms:local?.rooms.length??0,tasks:local?.tasks.length??0,shopping:local?.shopping.length??0,stocks:local?.stocks.length??0,projects:local?.projects.length??0,proposals:local?.projects.reduce((n,p)=>n+(p.proposals?.length??0),0)??0,budget:local?.budget.length??0,log:local?.log.length??0,preferences:Object.keys(s.preferences).length,reconnect:s.reconnect};},
  async capture(){
   const status=sourceStatus();if(status.ready!==true)throw Error('Termine la synchronisation, sauvegarde ton code personnel et vérifie que ton stockage local est disponible.');
   const store=get(),prior=readRestoredHomeMigration(store);
   for(let i=0;i<store.length;i++){const k=store.key(i);if(typeof k!=='string'||k.startsWith('home-')&&![LOCAL_KEY,PREFS_KEY,MIGRATION_KEY].includes(k))throw Error('Stockage HOME inconnu : sauvegarde refusée.');}
   const snapshot={local:readHomeLocal(store),preferences:readHomeDisplay(store),reconnect:status.connected===true||prior?.reconnect===true};
   if(!validateHomeSnapshot(snapshot))throw Error('Données locales ou réglages HOME incompatibles. Sauvegarde refusée pour éviter une perte.');
   return structuredClone(snapshot);
  },
  isEmpty,
  async commitIfEmpty(snapshot){
   if(!validateHomeSnapshot(snapshot)||!await isEmpty())throw Error('Cible non vierge ou sauvegarde incompatible.');
   if(await confirmNoSession()!==true)throw Error('Session HOME non vérifiée ou déjà connectée. Aucun écrasement.');
   // No await between the final check, write, and exact readback.
   const store=get();if(!targetReady()||!emptyHomeTarget(store))throw Error('La cible a changé. Aucun écrasement.');
   const value=JSON.stringify(snapshot);
   try{
    store.setItem(MIGRATION_KEY,value);
    if(store.getItem(MIGRATION_KEY)!==value)throw Error('Relecture incompatible.');
   }catch(error){
    // Roll back only our own new value, never a pre-existing value.
    if(store.getItem(MIGRATION_KEY)===value)store.removeItem(MIGRATION_KEY);
    throw error;
   }
   return true;
  }
 };
}
