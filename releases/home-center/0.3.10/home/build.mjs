import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
const originalURL=fs.existsSync(new URL('./original.mjs',import.meta.url))?new URL('./original.mjs',import.meta.url):new URL('../../0.3.9/home/worker.mjs',import.meta.url);
const old=fs.readFileSync(originalURL,'utf8'),end=old.indexOf(';\n'),routes=JSON.parse(old.slice('const routes='.length,end)),suffix=old.slice(end);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
if(sha(old)!=='d4b43ab00f0b868b1696476e09dcfbeada412b7e69570169baa8f506aa9df6bd')throw Error('Historical HOME bundle mismatch');
const delta=['/index.html','/','/app.mjs','/home-settings.mjs','/sw.js','/version.json','/migration-adapter.mjs'];
for(const p of delta){
 const f=p==='/'?'index.html':p.slice(1),body=fs.readFileSync(new URL(f,import.meta.url),'utf8');
 routes[p]=[routes[p]?.[0]??'text/javascript; charset=utf-8',body,false];
}
const lock=JSON.parse(fs.readFileSync(new URL('./blocks.lock.json',import.meta.url),'utf8')),blockDir=process.env.BLOCKS_DIR;
if(!blockDir)throw Error('Set BLOCKS_DIR to the canonical BLOCKS source checkout at '+lock.commit);
if(fs.existsSync(path.join(blockDir,'.git'))&&execFileSync('git',['-C',blockDir,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==lock.commit)throw Error('BLOCKS commit mismatch');
for(const [p,f] of Object.entries(lock.routes)){
 const body=fs.readFileSync(path.join(blockDir,f),'utf8');if(sha(body)!==lock.integrity[p])throw Error('BLOCKS integrity mismatch '+p);
 routes[p]=[p.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8',body,false];
}
// Materialize the exact versioned assets as disposable fixtures for local module tests only.
fs.mkdirSync(new URL('./blocks/',import.meta.url),{recursive:true});
for(const [p,entry] of Object.entries(routes))if(p.startsWith('/blocks/')||p==='/center-control.mjs')fs.writeFileSync(new URL('.'+p,import.meta.url),entry[1]);
const worker='const routes='+JSON.stringify(routes)+suffix;
fs.writeFileSync(new URL('./worker.mjs',import.meta.url),worker);
console.log('HOME_BUILT',Object.keys(routes).length,'routes',Buffer.byteLength(worker),'bytes',sha(worker));
