import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament} from './dist/combat-art.js';
import {makeCombatPose,combatPosePhase} from './dist/combat-pose.js';
import {viewFov} from './dist/view-mode.js';
import {WEAPONS} from './dist/combat-core.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.4,.1,122);
const pose=makeCombatPose(T,hero.rig,createArmament);
scene.add(hero.group,camera);camera.add(pose.viewmodel);
const ids=['rivet','anvil','survey','weavers','aegis'];
const tmp=new T.Vector3(),m=new T.Vector3(),grip=new T.Vector3(0,-.335,.042);
const supportErrors={anvil:0,survey:0};
const stages=[null,...['windup','active','recovery'].flatMap(phase=>[0,.24,.5,.73,1].map(phaseProgress=>({phase,phaseProgress})))];
const inspect=(part)=>{
 let matches=0,center=0,art=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,maxDepth=-Infinity;
 part.traverseVisible(n=>{
  if(!n.isMesh)return;
  const p=n.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
   m.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);assert.ok(m.toArray().every(Number.isFinite));
   maxDepth=Math.max(maxDepth,m.z);
   m.project(camera);if(Math.abs(m.x)<1&&Math.abs(m.y)<1){matches++;if(n.parent?.userData.armamentId)art++;}
   if(Math.abs(m.x)<.10&&Math.abs(m.y)<.13)center++;
   minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minY=Math.min(minY,m.y);maxY=Math.max(maxY,m.y);
  }
 });
 return {matches,center,art,minX,maxX,minY,maxY,maxDepth};
};
assert.equal(pose.equip('bad'),false);
for(const id of ids){
 const move=WEAPONS[id];assert.ok(move,id);
 pose.equip(id);
 const right=hero.rig.legs.find(a=>a.s===1),left=hero.rig.legs.find(a=>a.s===-1);
 for(const step of stages){
  const frame=step?{move,...step}:null;
  hero.pose({time:.25,phase:1.8,move:.6});pose.draw({frame});
  scene.updateMatrixWorld(true);
  const [main,secondary]=hero.group.children.slice(-2);
  (id==='aegis'?left:right).elbow.localToWorld(m.copy(grip));main.getWorldPosition(tmp);
  assert.ok(m.distanceTo(tmp)<.0001,id+' primary grip cannot leave socket');
  if(id==='anvil'||id==='survey'){
   left.elbow.localToWorld(m.copy(grip));main.localToWorld(tmp.set(0,id==='anvil'?-.23:-.25,0));
   supportErrors[id]=Math.max(supportErrors[id],m.distanceTo(tmp));
  }
  if(id==='weavers'){
   left.elbow.localToWorld(m.copy(grip));secondary.getWorldPosition(tmp);
   assert.ok(m.distanceTo(tmp)<.0001,id+' off-hand grip cannot leave socket');
  }
 }
 for(const aspect of [320/568,390/844,932/430]){
  camera.aspect=aspect;camera.fov=viewFov('first',aspect);camera.updateProjectionMatrix();
  for(const step of stages){
   const frame=step?{move,...step}:null;
   pose.draw({frame,first:true,time:1,move:.7});scene.updateMatrixWorld(true);
   const b=inspect(pose.viewmodel);
   assert.ok(b.maxDepth<-.1,`${id} ${aspect.toFixed(2)} ${step?.phase}: viewmodel near plane`);
   assert.ok(b.matches>10,`${id} ${aspect.toFixed(2)} ${step?.phase}: viewmodel left viewport`);
   assert.ok(b.art>10,`${id} ${aspect.toFixed(2)} ${step?.phase}: prop left viewport`);
   if(!step)assert.ok(b.center===0,`${id} ${aspect.toFixed(2)} rest: ${b.center} vertices enter center sightline`);
  }
 }
 assert.deepEqual(combatPosePhase({move,phase:'windup',phaseProgress:1}),[0,1,1]);
 assert.deepEqual(combatPosePhase({move,phase:'active',phaseProgress:0}),[1,2,0]);
 assert.deepEqual(combatPosePhase({move,phase:'active',phaseProgress:1}),[2,3,1]);
 assert.deepEqual(combatPosePhase({move,phase:'recovery',phaseProgress:0}),[3,0,0]);
 pose.draw({first:true,rolling:true});assert.equal(pose.viewmodel.visible,false);
 pose.draw({first:true,visible:false});assert.equal(pose.viewmodel.visible,false);
}
for(const [id,error] of Object.entries(supportErrors))assert.ok(error<.003,`${id} support contact lost: ${error.toFixed(4)} m`);
console.log('Combat pose: 5 real GLB/prop variants, 240 sampled camera poses, same-frame grips and phase boundaries pass.');
