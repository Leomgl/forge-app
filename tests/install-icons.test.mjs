import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const read=p=>readFile(new URL('../'+p,import.meta.url));
test('the installed app keeps its identity and gets the same FORGE artwork across icon entry points',async()=>{
 const manifest=JSON.parse(await read('manifest.webmanifest'));
 for(const key of ['id','start_url','scope'])assert.equal(manifest[key],'./');
 assert.equal(manifest.short_name,'FORGE');
 assert.equal(manifest.display,'standalone');
 const html=(await read('index.html')).toString(),sw=(await read('sw.js')).toString(),edge=(await read('edge-worker/index.mjs')).toString();
 assert.match(html,/<link rel="apple-touch-icon" sizes="180x180" href="\.\/forge-icon-180-v2\.png">/);
 assert.equal(manifest.icons.length,2);
 for(const side of [180,192,512]){
  const path='forge-icon-'+side+'-v2.png',asset=await read(path);
  assert.equal(asset.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(asset.readUInt32BE(16),side);assert.equal(asset.readUInt32BE(20),side);
  assert.ok(sw.includes('"./'+path+'"'));
  if(side!==180)assert.ok(manifest.icons.some(i=>i.src==='./'+path&&i.type==='image/png'&&i.sizes===side+'x'+side));
 }
 assert.deepEqual(await read('icon-180.png'),await read('forge-icon-180-v2.png'));
 assert.ok(edge.includes('forge-icon-(?:180|192|512)-v2'));
});
