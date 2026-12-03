/** Offline formatter. Publish only verified input through authenticated GitHub tooling. */
import {readFileSync} from 'node:fs';
import {registryMarker,validateRegistry,validateRelease} from './registry.mjs';
const mode=process.argv[2],raw=JSON.parse(readFileSync(process.argv[3]||0,'utf8'));
if(mode==='roadmap'){
 const v=validateRegistry(raw);
 console.log('## Registre FORGE · Roadmaps — révision '+v.revision+'\n\nRévision additive '+v.id+'. '+(v.previous?'Précédente : '+v.previous+'.':'Initialisation du registre.')+'\n\n'+v.roadmaps.map(r=>'- '+r.title+' — '+r.phases.length+' phases, '+r.priority).join('\n')+'\n\n'+registryMarker(mode,v));
}else if(mode==='release'){
 const v=validateRelease(raw);
 console.log('## Registre FORGE · Livraison — '+v.app+' '+v.version+'\n\nEnvironnement : '+v.environment+'. Déploiement : '+v.deployment.status+'. Tests : '+v.tests.status+'. Recette : '+v.acceptance.status+'.\n\n'+v.notes+'\n\n'+registryMarker(mode,v));
}else throw Error('UNKNOWN_MODE');
