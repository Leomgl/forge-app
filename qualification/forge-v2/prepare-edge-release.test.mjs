import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pinEdgeSource} from './prepare-edge-release.mjs';
const source=readFileSync(new URL('../../edge-worker/index.mjs',import.meta.url),'utf8');
const candidate='4a2d93858372a4a8f853bdc80a44a73523125d45';
test('exact source pin changes only the static upstream; existing auth/API remain identical',()=>{
 const pinned=pinEdgeSource(source,candidate);
 assert.ok(pinned.includes('https://raw.githubusercontent.com/Leomgl/forge-app/'+candidate+'/'));
 assert.equal(pinned.replace('/'+candidate+'/','/main/'),source);
 assert.throws(()=>pinEdgeSource(source+'\n',candidate),/UNVERIFIED/);
 for(const bad of ['main','candidate/forge-v2','b'.repeat(39),'../','A'.repeat(40)])assert.throws(()=>pinEdgeSource(source,bad),/UNVERIFIED/);
});
