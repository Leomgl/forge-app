import {createServer} from 'node:https';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
// Strict allowlist matching the PWA precache; no arbitrary repository file serving.
export const assets=new Map([['/index.html','text/html; charset=utf-8'],['/styles.css','text/css; charset=utf-8'],['/app.js','application/javascript; charset=utf-8'],['/icon-navigation.mjs','application/javascript; charset=utf-8'],['/blocks/icons.mjs','application/javascript; charset=utf-8'],['/ticket-detail.js','application/javascript; charset=utf-8'],['/manifest.webmanifest','application/manifest+json'],['/icon.svg','image/svg+xml'],['/icon-180.png','image/png'],['/forge-icon-180-v2.png','image/png'],['/forge-icon-192-v2.png','image/png'],['/forge-icon-512-v2.png','image/png'],['/forge-control.js','application/javascript; charset=utf-8'],['/forge-control.css','text/css; charset=utf-8'],['/forge-logo.webp','image/webp'],['/sw.js','application/javascript; charset=utf-8']]);
export async function makeLoopback({root,key,cert}){
 let current=root;const mutations=[];
 const server=createServer({key,cert},async(req,res)=>{
  const url=new URL(req.url,'https://localhost');const path=url.pathname==='/'?'/index.html':url.pathname;
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){mutations.push(req.method+' '+path);res.writeHead(405);res.end();return}
  if(path==='/auth/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({configured:true,authenticated:false,login:null,missing:[],clientIdFormat:'ok'}));return}
  if(!assets.has(path)){res.writeHead(404);res.end();return}
  try{const bytes=await readFile(join(current,path.slice(1)));res.setHeader('Content-Type',assets.get(path));if(path==='/sw.js')res.setHeader('Service-Worker-Allowed','/');res.end(bytes)}catch{res.writeHead(404);res.end()}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return {origin:'https://127.0.0.1:'+server.address().port,select(root){current=root},mutations,close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)})};
}
