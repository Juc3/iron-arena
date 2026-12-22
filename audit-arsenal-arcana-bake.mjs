// Exact packet vs procedural authoring: every named node, transform,
// physics-visible position, normal, UV/color, and triangle index checked.
// Missing/corrupt packets are handled by primeArcana's browser fallback.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import * as authored from './dist/arsenal-arcana.js';
const baked=await import('./dist/arsenal-arcana.js?hydrate-parity');
const report=[];const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function mutateHeader(raw,fn){
 const n=raw.readUInt32LE(8),dataStart=(12+n+3)&~3,head=JSON.parse(raw.subarray(12,12+n));
 const firstMesh=(node)=>node.mesh??node.children.map(firstMesh).find(Boolean);fn(firstMesh(head.templates[0].tree));
 const h=Buffer.from(JSON.stringify(head)),prefix=Buffer.alloc((12+h.length+3)&~3);raw.copy(prefix,0,0,8);prefix.writeUInt32LE(h.length,8);h.copy(prefix,12);
 return Buffer.concat([prefix,raw.subarray(dataStart)]);
}

function rows(root){
 const result=[];
 const walk=(n,path='')=>{
  const key=path+'/'+n.name;const model={path:key,pos:n.position.toArray(),quat:n.quaternion.toArray(),scale:n.scale.toArray(),visible:n.visible,userData:n.userData};
  if(n.isMesh){
   const g=n.geometry;model.bounds=[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()];
   model.sphere=[...g.boundingSphere.center.toArray(),g.boundingSphere.radius];model.receiveShadow=n.receiveShadow;model.castShadow=n.castShadow;
   model.mesh={};for(const k of ['position','normal','color','uv']){const a=g.attributes[k];assert(a.array.every(Number.isFinite));model.mesh[k]={hash:hash(a.array),itemSize:a.itemSize,count:a.count};}
   model.mesh.index={hash:hash(g.index.array),type:g.index.array.constructor.name,count:g.index.count};
   const p=g.attributes.position,ix=g.index;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let degenerate=0;
   for(let i=0;i<ix.count;i+=3){a.fromBufferAttribute(p,ix.getX(i));b.fromBufferAttribute(p,ix.getX(i+1));c.fromBufferAttribute(p,ix.getX(i+2));if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-22)degenerate++;}
   assert.equal(degenerate,0,'Degenerate faces in '+key);
  }
  result.push(model);n.children.forEach((ch,i)=>walk(ch,key+'['+i+']'));
 };walk(root);return result;
}
for(const id of authored.ARCANA_PROP_IDS){
 const packed=await readFile(resolve('dist/arsenal-models/arcana',id+'.'+authored.ARCANA_BAKE_REVISION+'.arcana'));
 const raw=gunzipSync(packed);
 let start=performance.now(),cpu=process.cpuUsage();const count=baked.hydrateArcanaGeometry(T,id,raw);let timing=process.cpuUsage(cpu);
 const bakeWall=performance.now()-start,bakeCPU=(timing.user+timing.system)/1000;
 let authorWall=0,authorCPU=0,nodes=0,meshes=0,triangles=0;
 for(const mirror of id==='thunder-reliquary'?[false,true]:[false]){
  start=performance.now();cpu=process.cpuUsage();const original=authored.createArcanaProp(T,id,{mirror});timing=process.cpuUsage(cpu);authorWall+=performance.now()-start;authorCPU+=(timing.user+timing.system)/1000;
  const restored=baked.createArcanaProp(T,id,{mirror}),ra=rows(original),rb=rows(restored);assert.deepEqual(rb,ra,'Bake geometry parity '+id+' '+mirror);
  nodes+=ra.length;for(const x of ra)if(x.mesh){meshes++;triangles+=x.mesh.index.count/3;}
 }
 const corrupted=Buffer.from(raw);corrupted[0]=0;assert.throws(()=>baked.hydrateArcanaGeometry(T,id,corrupted));assert.throws(()=>baked.hydrateArcanaGeometry(T,id,raw.subarray(0,40)));
 assert.throws(()=>baked.hydrateArcanaGeometry(T,id,mutateHeader(raw,m=>{m.bounds.min[0]=m.bounds.max[0]+1;})),/bounds invalid/);
 assert.throws(()=>baked.hydrateArcanaGeometry(T,id,mutateHeader(raw,m=>{m.sphere.radius=-1;})),/sphere invalid/);

 report.push({id,count,nodes,meshes,triangles,packedBytes:packed.length,rawBytes:raw.length,bakeWallMs:bakeWall,bakeCpuMs:bakeCPU,authorWallMs:authorWall,authorCpuMs:authorCPU,attributeParity:true,rejectsCorruption:true,rejectsInvalidBounds:true});
}
console.log(JSON.stringify(report,null,2));await writeFile('research/arsenal-arcana/bake-parity.json',JSON.stringify({revision:authored.ARCANA_BAKE_REVISION,rows:report,note:'Shared cloud CPU under load, not physical iPhone latency. Includes template construction only; download/decode tested in separate browser fixture.'},null,2)+'\n');
