import {readFileSync} from 'node:fs';
import {apply,summarize,validateLedger} from './coordination.mjs';
function read(p){return JSON.parse(readFileSync(p,'utf8'))}
try {
 const [command,file,arg,nowArg]=process.argv.slice(2);
 if(!file)throw Error('usage: node claim-cli.mjs status|prepare ledger.json [action.json] [UTC]');
 const ledger=validateLedger(read(file));
 const now=nowArg||new Date().toISOString();
 const result=command==='status'?summarize(ledger,now):command==='prepare'&&arg?apply(ledger,read(arg),now):(()=>{throw Error('INVALID_COMMAND')})();
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
}catch(e){console.error(e.message);process.exitCode=1}
