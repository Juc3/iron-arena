// Actual packet meshes: shape openings, finite geometry and budgets.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {cacheHeavyPacket,createHeavyProp,HEAVY_PROP_IDS} from './dist/arsenal-heavy.js';
const rows=[];
for(const id of HEAVY_PROP_IDS){
 cacheHeavyPacket(T,id,await readFile(new URL('./dist/arsenal-models/heavy/'+id+'.iah',import.meta.url)));
 const prop=createHeavyProp(T,id);prop.updateMatrixWorld(true);
 let triangles=0,meshes=0,degenerate=0;
 prop.traverse(o=>{
  if(!o.isMesh)return;meshes++;
  const g=o.geometry,a=g.attributes.position,ix=g.index.array;
  assert(a.array.every(Number.isFinite));assert(g.attributes.normal.array.every(Number.isFinite));
  for(let j=0;j<ix.length;j+=3){
   const A=ix[j],B=ix[j+1],C=ix[j+2];
   const ax=a.getX(B)-a.getX(A),ay=a.getY(B)-a.getY(A),az=a.getZ(B)-a.getZ(A),
    bx=a.getX(C)-a.getX(A),by=a.getY(C)-a.getY(A),bz=a.getZ(C)-a.getZ(A);
   if((ay*bz-az*by)**2+(az*bx-ax*bz)**2+(ax*by-ay*bx)**2<=1e-20)degenerate++;
  }
  triangles+=ix.length/3;
 });
 assert(triangles<25000);assert(meshes<=15);assert.equal(degenerate,0);
 const row={id,triangles,meshes,degenerate};
 if(id==='lantern-glaive'){
  // Two real through-openings at middle of modeled miniature arcade.
  // Adjacent bronze columns remain actual solid silhouettes.
  const y=1.594-(1.594-1.392)*1.43;
  row.cageRays=[-.131,-.118,-.105,-.092,-.079].map(x0=>({x0,hits:new T.Raycaster(new T.Vector3(x0*1.72,y,1),new T.Vector3(0,0,-1)).intersectObject(prop,true).length}));
  assert.deepEqual(row.cageRays.map(x=>x.hits>0),[true,false,true,false,true]);
 }
 rows.push(row);
}
console.log(JSON.stringify(rows,null,2));
