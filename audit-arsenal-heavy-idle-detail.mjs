// Actual decoded Heavy props: bounded local decorative motion plus Reduce Motion.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
const ids=['carillon-maul','caldera-axe','lantern-glaive','gateward','rift-talons'];
await hydrateAuditProps(T,ids);
const rows=[];
for(const id of ids){
 const p=createArsenalProp(T,id),specs=p.userData.arsenalIdleMotion??[],motion=new Set(specs.map(s=>s.name)),base=new Map(),fixed=[];
 p.traverse(o=>{o.updateMatrix();base.set(o,o.matrix.clone());if(o!==p&&!motion.has(o.name)&&!motion.has(o.parent?.name))fixed.push(o);});
 let changed=0,largest=0,maxBoundsDelta=0;
 const box0=new T.Box3().setFromObject(p),sz0=box0.getSize(new T.Vector3());
 for(let n=0;n<301;n++){
  const t=n/30;
  poseArsenalDetail(p,'idle',0,false,t);p.updateMatrixWorld(true);
  assert(p.matrix.equals(base.get(p)),'grip origin changed '+id);
  for(const o of fixed)assert(o.matrix.equals(base.get(o)),'fixed detail changed '+id+' '+o.name);
  for(const spec of specs){
   const o=p.getObjectByName(spec.name),v=spec.mode==='float'?o.position[spec.axis]:o.rotation[spec.axis];
   assert(Number.isFinite(v));if(Math.abs(v-(spec.base??0))>1e-9)changed++;
   if(spec.mode==='float'){assert(Math.abs(v-(spec.base??0))<=spec.amplitude+1e-9);largest=Math.max(largest,Math.abs(v-(spec.base??0)));}
  }
  const size=new T.Box3().setFromObject(p).getSize(new T.Vector3());maxBoundsDelta=Math.max(maxBoundsDelta,size.distanceTo(sz0));
  poseArsenalDetail(p,'idle',0,true,t);p.updateMatrixWorld(true);
  for(const spec of specs){
   const o=p.getObjectByName(spec.name),v=spec.mode==='float'?o.position[spec.axis]:o.rotation[spec.axis];
   assert(Math.abs(v-(spec.base??0))<1e-9,'reduced motion did not settle '+id);
  }
 }
 assert(specs.length===0||changed>0);assert(maxBoundsDelta<.015);
 rows.push({id,samples:301,normalChanges:changed,maxFloat:largest,maxBoundsDelta,decorativeGroups:specs.map(s=>s.name),reducedMotion:true});
}
console.log(JSON.stringify(rows,null,2));
