import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
const path=p=>new URL(p,import.meta.url), read=p=>readFileSync(path(p),'utf8');
mkdirSync(path('candidate-dist/'),{recursive:true});
const js=['engine.mjs','live-source.mjs','roadmap-catalog.mjs','registry.mjs','journal.mjs','production-ledger.mjs','candidate-ui.mjs'].map(p=>read(p).replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
writeFileSync(path('candidate-dist/candidate.js'),js);
writeFileSync(path('candidate-dist/candidate.css'),read('styles.css')+'\n'+read('candidate.css'));
copyFileSync(path('candidate.html'),path('candidate-dist/index.html'));
copyFileSync(path('assets/forge-192.webp'),path('candidate-dist/logo.webp'));
