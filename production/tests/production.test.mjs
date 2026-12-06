import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {apply,conflicts,validateLedger,summarize} from '../coordination.mjs';
import {releaseReadiness} from '../release.mjs';
import {inspectPwa,inspectLocks,runProfile} from '../preflight.mjs';
const at='2026-12-05T19:00:00Z', until='2026-12-05T20:00:00Z';
const hash='a'.repeat(40);
const empty=()=>({schema:1,revision:0,claims:[]});
const claim=(over={})=>({id:'lot-a',ticket:196,owner:'thread-a',lane:'BUILD',repo:'leomgl/forge-app',mode:'work',paths:['src/ui'],branch:'candidate/a',baseSha:hash,createdAt:at,expiresAt:until,purpose:'Test fictif',...over});
const take=(l,c=claim())=>apply(l,{type:'claim',claim:c},at);
const second=(over={})=>claim({id:'lot-b',owner:'thread-b',branch:'candidate/b',...over});
test('claim valid, immutable snapshot and increment',()=>{const l=empty();const n=take(l);assert.equal(n.revision,1);assert.equal(l.claims.length,0);assert.equal(n.claims.length,1)});
test('disjoint folders in same repository work concurrently',()=>assert.equal(take(take(empty()),second({paths:['tests']})).claims.length,2));
test('same path conflicts across branches',()=>assert.throws(()=>take(take(empty()),second()),/BLOCKED/));
test('subfolder conflicts with parent',()=>assert.throws(()=>take(take(empty()),second({paths:['src']})),/BLOCKED/));
test('prefix is not a folder boundary',()=>assert.equal(take(take(empty()),second({paths:['src/ui-other']})).claims.length,2));
test('different repos independent',()=>assert.equal(take(take(empty()),second({repo:'leomgl/home-app'})).claims.length,2));
test('same branch conflicts even if files disjoint',()=>assert.throws(()=>take(take(empty()),second({branch:'candidate/a',paths:['tests']})),/BLOCKED/));
test('wildcard exclusive work',()=>assert.throws(()=>take(take(empty()),second({paths:['*']})),/BLOCKED/));
test('release exclusive with all work in same repo',()=>assert.throws(()=>take(take(empty()),second({mode:'release',paths:['*']})),/BLOCKED/));
test('release independent per repo',()=>assert.equal(take(take(empty()),second({mode:'release',repo:'leomgl/home-app',paths:['*']})).claims.length,2));
test('registry mutex exclusive with registry but separate from code',()=>{const r=take(take(empty()),second({mode:'registry',paths:['*']}));assert.throws(()=>take(r,claim({id:'lot-c',mode:'registry',paths:['*']})),/BLOCKED/);assert.equal(r.claims.length,2)});
test('expiry does not silently unlock',()=>{const l=take(empty());assert.equal(summarize(l,until)[0].status,'stale');assert.throws(()=>apply(l,{type:'claim',claim:second({createdAt:until,expiresAt:'2026-12-05T21:00:00Z'})},until),/stale/)});
test('only owner can release active claim and must provide handoff',()=>{const l=take(empty());assert.throws(()=>apply(l,{type:'release',id:'lot-a',owner:'thread-b',ticket:196,evidence:'done'},at),/WRONG_OWNER/);assert.throws(()=>apply(l,{type:'release',id:'lot-a',owner:'thread-a',ticket:196},at),/MISSING_HANDOFF/);assert.equal(apply(l,{type:'release',id:'lot-a',owner:'thread-a',ticket:196,evidence:'PR reviewed'},at).claims.length,0)});
test('expired claim requires written reconciliation; never takeover while active',()=>{const l=take(empty());const action={type:'reconcile',id:'lot-a',operator:'thread-b',evidence:'Verified candidate, deployments, and owner handoff'};assert.throws(()=>apply(l,action,at),/STALE/);assert.throws(()=>apply(l,{...action,evidence:''},until),/STALE/);assert.equal(apply(l,action,until).claims.length,0)});
test('renew bounded and ownership protected',()=>{const l=take(empty());const a={type:'renew',id:'lot-a',ticket:196,owner:'thread-a',expiresAt:'2026-12-05T21:00:00Z'};assert.equal(apply(l,a,at).claims[0].expiresAt,a.expiresAt);assert.throws(()=>apply(l,{...a,expiresAt:'2026-12-06T21:00:00Z'},at),/INVALID_RENEWAL/)});
test('reject path traversal, main, invalid SHA, bad time and non-canonical repo',()=>{for(const bad of [{paths:['src/../']},{branch:'main'},{baseSha:'abc'},{expiresAt:at},{repo:'Leomgl/forge-app'},{paths:['*','src']}])assert.throws(()=>take(empty(),claim(bad)))});
test('reject conflicting/corrupt ledger',()=>{assert.throws(()=>validateLedger({schema:1,revision:2,claims:[claim(),second()]}),/CONFLICTING_LEDGER/);assert.throws(()=>validateLedger({schema:1,revision:-1,claims:[]}),/INVALID_LEDGER/)});
const passed={status:'passed',evidence:'Fixture only'};
const plan=()=>({ticket:202,risk:'green',targetSha:hash,testedSha:hash,artifactSha256:'b'.repeat(64),tests:passed,build:passed,preview:passed,authority:'Fixture authority',dataChange:'unchanged',rollback:{compatible:true,target:'fixture previous',evidence:'fixture'},productionTarget:'fixture target',smokePlan:'fixture checks',externalCosts:0,otherTicketGates:'satisfied'});
test('release complete green fixture',()=>assert.deepEqual(releaseReadiness(plan()),{ready:true,reasons:[]}));
test('release fails if SHA or artifact differs',()=>{assert.ok(releaseReadiness({...plan(),testedSha:'c'.repeat(40)}).reasons.includes('SHA_MATCH'));assert.ok(releaseReadiness({...plan(),artifactSha256:''}).reasons.includes('ARTIFACT_INTEGRITY'))});
test('release fails if tests not verifiable',()=>assert.ok(releaseReadiness({...plan(),tests:{status:'pending'}}).reasons.includes('CI_BUILD')));
test('orange and red require explicit owner gate',()=>{assert.ok(releaseReadiness({...plan(),risk:'orange'}).reasons.includes('OWNER_GATE'));assert.equal(releaseReadiness({...plan(),risk:'orange',ownerGate:passed}).ready,true);assert.ok(releaseReadiness({...plan(),risk:'red'}).reasons.includes('OWNER_GATE'))});
test('migration requires red, backup, compatibility and tested migration',()=>{assert.ok(releaseReadiness({...plan(),dataChange:'migration'}).reasons.includes('MIGRATION_GATE'));assert.equal(releaseReadiness({...plan(),risk:'red',dataChange:'migration',ownerGate:passed,backup:passed,migration:passed}).ready,true)});
test('only narrowly scoped reversible green release can justify no preview',()=>{const preview={status:'not-applicable',evidence:'fixture'};assert.equal(releaseReadiness({...plan(),preview}).ready,true);assert.ok(releaseReadiness({...plan(),risk:'orange',ownerGate:passed,preview}).reasons.includes('PREVIEW'))});
test('release fails without rollback, budget or existing gates',()=>{const r=releaseReadiness({...plan(),rollback:{compatible:false},externalCosts:1,otherTicketGates:'pending'});assert.deepEqual(r.reasons,['COMPATIBLE_ROLLBACK','COST_ZERO','EXISTING_GATES'])});
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'prod-fixture-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'dist'));
 for(const [p,v] of Object.entries({'dist/manifest.webmanifest':JSON.stringify({name:'Fake',start_url:'/',icons:[{src:'/icon.svg'}]}),'dist/version.json':'{"version":"1.0.0"}','dist/sw.js':'// cache 1.0.0','dist/icon.svg':'<svg/>','blocks.lock.json':JSON.stringify({commit:hash})}))writeFileSync(join(root,p),v);
 return root;
}
const pwa={assetRoot:'dist',manifest:'dist/manifest.webmanifest',version:'dist/version.json',serviceWorker:'dist/sw.js'};
test('PWA checks pass and verify lock pins',t=>{const r=fixture(t);assert.equal(inspectPwa(r,pwa),'1.0.0');assert.equal(inspectLocks(r,['blocks.lock.json']),1)});
test('PWA checks reject SW version drift/missing asset',t=>{const r=fixture(t);writeFileSync(join(r,'dist/sw.js'),'old 0.9.0');assert.throws(()=>inspectPwa(r,pwa),/PWA_SW_VERSION/);writeFileSync(join(r,'dist/sw.js'),'1.0.0');rmSync(join(r,'dist/icon.svg'));assert.throws(()=>inspectPwa(r,pwa))});
test('reject floating BLOCKS lock and unsafe path',t=>{const r=fixture(t);writeFileSync(join(r,'blocks.lock.json'),'{"commit":"main"}');assert.throws(()=>inspectLocks(r,['blocks.lock.json']),/LOCK_NOT_PINNED/);assert.throws(()=>inspectLocks(r,['../a.json']))});
test('profile emits SHA and artifact digest with exact command proofs',t=>{const r=fixture(t);const run=(bin,args)=>({status:0,stdout:args[0]==='rev-parse'?hash+'\n':''});const result=runProfile(r,{schema:1,commands:[{name:'fixture',argv:['node','--test']}],locks:['blocks.lock.json'],pwa,artifacts:['dist/sw.js']},{run});assert.equal(result.sha,hash);assert.equal(result.checks.length,3);assert.match(result.artifacts[0].sha256,/^[a-f0-9]{64}$/)});
test('profile fails closed on dirty source, failing checks, missing non-PWA reason',t=>{const r=fixture(t);const p={schema:1,commands:[{name:'fixture',argv:['node','--test']}],locks:[],artifacts:[]};assert.throws(()=>runProfile(r,p,{run:()=>({status:0,stdout:'dirty'})}),/DIRTY/);const run=(bin,args)=>({status:bin==='git'?0:1,stdout:args[0]==='rev-parse'?hash:''});assert.throws(()=>runProfile(r,p,{run}),/FAILED/);assert.throws(()=>runProfile(r,p,{run:(bin,args)=>({status:0,stdout:args[0]==='rev-parse'?hash:''})}),/PWA_CHECK_OR_REASON_REQUIRED/)});
import {createStarter} from '../starter.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
function starterFixture(t){
 const root=mkdtempSync(join(tmpdir(),'prod-starter-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const src=join(root,'blocks'),dest=join(root,'candidate');mkdirSync(join(src,'src'),{recursive:true});
 const source={
  'src/settings.mjs':'export function mountSettings(){}',
  'src/theme.mjs':'export function applyTheme(){};export function mountThemePicker(){};export function normalizeTheme(){}',
  'src/density.mjs':'export function applyDensity(){};export function normalizeDensity(){}',
  'src/appearance.mjs':'export function applyAppearance(){};export function normalizeAppearance(){};export function watchSystemAppearance(){}',
  'src/pwa-update.mjs':'export function applyPWAUpdate(){}',
  'src/blocks.css':'/* fixture */',
  'src/palettes.css':'/* fixture */'
 };
 const files={},blobs={};
 for(const [p,body] of Object.entries(source)){const bytes=Buffer.from('// fake canonical file '+p+'\n'+body);writeFileSync(join(src,p),bytes);files[p]=createHash('sha256').update(bytes).digest('hex');blobs[p]=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}
 execFileSync('git',['init','-q',src]);execFileSync('git',['-C',src,'add','.']);execFileSync('git',['-C',src,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','fixture']);
 const commit=execFileSync('git',['-C',src,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),l={repository:'Leomgl/blocks-app',commit,files,blobs};
 return {root,src,dest,l,cfg:{appId:'test-app',name:'TEST & CO',ticket:199,designRef:'fixture only'}};
}
const build=(dest,env)=>execFileSync(process.execPath,['build.mjs'],{cwd:dest,env:{...process.env,BLOCKS_EXPORT_DIR:'',BLOCKS_DIR:'',...env},stdio:'pipe'}).toString();
test('starter generator protects existing data, verifies lock, builds checkout fixture and runs native tests',t=>{
 const {src,dest,l,cfg}=starterFixture(t);
 assert.throws(()=>createStarter(dest,cfg,{...l,commit:'main'}),/INVALID_CANONICAL/);
 assert.throws(()=>createStarter(dest,cfg,{...l,blobs:{...l.blobs,'src/extra.mjs':'a'.repeat(40)}}),/INVALID_CANONICAL/);
 assert.equal(createStarter(dest,cfg,l).length,14);
 assert.throws(()=>createStarter(dest,cfg,l),/TARGET_NOT_EMPTY/);
 assert.equal(readdirSync(join(dest,'public')).includes('blocks'),false);
 assert.match(readFileSync(join(dest,'public/index.html'),'utf8'),/TEST &amp; CO/);
 assert.match(build(dest,{BLOCKS_DIR:src}),/exact checkout/);
 const testEnv={...process.env};delete testEnv.NODE_TEST_CONTEXT;
 const result=execFileSync(process.execPath,['--test'],{cwd:dest,env:testEnv,encoding:'utf8'});
 assert.match(result,/(?:#|ℹ) pass 5(?:\s|$)/);
 assert.equal(inspectPwa(dest,{assetRoot:'dist',manifest:'dist/manifest.webmanifest',version:'dist/version.json',serviceWorker:'dist/sw.js'}),'0.1.0');
 writeFileSync(join(src,'src/settings.mjs'),'tamper');
 assert.throws(()=>build(dest,{BLOCKS_DIR:src}),/BLOCKS_INTEGRITY_MISMATCH/);
 assert.ok(readFileSync(join(dest,'dist/blocks/settings.mjs'),'utf8').includes('fake canonical'));
});
test('starter explicit canonical export verifies both pins without Git and preserves previous artifact on failure',t=>{
 const {src,dest,l,cfg}=starterFixture(t);
 rmSync(join(src,'.git'),{recursive:true,force:true});
 createStarter(dest,cfg,l);
 assert.match(build(dest,{BLOCKS_EXPORT_DIR:src}),/verified export/);
 const worker=readFileSync(join(dest,'dist/sw.js'),'utf8');
 const changed={...l,blobs:{...l.blobs,'src/settings.mjs':'a'.repeat(40)}};
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify(changed));
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src}),/BLOCKS_INTEGRITY_MISMATCH/);
 assert.equal(readFileSync(join(dest,'dist/sw.js'),'utf8'),worker);
 const changedHash={...l,files:{...l.files,'src/settings.mjs':'a'.repeat(64)}};
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify(changedHash));
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src}),/BLOCKS_INTEGRITY_MISMATCH/);
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify(l));
 writeFileSync(join(dest,'src-tamper'),'local only');
 mkdirSync(join(dest,'public','blocks'));
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src}),/EDITABLE_BLOCKS_COPY/);
 assert.equal(readFileSync(join(dest,'dist/sw.js'),'utf8'),worker);
});
test('starter fails closed on tampered lock/path/checkout commit and invalid precache staging',t=>{
 const {src,dest,l,cfg}=starterFixture(t);
 createStarter(dest,cfg,l);build(dest,{BLOCKS_DIR:src});
 const worker=readFileSync(join(dest,'dist/sw.js'),'utf8');
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify({...l,commit:'a'.repeat(40)}));
 assert.throws(()=>build(dest,{BLOCKS_DIR:src}),/BLOCKS_COMMIT_MISMATCH/);
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify({...l,files:{...l.files,'src/../escape.mjs':'a'.repeat(64)},blobs:{...l.blobs,'src/../escape.mjs':'b'.repeat(40)}}));
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src}),/INVALID_BLOCKS_PATH/);
 writeFileSync(join(dest,'blocks.lock.json'),JSON.stringify(l));
 writeFileSync(join(dest,'public/sw.js'),'not a precache template');
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src}),/INVALID_PRECACHE_PLACEHOLDER/);
 assert.equal(readFileSync(join(dest,'dist/sw.js'),'utf8'),worker);
});

test('starter optional LINK contract pins bytes and never activates an account',t=>{
 const {root,src,dest,l,cfg}=starterFixture(t);
 const link=join(root,'link-export');mkdirSync(join(link,'src'),{recursive:true});
 const files={},blobs={};
 for(const [path,code] of Object.entries({'src/client-sdk.mjs':'export function createHubClient(){}','src/notification-client-sdk.mjs':'export function createLinkNotificationClient(){}'})){
  const bytes=Buffer.from(code);writeFileSync(join(link,path),bytes);files[path]=createHash('sha256').update(bytes).digest('hex');blobs[path]=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 }
 const pin={repository:'Leomgl/link-app',commit:'a'.repeat(40),files,blobs};
 assert.throws(()=>createStarter(dest,cfg,l,pin),/INVALID_LINK_PIN_OR_MODE/);
 assert.throws(()=>createStarter(dest,{...cfg,linkMode:'sdk'},l),/INVALID_LINK_PIN_OR_MODE/);
 assert.throws(()=>createStarter(dest,{...cfg,linkMode:'sdk'},l,{...pin,commit:'main'}),/INVALID_LINK_PIN_OR_MODE/);
 assert.equal(createStarter(dest,{...cfg,linkMode:'sdk'},l,pin).length,15);
 assert.match(build(dest,{BLOCKS_EXPORT_DIR:src,LINK_EXPORT_DIR:link}),/offline, not connected/);
 const testEnv={...process.env};delete testEnv.NODE_TEST_CONTEXT;
 const result=execFileSync(process.execPath,['--test'],{cwd:dest,env:testEnv,encoding:'utf8'});assert.match(result,/(?:#|ℹ) pass 6(?:\s|$)/);
 const prior=readFileSync(join(dest,'dist/sw.js'),'utf8');
 writeFileSync(join(link,'src/client-sdk.mjs'),'tampered');
 assert.throws(()=>build(dest,{BLOCKS_EXPORT_DIR:src,LINK_EXPORT_DIR:link}),/LINK_INTEGRITY_MISMATCH/);
 assert.equal(readFileSync(join(dest,'dist/sw.js'),'utf8'),prior);
});
