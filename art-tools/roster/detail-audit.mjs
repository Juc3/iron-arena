import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../../dist/vendor/addons/loaders/GLTFLoader.js';
import {Box3,Vector3} from '../../dist/vendor/three.module.min.js';

const ROOT=new URL('../../dist/roster/',import.meta.url);
const IDS=['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const gltf=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
const read=(id,variant='')=>readFile(new URL(variant+id+'.glb',ROOT));
const loader=new GLTFLoader();
const load=b=>loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),ROOT.href);
const meshes=(root)=>{
 const map=new Map();
 function walk(node,path){
  assert.ok(node.matrix.toArray().every(Number.isFinite),`${path}: invalid transform`);
  if(node.isMesh){
   assert.ok(!map.has(path),`${path} duplicate`);
   map.set(path,node);
  }
  node.children.forEach((k,i)=>walk(k,path+'/'+i+':'+k.name));
 }
 root.updateMatrixWorld(true);walk(root,root.name);
 return map;
};
const sameValues=(a,b,id)=>{
 assert.ok(a&&b,id+' missing attribute');
 assert.equal(a.itemSize,b.itemSize);
 assert.ok(b.count>=a.count);
 for(let j=0;j<a.array.length;j++)assert.equal(b.array[j],a.array[j],`${id} original vertex attribute changed ${j}`);
};
function quality(mesh,label){
 const {geometry:g}=mesh, position=g.getAttribute('position'),normal=g.getAttribute('normal');
 assert.equal(position.count,normal.count);
 assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite),`${label} bad values`);
 for(let i=0;i<normal.count;i++)assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<.045,`${label}: bad normal ${i}`);
 for(const name of ['uv','uv1','color']){
  const x=g.getAttribute(name);
  if(x)assert.ok(x.count===position.count&&x.array.every(Number.isFinite),`${label}: invalid ${name}`);
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 const count=g.index?.count??position.count;
 assert.equal(count%3,0);
 const ix=i=>g.index?.getX(i)??i;
 for(let i=0;i<count;i+=3){
  const A=ix(i),B=ix(i+1),C=ix(i+2);
  assert.ok([A,B,C].every(j=>j<position.count&&j>=0),`${label}: bad index`);
  a.fromBufferAttribute(position,A);b.fromBufferAttribute(position,B);c.fromBufferAttribute(position,C);
  const bs=b.sub(a),cs=c.sub(a);
  assert.ok(bs.cross(cs).lengthSq()>1e-20,`${label}: collapsed triangle ${i/3}`);
 }
 return count/3;
}
let bytes=0,triangles=0,batches=0,failed=0;
for(const id of IDS){
 try{
  const base=await read(id),detail=await read(id,'detail/');
  const jsBase=gltf(base),jsDetail=gltf(detail);
  for(const key of ['nodes','scene','scenes','materials','asset'])assert.deepEqual(jsDetail[key],jsBase[key]);
  assert.deepEqual(jsDetail.meshes.map(m=>[m.name,m.primitives.map(x=>x.material)]),jsBase.meshes.map(m=>[m.name,m.primitives.map(x=>x.material)]));
  const initial=(await load(base)).scene, refined=(await load(detail)).scene;
  const map0=meshes(initial),map1=meshes(refined);
  assert.deepEqual([...map1.keys()],[...map0.keys()],`${id}: hierarchy paths changed in runtime loader`);
  let t0=0,t1=0,larger=0;
  for(const [path,original] of map0){
   const fine=map1.get(path);
   assert.equal(original.material.name,fine.material.name,path+' material name changed');
   assert.deepEqual(fine.matrix.toArray(),original.matrix.toArray(),path+' moved in rest pose');
   assert.deepEqual(Object.keys(fine.geometry.attributes).sort(),Object.keys(original.geometry.attributes).sort(),path+' attributes changed');
   for(const name of Object.keys(original.geometry.attributes))sameValues(original.geometry.attributes[name],fine.geometry.attributes[name],path+'/'+name);
   t0+=quality(original,path+'/base');t1+=quality(fine,path+'/detail');
   original.geometry.computeBoundingBox();fine.geometry.computeBoundingBox();
   const b0=original.geometry.boundingBox,b1=fine.geometry.boundingBox;
   if(!b0.equals(b1))larger++;
   const extra=Math.max(...b0.min.toArray().map((x,i)=>x-b1.min.getComponent(i)),...b1.max.toArray().map((x,i)=>x-b0.max.getComponent(i)));
   assert.ok(extra>=0&&extra<=.024001,`${path}: relief proximity ${extra} m exceeds 24mm`);
  }
  assert.equal(t1,t0*2,`${id}: expected exact 2x`);
  const full=new Box3().setFromObject(refined,true);
  assert.ok(!full.isEmpty()&&full.min.toArray().every(Number.isFinite)&&full.max.toArray().every(Number.isFinite));
  bytes+=detail.length;triangles+=t1;batches+=map1.size;
  console.log(`PASS ${id} ${t0} → ${t1} tris, ${map1.size} identical mesh paths/material slots, ${larger} relief changes to local extents, ${detail.length} B sha256=${hash(detail)}`);
 }catch(e){failed++;console.error(`FAIL ${id}: ${e.message}`);}
}
console.log(`Detail totals: ${triangles} tris, ${batches} batches, ${bytes} bytes (${(bytes/1048576).toFixed(2)} MiB); exact original indexed attribute values, finite new geometry, runtime path parity. No physical iPhone/GPU claim.`);
process.exitCode=failed?1:0;
