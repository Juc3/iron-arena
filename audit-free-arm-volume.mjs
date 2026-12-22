import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import * as Armament from './dist/combat-art.js';
const {createArmament}=Armament;
import {makeCombatPose,combatPosePhase} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {viewFov} from './dist/view-mode.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},process.env.IRON_ROSTER_DETAIL??false);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.4,.1,122);
const observedDetail=[];
const originalArmGeometry=hero.rig.legs.flatMap(a=>a.elbow.children.filter(n=>n.isMesh).map(n=>[n,n.geometry]));
const pose=makeCombatPose(T,hero.rig,createArmament,(object,phase,progress,reduced)=>{
 observedDetail.push({object,phase,progress,reduced});
 Armament.poseArmamentDetail?.(object,phase,progress,reduced);
});
scene.add(hero.group,camera);camera.add(pose.viewmodel);
const ids=['rivet','anvil','survey','weavers','aegis'];
const tmp=new T.Vector3(),m=new T.Vector3(),grip=new T.Vector3(0,-.335,.042);
const palmGaps={min:Infinity,max:0};
const gripErrors={primary:0,support:0,paired:0},reach={min:Infinity,max:0},mountQ=new T.Quaternion(),wristQ=new T.Quaternion(),toolAxis=new T.Vector3(),handAxis=new T.Vector3(),shoulder=new T.Vector3(),elbow=new T.Vector3();
let checkedGrips=0;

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
// Actual GLB/prop vertex containment, not screen-pixel overlap. A small
// inset avoids counting shared seam/contact surfaces as hard penetration.
// Intentional finger/sleeve embrace is omitted only near its authored grip.
import {checkSpatial,intersectVolume} from './qa-mesh-containment-grid.mjs';
const actionLinkages=makeHeroLinkages(T,hero),gait=makeGait(),footwork=makeForgeFootwork(),solve=buildFootIK(T,hero.rig),stance={};
const failures=[],freeFailures=[];let samples=0;
const wp=new T.Vector3(),lp=new T.Vector3(),bounds=new WeakMap();
function getBox(n){
 if(!bounds.has(n.geometry)){n.geometry.computeBoundingBox();bounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.008));}
 return bounds.get(n.geometry);
}
function containsFree(a,b){
 const ba=getBox(a).clone().applyMatrix4(a.matrixWorld),bb=getBox(b).clone().applyMatrix4(b.matrixWorld);
 if(!ba.intersectsBox(bb))return false;
 const inv=b.matrixWorld.clone().invert(),p=a.geometry.attributes.position;
 for(let j=0;j<p.count;j++){
  wp.fromBufferAttribute(p,j).applyMatrix4(a.matrixWorld);
  if(!bb.containsPoint(wp))continue;
  lp.copy(wp).applyMatrix4(inv);
  if(getBox(b).containsPoint(lp)&&intersectVolume(b.geometry,lp))return true;
 }
 return false;
}
const allNodes=[];
hero.rig.hips.traverseVisible(n=>{if(n.isMesh&&n.geometry.attributes.position)allNodes.push(n)});
function inTree(node,parent){for(let n=node;n;n=n.parent)if(n===parent)return true;return false;}
function freeSpatial(free){
 const upper=[],fore=[];free.shoulder.traverseVisible(n=>{if(!n.isMesh||n.isInstancedMesh||!n.geometry?.attributes.position)return;(inTree(n,free.elbow)?fore:upper).push(n);});
 for(const a of [...fore,...upper]){
  for(const b of allNodes){
   if(inTree(b,free.shoulder))continue;
   // Shoulder arm surfaces intentionally seat to torso mount; forearm
   // is nonadjacent to torso and must remain distinct. No seam claim.
   if(upper.includes(a)&&inTree(b,hero.rig.torso)&&!inTree(b,hero.rig.head)&&!hero.rig.legs.some(k=>inTree(b,k.elbow)))continue;
   if(!b.visible||!a.visible)continue;
   if(containsFree(a,b))return a.name+' enters '+b.name;
  }
 }
 return null;
}
for(const id of ['rivet','aegis']){
 pose.equip(id);
 const free=hero.rig.legs.find(v=>v.s===(id==='rivet'?-1:1));
 for(const move of FORGE_MOVES[id])for(const pace of [0,.8])for(const load of [0,1])for(const variant of (process.env.IRON_ALL_VARIANTS==='1'?[0,1,2]:[0])){
  gait.reset({x:0,z:0,heading:0});footwork.reset();
  const actor=createCombatant('player');startAttack(actor,move,0);
  let tick=0;
  while(actor.attack){
   const frame=advanceCombat(actor,1/60);frame.presentationVariant=variant;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({time:frame.t,strideBalance:false,move:pace,phase:.34});
   const y0=hero.rig.hips.position.y,p=frame.phaseProgress,e=p*p*(3-2*p),phase=frame.phase;
   sampleForgeStance(frame,stance);
   const data=footwork.sample(frame,gait.data,0,1/60);applyForgeSupportBalance(stance,data,0,0,0,frame);
   // Reproduce the active/nonactive stance and sequential planted IK.
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const turn=stance.turn??0;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
   let sy=solve(data,0,stance.crouch)??0;
   sy+=(hero.rig.hips.position.y-y0-sy)*(phase==='windup'?e:phase==='active'?1:1-e);
   const weight=load*Math.cos(p*6.6),reaction=load*(phase==='active'?-.8:phase==='recovery'?-.4:0),leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   pose.draw({frame,variant,move:pace,time:frame.t,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:turn});
   if(tick++%Number(process.env.IRON_SAMPLE_STRIDE??4))continue;
   actionLinkages.update();scene.updateMatrixWorld(true);
   const step={phase,phaseProgress:p},f=freeSpatial(free);
   if(f)freeFailures.push({action:move.action,pace,load,variant,step,collision:f});
   try{checkSpatial(hero.group,false,id,{pace,step,variant,weight,reaction,action:move.action+' free-arm'});}catch(err){failures.push(err.message);}
   samples++;
  }
 }
}
console.log(JSON.stringify({samples,failures,freeFailures},null,2));
if(process.env.IRON_REPORT_ONLY!=='1'){assert.equal(failures.length,0);assert.equal(freeFailures.length,0);}
