import assert from 'node:assert/strict';
import fs from 'node:fs';import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {HDRLoader} from './dist/vendor/addons/loaders/HDRLoader.js';
import {installIOSGraphics} from './dist/ios-graphics.js';
import {makeArena} from './dist/arena.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryMobs} from './dist/roster-runtime.js';
for(const [file,hash] of [['industrial-sunset-1k.hdr','ce8235e4b1b10b620120ceeb32eb3e80af15ea29b09a8625a4bdae647dff328d'],['qwantani-night-1k.hdr','480d67a67c8d7f8b69fe2334461b2004d7b420a61db1f68fa9043d91ee702b98']]){
const src=fs.readFileSync(new URL('./dist/lighting/'+file,import.meta.url));
assert.equal(createHash('sha256').update(src).digest('hex'),hash);
const hdr=new HDRLoader().parse(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength));assert.equal(hdr.width,1024);assert.equal(hdr.height,512);
let low=Infinity,high=0,mean=0,bright=0;for(let i=0;i<hdr.data.length;i+=4){const l=.2126*T.DataUtils.fromHalfFloat(hdr.data[i])+.7152*T.DataUtils.fromHalfFloat(hdr.data[i+1])+.0722*T.DataUtils.fromHalfFloat(hdr.data[i+2]);assert(Number.isFinite(l)&&l>=0);low=Math.min(low,l);high=Math.max(high,l);mean+=l;bright+=Number(l>1);}
assert(high/low>100&&bright>0);console.log(`${file} verified ${hdr.width}×${hdr.height}, radiance range ${low.toFixed(3)}–${high.toFixed(1)}, ${bright} samples >1`);}

const world=new T.Scene(),sun=new T.DirectionalLight(),rim=new T.DirectionalLight(),renderer={toneMappingExposure:1};world.add(sun,rim,new T.HemisphereLight());
const light=installIOSGraphics(T,world,renderer,{sun,rim,touch:true});assert.equal(light.stats().ibl,'hemisphere');assert.equal(light.stats().shadowSize,1024);light.setQuality('detail');assert.equal(light.stats().shadowSize,4096);renderer.capabilities={maxTextureSize:2048};light.setQuality('detail');assert.equal(light.stats().shadowSize,2048);delete renderer.capabilities;light.setQuality('steady');assert.equal(light.stats().shadowSize,1024);light.setWeather('foundry-midnight');assert.equal(light.stats().ibl,'hemisphere');light.invalidateGPU();assert.equal(light.update(),false);light.dispose();
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const prev=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>ctx})};
try{const arena=makeArena(T,new T.Scene());assert.equal(arena.audit.batchCount,55);assert.equal(arena.audit.instances,2617);assert.equal(arena.audit.mainTriangles,98540);assert.equal(arena.audit.shadowTriangles,33140);const normals=new Set(),rough=new Set();arena.group.traverse(o=>{const m=o.material;if(!m?.normalMap)return;assert(m.roughnessMap);assert.equal(m.normalMap.colorSpace,T.NoColorSpace);assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);normals.add(m.normalMap);rough.add(m.roughnessMap);});assert.equal(normals.size,3);assert.equal(rough.size,3);const basalt=arena.group.children.find(o=>o.name==='Eclipse floor / seamless basalt court');assert(basalt?.isInstancedMesh&&basalt.material.normalMap&&basalt.material.roughnessMap);assert(basalt.geometry.userData.arenaSurface==='floor');const a=basalt.geometry.attributes;for(let i=0;i<a.position.count;i++){assert(Math.abs(a.uv.getX(i)-a.position.getX(i)/4)<1e-6);assert(Math.abs(a.uv.getY(i)+a.position.getZ(i)/4)<1e-6)}assert.equal(arena.applyBakedFloor(),false);console.log('PBR: three shared non-color normal+roughness pairs; authored tiled basalt UV continuity and bounded Eclipse geometry.');}
finally{globalThis.document=prev;}
const read=async url=>{const b=await fs.promises.readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const roster=await loadRoster(()=>{},read,'standard');const stage=new T.Scene(),mobs=makeFoundryMobs(T,stage,roster);const patch=stage.getObjectByName('Machine contact occlusion');assert(patch?.isInstancedMesh);mobs.update(0);mobs.updateContacts();
const meta=patch.geometry.getAttribute('shadowMeta'),foot0=patch.geometry.getAttribute('shadowFoot0');assert(meta.getX(4)<meta.getX(0));assert(foot0.getW(0)>0&&foot0.getW(4)===0);assert(patch.visible);
for(const t of mobs.targets)t.group.visible=false;mobs.targets[3].group.visible=true;mobs.presentCombat(mobs.targets[3],0,0,0,100,null,0,0);mobs.updateContacts();assert(meta.getX(3)>0);for(let i=0;i<5;i++)if(i!==3)assert.equal(meta.getX(i),0);assert(patch.visible);
for(const t of mobs.targets)t.group.visible=false;mobs.updateContacts();assert.equal(patch.visible,false);assert.equal(meta.array.every(x=>x===0),true);
for(const t of mobs.targets)t.group.visible=true;mobs.update(1);mobs.updateContacts();assert(patch.visible&&meta.getX(0)>0&&meta.getX(3)>0);assert(foot0.array.every(Number.isFinite));console.log('Contacts: patrol → combat → no enemies → patrol, only visible machines, airborne attenuation and articulated feet.');
const transform=new T.Matrix4(),extent=new T.Vector3();let soleCount=0,maxFoot=0,raised=0;
for(let i=0;i<120;i++){
 mobs.update(i/30);mobs.updateContacts();
 for(let j=0;j<mobs.targets.length;j++){
  patch.getMatrixAt(j,transform);const half=extent.setFromMatrixScale(transform).x,root=mobs.targets[j].group.position;
  for(let k=0;k<4;k++){
   const f=patch.geometry.getAttribute('shadowFoot'+k);if(f.getW(j)===0)continue;
   const d=Math.max(Math.abs(f.getX(j)-root.x),Math.abs(f.getY(j)-root.z))/half;
   assert(d<.78,'sole enters plane edge fade');maxFoot=Math.max(maxFoot,d);soleCount++;raised+=Number(f.getZ(j)>.02);
  }
 }
}
assert.equal(soleCount,1200);assert(raised>0);console.log(`Contact footprint: ${soleCount} sole centers, max normalized extent ${maxFoot.toFixed(3)}, all inside unfaded plane.`);
const code=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8');assert(code.match(/mobPose\.draw\([\s\S]*?\n \}\n opponents\.updateContacts\?\.\(\);/));assert(code.includes("mode!=='auto'||filmBudget"));console.log('Safe frame gating and adaptive direct fallback markers present. CPU/lifecycle evidence, not physical GPU profiling.');
