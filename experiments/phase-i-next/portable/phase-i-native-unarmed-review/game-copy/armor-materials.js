const MATERIAL_ROOT=new URL('./art-materials/',import.meta.url);
export const ARMOR_MAPS=Object.freeze(['ceramic','alloy']);
export const MATERIAL_MAP_EDGE=1024;
export const ARMOR_ORM_EDGE=512;
const layers=Object.freeze([
 ['color.webp',true,[255,255,255,255]],['normal.png',false,[128,128,255,255]],
 ['orm.webp',false,[255,255,255,255]]
]);
// Build a complete 1×1 texture so the real maps can arrive behind the same
// shader bindings. This is a standard Texture, not a DataTexture, because
// the replacement image is decoded by the browser and not a typed array.
function neutralTexture(T,pixel){
 let image;
 if(typeof globalThis.ImageData==='function'){
  try{image=new globalThis.ImageData(new Uint8ClampedArray(pixel),1,1);}catch{}
 }
 if(!image&&typeof globalThis.document?.createElement==='function'){
  const canvas=globalThis.document.createElement('canvas');
  canvas.width=canvas.height=1;
  const ctx=canvas.getContext?.('2d');
  if(ctx&&typeof ctx.createImageData==='function'){
   const data=ctx.createImageData(1,1);data.data.set(pixel);ctx.putImageData(data,0,0);image=canvas;
  }
 }
 if(!image)return null;
 const tx=new T.Texture(image);tx.needsUpdate=true;return tx;
}
/** Batch-level shared maps. UV projection is baked once and moves with rigid panels. */
export function uvForMesh(T,mesh,type){
 let geo=mesh.geometry;
 if(geo.getAttribute('uv')?.count===geo.getAttribute('position')?.count&&geo.getAttribute('uv')?.count>0)return true;
 if(geo.index){geo=geo.toNonIndexed();mesh.geometry=geo;}
 const p=geo.getAttribute('position'),n=geo.getAttribute('normal');
 if(!p||!n||p.count%3)return false;
 const uv=new Float32Array(p.count*2),s=type==='alloy'?2.1:1.66;
 for(let i=0;i<p.count;i+=3){
  const nx=n.getX(i)+n.getX(i+1)+n.getX(i+2),ny=n.getY(i)+n.getY(i+1)+n.getY(i+2),nz=n.getZ(i)+n.getZ(i+1)+n.getZ(i+2);
  const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
  for(let j=i;j<i+3;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   if(ax>=ay&&ax>=az){uv[j*2]=-z*Math.sign(nx)*s+.18;uv[j*2+1]=y*s+.47;}
   else if(ay>=az){uv[j*2]=x*s+.31;uv[j*2+1]=-z*Math.sign(ny)*s+.72;}
   else {uv[j*2]=x*Math.sign(nz)*s+.63;uv[j*2+1]=y*s+.91;}
  }
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return true;
}
export function applyArmorMaterials(T,roots,{touch=false,deferUpload=false,loadTextures=typeof globalThis.document?.createElementNS==='function'}={}){
 const shared=new Map(), originals=new Map(), tracked=[];
 const loader=loadTextures?new T.TextureLoader():null,pending=[];
 let mapped=0,uploadsApplied=0,textureLoadFailures=0;
 function applyPending(limit=1,onTexture){
  const count=Math.min(pending.length,Number.isFinite(limit)?Math.max(0,Math.trunc(limit)):1);
  for(let i=0;i<count;i++){
   const [texture,image]=pending.shift();texture.dispose();texture.source=new T.Source(image);texture.needsUpdate=true;onTexture?.(texture);
  }
  uploadsApplied+=count;return count;
 }
 function mats(type){
  if(shared.has(type))return shared.get(type);
  const list=[];
  if(loader)for(const [suffix,color,pixel] of layers){
   const url=new URL(type+'-'+suffix,MATERIAL_ROOT).href;
   const placeholder=deferUpload?neutralTexture(T,pixel):null;
   const failed=()=>{textureLoadFailures++;};
   const tx=placeholder??loader.load(url,undefined,undefined,failed);
   if(placeholder)loader.load(url,decoded=>{
    if(decoded?.image)pending.push([placeholder,decoded.image]);
    else failed();
   },undefined,failed);
   // Mip levels control normal-map sparkle; anisotropy keeps plates legible at grazing view.
   // WebGL transparently caps the requested anisotropy to the device limit.
   tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=color?(touch?4:8):(touch?2:4);
   tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;
   tx.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;list.push(tx);tracked.push(tx);
  }
  shared.set(type,list);return list;
 }
 for(const root of roots)root.traverse(mesh=>{
  const m=mesh.material;
  if(!mesh.isMesh||!m?.isMeshStandardMaterial||Array.isArray(m)||m.emissiveIntensity>.50&&m.emissive?.getHex()!==0||m.transparent)return;
  // A maker's painted or baked surface takes priority over the shared finish.
  if(m.map||m.normalMap||m.roughnessMap||m.metalnessMap||m.aoMap)return;
  // Bellows, seals and rubber housings are not scratched steel. Keep the
  // underlying authored color and make them a subdued dielectric finish.
  const role=(m.name||'').toLowerCase();
  if(/graphite|bellows|rubber|gasket|(?:^|[^a-z])seal(?:$|[^a-z])/.test(role)){
   if(!originals.has(m)){
    const copy=m.clone();copy.name=(m.name||'Seal')+' / matte elastomer';
    copy.metalness=Math.min(.16,copy.metalness);copy.roughness=Math.max(.74,copy.roughness);
    copy.envMapIntensity=.46;originals.set(m,copy);
   }
   mesh.material=originals.get(m);return;
  }
  // Preserve the artist's color and let mechanically distinct polished trim,
  // glazed enamel and cast housings keep their different roughness.
  const type=m.metalness>=.37?'alloy':'ceramic';
  if(!uvForMesh(T,mesh,type))return;
  mapped++;
  if(originals.has(m)){mesh.material=originals.get(m);return;}
  const copy=m.clone(), [map,normal,orm]=mats(type);
  if(map){
   copy.map=map; copy.normalMap=normal; copy.roughnessMap=orm;copy.metalnessMap=orm;copy.aoMap=orm;
   copy.normalScale.setScalar(type==='alloy'?.86:.68);copy.aoMapIntensity=.57;
   const polished=/anodized|titanium|bronze|terminal|glazed|vitreous|enamel/.test(role);
   const rugged=/cast|undercarriage|liner/.test(role);
   copy.roughness=Math.max(rugged?.42:polished?.29:.36,copy.roughness);
   copy.envMapIntensity=type==='alloy'?(polished?1.2:1.07):(polished?1.02:.82);
  }
  copy.name=(m.name?m.name+' · ':'')+type+' / etched finish';
  originals.set(m,copy);mesh.material=copy;
 });
 return {applyPending,stats:()=>({mapped,batches:originals.size,maps:tracked.length,textureEdge:MATERIAL_MAP_EDGE,ormEdge:ARMOR_ORM_EDGE,pendingUploads:pending.length,uploadsApplied,textureLoadFailures})};
}
