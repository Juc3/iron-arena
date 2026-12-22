import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makePlayerHitArt} from './dist/player-hit-art.js';
import {checkSpatial,checkUnoccupiedArm} from './qa-mesh-containment.mjs';
const controller=makePlayerHitArt(),zero=Array(9).fill(0);
const m=(yaw,damage=20,guarded=false)=>{controller.reset();assert(controller.hit({yaw,heading:0,damage,mass:1.4,guarded}));const a=controller.sample(.045);return [...a.channels];};
assert(!controller.hit({yaw:0,heading:0,damage:0}));
assert(!controller.hit({yaw:0,heading:0,damage:25,dodged:true}));
assert(!controller.hit({yaw:0,heading:0,damage:25,defeated:true}));
assert.deepEqual([...controller.sample(.02).channels],zero);
const front=m(0),back=m(Math.PI),right=m(Math.PI/2),left=m(-Math.PI/2),guard=m(0,10,true);
assert(front[0]>0&&back[0]<0&&Math.abs(front[0]+back[0])<1e-7);
assert(right[1]<0&&left[1]>0&&Math.abs(right[1]+left[1])<1e-7);
assert(front[0]>guard[0]&&front[5]>guard[5]);
const directions=Array.from({length:8},(_,i)=>i*Math.PI/4);
assert.equal(new Set(directions.map(y=>m(y).map(v=>v.toFixed(4)).join(','))).size,8);
for(const yaw of directions){
 controller.reset();controller.hit({yaw,heading:0,damage:30,mass:1.5});
 const first=[...controller.sample(0).channels];assert.deepEqual(first,zero);
 const peak=controller.sample(.045);assert(peak.active);
 assert.deepEqual([...controller.sample(0,{paused:true}).channels],[...peak.channels]);
 for(let i=0;i<18;i++)controller.sample(1/60);
 assert(!controller.sample(1/60).active,'old impulse lingered');
 controller.hit({yaw,heading:0,damage:30});
 assert(!controller.sample(1/60,{suppressed:true}).active);
 assert(!controller.sample(1/60).active,'even a one-frame suppression must not replay a delayed impulse');
 for(let i=0;i<22;i++)assert(!controller.sample(1/60,{suppressed:true}).active);
 assert(!controller.sample(1/60).active,'suppressed hit replayed after strike');
 controller.hit({yaw,heading:0,damage:30});controller.sample(.045);
 assert(!controller.sample(.045,{reduced:true}).active);
 controller.hit({yaw,heading:0,damage:30});controller.sample(.045);
 assert(!controller.sample(.21).active,'long gap should clear visual impulses');
}
controller.hit({yaw:0,heading:0,damage:40});controller.sample(.025);
controller.hit({yaw:0,heading:0,damage:40});const double=controller.sample(.045);
assert(Math.abs(double.channels[0])<=.18&&double.channels[5]<=.075);

const read=async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
let poses=0,contacts=0,maxGrip=0,freeChecks=0,plants=0,maxPlant=0;
const failures=[],point=new T.Vector3(),grip=new T.Vector3();
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',read,tier),hero=makeFoundryHero(T,asset),world=new T.Group();world.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),links=makeHeroLinkages(T,hero),gait=makeGait(),solve=buildFootIK(T,hero.rig);
 for(const id of ['rivet','anvil','survey','weavers','aegis']){
  pose.equip(id);
  for(const direction of directions)for(const pace of [0,.8])for(const moment of [.045,.115]){
   controller.reset();controller.hit({yaw:direction,heading:0,damage:32,mass:1.5});
   let passed=0,art=controller.sample(0);
   while(passed+1e-9<moment){const dt=Math.min(1/60,moment-passed);art=controller.sample(dt);passed+=dt;}
   const c=art.channels;
   const state={x:0,z:0,heading:direction*.19};
   gait.reset(state);
   if(pace>0)for(let i=0;i<36;i++){
    const dx=.020*pace*Math.sin(i*.18),dz=.048*pace;
    state.x+=dx;state.z+=dz;gait.step(state,1/60,dx,dz,false);
   }
   hero.group.position.set(state.x,0,state.z);hero.group.rotation.y=state.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:gait.data.stride,move:gait.data.move,time:.61,grounded:true,strideBalance:true});
   const stanceY=solve(gait.data,state.heading,applyGroundedArt(hero.rig,gait.data)+c[5])??0;
   const leanX=-.04+c[0],leanZ=c[1];
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   hero.rig.head.rotation.x+=c[2];hero.rig.head.rotation.y+=c[3];hero.rig.head.rotation.z+=c[4];
   pose.draw({move:gait.data.move,time:.61,leanX,leanZ,reaction:.4,weight:0,stanceY,hitArt:art,carryPhase:gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load});
   links.update();world.updateMatrixWorld(true);
   try{checkSpatial(hero.group,false,id,{pace,step:null,variant:0,weight:0,reaction:.4,action:'hit '+tier+' '+id+' yaw '+direction+' t '+moment});}
   catch(e){failures.push(e.message);}
   try{freeChecks+=checkUnoccupiedArm(hero.rig,id,'hit '+tier+' '+direction);}catch(e){failures.push(e.message);}
   for(const leg of hero.rig.legs){const f=gait.data.feet.find(x=>x.side===leg.s);if(f!==gait.data.active&&f.y<.001){leg.ankle.getWorldPosition(point);const err=point.distanceTo(grip.set(f.x,.163,f.z));maxPlant=Math.max(maxPlant,err);assert(err<.02);plants++;}}
   const [main,secondary]=hero.group.children.filter(v=>v.children?.some(a=>a.userData?.armamentId)).slice(-2);
   for(const arm of hero.rig.legs){
    const hand=arm.elbow.getObjectByName(arm.s>0?'combat-grip-R':'combat-grip-L');
    if(!hand?.visible)continue;
    const isPair=id==='weavers'&&arm.s<0,station=arm.s<0?(id==='survey'?.31:id==='anvil'?-.23:0):0;
    const prop=isPair?secondary:main;prop.localToWorld(grip.set(0,station,0));hand.getWorldPosition(point);
    maxGrip=Math.max(maxGrip,point.distanceTo(grip));assert(point.distanceTo(grip)<.003);contacts++;
   }
   poses++;
  }
 }
}
console.log(JSON.stringify({directions:8,poses,contacts,maxGrip,plants,maxPlant,freeChecks,failures},null,2));
assert.equal(failures.length,0,'hit body visual clips actual prop/body');
