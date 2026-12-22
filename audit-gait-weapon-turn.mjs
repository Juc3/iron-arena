// Regression: reproduce realistic move/reversal and abrupt target-switch input
// through the fixed simulation clock; verify current mesh-vertex containment
// using the same parity method as the existing combat-pose audit.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {createCombatant,startAttack,advanceCombat,cancelAttack} from './dist/combat-core.js';
import {createState,step} from './dist/motion.js';
import {armamentPhysics} from './dist/forge-physics.js';
const tier=process.env.IRON_GAIT_TIER==='ultra'?'ultra':'standard';
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},tier);
const hero=makeFoundryHero(T,asset),scene=new T.Scene(),pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig);
scene.add(hero.group);const mounts=hero.group.children.slice(-2),links=makeHeroLinkages(T,hero);
let poses=0,gripError=0,maxAngles={thigh:0,knee:0,ankle:0};
const wrist=new T.Vector3(),grip=new T.Vector3();
const moves=Object.values(FORGE_MOVES).flat();
for(const move of moves)for(const cancel of [true,false]){
 pose.equip(move.id);
 const root=createState(),g=makeGait(),f=makeForgeFootwork(),fighter=createCombatant('p');root.x=root.z=0;g.reset(root);
 startAttack(fighter,move,0);
 let accum=0,sim=0,frame=null;const prev=new Map();
 const stance={x:0,z:0,crouch:0},selected=new Set([4,6,8,10,12,15,18,22]);
 for(let i=0;i<=22;i++){
  accum+=1.25/30;
  while(accum>=1/60-1e-9){
   accum-=1/60;sim+=1/60;
   if(cancel&&fighter.attack&&sim>=move.windup*.66){cancelAttack(fighter);frame=null;}
   const freedom=fighter.attack?(frame?.phase==='recovery'?.38:.12)*(1-armamentPhysics(move.id).mass*.21):1;
   const axes=sim>=move.windup*.45?{x:.8*freedom,z:.6*freedom}:{x:0,z:0},x=root.x,z=root.z;
   step(root,{...axes,faceYaw:sim>=move.windup*.75?Math.PI:0},1/60,17);g.step(root,1/60,root.x-x,root.z-z,false,true);frame=advanceCombat(fighter,1/60);
  }
  const yaw=frame?.yaw??root.heading;
  hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=yaw;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:g.data.contactPhase,move:g.data.move,time:i/30,strideBalance:!frame});
  const crouch=frame?0:applyGroundedArt(hero.rig,g.data),authoredY=hero.rig.hips.position.y,brace=sampleForgeStance(frame,stance,true);
  let stanceTurn=0;
  if(brace){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;stanceTurn=stance.turn*(1-.5*g.data.move);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;}
  const foot=f.sample(brace?frame:null,g.data,yaw,1/30);
  if(brace&&frame.phase!=='active'&&applyForgeSupportBalance(stance,foot,root.x,root.z,yaw,frame)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
  let sy=solve(foot,yaw,crouch+stance.crouch)??0;
  if(brace){const p=frame.phaseProgress,u=p*p*(3-2*p),e=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;sy+=(hero.rig.hips.position.y-authoredY-sy)*e;}
  pose.draw({frame,time:i/30,move:g.data.move,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn,carryPhase:g.data.contactPhase,carryPace:g.data.carryPace,carryThreat:g.data.carryThreat,carrySupport:g.data.support,carryLoad:g.data.load,carryLateral:g.data.lateral,carryForward:g.data.forward});links.update();
  hero.group.updateWorldMatrix(true,true);
  for(const l of hero.rig.legs)for(const part of Object.keys(maxAngles)){const key=l.s+part,q=l[part].getWorldQuaternion(new T.Quaternion()),p=prev.get(key);if(p)maxAngles[part]=Math.max(maxAngles[part],q.angleTo(p)*180/Math.PI);prev.set(key,q);}
  if(!selected.has(i))continue;
  hero.group.updateWorldMatrix(true,true);
  const [main,secondary]=mounts;
  const right=hero.rig.legs.find(l=>l.s===1),left=hero.rig.legs.find(l=>l.s===-1);
  for(const [l,mount,offset] of [[move.id==='aegis'?left:right,main,0],...(move.id==='anvil'||move.id==='survey'?[[left,main,move.id==='anvil'?-.23:.31]]:move.id==='weavers'?[[left,secondary,0]]:[])]){
   l.elbow.getObjectByName('combat-grip-'+(l.s===1?'R':'L')).getWorldPosition(wrist);mount.localToWorld(grip.set(0,offset,0));gripError=Math.max(gripError,wrist.distanceTo(grip));
  }
  checkSpatial(hero.group,false,move.id,{pace:g.data.move,step:frame,variant:0,weight:0,reaction:0,action:move.action+' '+(cancel?'cancel':'full')+' hard-switch frame '+i});
  poses++;
 }
}
assert(gripError<.003);assert(Object.values(maxAngles).every(deg=>deg<=90),'large frame-wise lower-body rotational jump');
console.log('PASS: '+tier+' '+poses+' live weapon hard-switch/pivot mesh poses with preserved physical grip, maximum '+gripError+'m');

console.log("Peak live 30 Hz joint angles",maxAngles);
