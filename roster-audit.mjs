// Standalone CPU audit of our Blender mobile GLBs; not an official glTF validator or device benchmark.
// Binary container/chunk/accessor definitions: https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import * as THREE from './dist/vendor/three.module.min.js';
const {Matrix4,Quaternion,Vector3,Box3}=THREE;

const IDS=['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray'];
const PRIOR=/\b(?:aegis(?: guard)?|basalt scarab|ivory pilgrim|copper triarch|azure wisp)\b/i;
const REQUIRED_ARTICULATION=/(?:joint|pivot|hinge|mount|anchor|head|jaw|wing|arm|knee|leg|claw|rotor|antenna|tail|sensor|tread|bogie|mandible|shoulder|hip|elbow|tarsus|ankle)/i;
const limits={oneBytes:2_500_000,totalBytes:8_500_000,oneTriangles:24000,heroTriangles:36000,totalTriangles:90000,onePrimitives:64,totalPrimitives:220};
const range=n=>Array.from({length:n},(_,i)=>i);
const bilateral=(...terms)=>terms.flatMap(term=>['L','R'].map(side=>term+'_'+side));
const quadruped=['body',...['leg','shin','foot'].flatMap(term=>range(4).map(i=>term+'_'+i))];
const clusters={
 praetor:['hips','torso','head',...bilateral('shoulder','elbow','thigh','knee','ankle')],
 kilnback:quadruped,loomstalker:quadruped,
 trunnion:[...range(2).map(i=>'track_'+i),...range(8).map(i=>'wheel_'+i)],
 bellrook:['head',...bilateral('leg','hock','toes')],
 lanternray:bilateral('fin','rotor')
};
const root=resolve(process.argv[2]??fileURLToPath(new URL('./dist/',import.meta.url)));
const TYPES={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
const COMPONENT={5120:[1,'readInt8',127],5121:[1,'readUInt8',255],5122:[2,'readInt16LE',32767],5123:[2,'readUInt16LE',65535],5125:[4,'readUInt32LE',4294967295],5126:[4,'readFloatLE',1]};
const finite=values=>values.every(Number.isFinite);
function pick(array,i,label){
 assert.ok(Number.isInteger(i)&&i>=0&&i<array.length,`${label}: array index ${i} is invalid`);
 return array[i];
}
function vector(value,size,label){
 assert.ok(Array.isArray(value)&&value.length===size&&finite(value),`${label}: expected ${size} finite components`);
 return value;
}
async function scan(dir){
 const out=[];
 for(const row of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,row.name);
  if(row.isDirectory())out.push(...await scan(p));
  else if(row.isFile()&&/\.glb$/i.test(row.name))out.push(p);
 }
 return out;
}
function parseGLB(data){
 assert.ok(data.length>=20&&data.readUInt32LE(0)===0x46546c67,'Not a GLB (invalid magic/header)');
 assert.equal(data.readUInt32LE(4),2,'Expected GLB version 2');
 assert.equal(data.readUInt32LE(8),data.length,'Wrong GLB declared byte length');
 let offset=12;const chunks=[];
 while(offset<data.length){
  assert.ok(offset+8<=data.length,'Truncated chunk header');
  const len=data.readUInt32LE(offset),type=data.readUInt32LE(offset+4); offset+=8;
  assert.ok(len%4===0&&offset+len<=data.length,'Chunk not 4-byte aligned or outside file');
  chunks.push({type,data:data.subarray(offset,offset+len)});offset+=len;
 }
 assert.equal(chunks[0]?.type,0x4e4f534a,'JSON chunk must be first');
 assert.ok(chunks.filter(c=>c.type===0x4e4f534a).length===1,'Expected exactly one JSON chunk');
 const bin=chunks.find(c=>c.type===0x004e4942)?.data;
 assert.ok(bin&&chunks[1].type===0x004e4942&&chunks.filter(c=>c.type===0x004e4942).length===1,'Expected one embedded BIN chunk second');
 const gltf=JSON.parse(chunks[0].data.toString('utf8'));
 assert.equal(gltf.asset?.version,'2.0','Missing glTF 2.0 asset declaration');
 assert.match(gltf.asset?.generator??'',/Blender/i,'Generator does not identify Blender glTF export');
 assert.ok(gltf.buffers?.length===1&&!gltf.buffers[0].uri,'Mobile GLB must be self-contained');
 assert.ok(gltf.buffers[0].byteLength<=bin.length&&bin.length-gltf.buffers[0].byteLength<=3,'BIN length disagrees with declared buffer size');
 assert.ok((gltf.images??[]).every(image=>!image.uri&&Number.isInteger(image.bufferView)),'Images must be embedded');
 return {gltf,bin};
}
function accessorReader(gltf,bin){
 const cache=new Map();
 return index=>{
  if(cache.has(index))return cache.get(index);
  const a=pick(gltf.accessors,index,'accessor'),v=pick(gltf.bufferViews,a.bufferView,'view');
  assert.equal(v.buffer,0,'Unexpected external or second glTF buffer');
  assert.ok(!a.sparse,'Unexpected sparse accessor in the mobile export');
  const comps=TYPES[a.type],record=COMPONENT[a.componentType];
  assert.ok(comps&&record&&Number.isInteger(a.count)&&a.count>0,'Invalid accessor schema');
  const [width,get,max]=record;
  const packed=width*comps,stride=v.byteStride??packed,local=a.byteOffset??0,viewStart=v.byteOffset??0;
  const first=viewStart+local;
  assert.ok([viewStart,local,v.byteLength,stride].every(n=>Number.isInteger(n)&&n>=0)&&stride>=packed,'Invalid accessor offsets/stride');
  assert.ok(first%width===0&&local+(a.count-1)*stride+packed<=v.byteLength&&viewStart+v.byteLength<=gltf.buffers[0].byteLength,'Accessor spills past buffer view');
  const values=new Float64Array(a.count*comps);
  for(let i=0;i<a.count;i++)for(let j=0;j<comps;j++){
   const raw=bin[get](first+i*stride+j*width);
   values[i*comps+j]=a.normalized?Math.max(-1,raw/max):raw;
  }
  assert.ok(values.every(Number.isFinite),'Accessor contains NaN/Infinity');
  const result={...a,comps,values};cache.set(index,result);return result;
 };
}
const triplet=(target,data,i)=>target.set(data[i*3],data[i*3+1],data[i*3+2]);
function validateMeshes(gltf,accessor,label){
 assert.ok(Array.isArray(gltf.meshes)&&gltf.meshes.length>=3,`${label}: too few mesh clusters`);
 assert.ok(Array.isArray(gltf.materials)&&gltf.materials.length>=3,`${label}: too few materials`);
 const mats=new Set(),meshInfo=[];
 for(const [meshIndex,mesh] of gltf.meshes.entries()){
  let primitives=0,triangles=0,degenerate=0;
  const positions=[];
  for(const p of mesh.primitives){
   assert.equal(p.mode??4,4,`${label}: expected triangle list`);
   const position=accessor(p.attributes.POSITION),normal=accessor(p.attributes.NORMAL);
   assert.equal(position.type,'VEC3');assert.equal(normal.type,'VEC3');assert.equal(normal.count,position.count);
   const material=pick(gltf.materials,p.material,'material');mats.add(p.material);
   const factors=material.pbrMetallicRoughness;
   for(const value of [factors?.roughnessFactor,factors?.metallicFactor].filter(i=>i!==undefined)){
    assert.ok(Number.isFinite(value)&&value>=0&&value<=1,'Material coefficient outside [0,1]');
   }
   for(const a of ['baseColorFactor','emissiveFactor']){
    const f=a==='baseColorFactor'?factors?.[a]:material[a];
    if(f!==undefined)assert.ok(vector(f,a==='baseColorFactor'?4:3,a).every(x=>x>=0&&x<=1),`${a} outside [0,1]`);
   }
   if(p.attributes.TEXCOORD_0!==undefined){
    const uv=accessor(p.attributes.TEXCOORD_0);
    assert.equal(uv.type,'VEC2');assert.equal(uv.count,position.count);
   }else assert.ok(!factors?.baseColorTexture&&!factors?.metallicRoughnessTexture&&!material.normalTexture,
      `${label}: texture missing UVs`);
   let maxError=0;
   for(let i=0;i<normal.values.length;i+=3){
    maxError=Math.max(maxError,Math.abs(Math.hypot(normal.values[i],normal.values[i+1],normal.values[i+2])-1));
   }
   assert.ok(maxError<.045,`${label}: non-unit normals (max error ${maxError})`);
   const indices=p.indices===undefined?null:accessor(p.indices);
   if(indices)assert.ok(indices.type==='SCALAR'&&[5121,5123,5125].includes(indices.componentType)&&!indices.normalized,'Invalid indices schema');
   const count=indices?.count??position.count;
   assert.equal(count%3,0);
   const a=new Vector3(),b=new Vector3(),c=new Vector3();
   for(let i=0;i<count;i+=3){
    const tri=indices?indices.values.subarray(i,i+3):[i,i+1,i+2];
    for(const vertex of tri)assert.ok(vertex>=0&&vertex<position.count,'Index references nonexistent vertex');
    triplet(a,position.values,tri[0]);triplet(b,position.values,tri[1]);triplet(c,position.values,tri[2]);
    if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-20)degenerate++;
   }
   primitives++;triangles+=count/3;positions.push(position.values);
  }
  assert.ok(triangles>0,`Mesh ${meshIndex} empty`);
  assert.ok(degenerate/triangles<.01,`${label}: mesh ${meshIndex} (${mesh.name??'unnamed'}) has ${degenerate}/${triangles} collapsed-area triangles (>1%)`);
  meshInfo.push({primitives,triangles,degenerate,positions});
 }
 assert.ok(mats.size>=3,`${label}: less than three material slots actually used`);
 return {meshInfo,mats:mats.size};
}
function validateHierarchy(gltf,meshInfo,label){
 assert.ok(gltf.nodes?.length>=5,`${label}: too few nodes`);
 const scene=pick(gltf.scenes,gltf.scene??0,'scene'),seen=new Set();
 let triangles=0,degenerate=0,primitives=0,meshNodes=0;
 const joints=new Set(),namedPivots=new Set(),nodeNames=new Set(),b=new Box3(),v=new Vector3();
 const required=(idx)=>{
  const node=pick(gltf.nodes,idx,'node');
  assert.ok(!seen.has(idx),`${label}: cyclic/multiply-parented scene node ${idx}`);
  seen.add(idx);return node;
 };
 function walk(idx,parent){
  const node=required(idx),labelNode=node.name||`node ${idx}`;
  assert.doesNotMatch(labelNode,PRIOR,`${label}: old roster reuse visible in name`);
  if(REQUIRED_ARTICULATION.test(labelNode))joints.add(labelNode);
  if(node.name) nodeNames.add(node.name);
  if(node.children?.length&&node.name&&node.mesh===undefined)namedPivots.add(node.name);
  let transform=new Matrix4();
  if(node.matrix){
   assert.ok(!node.translation&&!node.rotation&&!node.scale,`${labelNode} mixes matrix and TRS`);
   transform.fromArray(vector(node.matrix,16,labelNode));
  }else{
   const t=vector(node.translation??[0,0,0],3,labelNode),q=vector(node.rotation??[0,0,0,1],4,labelNode),s=vector(node.scale??[1,1,1],3,labelNode);
   assert.ok(Math.abs(Math.hypot(...q)-1)<.015,`${labelNode}: invalid quaternion norm`);
   assert.ok(s.every(x=>Math.abs(x)>1e-6),`${labelNode}: collapsed object scale`);
   transform.compose(new Vector3(...t),new Quaternion(...q),new Vector3(...s));
  }
  transform.premultiply(parent);
  assert.ok(finite(transform.elements),`${labelNode}: invalid global matrix`);
  if(node.mesh!==undefined){
   const mesh=pick(meshInfo,node.mesh,'mesh');
   triangles+=mesh.triangles;primitives+=mesh.primitives;degenerate+=mesh.degenerate;meshNodes++;
   for(const positions of mesh.positions)for(let i=0;i<positions.length/3;i++){
    triplet(v,positions,i).applyMatrix4(transform);
    assert.ok(finite([v.x,v.y,v.z]),`${labelNode}: invalid transformed position`);
    b.expandByPoint(v);
   }
  }
  for(const kid of node.children??[])walk(kid,transform);
 }
 for(const n of scene.nodes??[])walk(n,new Matrix4());
 assert.ok(meshNodes>=3&&!b.isEmpty(),`${label}: incomplete scene`);
 assert.ok(joints.size>=2||namedPivots.size>=3,`${label}: missing named articulation nodes`);
 for(const name of clusters[label])assert.ok(nodeNames.has(name),`${label}: missing runtime articulation node ${name}`);
 const size=b.getSize(new Vector3()),diagonal=size.length();
 assert.ok(diagonal>=.5&&diagonal<=20&&size.y>=.12,`${label}: implausible global size ${size.toArray()}`);
 return {triangles,degenerate,primitives,meshNodes,joints:joints.size,namedPivots:namedPivots.size,size:size.toArray(),min:b.min.toArray(),max:b.max.toArray()};
}
function filenameMatches(file,id){
 return (new RegExp(`(?:^|[-_.])${id}(?:[-_.]|$)`,'i')).test(basename(file));
}
const files=await scan(root),reports=[],hashes=new Set();
let failed=0;
for(const id of IDS){
 try{
  // Higher tiers are independently audited by detail-audit.mjs and audit-roster-ultra.mjs.
  const candidates=files.filter(f=>!/[\\/]roster[\\/](?:detail|ultra)[\\/]/i.test(f)&&filenameMatches(f,id));
  const mobile=candidates.filter(f=>!/(?:master|desktop|cinematic)/i.test(basename(f)));
  assert.equal(mobile.length,1,`Expected exactly one mobile GLB for ${id}; found ${mobile.length}`);
  const file=mobile[0],data=await readFile(file);
  const digest=createHash('sha256').update(data).digest('hex');
  assert.ok(!hashes.has(digest),`${id}: duplicate asset bytes`);hashes.add(digest);
  const {gltf,bin}=parseGLB(data),accessor=accessorReader(gltf,bin);
  const names=[...gltf.nodes,...gltf.meshes,...gltf.materials].map(n=>n.name??'').join(' ');
  assert.doesNotMatch(names,PRIOR,`${id}: old roster label present in generated assets`);
  const {meshInfo,mats}=validateMeshes(gltf,accessor,id);
  const summary=validateHierarchy(gltf,meshInfo,id);
  const record={id,bytes:data.length,mats,meshDefinitions:meshInfo.length,...summary};reports.push(record);
  console.log(`INFO  ${id}: ${summary.triangles.toLocaleString('en-US')} tris · ${summary.primitives} batches · ${mats} mats · ${summary.meshNodes} mesh nodes · ${summary.joints} named articulation matches / ${summary.namedPivots} named pivots · ${Math.round(data.length/1024)} KiB · ${id==='praetor'?'separate rig chunks':summary.size.map(n=>n.toFixed(2)).join('×')+' m'} · ${summary.degenerate} zero-area triangles`);
  const triLimit=id==='praetor'?limits.heroTriangles:limits.oneTriangles;
  assert.ok(record.bytes<=limits.oneBytes&&record.triangles<=triLimit&&record.primitives<=limits.onePrimitives,`${id} exceeds individual mobile art caps (2.5 MB / ${triLimit/1000}K triangles / 64 batches)`);
  console.log(`PASS  ${id} GLB and mobile caps`);
 }catch(error){failed++;console.error(`FAIL  ${id}: ${error.message}`);}
}
if(reports.length===IDS.length){
 try{
  const signature=new Set(reports.map(r=>r.size.map(n=>n.toFixed(2)).join('/')));
  assert.equal(signature.size,IDS.length,'Duplicate cast bounds signatures');
  const sum=key=>reports.reduce((n,x)=>n+x[key],0);
  const total={bytes:sum('bytes'),triangles:sum('triangles'),primitives:sum('primitives')};
  assert.ok(total.bytes<=limits.totalBytes&&total.triangles<=limits.totalTriangles&&total.primitives<=limits.totalPrimitives,'Cast exceeds 8.5 MB / 90K triangles / 220 batches');
  console.log(`PASS  Cast total: ${total.triangles.toLocaleString('en-US')} triangles, ${total.primitives} batches, ${(total.bytes/1024**2).toFixed(2)} MiB; six distinct bounds and unique files`);
 }catch(error){failed++;console.error(`FAIL  Cast: ${error.message}`);}
}
if(IDS.every(id=>files.some(f=>filenameMatches(f,id)))){
 try{
  const {loadRoster}=await import('./dist/roster-assets.js');
  const {makeFoundryHero,makeFoundryMobs}=await import('./dist/roster-runtime.js');
  let maxOpen=0,open=0;
  const done=[];
  const roster=await loadRoster((count,total,id)=>{
   assert.equal(total,6);assert.equal(count,done.length+1);done.push(id);
  },async(url)=>{
   open++;maxOpen=Math.max(open,maxOpen);
   try{return Uint8Array.from(await readFile(url)).buffer;}
   finally{open--;}
  });
  assert.deepEqual(done.sort(),[...IDS].sort(),'Loader omitted or duplicated a roster asset');
  assert.ok(maxOpen>0&&maxOpen<=3,`Roster decode queue started ${maxOpen} parallel reads`);
  const hero=makeFoundryHero(THREE,roster.praetor);
  const mobs=makeFoundryMobs(THREE,new THREE.Scene(),roster);
  assert.equal(mobs.targets.length,5);
  const bbox=(object)=>{object.updateMatrixWorld(true);return new Box3().setFromObject(object,true);};
  const base=bbox(hero.group);
  assert.ok(base.min.y>-.08&&base.min.y<.08&&base.max.y>2.0&&base.max.y<2.65,'Runtime hero rig stance/scale outside bounds');
  const footprint=(object)=>{const b=bbox(object);return [...b.min,...b.max];};
  const standby=footprint(hero.group);
  const idle={phase:0,move:0,roll:null,time:0,grounded:true};
  const pose=(value)=>{hero.pose(value);return footprint(hero.group);};
  for(let i=0;i<=12;i++){
   const shape=pose({...idle,phase:i/12*Math.PI*2,move:1,time:i/12});
   assert.ok(shape.every(Number.isFinite)&&shape[1]>-.14&&shape[1]<.15,'Walking produced invalid or excessive floor offset');
  }
  const tuck=pose({...idle,roll:.40});
  assert.ok(tuck.some((v,i)=>Math.abs(v-standby[i])>.07),'Runtime roll did not change pose');
  assert.deepEqual(pose(idle),standby,'Hero pose does not reset cleanly');
  const joins={kilnback:[4,0,0,0],loomstalker:[4,0,0,0],trunnion:[0,8,0,0],bellrook:[2,0,0,0],lanternray:[0,0,2,2]};
  const yMin=Object.fromEntries(mobs.targets.map(t=>[t.id,Infinity]));
  const sample=()=>{
   const out=[];
   for(const r of mobs.rigs){
    const target=r.t,expected=joins[target.id];
    assert.deepEqual([r.chains.length,r.wheels.length,r.rotors.length,r.fins.length],expected,`${target.id}: missing mounted runtime pivot`);
    assert.ok(finite([target.x,target.z,target.height,target.radius]),`${target.id}: nonfinite lock target`);
    assert.ok(Math.hypot(target.x,target.z)+target.radius<18,`${target.id}: outside training ring`);
    assert.ok(!PRIOR.test(target.name),`${target.id}: old roster label visible`);
    assert.ok(Math.abs(target.group.position.x-target.x)<1e-7&&Math.abs(target.group.position.z-target.z)<1e-7,`${target.id}: visual and lock anchors disagree`);
    const box=bbox(target.group);
    assert.ok(finite([...box.min,...box.max])&&box.min.y>-.27,`${target.id}: nonfinite pose or floor penetration beyond 27 cm`);
    yMin[target.id]=Math.min(yMin[target.id],box.min.y);
    out.push([...box.min,...box.max]);
   }
   for(let i=0;i<mobs.targets.length;i++)for(let j=i+1;j<mobs.targets.length;j++){
    const [a,b]=[mobs.targets[i],mobs.targets[j]];
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>a.radius+b.radius,`${a.id}/${b.id}: patrol lock envelopes overlap`);
   }
   return out;
  };
  mobs.update(7.25);
  const first=sample();
  for(let i=0;i<=120;i++){mobs.update(i*.5);sample();}
  mobs.update(7.25);const replay=sample();
  for(let i=0;i<first.length;i++)for(let j=0;j<first[i].length;j++)
   assert.ok(Math.abs(first[i][j]-replay[i][j])<1e-6,`${mobs.targets[i].id}: patrol replay changed at same time`);
  console.log(`PASS  Runtime GLTFLoader mounted 6 models with max ${maxOpen} reads, Praetor stance ${base.max.y.toFixed(2)} m; five isolated deterministic patrols; minimum floor heights (m) ${Object.entries(yMin).map(([id,y])=>id+' '+y.toFixed(3)).join(', ')}`);
 }catch(error){failed++;console.error(`FAIL  Runtime: ${error.message}`);}
}
console.log(`${IDS.length} requested models. Structural checks only; actual Safari decode, draw timing, and iPhone thermals are not measured here.`);
process.exitCode=failed?1:0;
