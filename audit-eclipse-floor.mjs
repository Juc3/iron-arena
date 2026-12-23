import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from './dist/vendor/three.module.min.js';
import {makeEclipseFloor} from './dist/eclipse-floor.js';
const previous=globalThis.document;
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
try{
 const root=new T.Group(),f=makeEclipseFloor(T,root),seen=new Set();let tris=0,highest=-Infinity,lowest=Infinity,minRad=Infinity,maxRad=0,negative=0;
 assert.equal(f.audit.radius,18);assert.equal(f.audit.floorY,0);assert.equal(f.audit.batchCount,4);
 assert.equal(root.children.length,4);assert.equal(f.audit.shadowTriangles,0);assert.equal(f.audit.emissive,0);
 for(const m of root.children){
  assert(m.isInstancedMesh&&m.count===1&&m.receiveShadow&&!m.castShadow);assert(m.geometry.userData.arenaSurface==='floor');
  seen.add(m.material);assert(!m.material.emissive?.getHex());assert(!m.material.transparent);
  const g=m.geometry,p=g.getAttribute('position'),norm=g.getAttribute('normal'),idx=g.index;
  const row=idx?idx.count:p.count;tris+=row/3;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);assert(Number.isFinite(x+y+z));
   highest=Math.max(highest,y);lowest=Math.min(lowest,y);minRad=Math.min(minRad,Math.hypot(x,z));maxRad=Math.max(maxRad,Math.hypot(x,z));
   assert(norm.getY(i)>.999,'all playable surfaces are upward facing and flat');
   if(Math.hypot(x,z)<18)assert(y<=.025&&y>=-.025,'play area decorations must be flush');
  }
  for(let j=0;j<row;j+=3){
   const ids=[0,1,2].map(k=>idx?idx.getX(j+k):j+k);
   const [a,b,c]=ids.map(i=>new T.Vector3().fromBufferAttribute(p,i));
   if(b.sub(a).cross(c.sub(a)).y<0)negative++;
  }
 }
 assert.equal(negative,0);assert.equal(seen.size,4);assert.equal(tris,f.audit.mainTriangles);
 assert(tris<7500);assert(highest<.025&&lowest>=-.025);assert(maxRad>=25.99&&minRad<.001);
 for(const name of ['basalt-color.webp','basalt-normal.png','basalt-rough.webp','metal-color.webp']){
  const b=readFileSync(new URL('./dist/lighting/eclipse-'+name,import.meta.url));assert(b.length>10000&&b.length<600000);
  if(name.endsWith('png'))assert.equal(b.readUInt32BE(16),1024);
  else assert.equal(b.toString('ascii',8,12),'WEBP');
 }
 assert.equal(f.applyPending(),false,'headless neutral placeholders are fully bound');
 console.log(JSON.stringify({batches:root.children.length,triangles:tris,lowest,highest,maxRad,negativeFaces:negative,materialCount:seen.size,allReceiveShadows:true,casters:0,emissive:0}));
}finally{globalThis.document=previous}
