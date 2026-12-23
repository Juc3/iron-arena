// Test-only supplemental actual visible elbow subtree (including the articulated
// sleeve, unlike the ordinary unoccupied-arm probe) against actual chest mesh.
import * as T from './dist/vendor/three.module.min.js';
import {intersectVolume} from './qa-mesh-containment-grid.mjs';
const bounds=new WeakMap(),point=new T.Vector3(),local=new T.Vector3();
export function checkArmBodyFull(rig,side,label=''){
 const arm=rig.legs.find(a=>a.s===side),chest=[...rig.torso.children,...rig.hips.children].filter(n=>n.isMesh&&n.visible).map(n=>{
  if(!bounds.has(n.geometry)){if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();bounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.007));}
  return {n,box:bounds.get(n.geometry),inv:n.matrixWorld.clone().invert()};
 });
 let failure=null;
 arm.elbow.traverseVisible(mesh=>{
  if(!mesh.isMesh||failure)return;const p=mesh.geometry.getAttribute('position');
  for(let i=0;i<p.count&&!failure;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
   for(const b of chest){local.copy(point).applyMatrix4(b.inv);
    if(b.box.containsPoint(local)&&intersectVolume(b.n.geometry,local)){failure=`${label} visible arm enters chest/hip: ${mesh.name} / ${b.n.name}`;break;}
   }
  }
 });
 if(failure)throw Error(failure);return 1;
}
