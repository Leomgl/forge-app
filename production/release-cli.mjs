import {readFileSync} from 'node:fs';
import {releaseReadiness} from './release.mjs';
try{
 const path=process.argv[2];if(!path)throw Error('usage: node release-cli.mjs plan.json');
 const result=releaseReadiness(JSON.parse(readFileSync(path,'utf8')));
 console.log(JSON.stringify(result,null,2));if(!result.ready)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1}
