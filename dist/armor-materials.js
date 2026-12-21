const MATERIAL_ROOT=new URL('./art-materials/',import.meta.url);
export const ARMOR_MAPS=Object.freeze(['ceramic','alloy']);
export const MATERIAL_MAP_EDGE=512;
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
export function applyArmorMaterials(T,roots,{touch=false,loadTextures=typeof globalThis.document?.createElementNS==='function'}={}){
 const shared=new Map(), originals=new Map(), tracked=[];
 const loader=loadTextures?new T.TextureLoader():null;
 let mapped=0;
 function mats(type){
  if(shared.has(type))return shared.get(type);
  const list=[];
  if(loader)for(const [suffix,color] of [['color.webp',true],['normal.png',false],['orm.webp',false]]){
   const tx=loader.load(new URL(type+'-'+suffix,MATERIAL_ROOT).href,undefined,undefined,()=>{});
   tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=touch?2:4;
   tx.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;list.push(tx);tracked.push(tx);
  }
  shared.set(type,list);return list;
 }
 for(const root of roots)root.traverse(mesh=>{
  const m=mesh.material;
  if(!mesh.isMesh||!m?.isMeshStandardMaterial||Array.isArray(m)||m.emissiveIntensity>.50&&m.emissive?.getHex()!==0||m.transparent)return;
  // Keep very dark gasket interiors unpainted. Preserve the artist's color, including vertex colors.
  const type=m.metalness>=.37?'alloy':'ceramic';
  if(!uvForMesh(T,mesh,type))return;
  mapped++;
  if(originals.has(m)){mesh.material=originals.get(m);return;}
  const copy=m.clone(), [map,normal,orm]=mats(type);
  if(map){
   copy.map=map; copy.normalMap=normal; copy.roughnessMap=orm;copy.metalnessMap=orm;copy.aoMap=orm;
   copy.normalScale.setScalar(type==='alloy'?.68:.48);copy.aoMapIntensity=.43;
   copy.roughness=Math.max(.36,copy.roughness); copy.envMapIntensity=type==='alloy'?1.09:.83;
  }
  copy.name=(m.name?m.name+' · ':'')+type+' / etched finish';
  originals.set(m,copy);mesh.material=copy;
 });
 return {stats:()=>({mapped,batches:originals.size,maps:tracked.length,textureEdge:MATERIAL_MAP_EDGE})};
}
