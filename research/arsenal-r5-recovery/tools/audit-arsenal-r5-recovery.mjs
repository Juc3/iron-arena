// Recovered-R5 runtime regression. This narrow, independent audit is NOT
// a rerun of the original 96-command integration suite or a browser/device test.
// Usage: node audit-arsenal-r5-recovery.mjs [project root] [optional report.json]
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.'),dist=resolve(root,'dist');
const mod=path=>import(pathToFileURL(resolve(dist,path)).href);
const {ARSENAL,arsenalEntry,arsenalFocusPoint,arsenalFocusSlots,focusCastCooldownFactor}=await mod('arsenal-registry.js');
const {ALL_SPELLS}=await mod('aoe-protocols.js');
const {ARCANA_PROP_IDS,ARCANA_BAKE_REVISION,hydrateArcanaGeometry,createArcanaProp}=await mod('arsenal-arcana.js');
const T=await mod('vendor/three.module.min.js');
const expectedSlots={
 'glass-choir':['sparks','arc','halo'],
 'cinder-orrery':['halo','sparks','shell'],
 'null-canticle':['halo','flux','arc'],
 'sable-codex':['halo','shell','flux'],
 'thunder-reliquary':['sparks','arc','shell'],
};
const expectedDamage={
 'glass-choir':['arc','sparks','halo'],
 'cinder-orrery':['sparks','halo'],
 'null-canticle':['arc','halo'],
 'sable-codex':['halo'],
 'thunder-reliquary':['arc','sparks'],
};
const expectedCue={
 'glass-choir':[0,.464,.079],
 'cinder-orrery':[0,.666,0],
 'null-canticle':[0,1.263,0],
 'sable-codex':[0,.015,.299],
 'thunder-reliquary':[0,.355,.183],
};
const expectedTriangles={'glass-choir':15092,'cinder-orrery':24512,'null-canticle':23428,'sable-codex':24588,'thunder-reliquary':21872};
const expectedHeavy=['caldera-axe','carillon-maul','gateward','lantern-glaive','rift-talons'];
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(ARSENAL.length,20);assert.equal(new Set(ARSENAL.map(a=>a.id)).size,20);
assert.equal(Object.keys(ALL_SPELLS).length,6);
let combinations=0,qualifying=0,focusRows=[];
for(const a of ARSENAL){
 assert.equal(arsenalEntry(a.id)?.id,a.id);
 assert.deepEqual(arsenalFocusSlots(a.id),expectedSlots[a.id]??null);
 assert.deepEqual(arsenalFocusPoint(a.id),expectedCue[a.id]??null);
 for(const spell of Object.keys(ALL_SPELLS)){
  const expected=expectedDamage[a.id]?.includes(spell) ? .8 : 1;
  const actual=focusCastCooldownFactor(a.id,spell);assert.equal(actual,expected,`${a.id}/${spell}`);
  combinations++;qualifying+=actual===.8?1:0;focusRows.push({equipment:a.id,spell,factor:actual,cooldown:ALL_SPELLS[spell].cooldown*actual});
 }
}
assert.equal(combinations,120);assert.equal(qualifying,10);
const heavy=[];
for(const id of expectedHeavy){
 const raw=await readFile(resolve(dist,'arsenal-models/heavy',id+'.iah'));
 const packed=await readFile(resolve(dist,'arsenal-models/heavy',id+'.iah.gz'));
 assert.deepEqual(gunzipSync(packed),raw,id+' gzip parity');
 assert.equal(raw.subarray(0,4).toString(),'IAH1');
 const header=JSON.parse(raw.subarray(8,8+raw.readUInt32LE(4)));assert.equal(header.id,id);
 heavy.push({id,rawBytes:raw.length,gzipBytes:packed.length,rawSha256:hash(raw),gzipSha256:hash(packed),exact:true});
}
const arcana=[];
assert.equal(ARCANA_BAKE_REVISION,'r5e');assert.deepEqual([...ARCANA_PROP_IDS],Object.keys(expectedCue));
for(const id of ARCANA_PROP_IDS){
 const p=await readFile(resolve(dist,'arsenal-models/arcana',id+'.'+ARCANA_BAKE_REVISION+'.arcana'));
 const raw=gunzipSync(p);assert.equal(raw.subarray(0,8).toString(),'IARCAV01');
 const h=JSON.parse(raw.subarray(12,12+raw.readUInt32LE(8)));assert.equal(h.revision,'r5e');assert.equal(h.id,id);
 const mirrors=id==='thunder-reliquary'?[false,true]:[false];
 assert.equal(hydrateArcanaGeometry(T,id,raw),mirrors.length);
 let meshes=0,triangles=0;
 for(const mirror of mirrors){createArcanaProp(T,id,{mirror}).traverse(o=>{if(o.isMesh){meshes++;triangles+=o.geometry.index.count/3;}});}
 assert.equal(triangles,expectedTriangles[id]);
 arcana.push({id,sourceRevision:h.revision,packedBytes:p.length,packedSha256:hash(p),triangles,meshes,cue:arsenalFocusPoint(id),hydratePassed:true});
}
async function inventory(dir){let items=[];for(const d of await readdir(dir,{withFileTypes:true})){let p=resolve(dir,d.name);if(d.isDirectory())items=items.concat(await inventory(p));else if(d.isFile())items.push(p);else throw Error('Unexpected runtime entry type');}return items;}
// Match the original Python pathlib component-wise path ordering.
function pathCompare(a,b){const aa=relative(dist,a).split('/'),bb=relative(dist,b).split('/');for(let i=0;i<Math.min(aa.length,bb.length);i++){if(aa[i]<bb[i])return -1;if(aa[i]>bb[i])return 1;}return aa.length-bb.length;}
const paths=(await inventory(dist)).sort(pathCompare), digest=createHash('sha256');let totalBytes=0;
for(const p of paths){let data=await readFile(p);totalBytes+=data.length;digest.update(`${relative(dist,p)} ${hash(data)}\n`);}
const runtime={files:paths.length,bytes:totalBytes,sha256Inventory:digest.digest('hex')};
assert.deepEqual(runtime,{files:258,bytes:35800063,sha256Inventory:'f50edecd7c564c8648bd57cea51801b03fc10b04388a4aeac07d1962383e96ba'});
const report={scope:'Independent post-interruption recovered R5 runtime regression; not original npm test suite or physical device validation.',runtime,focus:{combinations,qualifying,rows:focusRows},heavy:{rows:heavy,rawBytes:heavy.reduce((a,r)=>a+r.rawBytes,0),gzipBytes:heavy.reduce((a,r)=>a+r.gzipBytes,0)},arcana};
if(process.argv[3])await writeFile(resolve(process.argv[3]),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runtime,focus:{combinations,qualifying},heavy:{packets:heavy.length,rawBytes:report.heavy.rawBytes,gzipBytes:report.heavy.gzipBytes},arcana:{packets:arcana.length,cues:arcana.map(x=>[x.id,x.cue]),triangles:arcana.map(x=>x.triangles)}}));
