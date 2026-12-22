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
const pose=makeCombatPose(T,hero.rig,createArmament,Armament.poseArmamentDetail);
scene.add(hero.group,camera);camera.add(pose.viewmodel);
// Same exact containment semantics, with optional original exhaustive helper
// for independent equivalence checks. The default broad phase cannot change
// the inset box, ray parity or authored grasp exclusion.
const {checkSpatial}=await import(process.env.IRON_QA_EXACT==='1'?'./qa-mesh-containment-exact.mjs':'./qa-mesh-containment.mjs');
const stress=process.env.IRON_FORGE_MESH_STRESS==='1';
// Sequential fixed-step attacks: unlike isolated synthetic phase sampling,
// the actual authored step really lifts/plants every foot before contact.
const actionLinkages=makeHeroLinkages(T,hero),actionGait=makeGait(),footwork=makeForgeFootwork(),actionFeet=buildFootIK(T,hero.rig),stance={};
const failures=[];let samples=0,corrected=0,maxAnkle=0;
const endpoint=new T.Vector3(),expected=new T.Vector3();
const stride=Number(process.env.IRON_SAMPLE_STRIDE||2);
const variants=process.env.IRON_ALL_VARIANTS==='1'?[0,1,2]:[0];
for(const [id,moves] of Object.entries(FORGE_MOVES))for(const move of moves.filter(m=>!process.env.IRON_ACTIONS||process.env.IRON_ACTIONS.split(',').includes(m.action)))for(const load of [0,1])for(const variant of variants){
 pose.equip(id);actionGait.reset({x:0,z:0,heading:0});footwork.reset();const actor=createCombatant('player');startAttack(actor,move,0);let tick=0;
 while(actor.attack){
  const frame=advanceCombat(actor,1/60);frame.presentationVariant=variant;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({time:frame.t,strideBalance:false});
  const y0=hero.rig.hips.position.y,p=frame.phaseProgress,phase=frame.phase,e=p*p*(3-2*p);
  sampleForgeStance(frame,stance);
  const grounded=footwork.sample(frame,actionGait.data,0,1/60);
  const before=[stance.x,stance.z];if(process.env.IRON_SUPPORT!=='0'&&applyForgeSupportBalance(stance,grounded,0,0,0,frame))corrected++;
  if(frame.phase==='active')assert.deepEqual([stance.x,stance.z],before,'changed active pose support');
  const stanceX=stance.x,stanceZ=stance.z,stanceTurn=stance.turn??0;
  hero.rig.hips.position.x=stanceX;hero.rig.hips.position.z=stanceZ;hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
  let stanceY=actionFeet(grounded,0,stance.crouch)??0;
  stanceY+=(hero.rig.hips.position.y-y0-stanceY)*(phase==='windup'?e:phase==='active'?1:1-e);
  const weight=load*Math.cos(p*6.6),reaction=load*(phase==='active'?-.8:phase==='recovery'?-.4:0),leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
  hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
  pose.draw({frame,variant,time:frame.t,weight,reaction,leanX,leanZ,stanceX,stanceY,stanceZ,stanceTurn});
  if(phase==='active'||tick++%stride)continue;
  actionLinkages.update();
  for(const leg of hero.rig.legs){const f=grounded.feet.find(x=>x.side===leg.s);leg.ankle.getWorldPosition(endpoint);maxAnkle=Math.max(maxAnkle,endpoint.distanceTo(expected.set(f.x,.163+f.y,f.z)));}
  const step={phase,phaseProgress:p};try{checkSpatial(hero.group,false,id,{pace:0,step,variant,weight,reaction,action:move.action+' actual support'});}catch(err){failures.push(err.message);}
  samples++;
 }
}
console.log(JSON.stringify({samples,corrected,maxAnkle,failures},null,2));
assert(maxAnkle<.019);
if(process.env.IRON_REPORT_ONLY!=='1')assert.equal(failures.length,0,'sampled support containment failures');
