import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
const id=process.env.READY_WEAPON??'anvil',tier=process.env.READY_TIER==='ultra'?'ultra':'standard';
const beforeRoot=process.argv[2];if(!beforeRoot)throw Error('Pass the exact prior checkout to compare.');
const beforeFactory=(await import(pathToFileURL(resolve(beforeRoot,'dist/combat-pose.js')))).makeCombatPose;
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const vec=()=>new T.Vector3();
function environment(asset,factory){
 const hero=makeFoundryHero(T,asset),world=new T.Group();world.add(hero.group);
 const rig=hero.rig,pose=factory(T,rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2),links=makeHeroLinkages(T,hero),solve=buildFootIK(T,rig),gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0,turn:0};
 pose.equip(id);return {hero,rig,pose,mounts,links,solve,gait,foot,stance};
}
const oldEnv=environment(asset.clone(true),beforeFactory),newEnv=environment(asset,makeCombatPose);
let n=0,oldProp=0,newProp=0,addedProp=0,oldArm=0,newArm=0,addedArm=0,maxGrip=0,maxActive=0,maxStepOld=0,maxStepNew=0;const added=[],rows=[];
function draw(env,frame,pace,probe=true){
 const {hero,rig,pose,mounts,links,solve,gait,foot,stance}=env;
 const p=frame.phaseProgress,weight=Math.cos(p*6.6)*.8,reaction=frame.phase==='recovery'?-.4:0;
 rig.hips.position.x=rig.hips.position.z=0;hero.pose({move:pace,phase:2.4,time:.61,grounded:true,strideBalance:false});
 gait.reset({x:0,z:0,heading:0});gait.data.move=pace;foot.reset();sampleForgeStance(frame,stance);
 rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;
 const stanceTurn=(stance.turn??0)*(1-.5*pace);rig.hips.rotation.y+=stanceTurn;rig.head.rotation.y-=stanceTurn*.78;
 const feet=foot.sample(frame,gait.data,0),authored=rig.hips.position.y;
 if(frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,0,0,0,frame)){rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;}
 const crouch=solve(feet,0,stance.crouch)??0;
 const ease=p*p*(3-2*p),blend=frame.phase==='active'?1:frame.phase==='windup'?ease:1-ease,stanceY=crouch+(rig.hips.position.y-authored-crouch)*blend;
 const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;rig.torso.rotation.x+=leanX;rig.torso.rotation.z+=leanZ;
 pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});links.update();hero.group.updateMatrixWorld(true);
 for(const side of [-1,1]){
  const a=rig.legs.find(v=>v.s===side),w=a.elbow.getObjectByName('combat-grip-'+(side===1?'R':'L')),station=side===1?0:ARMAMENT_ART[id].support[1];
  const e=w.getWorldPosition(vec()).distanceTo(mounts[0].localToWorld(vec().set(0,station,0)));maxGrip=Math.max(maxGrip,e);assert(e<.003);
 }
 const fails={prop:null,arms:[]};
 if(probe){
  try{checkSpatial(hero.group,false,id,{pace,step:frame,variant:frame.presentationVariant,weight,reaction,action:frame.move.action});}catch(e){fails.prop=e.message;}
  for(const side of [-1,1])try{checkArmBodyFull(rig,side,id+'/'+side);}catch(e){fails.arms.push({side,error:e.message});}
 }
 return {fails,tip:mounts[0].localToWorld(vec().fromArray(ARMAMENT_ART[id].contact)),pos:mounts[0].position.clone(),q:mounts[0].quaternion.clone()};
}
const base=FORGE_MOVES[id],specs=process.env.READY_FULL==='1'?[...base,...base.map(m=>forgeFollowupFor(m.action).move),forgeChargedMoveFor(id)]:base;
for(const move of specs)for(const phase of ['windup','recovery','active'])for(const pace of [0,.8])for(const variant of (process.env.READY_FULL==='1'?[0,1,2]:[0])){
 const positions=phase==='active'?[.35,.55,.75]:[0,.08,.16,.24,.34,.43,.55,.68,.82,.94,1];
 for(const p of positions){
  const frame={move,phase,phaseProgress:p,presentationVariant:variant,yaw:0};
  const old=draw(oldEnv,frame,pace),neo=draw(newEnv,frame,pace);
  if(old.fails.prop)oldProp++;if(neo.fails.prop)newProp++;
  if(!old.fails.prop&&neo.fails.prop){addedProp++;if(added.length<18)added.push({move:move.name,phase,p,pace,variant,prop:neo.fails.prop});}
  oldArm+=old.fails.arms.length;newArm+=neo.fails.arms.length;
  for(const a of neo.fails.arms)if(!old.fails.arms.some(b=>b.side===a.side)){addedArm++;if(added.length<18)added.push({move:move.name,phase,p,pace,variant,arm:a.error});}
  if(phase==='active')maxActive=Math.max(maxActive,old.pos.distanceTo(neo.pos),old.q.angleTo(neo.q));
  n++;
 }
}
for(const move of specs)for(const phase of ['windup','recovery']){
 const len=phase==='windup'?move.windup:move.recovery;
 let a=null,b=null;for(let i=0;i<=Math.ceil(len*60);i++){
  const p=Math.min(1,i/(len*60)),frame={move,phase,phaseProgress:p,presentationVariant:0,yaw:0};
  const old=draw(oldEnv,frame,0,false),neo=draw(newEnv,frame,0,false);if(a){maxStepOld=Math.max(maxStepOld,old.tip.distanceTo(a));maxStepNew=Math.max(maxStepNew,neo.tip.distanceTo(b));}a=old.tip;b=neo.tip;
 }
}
console.log(JSON.stringify({id,tier,n,oldProp,newProp,addedProp,oldArm,newArm,addedArm,maxGrip,maxActive,maxStepOld,maxStepNew,added},null,2));

assert.equal(addedProp,0,'ready fit introduced held prop overlap');assert.equal(addedArm,0,'ready fit introduced new arm/body overlap');assert(maxActive<1e-5,'active held transform changed');
