import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {intersectVolume} from './qa-mesh-containment-grid.mjs';
const support=await import('./dist/forge-support-balance.js').catch(()=>null);
const body=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},process.env.IRON_ROSTER_DETAIL??'standard');
const hero=makeFoundryHero(T,body),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),gait=makeGait(),foot=makeForgeFootwork(),solve=buildFootIK(T,hero.rig),stance={};
const bounds=new WeakMap(),wv=new T.Vector3(),lv=new T.Vector3(),ab=new T.Box3(),bb=new T.Box3(),inv=new T.Matrix4();
function box(n){
 if(!bounds.has(n.geometry)){n.geometry.computeBoundingBox();bounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.008));}
 return bounds.get(n.geometry);
}
function mesh(n){return n.isMesh&&!n.isInstancedMesh&&n.geometry?.attributes.position&&n.visible;}
const targets=[];
for(const joint of [hero.rig.torso,hero.rig.hips,hero.rig.head,...hero.rig.legs.flatMap(v=>[v.thigh,v.knee,v.ankle])])for(const n of joint.children)if(mesh(n))targets.push(n);
function enters(a,b){
 ab.copy(a.geometry.boundingBox??(a.geometry.computeBoundingBox(),a.geometry.boundingBox)).applyMatrix4(a.matrixWorld);
 bb.copy(box(b)).applyMatrix4(b.matrixWorld);
 if(!ab.intersectsBox(bb))return 0;
 inv.copy(b.matrixWorld).invert();let inside=0;const p=a.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  wv.fromBufferAttribute(p,i).applyMatrix4(a.matrixWorld);if(!bb.containsPoint(wv))continue;
  lv.copy(wv).applyMatrix4(inv);if(box(b).containsPoint(lv)&&intersectVolume(b.geometry,lv))inside++;
 }
 return inside;
}
function auditArm(arm,occupied){
 const overlaps=[];
 arm.elbow.traverseVisible(a=>{
  if(!mesh(a))return;
  for(const b of targets){if(!b.visible)continue;const count=enters(a,b);if(count)overlaps.push({source:a.name,target:b.name,count});}
 });
 return {side:arm.s,occupied,overlaps};
}
const out=[],summary={samples:0,occupiedFrames:0,freeFrames:0,occupiedPairs:0,freePairs:0,occupiedVertices:0,freeVertices:0};
for(const [id,moves] of Object.entries(FORGE_MOVES)){
 const chosen=moves.filter(m=>!process.env.IRON_ACTIONS||process.env.IRON_ACTIONS.split(',').includes(m.action));
 if(!chosen.length)continue;pose.equip(id);
 for(const move of chosen)for(const pace of [0,.8])for(const load of [0,1])for(const variant of (process.env.IRON_ALL_VARIANTS==='1'?[0,1,2]:[0])){
  const actor=createCombatant('player');startAttack(actor,move,0);gait.reset({x:0,z:0,heading:0});foot.reset();let tick=0;
  while(actor.attack){
   const f=advanceCombat(actor,1/60);f.presentationVariant=variant;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({time:f.t,strideBalance:false,move:pace,phase:.34});
   const y0=hero.rig.hips.position.y,p=f.phaseProgress,e=p*p*(3-2*p);
   sampleForgeStance(f,stance);
   const feet=foot.sample(f,gait.data,0,1/60);if(support?.applyForgeSupportBalance)support.applyForgeSupportBalance(stance,feet,0,0,0,f);
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const turn=stance.turn??0;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
   let sy=solve(feet,0,stance.crouch)??0;
   sy+=(hero.rig.hips.position.y-y0-sy)*(f.phase==='windup'?e:f.phase==='active'?1:1-e);
   const weight=load*Math.cos(p*6.6),reaction=load*(f.phase==='active'?-.8:f.phase==='recovery'?-.4:0),leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   pose.draw({frame:f,variant,move:pace,time:f.t,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:turn});
   if(tick++%Number(process.env.IRON_SAMPLE_STRIDE??8)||process.env.IRON_PHASE&&f.phase!==process.env.IRON_PHASE)continue;
   scene.updateMatrixWorld(true);
   const arms=hero.rig.legs.map(a=>auditArm(a,id!=='rivet'&&id!=='aegis'||a.s===(id==='aegis'?-1:1)));
   summary.samples++;
   for(const occupied of [true,false]){
    const overlaps=arms.filter(a=>a.occupied===occupied).flatMap(a=>a.overlaps),key=occupied?'occupied':'free';
    if(overlaps.length)summary[key+'Frames']++;
    summary[key+'Pairs']+=overlaps.length;summary[key+'Vertices']+=overlaps.reduce((x,a)=>x+a.count,0);
   }
   if(arms.some(a=>a.overlaps.length))out.push({action:move.action,phase:f.phase,p,t:f.t,pace,load,variant,arms});
  }
 }
}
console.log(JSON.stringify({detail:process.env.IRON_ROSTER_DETAIL??'standard',summary,overlaps:out},null,2));
assert(summary.samples>0);
