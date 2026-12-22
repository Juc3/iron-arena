// File and runtime-binding checks. This does not measure device GPU performance.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as Three from './dist/vendor/three.module.min.js';
import {applyArmorMaterials,ARMOR_MAPS,MATERIAL_MAP_EDGE,ARMOR_ORM_EDGE} from './dist/armor-materials.js';

const sig=(b,n)=>b.subarray(0,n).toString('ascii');
function imageSize(b,suffix){
 if(suffix==='png'){
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  return [b.readUInt32BE(16),b.readUInt32BE(20)];
 }
 assert.equal(sig(b,4),'RIFF');
 assert.equal(b.subarray(8,12).toString('ascii'),'WEBP');
 const kind=b.subarray(12,16).toString('ascii');
 if(kind==='VP8L'){
  assert.equal(b[20],0x2f);
  const bits=b.readUInt32LE(21);
  return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];
 }
 if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
 assert.equal(kind,'VP8 ');
 assert.equal(b.subarray(23,26).toString('hex'),'9d012a');
 return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
}
let bytes=0;
for(const type of ARMOR_MAPS)for(const [suffix,edge] of [
 ['color.webp',MATERIAL_MAP_EDGE],['normal.png',MATERIAL_MAP_EDGE],['orm.webp',ARMOR_ORM_EDGE]
]){
 const b=readFileSync(new URL('./dist/art-materials/'+type+'-'+suffix,import.meta.url));
 assert.deepEqual(imageSize(b,suffix.split('.')[1]),[edge,edge]);
 assert(b.length<280_000,'single texture exceeds phone transfer budget');
 bytes+=b.length;
}
assert(bytes<650_000,'six shared texture files exceed transfer cap');
for(const touch of [false,true]){
 const entries=[];
 class Loader{load(url){const t=new Three.Texture();entries.push([url,t]);return t;}}
 const T={...Three,TextureLoader:Loader},root=new T.Group();
 const ceramic=new T.MeshStandardMaterial({metalness:.2}),alloy=new T.MeshStandardMaterial({metalness:.8});
 const box=()=>new T.BoxGeometry();
 for(const m of [ceramic,alloy,ceramic,alloy])root.add(new T.Mesh(box(),m));
 const armor=applyArmorMaterials(T,[root],{touch,loadTextures:true});
 assert.equal(armor.stats().maps,6);
 assert.equal(armor.stats().mapped,4);
 assert.equal(armor.stats().batches,2);
 assert.equal(root.children[0].material,root.children[2].material);
 assert.equal(root.children[1].material,root.children[3].material);
 for(const [url,t] of entries){
  assert(t.generateMipmaps);
  assert.equal(t.wrapS,T.RepeatWrapping);
  assert.equal(t.minFilter,T.LinearMipmapLinearFilter);
  assert.equal(t.magFilter,T.LinearFilter);
  assert.equal(t.anisotropy,url.endsWith('color.webp')?(touch?4:8):(touch?2:4));
  assert.equal(t.colorSpace,url.endsWith('color.webp')?T.SRGBColorSpace:T.NoColorSpace);
 }
 for(const m of [root.children[0].material,root.children[1].material]){
  assert(m.map?.isTexture&&m.normalMap?.isTexture&&m.aoMap?.isTexture);
  assert.equal(m.aoMap,m.roughnessMap);assert.equal(m.aoMap,m.metalnessMap);
 }
}
console.log('Sharp armor: 2 native 1024² colors, 2 native 1024² tangent normals, 2 packed 512² surfaces; '+bytes.toLocaleString()+' total bytes, color spaces and shared texture bindings verified.');

const originalImageData=globalThis.ImageData;
try{
 globalThis.ImageData=class {constructor(data,width,height){Object.assign(this,{data,width,height});}};
 const loads=[];
 class DeferredLoader{load(url,success,progress,error){loads.push({url,success,error});return new Three.Texture();}}
 const T={...Three,TextureLoader:DeferredLoader},root=new T.Group();
 const m=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 root.add(m);
 const a=applyArmorMaterials(T,[root],{touch:true,loadTextures:true,deferUpload:true});
 const bound=[m.material.map,m.material.normalMap,m.material.roughnessMap];
 assert.equal(loads.length,3);
 assert.deepEqual(bound.map(t=>[...t.image.data]),[[255,255,255,255],[128,128,255,255],[255,255,255,255]]);
 assert.equal(a.applyPending(),0);
 for(const [i,entry] of loads.entries()){
  if(i===2)entry.error();
  else entry.success(new Three.Texture({width:1024,height:1024,label:i}));
 }
 assert.equal(a.stats().pendingUploads,2);
 assert(bound.every(t=>t.image.width===1),'Never upload from a decode callback');
 assert.equal(a.applyPending(0),0,'Zero budget skips all uploads');
 assert.equal(a.applyPending(),1);
 assert.equal(a.applyPending(1),1);
 assert.equal(a.applyPending(100),0);
 assert.deepEqual(bound.map(t=>t.image.width),[1024,1024,1]);
 assert.equal(m.material.map,bound[0]);assert.equal(m.material.normalMap,bound[1]);assert.equal(m.material.aoMap,bound[2]);
 assert.equal(a.stats().textureLoadFailures,1);
 assert.equal(a.stats().uploadsApplied,2);
 assert.equal(a.stats().pendingUploads,0);
 console.log('Texture staging: placeholders keep shader bindings stable, one upload per budgeted tick, failed fetch retains its neutral slot.');
}finally{
 if(originalImageData===undefined)delete globalThis.ImageData;
 else globalThis.ImageData=originalImageData;
}

// Mechanical finish identities are selected by the original authored slots.
// A bespoke texture must not be silently overwritten by the shared atlas.
{
 const T={...Three,TextureLoader:class{load(){return new Three.Texture();}}},root=new T.Group();
 const rubber=new T.MeshStandardMaterial({name:'Praetor | graphite chamber and bellows',metalness:.39,roughness:.57});
 const alloy=new T.MeshStandardMaterial({name:'Anodized edge',metalness:.74,roughness:.27});
 const cast=new T.MeshStandardMaterial({name:'Cast 66836E',metalness:.54,roughness:.34});
 const baked=new T.MeshStandardMaterial({name:'Artist baked',map:new T.Texture()});
 for(const m of [rubber,alloy,cast,baked])root.add(new T.Mesh(new T.BoxGeometry(),m));
 applyArmorMaterials(T,[root],{touch:true,loadTextures:true});
 const [seal,edge,housing,bespoke]=root.children.map(o=>o.material);
 assert.equal(seal.map,null);assert(seal.metalness<=.16&&seal.roughness>=.74);
 assert.equal(edge.map,housing.map);assert(edge.roughness<housing.roughness);
 assert.equal(bespoke,baked);assert.equal(bespoke.map,baked.map);
 console.log('Finish identities: subdued bellows, polished trim, rough cast housings, bespoke maps preserved.');
}
