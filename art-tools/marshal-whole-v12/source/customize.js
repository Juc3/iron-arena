import * as T from 'three';

// Bind-local uniform scale in source neutral pose; original GLB attributes are never edited.
export function buildCustomization(model,wrapper,defs,ground){
 const named=new Map();model.traverse(o=>{if(!named.has(o.name))named.set(o.name,[]);named.get(o.name).push(o)});
 const groups=new Map(),claimed=new Set();const inverse=new T.Matrix4();
 model.updateMatrixWorld(true);
 for(const def of defs||[]){
  if(!def.id||groups.has(def.id)||!def.label||!Array.isArray(def.nodes)||!def.nodes.length)throw Error('Invalid armor sizing manifest');
  const meshes=new Set(),box=new T.Box3();
  for(const name of def.nodes){
   if(!name.startsWith('Armor_'))throw Error('Non-armor node in size group');
   const found=named.get(name);if(!found||found.length!==1)throw Error('Armor size node unavailable: '+name);
   found[0].traverse(o=>{if(o.isMesh)meshes.add(o)});
  }
  if(!meshes.size)throw Error('Armor group has no geometry: '+def.id);
  for(const mesh of meshes){
   if(claimed.has(mesh)||!mesh.isSkinnedMesh||!mesh.geometry.attributes.position)throw Error('Armor group overlaps or lacks skin bind: '+mesh.name);
   claimed.add(mesh);mesh.computeBoundingBox();box.union(mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
  }
  const center=box.getCenter(new T.Vector3());if(def.anchor==='sole')center.y=box.min.y;
  if(!center.toArray().every(Number.isFinite))throw Error('Invalid armor size anchor '+def.id);
  const parts=[...meshes].map(mesh=>({mesh,original:mesh.geometry,scaled:null,pivot:center.clone().applyMatrix4(inverse.copy(mesh.matrixWorld).invert()),sample:0}));
  groups.set(def.id,{id:def.id,label:def.label,center,parts,value:100});
 }
 if(!groups.size)throw Error('No verified armor size groups');
 const origin=ground.clone();let body=100;
 function clonedGeometry(source){
  const next=new T.BufferGeometry();next.name=source.name+' · reversible sizing';
  next.setIndex(source.index);for(const [name,a] of Object.entries(source.attributes)){
   if(name==='position')next.setAttribute(name,new T.Float32BufferAttribute(new Float32Array(a.count*3),3));
   else next.setAttribute(name,a);
  }
  next.morphTargetsRelative=source.morphTargetsRelative;
  next.morphAttributes={...source.morphAttributes};
  if(source.morphAttributes.position)next.morphAttributes.position=source.morphAttributes.position.map(a=>new T.Float32BufferAttribute(new Float32Array(a.count*3),3));
  for(const group of source.groups)next.addGroup(group.start,group.count,group.materialIndex);
  next.setDrawRange(source.drawRange.start,source.drawRange.count);
  return next;
 }
 function applyGroup(id,value){
  const g=groups.get(id);if(!g)return false;
  const pct=T.MathUtils.clamp(Math.round(Number(value)),85,115);if(!Number.isFinite(pct))return false;
  const k=pct/100;
  for(const p of g.parts){
   if(pct===100){p.mesh.geometry=p.original;p.sample=0}
   else{
    if(!p.scaled)p.scaled=clonedGeometry(p.original);
    const src=p.original.attributes.position,dest=p.scaled.attributes.position,a=p.pivot;
    let delta=0;
    for(let i=0;i<src.count;i++){
     const x=src.getX(i),y=src.getY(i),z=src.getZ(i);
     const nx=a.x+(x-a.x)*k,ny=a.y+(y-a.y)*k,nz=a.z+(z-a.z)*k;
     dest.setXYZ(i,nx,ny,nz);delta=Math.max(delta,Math.hypot(nx-x,ny-y,nz-z));
    }
    dest.needsUpdate=true;
    for(let m=0;m<(p.original.morphAttributes.position||[]).length;m++){
     const srcMorph=p.original.morphAttributes.position[m],dstMorph=p.scaled.morphAttributes.position[m],rel=p.original.morphTargetsRelative;
     for(let i=0;i<srcMorph.count;i++){
      const x=srcMorph.getX(i),y=srcMorph.getY(i),z=srcMorph.getZ(i);
      dstMorph.setXYZ(i,rel?x*k:a.x+(x-a.x)*k,rel?y*k:a.y+(y-a.y)*k,rel?z*k:a.z+(z-a.z)*k);
     }dstMorph.needsUpdate=true;
    }
    p.scaled.computeBoundingBox();p.scaled.computeBoundingSphere();
    p.mesh.geometry=p.scaled;p.sample=delta;
   }
   // Skinned mesh culling bounds must be recalculated after position update.
   p.mesh.boundingBox=null;p.mesh.boundingSphere=null;
  }
  g.value=pct;return true;
 }
 function applyBody(value){
  const pct=T.MathUtils.clamp(Math.round(Number(value)),85,115);if(!Number.isFinite(pct))return false;
  body=pct;const k=pct/100;wrapper.scale.setScalar(k);wrapper.position.copy(origin).multiplyScalar(1-k);wrapper.updateMatrixWorld(true);return true;
 }
 function reset(){for(const [id,g] of groups)if(g.value!==100)applyGroup(id,100);applyBody(100)}
 return {groups,applyGroup,applyBody,reset,get body(){return body},get maxArmorScale(){return Math.max(1,...[...groups.values()].map(g=>g.value/100))},
  audit(){return {body,bodyWrapperScale:wrapper.scale.toArray(),bodyWrapperPosition:wrapper.position.toArray(),ground:origin.toArray(),groupCount:groups.size,meshCount:claimed.size,
   groups:[...groups.values()].map(g=>({id:g.id,label:g.label,value:g.value,center:g.center.toArray(),parts:g.parts.length,maxDelta:Math.max(...g.parts.map(p=>p.sample)),originalRestored:g.parts.every(p=>p.mesh.geometry===p.original)}))}}};
}
