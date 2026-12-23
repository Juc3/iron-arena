import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';
import {makeArenaHorizon} from './dist/arena-horizon.js';
import {installIsoCutaway} from './dist/isometric.js';
import {makeArtStyles} from './dist/art-styles.js';
const source=JSON.parse(fs.readFileSync(new URL('./dist/lighting/ECLIPSE-PHOTO-SOURCES.json',import.meta.url)));
function dimensions(b){
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
   for(let k=12;k+8<b.length;){const id=b.toString('ascii',k,k+4),n=b.readUInt32LE(k+4),i=k+8;
     if(id==='VP8X')return[b.readUIntLE(i+4,3)+1,b.readUIntLE(i+7,3)+1];
     if(id==='VP8L'){assert.equal(b[i],0x2f);const x=b.readUInt32LE(i+1);return[(x&0x3fff)+1,((x>>>14)&0x3fff)+1];}
     if(id==='VP8 '){assert.equal(b[i+3],0x9d);assert.equal(b[i+4],1);assert.equal(b[i+5],0x2a);return[b.readUInt16LE(i+6)&0x3fff,b.readUInt16LE(i+8)&0x3fff];}
     k=i+n+(n&1);
   }
 }
 if(b[0]===255&&b[1]===216){
   let i=2;while(i+4<b.length){
    while(b[i]===255)i++;const marker=b[i++];if(marker===0xd8||marker===0xd9)continue;
    const n=b.readUInt16BE(i);
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return[b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
    i+=n;
   }
 }
 throw Error('No image dimensions');
}
let bytes=0,files=0;
for(const row of source){
 assert(row.authors&&row.url.startsWith('https://polyhaven.com/a/'));assert.equal(Object.keys(row.derivedFiles).length,3);
 for(const [file,meta] of Object.entries(row.derivedFiles)){
   const b=fs.readFileSync(new URL('./dist/lighting/'+file,import.meta.url));assert.equal(b.length,meta.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),meta.sha256);assert.deepEqual(dimensions(b),[1024,1024]);bytes+=b.length;files++;
 }
}
assert.equal(files,12);
console.log('Photo assets:',files,'1024×1024 files, source metadata and exact SHA256 verified, encoded bytes',bytes,'decoded RGBA8+full mips approximately 64 MiB.');

globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
globalThis.Image=function(){};
const load=T.TextureLoader.prototype.load;
function mockLoader(bad=null){
 T.TextureLoader.prototype.load=function(url,done,_,error){
   const t=new T.Texture({width:url.includes('eclipse-metal-color.webp')?512:url.includes(bad??'NOFAIL')?512:1024,height:url.includes('eclipse-metal-color.webp')?512:1024});
   setTimeout(()=>done(t),0);return t;
 };
}
const allSlots=['map','normalMap','roughnessMap','aoMap','metalnessMap'];
mockLoader();
const world=new T.Scene(),arena=makeArena(T,world);const exterior=makeArenaHorizon(T,arena.group);
const allMat=new Set(),oldTextures=new Map();
arena.group.traverse(o=>{if(o.material?.isMeshStandardMaterial)allMat.add(o.material);});
for(const m of allMat)for(const slot of allSlots){
 const t=m[slot];if(!t?.userData?.eclipsePhotoAsset&&t?.name!=='eclipse-metal-color.webp')continue;
 if(!oldTextures.has(t)){const item={slots:[],disposed:0};oldTextures.set(t,item);t.addEventListener('dispose',()=>item.disposed++);}
 oldTextures.get(t).slots.push([m,slot]);
}
await arena.textureReady;
assert.equal(arena.textureStats().architecture.decoded,9);assert.equal(arena.textureStats().floor.decoded,3);
const callbacks=[];while(arena.applyBakedFloor(t=>callbacks.push(t))){}
assert.equal(callbacks.length,13);assert.equal(oldTextures.size,13);
for(const [old,item] of oldTextures){
 assert.equal(item.disposed,1);
 const [first,s0]=item.slots[0],t2=first[s0];assert.notEqual(old,t2);assert.notEqual(old.source,t2.source);
 for(const [m,slot] of item.slots){
  const t=m[slot];assert.equal(t,t2);assert.equal(t.colorSpace,old.colorSpace);assert.deepEqual(t.repeat.toArray(),old.repeat.toArray());assert.equal(t.wrapS,old.wrapS);assert.equal(t.image.width,old.name==='eclipse-metal-color.webp'?512:1024);
 }
 assert(callbacks.includes(t2));
}
const floor=arena.group.children.find(x=>x.name==='Eclipse floor / seamless basalt court');
let apron;arena.group.traverse(o=>{if(o.name.startsWith('Continuous basalt apron'))apron=o;});
assert(apron&&floor);for(const slot of ['map','normalMap','roughnessMap','aoMap'])assert.equal(floor.material[slot],apron.material[slot]);
const inlay=arena.group.children.find(x=>x.name==='Eclipse floor / pale sunwheel and laurel seal');
assert(inlay);
for(const slot of ['map','normalMap','roughnessMap','aoMap'])assert.equal(inlay.material[slot],floor.material[slot]);
assert.equal(inlay.material.emissive.getHex(),0);
const patinaCode={fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}};
inlay.material.onBeforeCompile(patinaCode,null);
assert(patinaCode.fragmentShader.includes('float mineralPatina'));
assert(!patinaCode.fragmentShader.includes('#include <map_fragment>'));
const style=makeArtStyles(T,{arena});
const celPatinaCode={fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}};
inlay.material.onBeforeCompile(celPatinaCode,null);
assert(celPatinaCode.fragmentShader.includes('float mineralPatina')&&celPatinaCode.fragmentShader.includes('ironCelEnabled'));
assert(inlay.material.customProgramCacheKey().includes('eclipse-mineral-patina-v1|iron-cel'));
for(const name of ['Eclipse · sentinel tarnished silver alloy','Eclipse · sentinel antique bronze edging']){
 const m=[...allMat].find(m=>m.name===name);assert(m&&m.map&&m.roughnessMap&&m.normalMap);
 const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}};
 m.onBeforeCompile(shader,null);
 assert(shader.fragmentShader.includes('float alloyLuma')&&shader.vertexShader.includes('eclipsePhotoUVMode'));
 assert(shader.fragmentShader.includes('ironCelEnabled'));
 assert(m.customProgramCacheKey().includes('eclipse-metric-atlas-v2|sentinel-antique-alloy-v1|iron-cel'));
}
assert.deepEqual(floor.material.map.repeat.toArray(),[4/3,4/3]);
assert.equal(arena.textureStats().floor.loaded,3);assert.equal(arena.textureStats().architecture.loaded,9);assert.equal(arena.textureStats().floor.metal,'applied');
console.log('Texture replacement:',oldTextures.size,'GPU identities,', [...oldTextures.values()].reduce((n,v)=>n+v.slots.length,0),'slots, all old textures disposed once, cloned apron shares exact maps; no dimension mutation.');

mockLoader('floor-normal');
const failedArena=makeArena(T,new T.Scene());await failedArena.textureReady;let failedUploads=0;while(failedArena.applyBakedFloor())failedUploads++;
assert.equal(failedUploads,12);assert.deepEqual(failedArena.textureStats().floor.failed,['floor-normal']);assert.equal(failedArena.textureStats().floor.loaded,2);
T.TextureLoader.prototype.load=load;
console.log('Invalid image-size path: 12 valid maps applied, wrong-size normal rejected and counted failed, no loading deadlock.');

const rolled=new T.Matrix4(),p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],pos=[new T.Vector3(),new T.Vector3(),new T.Vector3()],n=new T.Vector3(),uva=[new T.Vector2(),new T.Vector2(),new T.Vector2()],dx=new T.Vector3(),dy=new T.Vector3(),cross=new T.Vector3();
const results=new Map();
function project(v,n,uv,out,mt,mode){
 const e=mt.elements, sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),sz=Math.hypot(e[8],e[9],e[10]),
  ox=(e[12]*e[0]+e[13]*e[1]+e[14]*e[2])/sx,
  oy=(e[12]*e[4]+e[13]*e[5]+e[14]*e[6])/sy,
  oz=(e[12]*e[8]+e[13]*e[9]+e[14]*e[10])/sz;
 if(mode){const k=Math.max(sx,sy,sz);out.set((uv.x-.5)*k+ox,(uv.y-.5)*k+oy);return;}
 const x=v.x*sx+ox,y=v.y*sy+oy,z=v.z*sz+oz,a=Math.abs(n.x),b=Math.abs(n.y),c=Math.abs(n.z);
 if(a>=b&&a>=c)out.set(-Math.sign(n.x)*z,y);else if(b>=c)out.set(x,-Math.sign(n.y)*z);else out.set(Math.sign(n.z)*x,y);
}
const uvTmp=new T.Vector2();
arena.group.traverse(o=>{
 const meta=o.material?.userData?.eclipsePhotoSurface;if(!meta?.metric)return;
 const g=o.geometry,pa=g.getAttribute('position'),na=g.getAttribute('normal'),ua=g.getAttribute('uv'),ix=g.index,mode=g.userData.eclipsePhotoUVMode.mode;
 assert(g.getAttribute('eclipsePhotoUVMode')?.count===pa.count);
 assert.equal(o.material.map.repeat.x,1/meta.tileMetres);
 const name=o.material.name,s=results.get(name)??{id:meta.id,tri:0,bad:0,area:0,badArea:0,maximum:0};results.set(name,s);
 for(let j=0;j<o.count;j++){o.getMatrixAt(j,rolled);
  for(let k=0;k<(ix?.count??pa.count);k+=3){
   for(let q=0;q<3;q++){
    const idx=ix?ix.getX(k+q):k+q;pos[q].fromBufferAttribute(pa,idx);n.fromBufferAttribute(na,idx);uvTmp.fromBufferAttribute(ua,idx);
    p[q].copy(pos[q]).applyMatrix4(rolled);project(pos[q],n,uvTmp,uva[q],rolled,mode);
   }
   const area=cross.crossVectors(dx.subVectors(p[1],p[0]),dy.subVectors(p[2],p[0])).length();if(area<=1e-7)continue;
   const det=Math.abs((uva[1].x-uva[0].x)*(uva[2].y-uva[0].y)-(uva[1].y-uva[0].y)*(uva[2].x-uva[0].x)),ratio=det/area;
   assert(Number.isFinite(ratio));s.tri++;s.area+=area;s.maximum=Math.max(s.maximum,ratio);if(ratio>2||ratio<.05){s.bad++;s.badArea+=area;}
  }
 }
});
for(const [name,q] of results){
 const pct=100*q.badArea/q.area;if(q.id==='masonry'||q.id==='cutstone')assert.equal(q.bad,0);
 else assert(pct<6,'Hardware UV area stretch >6%: '+name);
 console.log('UV metric',name,q.tri,'triangles, >2× / <.05× area distortion',pct.toFixed(3)+'%', 'max ratio',q.maximum.toFixed(2));
}
console.log('PASS: scanned material provenance, safe map rebind/clone/failure, planar stone texture density and curved authored unwrap.');
