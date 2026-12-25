// Metric-space PBR texture projection for static Eclipse arena meshes.
// Aligned scanned color/normal/ARM maps have matching physical tile scale.
// The compact instancing path retains the same mesh, collider and shader
// light count. No new shadow or post-process pass.
export const ECLIPSE_PHOTO_ATLASES=Object.freeze({
 masonry:{tile:2.5,color:[108,113,121],arm:[228,211,0]},
 floor:{tile:3,color:[112,116,123],arm:[210,124,0]},
 cutstone:{tile:1.8,color:[117,122,131],arm:[235,175,0]},
 iron:{tile:2,color:[147,153,163],arm:[248,183,52]},
});
// Toolkit profiles preserve the original scan set, object/material identity
// and geometry. Each profile chooses a mutually aligned set when the arena
// is created (no expensive live dual-loading). The old set remains an exact
// A/B route: ?arenaMaterials=legacy. Browser launches default to toolkit;
// old deterministic document-only fixtures stay on the legacy route.
const mapFile=(name,size)=>Object.freeze({name,size});
export const ECLIPSE_TOOLKIT_ATLASES=Object.freeze({
 ...ECLIPSE_PHOTO_ATLASES,
 floor:Object.freeze({tile:2.37,color:[108,109,114],arm:[232,78,0],files:Object.freeze({
  color:mapFile('toolkit-floor-color.webp',2048),
  normal:mapFile('toolkit-floor-normal.webp',2048),
  arm:mapFile('toolkit-floor-arm.webp',1024)
 })}),
 masonry:Object.freeze({...ECLIPSE_PHOTO_ATLASES.masonry,files:Object.freeze({
  color:mapFile('toolkit-masonry-color.webp',2048),
  normal:mapFile('eclipse-photo-masonry-normal.webp',1024),
  arm:mapFile('eclipse-photo-masonry-arm.jpg',1024)
 })}),
 inlay:Object.freeze({tile:1,color:[169,168,163],arm:[255,154,191],files:Object.freeze({
  color:mapFile('toolkit-inlay-color.webp',512),
  normal:mapFile('toolkit-inlay-normal.webp',512),
  arm:mapFile('toolkit-inlay-arm.webp',512)
 })})
});
export function eclipseMaterialProfile(search=typeof location==='undefined'?null:location.search??''){
 return search===null?'legacy':new URLSearchParams(search).get('arenaMaterials')==='legacy'?'legacy':'toolkit';
}
function atlasFile(id,kind,def){
 return def.files?.[kind]??mapFile('eclipse-photo-'+id+'-'+kind+(kind==='arm'&&id!=='floor'?'.jpg':'.webp'),1024);
}
// Texture replacement preserves object-level material identity while avoiding
// resize of a previously allocated immutable GPU image. Record cloned slots
// as well (the exterior underlap clones the court material at scene startup).
const slotsByTexture=new WeakMap();
const textureSlots=['map','normalMap','roughnessMap','aoMap','metalnessMap'];
function registerSlots(material){
 for(const prop of textureSlots){const t=material[prop];if(!t?.userData?.eclipsePhotoAsset)continue;
   if(!slotsByTexture.has(t))slotsByTexture.set(t,[]);
   const list=slotsByTexture.get(t);if(!list.some(q=>q[0]===material&&q[1]===prop))list.push([material,prop]);
 }
}
export function registerEclipsePhotoClone(material){registerSlots(material);}
function replacePhotoTexture(T,old,image){
  const t=new T.Texture(image);
  t.name=old.name;t.mapping=old.mapping;t.wrapS=old.wrapS;t.wrapT=old.wrapT;
  t.magFilter=old.magFilter;t.minFilter=old.minFilter;t.anisotropy=old.anisotropy;
  t.colorSpace=old.colorSpace;t.flipY=old.flipY;t.repeat.copy(old.repeat);t.offset.copy(old.offset);
  t.center.copy(old.center);t.rotation=old.rotation;t.generateMipmaps=old.generateMipmaps;
  t.userData={...old.userData};t.needsUpdate=true;
  const list=slotsByTexture.get(old)||[];
  for(const [m,prop] of list)if(m[prop]===old){m[prop]=t;m.needsUpdate=true;}
  slotsByTexture.delete(old);slotsByTexture.set(t,list);
  old.dispose();
  return t;
}
export function createEclipsePhotoAtlases(T, ids=Object.keys(ECLIPSE_PHOTO_ATLASES),{profile=eclipseMaterialProfile()}={}){
 profile=profile==='toolkit'?'toolkit':'legacy';
 const defs=profile==='toolkit'?ECLIPSE_TOOLKIT_ATLASES:ECLIPSE_PHOTO_ATLASES;
 const pending=[],sets=new Map(),states=new Map(),promises=[];
 let resolutionBytes=0;
 function placeholder(pixel,color){
   const c=document.createElement('canvas');c.width=c.height=2;const ctx=c.getContext('2d'),d=ctx.createImageData(2,2);
   for(let i=0;i<4;i++)d.data.set([...pixel,255],i*4);
   ctx.putImageData(d,0,0);
   const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;
   t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;
   return t;
 }
 const loader=typeof Image!=='undefined'&&typeof document!=='undefined'?new T.TextureLoader():null;
 for(const id of ids){
   const def=defs[id];if(!def)throw Error('Unknown '+profile+' Eclipse material '+id);
   const map=placeholder(def.color,true),normalMap=placeholder([128,128,255],false),arm=placeholder(def.arm,false);
   const set={map,normalMap,arm,def};sets.set(id,set);
   for(const [kind,t] of [['color',map],['normal',normalMap],['arm',arm]]){
     const key=id+'-'+kind,file=atlasFile(id,kind,def);states.set(key,loader?'loading':'placeholder');
     resolutionBytes+=Math.ceil(file.size**2*4*4/3);
     t.name=file.name;t.userData.eclipsePhotoAsset=t.name;t.userData.eclipsePhotoProfile=profile;
     // The pending texture object is shared by every material using the set.
     if(!loader)continue;
     promises.push(new Promise(resolve=>{
       const url=new URL('./lighting/'+t.name,import.meta.url).href;
       loader.load(url,decoded=>{
         if(decoded.image&&decoded.image.width===file.size&&decoded.image.height===file.size){pending.push([t,decoded.image,key,set,kind]);states.set(key,'decoded');}
         else states.set(key,'failed');
         decoded.dispose();resolve();
       },undefined,()=>{states.set(key,'failed');resolve();});
     }));
   }
 }
 const ready=Promise.all(promises).then(()=>stats());
 function stats(){
   return {profile,resolutionBytes,total:states.size,loaded:[...states.values()].filter(s=>s==='applied').length,
    decoded:[...states.values()].filter(s=>s==='decoded').length,failed:[...states].filter(x=>x[1]==='failed').map(x=>x[0]),states:Object.fromEntries(states)};
 }
 function applyPending(onTexture){
   if(!pending.length)return false;
   const [t,image,key,set,kind]=pending.shift();
   const replacement=replacePhotoTexture(T,t,image);
   set[kind==='color'?'map':kind==='normal'?'normalMap':'arm']=replacement;
   onTexture?.(replacement);states.set(key,'applied');return true;
 }
 return {sets,ready,applyPending,stats,profile};
}
// A normal-dominant planar projection is exact for split-face masonry but
// not for a smooth sphere/cylinder across a dominant-axis transition. The
// latter would interpolate UVs from orthogonal planes across one triangle.
// Detect this on the actual geometry and use its authored surface unwrap for
// every triangle of that geometry (one static float attribute, no extra pass).
export function configureEclipsePhotoGeometry(T,g){
 if(g.hasAttribute('eclipsePhotoUVMode'))return g.userData.eclipsePhotoUVMode;
 const n=g.getAttribute('normal'),p=g.getAttribute('position'),uv=g.getAttribute('uv');
 const ix=g.index,count=ix?.count??p.count;
 if(!n||!uv)throw Error('Eclipse photo material requires normals and UVs');
 const axes=new Int8Array(n.count);
 for(let i=0;i<n.count;i++){
   const x=n.getX(i),y=n.getY(i),z=n.getZ(i),a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);
   axes[i]=a>=b&&a>=c?(x>=0?1:-1):b>=c?(y>=0?2:-2):(z>=0?3:-3);
 }
 let mixed=0;
 for(let j=0;j<count;j+=3){
   const a=axes[ix?ix.getX(j):j],b=axes[ix?ix.getX(j+1):j+1],c=axes[ix?ix.getX(j+2):j+2];
   if(a!==b||a!==c)mixed++;
 }
 // Retain original unwrap on curved hardware, at a per-instance physical
 // extent. A calibrated anisotropic RMS trial had more >2× surface stretch
 // (bronze 4.27% vs 3.14%), so the simpler bounded mode is preferred.
 const mode=mixed>0?1:0;
 g.setAttribute('eclipsePhotoUVMode',new T.Float32BufferAttribute(new Float32Array(p.count).fill(mode),1));
 g.userData.eclipsePhotoUVMode={mode,mixedTriangles:mixed,triangles:count/3};
 return g.userData.eclipsePhotoUVMode;
}
export function applyEclipsePhotoSurface(material,atlases,id,{metric=false,uvMetres=4,normal=1,ao=.72,metalMap=false}={}){
 const s=atlases.sets.get(id),r=metric?1/s.def.tile:uvMetres/s.def.tile;
 // Every texture in an atlas shares a single transform. Floor geometry
 // carries explicit world-space UVs, whereas walls carry normalized box UVs.
 for(const t of [s.map,s.normalMap,s.arm])t.repeat.set(r,r);
 Object.assign(material,{map:s.map,normalMap:s.normalMap,roughnessMap:s.arm,aoMap:s.arm,aoMapIntensity:ao});
 if(metalMap)material.metalnessMap=s.arm;
 material.normalScale.set(normal,normal);
 material.userData.eclipsePhotoSurface={id,metric,uvMetres,tileMetres:s.def.tile,normal,ao,metalMap,profile:atlases.profile};
 if(metric){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|eclipse-metric-atlas-v2';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   // Positions in the rotated physical instance basis, not a repeated tile
   // stretched over each differently sized box. Projection picks a face
   // using the untransformed local normal; thus masonry courses align across
   // neighboring instances having the same orientation.
   shader.vertexShader='attribute float eclipsePhotoUVMode;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 epPosition=position,epScale=vec3(1.),epOffset=vec3(0.);
    #ifdef USE_INSTANCING
      epScale=max(vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),vec3(0.00001));
      epOffset=vec3(dot(instanceMatrix[3].xyz,instanceMatrix[0].xyz/epScale.x),dot(instanceMatrix[3].xyz,instanceMatrix[1].xyz/epScale.y),dot(instanceMatrix[3].xyz,instanceMatrix[2].xyz/epScale.z));
      epPosition=position*epScale+epOffset;
    #endif
    vec3 epAbs=abs(normal);
    vec2 epUV;
    if(epAbs.x>=epAbs.y && epAbs.x>=epAbs.z)epUV=vec2(-sign(normal.x)*epPosition.z,epPosition.y);
    else if(epAbs.y>=epAbs.z)epUV=vec2(epPosition.x,-sign(normal.y)*epPosition.z);
    else epUV=vec2(sign(normal.z)*epPosition.x,epPosition.y);
    if(eclipsePhotoUVMode>.5){
      float epSpan=max(epScale.x,max(epScale.y,epScale.z));
      epUV=(uv-.5)*epSpan+epOffset.xy;
    }
    #ifdef USE_MAP
      vMapUv=(mapTransform*vec3(epUV,1.)).xy;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv=(normalMapTransform*vec3(epUV,1.)).xy;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=(roughnessMapTransform*vec3(epUV,1.)).xy;
    #endif
    #ifdef USE_AOMAP
      vAoMapUv=(aoMapTransform*vec3(epUV,1.)).xy;
    #endif
    #ifdef USE_METALNESSMAP
      vMetalnessMapUv=(metalnessMapTransform*vec3(epUV,1.)).xy;
    #endif
   `);
  };
 }
 registerSlots(material);
 return material;
}
