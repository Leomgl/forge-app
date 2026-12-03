// Exclusively fictional reference data. No actual GitHub IDs, user data or API.
const ticket = (number,title,project,state='open',workflow='todo',extra={})=>({number,title,project,state,workflow,...extra});
export const tickets=[
  ticket(9001,'Pose initiale des modules','BLOCKS','closed','done'),
  ticket(9002,'Recette tactile des surfaces','BLOCKS','closed','done'),
  ticket(9003,'Refonte des capacités','LINK','closed','done'),
  ticket(9004,'Qualifier la parité agenda','CORTEX','open','doing'),
  ticket(9005,'Raccorder les hôtes en mode fermé','CENTER','open','todo'),
  ticket(9006,'Tester le scénario vestiaire','ALLURE','open','todo'),
  ticket(9007,'Finitions app par app','BLOCKS','open','todo'),
  ticket(9008,'Audit et périmètre','FORGE','closed','done'),
  ticket(9009,'Moteur de roadmap','FORGE','open','doing'),
  ticket(9010,'Validation de la direction artistique','STUDIO','open','todo'),
  ticket(9011,'Qualification et bascule','FORGE','open','todo'),
  ticket(9012,'Lecteur de versions déployées','FORGE','open','todo')
];
export const roadmaps=[
  {id:'blocks',title:'Implantation des BLOCKS',description:'Démonstration d’un chantier transversal, de la pose des modules aux finitions.',priority:'Prioritaire',apps:['BLOCKS','LINK','CORTEX','CENTER','ALLURE'],next:'Qualifier la parité agenda avant de basculer le transport.',phases:[
    {id:'7a',title:'Implantation initiale',tag:'7A',tickets:[9001,9002],gates:[{id:'iphone',name:'Recette iPhone',status:'passed',evidence:'Fixture : validation physique fictive'}]},
    {id:'7b',title:'Refonte LINK',tag:'7B',tickets:[9003],dependsOn:['7a'],gates:[{id:'owner',name:'Validation propriétaire',status:'passed',evidence:'Fixture : décision fictive'}]},
    {id:'7c',title:'Raccordements et compléments',tag:'7C',tickets:[9004,9005,9006],dependsOn:['7b'],gates:[{id:'parity',name:'Parité des échanges',status:'pending'},{id:'iphone',name:'Recette iPhone',status:'pending'}]},
    {id:'fin',title:'Finitions par application',tag:'8',tickets:[9007],dependsOn:['7c'],gates:[{id:'review',name:'Validation finale',status:'pending'}]}
  ]},
  {id:'forge',title:'FORGE 2.0',description:'Cockpit, roadmaps et continuité entre les interventions.',priority:'En parallèle',apps:['FORGE','STUDIO','LAB'],next:'Valider le cockpit et la navigation avec le propriétaire.',phases:[
    {id:'audit',title:'Audit et architecture',tag:'01',tickets:[9008]},
    {id:'engine',title:'Cockpit et moteur de roadmaps',tag:'02',tickets:[9009],dependsOn:['audit']},
    {id:'design',title:'Direction artistique',tag:'03',tickets:[9010],gates:[{id:'studio',name:'Validation STUDIO',status:'pending'}]},
    {id:'release',title:'Qualification et bascule',tag:'04',tickets:[9011,9012],dependsOn:['engine','design'],gates:[{id:'lab',name:'Qualification LAB',status:'pending'},{id:'iphone',name:'Recette iPhone',status:'pending'}]}
  ]}
];
export const apps=[
  {id:'FORGE',name:'FORGE',role:'Pilotage',color:'steel',version:'2.0 • candidat'},
  {id:'LINK',name:'LINK',role:'Infrastructure',color:'blue',version:'Démo • stable'},
  {id:'BLOCKS',name:'BLOCKS',role:'Bibliothèque',color:'amber',version:'Démo • stable'},
  {id:'LAB',name:'LAB',role:'Qualification',color:'green',version:'Démo • stable'},
  {id:'STUDIO',name:'STUDIO',role:'Design',color:'purple',version:'Démo • stable'},
  {id:'CORTEX',name:'CORTEX',role:'Organisation',color:'blue',version:'Démo • candidat'},
  {id:'CENTER',name:'CENTER',role:'Cockpit personnel',color:'steel',version:'Démo • candidat'},
  {id:'ALLURE',name:'ALLURE',role:'Vestiaire',color:'amber',version:'Démo • candidat'}
];
export const checkpoints=[
  {id:'demo-a',at:'2026-12-03T15:15:00Z',ticket:9003,summary:'Capacités validées',tests:'Scénarios fictifs : 8/8',decision:'Préserver le transport historique jusqu’à la parité.',risks:'Bascule non autorisée.',reference:'Fixture A — aucune release réelle',next:'Qualifier les hôtes.'},
  {id:'demo-b',at:'2026-12-03T18:30:00Z',ticket:9004,summary:'Écart de parité identifié',tests:'Un scénario fictif reproduit.',decision:'Conserver les connexions existantes.',risks:'Un événement limite manque côté candidat.',reference:'Fixture B — aucune PR réelle',next:'Corriger puis rejouer les tests.'}
];
