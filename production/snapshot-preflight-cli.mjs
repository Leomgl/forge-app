import {readFileSync} from 'node:fs';
import {runSnapshotProfile} from './snapshot-preflight.mjs';
try{
 const [root,p,s]=process.argv.slice(2);
 if(!root||!p||!s)throw Error('usage: node snapshot-preflight-cli.mjs exact-checkout profile.json source.json');
 const read=file=>JSON.parse(readFileSync(file,'utf8'));
 const proof=runSnapshotProfile(root,read(p),read(s));
 console.log(JSON.stringify(proof,null,2));
}catch(e){console.error(e.message);process.exitCode=1}
