// Supplemental milestone-scope check against the supplied pre-swarm checkout.
// Do not make future intentional gameplay changes depend on these old hashes.
import {readFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const baseline=resolve(process.argv[2]??'');
if(!process.argv[2])throw Error('Usage: node audit-animation-swarm-scope.mjs <pre-swarm checkout>');
const current=resolve(fileURLToPath(new URL('.',import.meta.url)));
const pathScope=[
 'annex-cast.js','combat-core.js','combat-input.js','combat-lab.js','combat-spells.js','combat-art.js','combat-fx.js',
 'dodge-trace.js','enemies.js','enemy-motion.js','forge-charge.js','forge-combos.js','forge-machines.js','forge-dodge-rig.js','forge-inspection.js',
 'forge-moves.js','forge-physics.js','forge-swings.js','game-tempo.js','isometric.js','motion.js','weapon-sound.js','armory-records.js',
 'lock.js','proximity-lock.js','practice.js','rail-drill.js','touch-layout.js','view-mode.js',
 'roster-assets.js','hero-idles.js','armor-materials.js','art-styles.js',
 'cel-materials.js','character-ink-outline.js','arena.js','arena-horizon.js','arena-lights.js',
 'weather-sky.js','sky-presets.js','screen-weather.js','ios-graphics.js','model-density.js','night-fx.js','midnight-readability.js',
 'vendor/three.module.min.js'
];
async function walk(dir,base){
 const out=[];
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const full=resolve(dir,entry.name);
  if(entry.isDirectory())out.push(...await walk(full,base));
  else if(entry.isFile())out.push(relative(base,full));
 }
 return out.sort();
}
const rootA=resolve(baseline,'dist'),rootB=resolve(current,'dist');
const oldAssets=await walk(resolve(rootA,'roster'),rootA);
const newAssets=await walk(resolve(rootB,'roster'),rootB);
assert.deepEqual(newAssets,oldAssets,'original model and texture asset inventory');
const sha=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
const result={unchangedAuthoritativeModules:{},unchangedRosterAssetCount:oldAssets.length,assetBytes:0,assetInventoryDigest:'',changedRuntimeFiles:[]};
for(const p of pathScope){
 const [a,b]=await Promise.all([sha(resolve(rootA,p)),sha(resolve(rootB,p))]);
 assert.equal(a,b,'original input/gameplay/art source differs: '+p);result.unchangedAuthoritativeModules[p]=a;
}
const digest=createHash('sha256');
for(const p of oldAssets){
 const [a,b]=await Promise.all([sha(resolve(rootA,p)),sha(resolve(rootB,p))]);
 assert.equal(a,b,'original asset differs: '+p);digest.update(p+'\0'+a+'\n');result.assetBytes+=(await stat(resolve(rootB,p))).size;
}
result.assetInventoryDigest=digest.digest('hex');
const oldFiles=new Set(await walk(rootA,rootA)),newFiles=new Set(await walk(rootB,rootB));
const manifest=createHash('sha256');result.finalRuntimeManifest={};
for(const p of [...newFiles].sort()){const f=resolve(rootB,p),hash=await sha(f),bytes=(await stat(f)).size;result.finalRuntimeManifest[p]={sha256:hash,bytes};manifest.update(p+'\0'+hash+'\0'+bytes+'\n');}
result.finalRuntimeManifestDigest=manifest.digest('hex');
for(const p of [...new Set([...oldFiles,...newFiles])].sort()){
 if(!oldFiles.has(p)||!newFiles.has(p)){result.changedRuntimeFiles.push({path:p,status:oldFiles.has(p)?'removed':'added'});continue;}
 const [a,b]=await Promise.all([sha(resolve(rootA,p)),sha(resolve(rootB,p))]);
 if(a!==b)result.changedRuntimeFiles.push({path:p,status:'changed'});
}
console.log(JSON.stringify(result,null,2));
