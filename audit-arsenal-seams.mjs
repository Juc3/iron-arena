// Actual virtual rig continuity at author's guard seams and different
// presentation cadences. New signature paths keep root clocks; this test
// records discontinuities separately from spatial containment.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadAuditRoster} from './qa-arsenal-roster-tier.mjs';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL,arsenalMoves} from './dist/arsenal-registry.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {ROLL,DIRECTIONAL_ROLLS,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const tier=process.argv[2]??'standard',filter=process.env.IRON_ARSENAL_IDS?.split(',');
await hydrateAuditProps(T,filter);
const {result:source,heroTriangles}=await loadAuditRoster(tier);
const hero=makeFoundryHero(T,source.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail),gait=makeGait(),feet=buildFootIK(T,hero.rig),foot=makeForgeFootwork(),axis=new T.Vector3(1,0,0);
function frame(move,t,variant){if(t<0||t>move.duration)return null;const phase=t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',u=phase==='windup'?t/move.windup:phase==='active'?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery;return {move,phase,phaseProgress:Math.max(0,Math.min(1,u)),t,presentationVariant:variant};}
function render(move,t,variant,roll=null){
 const phase=move?frame(move,t,variant):null,time=.72+Math.max(0,t);actor.position.y=roll?roll.lift+forgeDodgeLift(roll):0;body.quaternion.setFromAxisAngle(axis,roll?.angle??0);
 hero.pose({roll:roll?.u??null,time,grounded:true,move:0,strideBalance:!phase});
 if(roll)applyForgeDodgeRig(hero.rig,roll);else{
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 }
 const out={x:0,z:0,crouch:0,turn:0};let stanceY=0,turn=0;
 if(phase&&sampleForgeStance(phase,out)){hero.rig.hips.position.x=out.x;hero.rig.hips.position.z=out.z;hero.rig.hips.rotation.y+=out.turn;hero.rig.head.rotation.y-=out.turn*.78;turn=out.turn;const before=hero.rig.hips.position.y,step=foot.sample(phase,gait.data,0,1/60),d=feet(step,0,out.crouch)??0,u=phase.phaseProgress**2*(3-2*phase.phaseProgress);stanceY=d+(hero.rig.hips.position.y-before-d)*(phase.phase==='windup'?u:phase.phase==='recovery'?1-u:1);}
 pose.draw({frame:phase,variant,time,stanceX:out.x,stanceZ:out.z,stanceY,stanceTurn:turn,rolling:!!roll,rollArt:roll});actor.updateMatrixWorld(true);
 const prop=pose.traceProp();if(!prop)return null;const root=prop.getWorldPosition(new T.Vector3()),q=prop.getWorldQuaternion(new T.Quaternion());return {root,q};
}
const delta=(a,b)=>!a||!b?null:{position:a.root.distanceTo(b.root),angle:a.q.angleTo(b.q)};
function run(item,id,move,hz,variant){pose.equip(item.family,id);gait.reset({x:0,z:0,heading:0});foot.reset();
 const ready=render(null,0,variant),entry=render(move,0,variant),entryDelta=delta(ready,entry);let maxPosition=0,maxAngle=0;
 let prior=entry;for(let k=1;k<=Math.ceil(move.duration*hz);k++){const t=Math.min(move.duration,k/hz),a=render(move,t,variant),d=delta(prior,a);if(d){maxPosition=Math.max(maxPosition,d.position);maxAngle=Math.max(maxAngle,d.angle);}prior=a;}
 const ending=render(move,move.duration,variant),after=render(null,move.duration,variant),exitDelta=delta(ending,after);assert(entryDelta&&exitDelta);
 // Cancel a real visible signature into each authored roll stage, then
 // return to the same ordinary-ready pose. Hidden compact edges allowed;
 // no stale root, no NaN, and no final pose disagreement.
 for(const p of [.22,.55,.83]){render(move,move.duration*p,variant);for(const u of [.03,.25,.55,.83,.98]){const r=rollPose(ROLL.duration*u,DIRECTIONAL_ROLLS.forward[1]);const f=render(null,move.duration*p,variant,r);if(f)assert(Number.isFinite(f.root.length()+f.q.length()));}const back=render(null,move.duration,variant);const d=delta(after,back);assert(d&&d.position<1e-8&&d.angle<1e-6);}
 return {entryDelta,exitDelta,maxPosition,maxAngle};
}
const rows=[];for(const item of NEW_ARSENAL.filter(x=>!x.spells&&(!filter||filter.includes(x.id)))){
 const m=arsenalMoves(item.id).find(x=>x.arsenalGesture),base=FORGE_MOVES[item.family].find(x=>x.action===m.action);
 for(const hz of [30,60,120])for(const variant of [0,1,2]){
  const old=run(item,item.family,base,hz,variant),next=run(item,item.id,m,hz,variant);
  // Both paths intentionally share guard endpoints; genuine new point
  // differs inside active travel only. Allow tiny transform FP.
  assert(next.entryDelta.position<=old.entryDelta.position+.02&&next.exitDelta.position<=old.exitDelta.position+.02,item.id+' guard position seam');
  assert(next.entryDelta.angle<=old.entryDelta.angle+.15&&next.exitDelta.angle<=old.exitDelta.angle+.15,item.id+' guard orientation seam');
  rows.push({id:item.id,hz,variant,old,next});
 }
 console.error(item.id,'seams pass');
}
console.log(JSON.stringify({tier,heroTriangles,rows:rows.length,details:rows}));
