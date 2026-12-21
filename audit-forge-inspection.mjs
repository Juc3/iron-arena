import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {viewFov} from './dist/view-mode.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {forgePreviewRange} from './dist/forge-inspection.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';

const roster=await loadRoster(()=>{},async u=>{
 const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
});
const hero=makeFoundryHero(T,roster.praetor);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,390/844,.1,122);
scene.add(hero.group,camera);
const main=hero.group.children.at(-2),pair=hero.group.children.at(-1);
const p=new T.Vector3(),aim=new T.Vector3(0,1.53,0),gait=makeGait(),footwork=makeForgeFootwork(),feet=buildFootIK(T,hero.rig),stance={};
gait.reset({x:0,z:0,heading:0});
let cases=0,worst={extent:0};
for(const aspect of [320/568,390/844,932/430])for(const [id,moves] of Object.entries(FORGE_MOVES)){
 const range=forgePreviewRange(id,aspect,viewFov('third',aspect));pose.equip(id);
 assert(range>=3.7);
 camera.aspect=aspect;camera.fov=viewFov('third',aspect);camera.updateProjectionMatrix();
 for(const move of moves)for(const phase of ['windup','active','recovery'])for(const phaseProgress of [.1,.28,.55,.75,1]){
  const frame={move,phase,phaseProgress};hero.pose();sampleForgeStance(frame,stance);
  const baseY=hero.rig.hips.position.y;
  hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
  let stanceY=feet(footwork.sample(frame,gait.data,0),0,stance.crouch)??0;
  const ease=phaseProgress*phaseProgress*(3-2*phaseProgress),factor=phase==='windup'?ease:phase==='active'?1:1-ease;
  stanceY+=(hero.rig.hips.position.y-baseY-stanceY)*factor;
  pose.draw({frame,staged:true,preview:true,stanceX:stance.x,stanceY,stanceZ:stance.z});
  hero.group.updateMatrixWorld(true);
  for(let o=0;o<8;o++){
   const yaw=.52+o*Math.PI/4,tilt=o%2?.12:.24;
   camera.position.set(Math.sin(yaw)*range,1.53+.28+tilt*range,Math.cos(yaw)*range);
   camera.lookAt(aim);camera.updateMatrixWorld();
   let extent=0;
   for(const mount of id==='weavers'?[main,pair]:[main])mount.traverseVisible(n=>{
    if(!n.isMesh)return;const attr=n.geometry.getAttribute('position');
    for(let i=0;i<attr.count;i++){
     p.fromBufferAttribute(attr,i).applyMatrix4(n.matrixWorld).project(camera);
     extent=Math.max(extent,Math.abs(p.x),Math.abs(p.y));
    }
   });
   if(extent>worst.extent)worst={extent,id,phase,phaseProgress,aspect,yaw};
   cases++;
  }
 }
}
assert(worst.extent<.98,JSON.stringify(worst));
console.log('Armory full-move framing: '+cases+' actual prop frames across phone aspect and orbit; max normalized axis extent '+worst.extent.toFixed(3)+'.');
