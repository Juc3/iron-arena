import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as T from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';
const arenaLayoutReference='fcad282fcdc2c913c679ef84eeee95f397068ba1fa7e3dc2efb6d5ad6751d3d4';
const digest=s=>createHash('sha256').update(s).digest('hex');
const vec=(ns)=>[...ns].map(n=>Math.round(n*1e5)).join(',');
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const previous=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>ctx})};
try{
 function audit(builder){
  const arena=builder(T,new T.Scene()),rows=[],lights=[];
  const m=new T.Matrix4();let floorLamps=0;
  for(const o of arena.group.children){
   if(o.isPointLight){lights.push(vec(o.position.toArray()));continue;}
   if(!o.isInstancedMesh)continue;
   const attr=o.geometry.getAttribute('position').array;
   const geo=digest(vec(attr)+'|'+(o.geometry.index?Array.from(o.geometry.index.array).join(','):'none'));
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);
    rows.push(geo+' '+Number(o.castShadow)+Number(o.receiveShadow)+' '+vec(m.elements));
    const x=m.elements[12],y=m.elements[13],z=m.elements[14];
    if(y>0&&y<.05&&x*x+z*z<18*18&&o.material.emissive?.getHex()&&o.material.emissiveIntensity>0)floorLamps++;
   }
  }
  return {signature:digest(rows.sort().concat(lights.sort()).join('\n')),arena,floorLamps};
 }
 const result=audit(makeArena);
 const oldPath=process.env.ARENA_REFERENCE;
 if(oldPath){
  const {makeArena:old}=await import(pathToFileURL(resolve(oldPath)).href);
  const before=audit(old);
  assert.equal(before.signature,result.signature);
  assert.equal(before.floorLamps,12);
  console.log('Reference geometry signature: '+before.signature);
 }else assert.equal(result.signature,arenaLayoutReference,'Foundry layout/geometry changed');
 const {audit:stats,radius}=result.arena;
 assert.equal(radius,18);assert.equal(stats.bays,20);assert.equal(stats.floorY,0);
 assert.equal(stats.batchCount,38);assert.equal(stats.instances,1433);
 assert.equal(stats.mainTriangles,39800);assert.equal(stats.shadowTriangles,22940);
 assert.equal(result.floorLamps,0,'amber belongs to active combat warnings, not permanent floor lamps');
 console.log('Foundry layout: unchanged 1,433 instances, 20 bays, geometry/transforms and shadow flags; no glowing floor marks.');
}finally{
 globalThis.document=previous;
}
