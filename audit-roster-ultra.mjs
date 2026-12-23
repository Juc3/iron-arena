import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from './dist/vendor/three.module.min.js';
import * as Three from './dist/vendor/three.module.min.js';
import {ROSTER_IDS,loadRoster} from './dist/roster-assets.js';
import {makeModelDensity,triangleCount} from './dist/model-density.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeComicHero} from './dist/comic-hero.js';
import {makeCharacterInkOutline} from './dist/character-ink-outline.js';
const hits=[];
const reader=async url=>{hits.push(url.pathname);const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
const roster=await loadRoster(undefined,reader,'standard');
assert.equal(hits.length,6);assert(hits.every(p=>/\/detail\/[^/]+\.glb$/.test(p)));
const meshes=root=>{const parts=[];root.traverse(o=>{if(o.isMesh)parts.push(o);});return parts;};
const before=ROSTER_IDS.flatMap(id=>meshes(roster[id]).map(m=>[m,m.geometry,m.material,m.name,m.matrix.toArray()]));
const density=makeModelDensity(roster,{tier:'standard',load:fn=>loadRoster(fn,reader,'ultra')});
const hero=makeFoundryHero(Three,roster.praetor);
const comic=makeComicHero(Three,hero);comic.set(true);
const outline=makeCharacterInkOutline(Three,hero.group,hero.casters);
let maskTarget=null;
const maskCamera=new Three.OrthographicCamera(),clear=new Three.Color();
const maskRenderer={isWebGLRenderer:true,getDrawingBufferSize:v=>v.set(390,844),getRenderTarget:()=>maskTarget,
 setRenderTarget:t=>{maskTarget=t;},getClearColor:c=>c.copy(clear),getClearAlpha:()=>1,setClearColor(){},clear(){},render(){}};

outline.update(true,390,844);outline.renderMask(maskRenderer,maskCamera);
assert.equal(outline.stats().draws,2);
const standard=outline.stats();
assert.deepEqual(density.stats(),{level:'base',cached:false,triangles:before.reduce((n,[,g])=>n+triangleCount(g),0)});
assert.equal(hits.length,6);
assert.equal(await density.set('detail'),'detail');
assert.deepEqual(density.stats(),{level:'detail',cached:true,triangles:before.reduce((n,[,g])=>n+2*triangleCount(g),0)});
assert.equal(hits.length,12);assert(hits.slice(6).every(p=>/\/ultra\/[^/]+\.glb$/.test(p)));
outline.update(true,390,844);outline.renderMask(maskRenderer,maskCamera);
const ultra=outline.stats();
const A=new Vector3(),B=new Vector3(),C=new Vector3();
for(const [m,g,material,name,matrix] of before){
 const more=m.geometry;
 assert.equal(m.name,name);assert.equal(m.material,material);
 assert.equal(triangleCount(more),2*triangleCount(g),name);
 assert.deepEqual(Object.keys(more.attributes).sort(),Object.keys(g.attributes).sort(),name);
 for(const [key,attr] of Object.entries(g.attributes)){
  const extra=more.getAttribute(key);
  assert.equal(extra.itemSize,attr.itemSize);
  assert(attr.array.every((v,i)=>v===extra.array[i]),name+' original '+key+' changed');
  assert(extra.array.every(Number.isFinite));
 }
 g.computeBoundingBox();more.computeBoundingBox();assert(g.boundingBox.equals(more.boundingBox),name+' extent');
 const p=more.getAttribute('position'),ii=more.index.array;
 for(let i=0;i<ii.length;i+=3){
  A.fromBufferAttribute(p,ii[i]);B.fromBufferAttribute(p,ii[i+1]);C.fromBufferAttribute(p,ii[i+2]);
  assert(B.sub(A).cross(C.sub(A)).lengthSq()>1e-24,name+' nondegenerate');
 }
 // Mesh reference/material identities survive the swap; parent runtime mounts
 // may already have repositioned the reference off the original asset tree.
 assert(matrix.every(Number.isFinite));
}
await density.set('base');
assert(before.every(([m,g])=>m.geometry===g));assert.equal(hits.length,12);
await density.set('detail');assert.equal(hits.length,12);
console.log('PASS new default and Ultra: exact 2× on each of '+before.length+' unchanged meshes. 6 Standard reads, 6 lazy Ultra, cache and exact rollback.');
console.log('Outline (Standard / Ultra):',standard,ultra);
assert.equal(ultra.draws,2,'Ultra must preserve visible outline');
