import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {inspectConfig} from './preview-worker.mjs';
const [version,expiresAt,sourceDir,out]=process.argv.slice(2);if(!out)throw Error('usage: node build-preview.mjs VERSION EXPIRES_AT PINNED_SOURCE_DIRECTORY OUTPUT');
const sources=JSON.parse(readFileSync(new URL('./forge-sources.json',import.meta.url)));const source=sources.find(x=>x.version===version);if(!source)throw Error('UNKNOWN_VERSION');const config=inspectConfig({...source,expiresAt});
const now=Date.now();if(Date.parse(expiresAt)<=now||Date.parse(expiresAt)-now>8*86400000)throw Error('PREVIEW_EXPIRY_REQUIRED (within 8 days)');
const assets={};for(const [p,pin] of Object.entries(config.assets)){const v=readFileSync(join(resolve(sourceDir),p));if(v.length!==pin.size||createHash('sha1').update('blob '+v.length+'\0').update(v).digest('hex')!==pin.gitBlob)throw Error('SOURCE_INTEGRITY_FAILED: '+p);assets[p]=v.toString('base64')}
const text=readFileSync(new URL('./preview-worker.mjs',import.meta.url),'utf8')+'\nconst config='+JSON.stringify(config)+';\nconst embedded='+JSON.stringify(assets)+';\nexport default makePreview(config,{readAsset:async p=>Uint8Array.from(atob(embedded[p]),c=>c.charCodeAt(0)).buffer});\n';writeFileSync(out,text,{flag:'wx'});console.log(JSON.stringify({version,commit:source.commit,sha256:createHash('sha256').update(text).digest('hex'),expiresAt,assets:Object.keys(source.assets).length,bytes:Buffer.byteLength(text)}));
