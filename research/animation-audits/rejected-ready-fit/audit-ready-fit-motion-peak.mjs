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
import {isoFrame,isoScreen} from './dist/isometric.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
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

function draw(env,frame,pace){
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
 pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});links.update();hero.group.updateWorldMatrix(true,true);
 return {tip:mounts[0].localToWorld(vec().fromArray(ARMAMENT_ART[id].contact)),arms:rig.legs.map(a=>({elbow:a.elbow.getWorldPosition(vec()),wrist:a.elbow.getObjectByName('combat-grip-'+(a.s>0?'R':'L')).getWorldPosition(vec()),q:a.elbow.getWorldQuaternion(new T.Quaternion())}))};
}
const specs=[...FORGE_MOVES[id],...FORGE_MOVES[id].map(m=>forgeFollowupFor(m.action).move),forgeChargedMoveFor(id)];
const project=(a,b,zoom)=>{const view=isoFrame({x:0,z:0,aspect:390/844,yaw:Math.PI/4,zoom}),x=isoScreen(view,a),y=isoScreen(view,b);return Math.hypot((x.x-y.x)*195,(x.y-y.y)*422);};
const results=[];
for(const hz of (process.env.READY_PEAK_HZ?[Number(process.env.READY_PEAK_HZ)]:[30,60,120])){
 let worstOld=null,worstNew=null,worstDelta=null,worstArm=null,n=0;
 for(const move of specs)for(const phase of ['windup','recovery']){
  const len=phase==='windup'?move.windup:move.recovery;let a=null,b=null;
  for(let i=0;i<=Math.ceil(len*hz);i++){
   const p=Math.min(1,i/(len*hz)),frame={move,phase,phaseProgress:p,presentationVariant:0,yaw:0},old=draw(oldEnv,frame,0),neo=draw(newEnv,frame,0);
   if(a){
    const oldStep=old.tip.distanceTo(a.tip),newStep=neo.tip.distanceTo(b.tip),row={name:move.name,action:move.action,phase,p,prev:Math.max(0,(i-1)/(len*hz)),hz,oldStep,newStep,oldCss:project(a.tip,old.tip,100),newCss:project(b.tip,neo.tip,100),oldZoom:project(a.tip,old.tip,145),newZoom:project(b.tip,neo.tip,145)};
    if(!worstOld||oldStep>worstOld.oldStep)worstOld=row;
    if(!worstNew||newStep>worstNew.newStep)worstNew=row;
    if(!worstDelta||newStep-oldStep>worstDelta.newStep-worstDelta.oldStep)worstDelta=row;
    for(let k=0;k<2;k++){
     const oldArm=old.arms[k].elbow.distanceTo(a.arms[k].elbow),newArm=neo.arms[k].elbow.distanceTo(b.arms[k].elbow);
     if(!worstArm||newArm>worstArm.newArm)worstArm={...row,side:k===0?-1:1,oldArm,newArm,oldArmCss:project(a.arms[k].elbow,old.arms[k].elbow,100),newArmCss:project(b.arms[k].elbow,neo.arms[k].elbow,100),oldJoint:a.arms[k].q.angleTo(old.arms[k].q),newJoint:b.arms[k].q.angleTo(neo.arms[k].q)};
    }n++;
   }
   a=old;b=neo;
  }
 }
 results.push({hz,n,worstOld,worstNew,worstDelta,worstArm});
}
console.log(JSON.stringify({id,results},null,2));
