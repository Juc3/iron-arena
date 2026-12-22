import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
// Shared test-only actual transformed mesh containment probe; excludes only authored grasp stations.
const collisionCache=new WeakMap(),collisionBounds=new WeakMap();
const rayDir=new T.Vector3(.996123,.05941,.06021).normalize();
const rayProbe=new T.Ray(new T.Vector3(),rayDir),hitPoint=new T.Vector3();
function intersectVolume(geometry,point){
 let triangles=collisionCache.get(geometry);
 if(!triangles){
  triangles=[];
  const p=geometry.getAttribute('position'),ix=geometry.index,n=ix?.count??p.count;
  for(let i=0;i<n;i+=3){
   const a=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i):i),b=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+1):i+1),c=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+2):i+2);
   triangles.push([a,b,c,Math.max(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.max(a.y,b.y,c.y),Math.min(a.z,b.z,c.z),Math.max(a.z,b.z,c.z)]);
  }
  collisionCache.set(geometry,triangles);
 }
 rayProbe.origin.copy(point);
 const crossings=[];
 for(const [a,b,c,maxX,minY,maxY,minZ,maxZ] of triangles){
  const deltaX=maxX-point.x;
  if(deltaX<=0||point.y>maxY||point.z>maxZ||point.y+deltaX*.061<minY||point.z+deltaX*.062<minZ)continue;
  if(!rayProbe.intersectTriangle(a,b,c,false,hitPoint))continue;
  const dx=hitPoint.x-point.x;
  if(dx>.001&&!crossings.some(d=>Math.abs(d-dx)<.00003))crossings.push(dx);
 }
 return crossings.length%2!==0;
}
function holdNode(o,stop,predicate){
 for(let n=o;n&&n!==stop;n=n.parent)if(predicate(n))return n;
 return null;
}
const localPoint=new T.Vector3(),propPoint=new T.Vector3(),bodyPoint=new T.Vector3(),
 instance=new T.Matrix4(),instanceScale=new T.Vector3();
export function checkSpatial(assembly,first,id,{pace,step,variant,weight,reaction,action=null,collect=null}){
  assembly.updateWorldMatrix(true,true);
  const geometry=[];const pieces=[];
  assembly.traverseVisible(n=>{
   if(!n.isMesh)return;
   const prop=holdNode(n,assembly,o=>o.userData.armamentId),
    hand=holdNode(n,assembly,o=>o.name.startsWith(first?'view-grip-':'combat-grip-'));
   if(!collisionBounds.has(n.geometry)){
    if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
    collisionBounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.007));
   }
   if(n.isInstancedMesh){
    for(let i=0;i<n.count;i++){
     n.getMatrixAt(i,instance);instanceScale.setFromMatrixScale(instance);
     // Mechanisms stowed by reveal() intentionally have no visible radius.
     if(Math.min(instanceScale.x,instanceScale.y,instanceScale.z)<.006)continue;
     const part={name:n.name+' instance '+i,geometry:n.geometry},matrix=instance.clone().premultiply(n.matrixWorld),box=collisionBounds.get(n.geometry);
     geometry.push({n:part,prop:null,hand:null,box,worldBounds:box.clone().applyMatrix4(matrix).expandByScalar(1e-7),inv:matrix.invert()});
    }
    return;
   }
   const box=collisionBounds.get(n.geometry),data={n,prop,hand,box,worldBounds:box.clone().applyMatrix4(n.matrixWorld).expandByScalar(1e-7),inv:n.matrixWorld.clone().invert()};
   geometry.push(data);if(prop)pieces.push(data);
  });
  const roots=new Map();
  for(const a of pieces)if(!roots.has(a.prop))roots.set(a.prop,a.prop.matrixWorld.clone().invert());
  for(const a of pieces){
   const p=a.n.geometry.getAttribute('position'),inverse=roots.get(a.prop);
   // Broad phase only: containing a transformed vertex requires the whole
   // primitive's full world AABB to intersect the body's inset world AABB.
   // Keep the same inverse transform, exact inset box/ray parity and grip
   // exclusions on every candidate. The expansion covers FP roundoff.
   const pieceBounds=a.n.geometry.boundingBox.clone().applyMatrix4(a.n.matrixWorld).expandByScalar(1e-7);
   const candidates=geometry.filter(b=>b.prop!==a.prop&&pieceBounds.intersectsBox(b.worldBounds));
   for(let j=0;j<p.count;j++){
    localPoint.fromBufferAttribute(p,j).applyMatrix4(a.n.matrixWorld);
    propPoint.copy(localPoint).applyMatrix4(inverse);
    const axial=id==='aegis'?propPoint.x:propPoint.y,radial=id==='aegis'?Math.hypot(propPoint.y,propPoint.z):Math.hypot(propPoint.x,propPoint.z);
    for(const b of candidates){
     // Hand-centered grasp is the one intended contact; metal cuff and
     // all volume outside the wrist zone must remain physically separate.
     const gripY=id==='survey'?.31:id==='anvil'?-.23:0;
     const intentionalGrip=b.hand&&radial<.066&&(Math.abs(axial)<.069||(gripY!==0&&Math.abs(axial-gripY)<.069));
     if(intentionalGrip)continue;
     bodyPoint.copy(localPoint).applyMatrix4(b.inv);
     const pair=collect?a.n.name+' enters '+b.n.name:null;
     if(collect?.has(pair))continue;
     if(b.box.containsPoint(bodyPoint)&&intersectVolume(b.n.geometry,bodyPoint)){
      if(collect)collect.add(pair);
      else assert.fail(`${first?'viewmodel':'world'} ${action??id} variant ${variant} ${step?.phase??'idle'} ${step?.phaseProgress??0}/${pace} (weight ${weight}, reaction ${reaction}): ${a.n.name} enters ${b.n.name}`);
     }
    }
   }
  }
}

// Test-only unoccupied articulated forearm vs torso volume; shoulder pivot
// attachments are deliberately omitted because they are physical joints.
export function checkUnoccupiedArm(rig,id,label=''){
 if(id!=='rivet'&&id!=='aegis')return 0;
 const arm=rig.legs.find(a=>a.s===(id==='rivet'?-1:1));
 const chest=rig.torso.children.filter(n=>n.isMesh&&n.visible).map(n=>{
  if(!collisionBounds.has(n.geometry)){
   if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
   collisionBounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.007));
  }
  return {n,box:collisionBounds.get(n.geometry),inv:n.matrixWorld.clone().invert()};
 });
 for(const mesh of arm.elbow.children.filter(n=>n.isMesh&&n.visible)){
  const a=mesh.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
   localPoint.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   for(const b of chest){
    bodyPoint.copy(localPoint).applyMatrix4(b.inv);
    if(b.box.containsPoint(bodyPoint)&&intersectVolume(b.n.geometry,bodyPoint))assert.fail(label+' unoccupied arm enters chest: '+mesh.name+' / '+b.n.name);
   }
  }
 }
 return 1;
}
