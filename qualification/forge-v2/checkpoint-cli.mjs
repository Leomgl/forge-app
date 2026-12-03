/** Offline formatter / verifier for agent-authored comments. No GitHub token or network. */
import {readFileSync} from 'node:fs';
import {checkpointMarker,parseCheckpoint,validateCheckpoint} from './journal.mjs';
const mode=process.argv[2]||'format';
const input=readFileSync(process.argv[3]||0,'utf8');
if(mode==='parse'){
 const data=parseCheckpoint(input);
 if(!data)throw Error('NO_CHECKPOINT');
 console.log(JSON.stringify(data,null,2));
}else if(mode==='format'){
 const c=validateCheckpoint(JSON.parse(input));
 const kinds={progress:'Avancée',validation:'Validation',blocked:'Blocage',release:'Livraison',correction:'Correction'};
 console.log('## Checkpoint · '+c.id+' — '+kinds[c.kind]+'\n\n'+
 '**Fait :** '+c.summary+'\n\n**Tests et preuves :** '+c.tests+'\n\n**Décision :** '+c.decision+'\n\n**Risques / limites :** '+c.risks+
 '\n\n**Références :** '+c.reference+'\n\n**Prochaine intervention :** '+c.next+
 '\n\n'+checkpointMarker(c));
}else throw Error('UNKNOWN_MODE');
