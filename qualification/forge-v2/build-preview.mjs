import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const js=['engine.mjs','fixtures.mjs','ui.mjs'].map(p=>read(p).replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
if (/<\/script/i.test(js)) throw Error('SCRIPT_TERMINATOR');
writeFileSync(new URL('preview.html',import.meta.url),read('shell.html').replace('/*__CSS__*/',()=>read('styles.css')).replace('/*__JS__*/',()=>js));
