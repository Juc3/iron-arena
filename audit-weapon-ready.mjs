import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {applyWeaponReady,readyWeight} from './dist/weapon-ready.js';

const roster=await loadRoster(()=>{},async url=>{const a=await readFile(url);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);});
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const mount=hero.group.children.at(-2),offMount=hero.group.children.at(-1);
const wrists=hero.rig.legs.map(a=>a.elbow.getObjectByName('combat-grip-'+(a.s>0?'R':'L')));
const rest=[0,0,0,0,0,0,0],point=()=>new T.Vector3();
let frames=0,grips=0,maxGrip=0;
function sample(id,{time=0,move=0,frame=null,authoredMotion=true,reduced=false,phase=null}={}){
 hero.pose({time,move,phase:phase??0,grounded:true});
 pose.draw({time,move,frame,authoredMotion,reduced,carryPhase:phase,carrySupport:Math.sin(phase??0),carryLoad:.5});
 scene.updateMatrixWorld(true);
 const [left,right]=wrists;
 const checks=id==='weavers'?[[right,mount,0],[left,offMount,0]]:
   ARMAMENT_ART[id].support?[[right,mount,0],[left,mount,ARMAMENT_ART[id].support[1]]]:
   [[id==='aegis'?left:right,mount,0]];
 for(const [hand,holder,station] of checks){
  const e=hand.getWorldPosition(point()).distanceTo(holder.localToWorld(point().set(0,station,0)));
  assert(hand.visible&&e<.003,id+' moving hand lost grip: '+e);
  grips++;maxGrip=Math.max(maxGrip,e);
 }
 frames++;
 return {grip:mount.position.clone(),tip:mount.localToWorld(point().fromArray(ARMAMENT_ART[id].contact))};
}
for (const [id,moves] of Object.entries(FORGE_MOVES)){
 pose.equip(id);
 const normal=sample(id),original=sample(id,{authoredMotion:false});
 assert(normal.grip.y<original.grip.y-.055,id+' did not lower the ready grip');
 const idle=Array.from({length:18},(_,i)=>sample(id,{time:i*.24}));
 assert(Math.max(...idle.map(p=>p.tip.distanceTo(idle[0].tip)))>.008,id+' idle motion hidden');
 const gait=Array.from({length:24},(_,i)=>sample(id,{time:i*.06,move:.82,phase:i*.31}));
 assert(Math.max(...gait.map(p=>p.tip.distanceTo(gait[0].tip)))>.012,id+' no carry gait');
 const reduce=sample(id,{time:0,reduced:true}),later=sample(id,{time:3.9,reduced:true});
 assert(reduce.tip.distanceTo(later.tip)<.00001,id+' reduced idle must hold');
 for(const move of moves){
  const orig=rest.slice(),phase=(phase,phaseProgress)=>({move,phase,phaseProgress});
  assert.equal(readyWeight(phase('windup',0)),1);
  assert.equal(readyWeight(phase('recovery',1)),1);
  applyWeaponReady(orig,id,phase('active',.68),1,.71);
  assert.deepEqual(orig,rest,id+' readiness cannot influence active pose');
  const idleNow=sample(id,{time:.41}),windup=sample(id,{frame:phase('windup',0),time:.41}),recovery=sample(id,{frame:phase('recovery',1),time:.41});
  assert(idleNow.tip.distanceTo(windup.tip)<.002,id+' begins windup from carried rest');
  assert(idleNow.tip.distanceTo(recovery.tip)<.002,id+' returns to carried rest');
 }
}
console.log('Ready carry: '+frames+' posed frames, '+grips+' palm stations; max grip error '+maxGrip.toFixed(7)+' m. Five lower carries, idle movement, planted travel phase, exact neutral transitions, and untouched active poses.');
