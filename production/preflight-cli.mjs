import {readFileSync} from 'node:fs';
import {runProfile} from './preflight.mjs';
try {
 const [root,file]=process.argv.slice(2);
 if(!root||!file)throw Error('usage: node preflight-cli.mjs repository profile.json');
 const proof=runProfile(root,JSON.parse(readFileSync(file,'utf8')));
 console.log(JSON.stringify(proof,null,2))
}catch(e){console.error(e.message);process.exitCode=1}
