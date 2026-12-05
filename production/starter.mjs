/** Generate an isolated PWA candidate, never create/deploy a repo or grant LINK. */
import {mkdirSync,readdirSync,statSync,existsSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const required=['src/settings.mjs','src/theme.mjs','src/density.mjs','src/appearance.mjs','src/pwa-update.mjs','src/blocks.css','src/palettes.css'];
const hex=(s,n)=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s);
export function createStarter(dest,cfg,lock){
 if(!cfg||!/^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/.test(cfg.appId)||cfg.appId.length>40||typeof cfg.name!=='string'||!cfg.name.trim()||cfg.name.length>60||/[<>\x00-\x1f]/.test(cfg.name)||!Number.isSafeInteger(cfg.ticket)||cfg.ticket<40||typeof cfg.designRef!=='string'||!cfg.designRef.trim())throw Error('INVALID_STARTER_CADRAGE');
 if(lock?.repository!=='Leomgl/blocks-app'||!hex(lock.commit,40)||!lock.files||!lock.blobs||!required.every(p=>hex(lock.files[p],64)&&hex(lock.blobs[p],40)))throw Error('INVALID_CANONICAL_BLOCKS_LOCK');
 const paths=Object.keys(lock.files),names=new Set();
 for(const path of paths){if(!/^src\/[a-zA-Z0-9_-]+\.(mjs|css)$/.test(path)||!hex(lock.files[path],64)||!hex(lock.blobs[path],40)||names.has(path.split('/').at(-1)))throw Error('INVALID_BLOCKS_PATH');names.add(path.split('/').at(-1))}
 if(existsSync(dest)&&(!statSync(dest).isDirectory()||readdirSync(dest).length))throw Error('TARGET_NOT_EMPTY');
 mkdirSync(dest,{recursive:true});
 const version='0.1.0',name=cfg.name,app=cfg.appId;
 const files={
  '.gitignore':'dist/\nnode_modules/\n.env*\n',
  'package.json':JSON.stringify({name:app,version,private:true,type:'module',scripts:{build:'node build.mjs',test:'node --test'}},null,2),
  'blocks.lock.json':JSON.stringify(lock,null,2),
  'README.md':'# '+name+' — candidat local\n\nFORGE #'+cfg.ticket+' ; DA : '+cfg.designRef+'\n\nSquelette uniquement, sans données, permissions ou déploiement. Utiliser un checkout propre BLOCKS_DIR au SHA verrouillé. Adapter la DA, l’icône, le stockage, la sauvegarde, les écrans et les tests métier avant toute livraison. Ne jamais copier les sources BLOCKS dans le repo.\n\nBUILD : BLOCKS_DIR=/chemin/blocks-app npm run build ; npm test.\n',
  'public/version.json':JSON.stringify({version,appId:app}),
  'public/manifest.webmanifest':JSON.stringify({id:'/',name,short_name:name,start_url:'/',scope:'/',display:'standalone',background_color:'#f5f5f4',theme_color:'#f5f5f4',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml'}]},null,2),
  'public/icon.svg':'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="40" fill="#222"/><circle cx="96" cy="96" r="44" stroke="#f4f4f4" stroke-width="16" fill="none"/></svg>',
  'public/index.html':'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+name+'</title><link rel="manifest" href="./manifest.webmanifest"><link rel="stylesheet" href="./blocks/blocks.css"><link rel="stylesheet" href="./blocks/palettes.css"><link rel="stylesheet" href="./app.css"></head><body><main id="main"></main><nav aria-label="Navigation"><button id="home">Accueil</button><button id="settings">Réglages</button></nav><script type="module" src="./app.mjs"></script></body></html>',
  'public/app.css':'*{box-sizing:border-box}body{font-family:system-ui;margin:0}main{padding:1rem;padding-bottom:calc(6rem + env(safe-area-inset-bottom))}nav{background:Canvas;color:CanvasText;position:fixed;inset:auto 0 0;display:flex;justify-content:space-around;gap:.5rem;padding:.5rem .5rem calc(.5rem + env(safe-area-inset-bottom));border-top:1px solid GrayText}nav button{font:inherit;min-height:44px;min-width:44px;flex:1}',
  'public/app.mjs':"import {mountSettings} from './blocks/settings.mjs';\nimport {applyTheme,mountThemePicker,normalizeTheme} from './blocks/theme.mjs';\nimport {applyDensity,normalizeDensity} from './blocks/density.mjs';\nimport {applyPWAUpdate} from './blocks/pwa-update.mjs';\nconst VERSION="+JSON.stringify(version)+", APP="+JSON.stringify(app)+", NAME="+JSON.stringify(name)+";\n"+readFileSync(join(here,'templates/starter-app.txt'),'utf8'),
  'public/sw.js':"const CACHE="+JSON.stringify(app+'-shell-'+version)+", ASSETS=__PRECACHE__;\n"+readFileSync(join(here,'templates/starter-sw.txt'),'utf8'),
  'build.mjs':readFileSync(join(here,'templates/starter-build.txt'),'utf8'),
  'tests/starter.test.mjs':readFileSync(join(here,'templates/starter-test.txt'),'utf8'),
  'production.profile.json':JSON.stringify({schema:1,commands:[{name:'Build',argv:['npm','run','build']},{name:'Tests',argv:['npm','test']}],locks:['blocks.lock.json'],pwa:{assetRoot:'dist',manifest:'dist/manifest.webmanifest',version:'dist/version.json',serviceWorker:'dist/sw.js'},artifacts:['dist/sw.js']},null,2)
 };
 for(const [rel,content] of Object.entries(files)){const p=resolve(dest,rel);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,content+'\n',{flag:'wx'})}
 return Object.keys(files);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
 const [dest,config,lock]=process.argv.slice(2);if(!dest||!config||!lock)throw Error('usage: node starter.mjs empty-dir config.json blocks.lock.json');
 const files=createStarter(dest,JSON.parse(readFileSync(config)),JSON.parse(readFileSync(lock)));console.log(files.length+' candidate files generated. No deployment.');
 }catch(e){console.error(e.message);process.exitCode=1}
}
