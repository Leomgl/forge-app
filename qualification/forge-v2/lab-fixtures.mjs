/** LAB only: all content invented, no transport and no storage. IDs 135/141/145/146
 * are internal test route keys to exercise the exact production-shaped registry contract. */
const labCatalog=[
 {id:'lab-alpha',title:'Projet Alpha · fictif',description:'Démonstration locale, aucune app réelle.',priority:'Prioritaire',apps:['ALPHA'],references:[141],next:'Recetter la phase fictive.',phases:[
 {id:'init',tag:'1',title:'Fondations fictives',tickets:[145],references:[],dependsOn:[],gates:[{id:'proof',name:'Preuve de simulation',status:'passed',evidence:'Fixture : validation inventée'}]},
 {id:'work',tag:'2',title:'Implantation fictive',tickets:[141],references:[135],dependsOn:['init'],gates:[{id:'test',name:'Recette fictive',status:'pending',evidence:null}]},
 {id:'release',tag:'3',title:'Bascule fictive',tickets:[],references:[141],dependsOn:['work'],gates:[{id:'release',name:'Autorisation de simulation',status:'pending',evidence:null}]}]},
 {id:'lab-beta',title:'Projet Bêta · fictif',description:'Qualification du journal et du registre.',priority:'En parallèle',apps:['BETA'],references:[146],next:'Tester la reprise de simulation.',phases:[
 {id:'journal',tag:'1',title:'Journal fictif',tickets:[],references:[146],dependsOn:[],gates:[{id:'append',name:'Écriture simulée',status:'passed',evidence:'Fixture uniquement'}]},
 {id:'review',tag:'2',title:'Qualification fictive',tickets:[146],references:[],dependsOn:['journal'],gates:[{id:'owner',name:'Recette de simulation',status:'pending',evidence:null}]}]}
];
const labScenarios=['nominal','fork','missing','offline','rate','journal-conflict','stale','injection'];
let labScenario='nominal';
const labClock=()=>new Date(Date.now()-(labScenario==='stale'?301000:0));
function labIssue(number,title,project,state='open',workflow='todo',extra={}){return {number,title,state,body:'<!-- FORGE_META: '+JSON.stringify({project,workflow,priority:'normale'})+' -->',...extra}}
function labResponse(rows,status=200){return {ok:status===200,status,headers:{get:()=>null},json:async()=>structuredClone(rows)}}
function labComment(id,number,body,at,owner=242448324){return {id,issue_url:'https://api.github.com/repos/Leomgl/forge-app/issues/'+number,user:{id:owner},created_at:at,updated_at:at,body}}
async function labFetch(url,options){
 if(options?.method!=='GET'||options.credentials!=='omit'||!/^https:\/\/api\.github\.com\/repos\/Leomgl\/forge-app\/issues(?:\/(?:[0-9]+\/)?comments)?\?/.test(url))throw Error('LAB_REQUEST_DENIED');
 if(labScenario==='offline')throw Error('LAB_OFFLINE');
 if(labScenario==='rate')return labResponse([],429);
 const at=new Date().toISOString();
 const issues=[labIssue(39,'Archive fictive','ALPHA'),labIssue(141,'[SIMULATION] Implanter Alpha','ALPHA','open','doing'),labIssue(145,'[SIMULATION] Fondations Alpha','ALPHA','closed','done'),labIssue(135,'[SIMULATION] Contrats','ALPHA'),labIssue(146,'[SIMULATION] Journal Bêta','BETA','open','doing'),labIssue(130,'[STAND-BY] Test matériel','BETA'),labIssue(147,'PR fictive','BETA','open','todo',{pull_request:{}}),labIssue(148,'Annulation fictive','BETA','closed','done',{state_reason:'not_planned'})];
 if(labScenario==='missing')issues.splice(issues.findIndex(t=>t.number===145),1);
 const manifest={id:'lab-registry-r1',at,revision:1,previous:null,roadmaps:labCatalog};
 const cp={id:'lab-checkpoint-01',at,ticket:146,kind:'validation',summary:labScenario==='injection'?'<img src=x onerror=alert(1)> · texte fictif':'Journal Alpha/Bêta · preuve fictive',tests:'Tests simulés uniquement',decision:'Validation inventée pour la recette',risks:'Aucun effet réel',reference:'Fixture technique',next:'Tester la prochaine phase',phases:[{roadmap:'lab-beta',phase:'journal'}],supersedes:null};
 const release={id:'lab-preview-01',at,app:'BETA',environment:'candidate',version:'0.0.0 · simulation',commit:'a'.repeat(40),ticket:146,tests:{status:'passed',evidence:'Test fictif'},acceptance:{status:'pending',evidence:null},deployment:{status:'preview',observedAt:at,evidence:'Preview inventée'},notes:'Aucune livraison réelle'};
 const comments=[labComment(1001,146,registryMarker('roadmap',manifest),at),labComment(1002,146,checkpointMarker(cp),at),labComment(1003,146,registryMarker('release',release),at),labComment(1004,146,'## Checkpoint 01 — historique fictif',at)];
 if(labScenario==='fork'){const v2={...manifest,id:'lab-registry-r2',revision:2,previous:manifest.id};comments.push(labComment(1005,146,registryMarker('roadmap',v2),at),labComment(1006,146,registryMarker('roadmap',{...v2,id:'lab-registry-fork'}),at))}
 if(labScenario==='journal-conflict')comments.push(labComment(1007,146,checkpointMarker({...cp,next:'Contradiction fictive'}),at));
 if(labScenario==='injection')comments.push(labComment(1008,146,checkpointMarker({...cp,id:'lab-forged-entry',next:'ENTRÉE NON AUTORISÉE'}),at,1));
 const path=new URL(url).pathname;
 if(path.endsWith('/issues'))return labResponse(issues);
 if(path.endsWith('/issues/comments'))return labResponse(comments);
 const n=Number(path.match(/\/issues\/(\d+)\/comments$/)?.[1]);return labResponse(comments.filter(c=>c.issue_url.endsWith('/'+n)));
}
