import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as T from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';

const arenaLayoutReference='562240f532079ed41750cb68554fd440d561e1edf17c2437304d2231dbf9a04c';
const playCourtReference='545d614a0fb31351dd23db9eefee03b54d9ab7b3dae106c073291029c61a6212';
const digest=s=>createHash('sha256').update(s).digest('hex');
const vec=ns=>[...ns].map(n=>Math.round(n*1e5)).join(',');
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const previous=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>ctx})};

try{
 function audit(builder){
  const arena=builder(T,new T.Scene()),rows=[],floor=[],lights=[],boxes=[],arches=[],rubble=[];
  const m=new T.Matrix4(),pt=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
  let floorLamps=0;
  for(const o of arena.group.children){
   if(o.isPointLight){lights.push(vec(o.position.toArray())+' '+o.castShadow);continue;}
   if(!o.isInstancedMesh)continue;
   const geom=o.geometry,vertices=geom.getAttribute('position');
   const geo=digest(vec(vertices.array)+'|'+(geom.index?Array.from(geom.index.array).join(','):'none'));
   geom.computeBoundingBox();
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);m.decompose(p,q,s);
    const v=geo+' '+Number(o.castShadow)+Number(o.receiveShadow)+' '+vec(m.elements);
    rows.push(v);
    if(Math.hypot(p.x,p.z)<18&&p.y<.05){
     floor.push(v);
     if(p.y>0&&o.material.emissive?.getHex()&&o.material.emissiveIntensity>0)floorLamps++;
    }
    if(geom.type==='BoxGeometry')boxes.push({x:p.x,y:p.y,z:p.z,h:s.y,d:s.z});
    if(geom.type==='BufferGeometry')arches.push({x:p.x,y:p.y,z:p.z,top:p.y+geom.boundingBox.max.y*s.y});
    if(geom.type==='IcosahedronGeometry'&&p.y<.35){
     let lo=Infinity;
     for(let j=0;j<vertices.count;j++)lo=Math.min(lo,pt.fromBufferAttribute(vertices,j).applyMatrix4(m).y);
     rubble.push(lo);
    }
   }
  }
  return {signature:digest(rows.sort().concat(lights.slice().sort().map(l=>l.split(' ')[0])).join('\n')),
    playSignature:digest(floor.sort().concat(lights.sort()).join('\n')),arena,floorLamps,boxes,arches,rubble};
 }
 const result=audit(makeArena);
 const oldPath=process.env.ARENA_REFERENCE;
 if(oldPath){
  const {makeArena:old}=await import(pathToFileURL(resolve(oldPath)).href);
  assert.equal(audit(old).playSignature,result.playSignature,'playable floor/light placements must not change');
 }
 assert.equal(result.signature,arenaLayoutReference,'Foundry architecture signature changed');
 assert.equal(result.playSignature,playCourtReference,'playable floor/light placements changed');
 const {audit:stats,radius}=result.arena;
 assert.equal(radius,18);assert.equal(stats.bays,20);assert.equal(stats.floorY,0);
 assert.equal(stats.batchCount,38);assert.equal(stats.instances,1989);
 assert.equal(stats.mainTriangles,49832);assert.equal(stats.shadowTriangles,26300);
 assert.equal(result.floorLamps,0,'amber belongs to active combat warnings, not permanent floor lamps');
 assert.equal(result.rubble.length,102);
 assert(result.rubble.every(y=>Math.abs(y+.017)<1e-5),'rubble has surface contact after orientation');
 const box=(i,lx,y,r)=>{
   const a=i*Math.PI/10,x=lx*Math.cos(a)+r*Math.sin(a),z=r*Math.cos(a)-lx*Math.sin(a);
   const found=result.boxes.find(b=>Math.hypot(x-b.x,y-b.y,z-b.z)<.002);
   assert(found,'missing support component '+[i,lx,y,r]);return found;
 };
 const clash=(a,b,label)=>assert(a.y+a.h/2>b.y-b.h/2&&Math.abs(Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))<(a.d+b.d)/2,label);
 for(let i=0;i<20;i++){
   const gate=i%5===0, lintel=gate?7.24:6.47, lx=gate?2.61:2.4;
   for(const side of [-1,1]){
     clash(box(i,side*lx,3.823,21.75),box(i,side*lx,4.37,21.75),'pier course must seat under capital');
     const face=box(i,side*lx,2.73,20.982), relief=box(i,side*lx,2.73,20.931);
     assert(Math.abs(Math.hypot(face.x,face.z)-Math.hypot(relief.x,relief.z))<(face.d+relief.d)/2,'pilaster relief must overlap its backing');
     if(gate){
       const hinge=box(i,side*2.10,2.83,21.98), bracket=box(i,side*2.13,2.84,22.15);
       assert(Math.abs(Math.hypot(hinge.x,hinge.z)-Math.hypot(bracket.x,bracket.z))<(hinge.d+bracket.d)/2,'hinge plate must seat on gate bracket');
     }
   }
   const tooth=box(i,0,lintel+.012,20.815), beam=box(i,0,lintel,21.75);
   assert(Math.abs(Math.hypot(tooth.x,tooth.z)-Math.hypot(beam.x,beam.z))<(tooth.d+beam.d)/2,'dentil must seat in the beam');
   const a=i*Math.PI/10, x=21.75*Math.sin(a),z=21.75*Math.cos(a);
   const arch=result.arches.find(p=>Math.hypot(x-p.x,(gate?4.38:3.91)-p.y,z-p.z)<.002);
   assert(arch&&arch.top>lintel-.31/2,'spandrel must terminate behind lintel');
   if([0,1,2,3,5,6,7,10,11,12,13,15,16,17,19].includes(i))
     clash(box(i,0,lintel+.224,21.75),box(i,0,lintel+.56+.032,23.33),'upper gallery slab must seat over lower coping');
 }
 console.log('Foundry: play court and lamps unchanged, 20 seated arcade bays with attached reliefs and 102 grounded rocks, and no glowing floor marks.');
}finally{
 globalThis.document=previous;
}
