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
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {viewFov} from './dist/view-mode.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},process.env.IRON_ROSTER_DETAIL??false);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.4,.1,122);
const pose=makeCombatPose(T,hero.rig,createArmament,Armament.poseArmamentDetail);
scene.add(hero.group,camera);camera.add(pose.viewmodel);
// Same exact containment semantics, with optional original exhaustive helper
// for independent equivalence checks. The default broad phase cannot change
// the inset box, ray parity or authored grasp exclusion.
const {checkSpatial}=await import(process.env.IRON_QA_EXACT==='1'?'./qa-mesh-containment-exact.mjs':'./qa-mesh-containment.mjs');
const stress=process.env.IRON_FORGE_MESH_STRESS==='1';
// Same selectors/specs as actual attack pad, not a relabeled baseline slot.
const actionLinkages=makeHeroLinkages(T,hero),actionGait=makeGait(),footwork=makeForgeFootwork(),actionFeet=buildFootIK(T,hero.rig),stance={x:0,crouch:0,z:0};
actionGait.reset({x:0,z:0,heading:0});
let actionWorld=0,actionGrounded=0,actionEye=0;const failures=[];
const samplesByPhase=stress?[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95]:[.15,.45,.75,.95];
for(const [id,moves] of Object.entries(FORGE_MOVES)){
 pose.equip(id);
 for(const move of moves.filter(m=>!process.env.IRON_ACTIONS||process.env.IRON_ACTIONS.split(',').includes(m.action)))for(const phase of ['active'])for(const phaseProgress of samplesByPhase){
  const step={phase,phaseProgress},frame={move,...step};
  for(const fullGrounding of [false,true])for(const load of stress?[0,1]:[1]){
   const weight=load*Math.cos(phaseProgress*6.6),reaction=load*(phase==='active'?-.8:phase==='recovery'?-.4:0);
   const ease=phaseProgress*phaseProgress*(3-2*phaseProgress);
   const groundBlend=phase==='windup'?ease:phase==='recovery'?1-ease:1;
   const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   for(const pace of [0,.8]){
    hero.pose({move:pace,phase:2.4,time:.61,strideBalance:false});
    sampleForgeStance(frame,stance);
    const stanceX=stance.x,stanceZ=stance.z;
    hero.rig.hips.position.x=stanceX;hero.rig.hips.position.z=stanceZ;
    const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;actionGait.data.move=pace;
    const grounded=pace===0?footwork.sample(frame,actionGait.data,0):actionGait.data;
    const authored=hero.rig.hips.position.y,crouchApplied=actionFeet(fullGrounding?grounded:actionGait.data,0,stance.crouch)??0;
    const stanceY=crouchApplied+(fullGrounding?(hero.rig.hips.position.y-authored-crouchApplied)*groundBlend:0);
    hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
    pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX,stanceY,stanceZ,stanceTurn});
    actionLinkages.update();
    try{checkSpatial(hero.group,false,id,{pace,step,variant:0,weight,reaction,action:move.action+(fullGrounding?' grounded':' crouch-only')});}catch(err){failures.push(err.message);}
    if(fullGrounding)actionGrounded++;else actionWorld++;
   }
  }

 }
}
console.log(JSON.stringify({samples:actionWorld+actionGrounded,failures},null,2));
if(process.env.IRON_REPORT_ONLY!=='1')assert.equal(failures.length,0,'sampled active containment failures');
