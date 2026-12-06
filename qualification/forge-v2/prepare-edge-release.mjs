/** Offline release preparation only. No Cloudflare, credentials, or deployment. */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const EXPECTED='da9da2a008c0f56b99854109a07d1658dbf81802668493c84098c3fc83a1e9d9';
const root='const ROOT = "https://raw.githubusercontent.com/Leomgl/forge-app/main/";';
export function pinEdgeSource(source,commit){
 if(!/^[a-f0-9]{40}$/.test(commit)||createHash('sha256').update(source).digest('hex')!==EXPECTED||source.split(root).length!==2)throw Error('UNVERIFIED_EDGE_SOURCE_OR_COMMIT');
 return source.replace(root,root.replace('/main/','/'+commit+'/'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [commit,out]=process.argv.slice(2);
 if(!out)throw Error('Usage: node prepare-edge-release.mjs <reviewed 40-digit commit> <new output path>');
 const src=readFileSync(new URL('../../edge-worker/index.mjs',import.meta.url),'utf8');
 const pinned=pinEdgeSource(src,commit);
 writeFileSync(out,pinned,{flag:'wx'});
 console.log('Offline artifact SHA256',createHash('sha256').update(pinned).digest('hex'));
}
