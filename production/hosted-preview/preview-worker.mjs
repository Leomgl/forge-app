/** Read-only hosted QA envelope. No secrets, no storage, no app writes. */
const TYPES={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',mjs:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json'};
const SHA=/^[a-f0-9]{40}$/;
const ALLOW=['index.html','styles.css','app.js','icon-navigation.mjs','blocks/icons.mjs','ticket-detail.js','manifest.webmanifest','icon.svg','icon-180.png','forge-icon-180-v2.png','forge-icon-192-v2.png','forge-icon-512-v2.png','forge-control.js','forge-control.css','forge-logo.webp','sw.js'];
const CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; img-src 'self' data:; font-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'";
export function inspectConfig(config){
 if(!config||!SHA.test(config.commit)||!SHA.test(config.tree)||!/^\d+\.\d+\.\d+$/.test(config.version)||!Number.isFinite(Date.parse(config.expiresAt))||Object.keys(config.assets||{}).length!==ALLOW.length||!ALLOW.every(p=>SHA.test(config.assets[p]?.gitBlob)&&Number.isSafeInteger(config.assets[p]?.size)&&config.assets[p].size>0))throw Error('INVALID_PREVIEW_CONFIG');return config;
}
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
async function gitBlob(bytes){const prefix=new TextEncoder().encode('blob '+bytes.byteLength+'\0'),payload=new Uint8Array(prefix.length+bytes.byteLength);payload.set(prefix);payload.set(new Uint8Array(bytes),prefix.length);return hex(await crypto.subtle.digest('SHA-1',payload))}
export function makePreview(config,{readAsset=async()=>{throw Error('MISSING_ASSET')},now=()=>new Date()}={}){
 inspectConfig(config);const neutral={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':CSP,'X-Forge-Environment':'isolated-preview','X-Forge-Source':config.commit,'X-Forge-Version':config.version};
 const answer=(value,status=200,method='GET')=>new Response(method==='HEAD'?null:JSON.stringify(value),{status,headers:{...neutral,'Content-Type':'application/json; charset=utf-8'}});
 return {async fetch(req,env={}){
  const method=req.method,url=new URL(req.url),path=url.pathname;
  if(Object.keys(env).length!==0)return answer({error:'PREVIEW_BINDINGS_FORBIDDEN'},503,method);
  if(+now()>=Date.parse(config.expiresAt))return answer({error:'PREVIEW_EXPIRED'},410,method);
  if(!['GET','HEAD'].includes(method))return answer({error:'READ_ONLY_PREVIEW'},405,method);
  if(path==='/__preview/health')return answer({environment:'isolated-preview',readOnly:true,bindings:0,version:config.version,commit:config.commit,tree:config.tree,expiresAt:config.expiresAt,assets:ALLOW.length},200,method);
  if(path==='/auth/status')return answer({configured:false,authenticated:false,login:null,missing:[],clientIdFormat:'preview-only',authVersion:'preview-read-only'},200,method);
  if(path.startsWith('/auth/')||path.startsWith('/api/'))return answer({error:'READ_ONLY_PREVIEW'},403,method);
  const p=path==='/'?'index.html':path.slice(1);if(!ALLOW.includes(p))return answer({error:'NOT_FOUND'},404,method);
  try{
   const bytes=await readAsset(p),pin=config.assets[p];
   if(bytes.byteLength!==pin.size||await gitBlob(bytes)!==pin.gitBlob)return answer({error:'SOURCE_INTEGRITY_FAILED'},502,method);
   let body=bytes;const h={...neutral,'Content-Type':TYPES[p.split('.').at(-1)],'X-Forge-Git-Blob':pin.gitBlob};
   if(p==='index.html'){
    const html=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    if(!html.includes('<title>FORGE — Development Memory</title>')||!html.includes('<small>CONTROL CENTER</small>'))return answer({error:'PREVIEW_MARKER_MISSING'},502,method);
    body=html.replace('<title>FORGE — Development Memory</title>','<title>FORGE QA — Préproduction</title>').replace('<small>CONTROL CENTER</small>','<small>QA · LECTURE SEULE</small>').replace('name="apple-mobile-web-app-title" content="FORGE"','name="apple-mobile-web-app-title" content="FORGE QA"');h['X-Forge-Envelope']='preview-label';
   }else if(p==='manifest.webmanifest'){
    const m=JSON.parse(new TextDecoder().decode(bytes));m.name='FORGE QA — Préproduction';m.short_name='FORGE QA';body=JSON.stringify(m);h['X-Forge-Envelope']='preview-identity';
   }
   if(p==='sw.js')h['Service-Worker-Allowed']='/';
   return new Response(method==='HEAD'?null:body,{status:200,headers:h});
  }catch{return answer({error:'PREVIEW_SOURCE_ERROR'},502,method)}
 }};
}
