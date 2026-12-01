const CACHE='home-concept-v0.3.10';
const URLS=['/','/index.html','/style.css','/app.mjs','/center-control.mjs','/home-settings.mjs','/migration-adapter.mjs','/blocks/migration.mjs','/blocks/migration-ui.mjs','/blocks/migration.css','/interior.svg','/icon.svg','/icon-glass-180.png','/icon-glass-192.png','/icon-glass-512.png','/manifest.webmanifest',"/blocks/appearance.mjs","/blocks/blocks.css","/blocks/density.mjs","/blocks/palettes.css","/blocks/pwa-update.mjs","/blocks/settings.mjs","/blocks/theme.mjs"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('home-concept-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 // Version checks deliberately use the network and never return an obsolete cached manifest.
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!URLS.includes(u.pathname))return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const cached=await c.match(u.pathname);
  if(cached)return cached;
  try{return await fetch(e.request);}catch{return new Response('Hors connexion',{status:503});}
 }));
});