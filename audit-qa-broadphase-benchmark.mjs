import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeIdleDirector,applyIdleArt,IDLE_VARIANTS,IDLE_FAMILIES} from './dist/hero-idles.js';
import {makeArmedIdleArt} from './dist/armed-idle-art.js';
import {isoFrame,isoScreen} from './dist/isometric.js';
const tier=process.env.IDLE_TIER==='ultra'?'ultra':'standard';
const ids=['rivet','anvil','survey','weavers','aegis'],dt=1/60,controller=makeArmedIdleArt();
const director=makeIdleDirector(0x137a73),choices=new Map();
let pure=0;
for(let i=0;i<28000&&choices.size<IDLE_VARIANTS;i++){
 const p=director.update({dt:.10,active:true});
 if(p.variant===null)continue;
 const prior=choices.get(p.variant)??[];
 prior.push({...p,channel:Float32Array.from(p.channel)});choices.set(p.variant,prior);
 for(const id of ids){
  const orig=Array.from(p.channel),out=controller.sample(p,id);
  assert.deepEqual(Array.from(p.channel),orig);
  assert(out.view.variant===p.variant&&out.view.action===p.action);
  assert([...out.grip,...out.otherGrip,...out.view.channel,out.leanX,out.leanY,out.leanZ].every(Number.isFinite));pure++;
  const reduced=controller.sample(p,id,{reduced:true});
  assert(!reduced.active&&reduced.view.weight===0&&reduced.grip.every(v=>v===0));
  const active=controller.sample(p,id,{frame:{move:{action:'rivet-cleave'},phase:'active',phaseProgress:.5}});
  assert(!active.active&&active.view.weight===0&&active.grip.every(v=>v===0));
 }
}
assert.equal(choices.size,256);
const selected=[];
for(const [variant,rows] of choices){
 if(((variant%32)>>1&3)!==1)continue; // all 8 families, 2 sides, 4 amplitudes; one tempo per geometry test.
 const sorted=[...rows].sort((a,b)=>Math.hypot(...b.channel)-Math.hypot(...a.channel));
 selected.push(sorted[0]);
 selected.push(rows[Math.floor(rows.length*.28)]);
 selected.push(rows[Math.floor(rows.length*.68)]);
}
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const mounts=hero.group.children.slice(-2),solve=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero),gait=makeGait();
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion();
import {checkSpatial,checkUnoccupiedArm as exactUnoccupiedArm} from './qa-mesh-containment.mjs';
const checkUnoccupiedArm=exactUnoccupiedArm;
import {performance} from 'node:perf_hooks';
const compareBroad=true,oldProbe=compareBroad?(await import('./qa-mesh-containment-exact.mjs')).checkSpatial:null;
let exactMs=0,broadMs=0,broadPairs=0;
let freeArmSamples=0,freeArmPenetrations=0;
let poses=0,grips=0,plants=0,maxGrip=0,maxPlant=0,maxOldElbow=0,maxNewElbow=0;
const reports=[];
const view=isoFrame({x:0,z:0,aspect:390/844,yaw:Math.PI/4,zoom:100});
function wristPixels(a,b){let max=0;for(const i of [3,9]){
 const ap=isoScreen(view,{x:a[i],y:a[i+1],z:a[i+2]}),bp=isoScreen(view,{x:b[i],y:b[i+1],z:b[i+2]});
 max=Math.max(max,Math.hypot((ap.x-bp.x)*195,(ap.y-bp.y)*422));
 }return max;}
function poseIdle(id,p,armed,heading=0){
 const state={x:0,z:0,heading};gait.reset(state);hero.group.position.set(0,0,0);hero.group.rotation.y=heading;
 hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({move:0,phase:gait.data.stride,time:.61,grounded:true,strideBalance:true});
 const art=controller.sample(p,id),view=armed?art.view:p;
 applyIdleArt(hero.rig,view);
 const crouch=applyGroundedArt(hero.rig,gait.data,view);
 const stanceY=solve(gait.data,state.heading,crouch)??0;
 pose.draw({time:.61,move:0,stanceY,leanX:armed?art.leanX:0,leanZ:armed?art.leanZ:0,idleLeanY:armed?art.leanY:0,armedIdle:armed?art:null,carryPace:0,carryThreat:0});
 links.update();scene.updateMatrixWorld(true);
 const arms=hero.rig.legs.map(l=>l.elbow.getWorldPosition(vec()).toArray().concat(l.elbow.localToWorld(vec().set(0,-.335,.042)).toArray()));
 const mount=mounts[0].position.toArray().concat(mounts[0].quaternion.toArray());
 return [...arms.flat(),...mount,...hero.rig.head.rotation.toArray().slice(0,3)];
}
const quiet={action:'idle',variant:null,weight:1,side:1,breath:0,channel:new Float32Array(14)};
for(const id of ids){
 if(process.env.IDLE_WEAPON&&process.env.IDLE_WEAPON!==id)continue;
 pose.equip(id);const neutral=poseIdle(id,quiet,true);const different=new Map();
 for(const [sampleIndex,p] of selected.entries()){
  if(compareBroad&&sampleIndex%20!==0)continue;
  const old=poseIdle(id,p,false),now=poseIdle(id,p,true);
  for(const l of hero.rig.legs){
   const plant=gait.data.feet.find(f=>f.side===l.s);
   const err=l.ankle.getWorldPosition(vec()).distanceTo(vec().set(plant.x,plant.y+.163,plant.z));maxPlant=Math.max(maxPlant,err);assert(err<.030,id+' plant');plants++;
  }
  const pairs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
  for(const [side,owner,station] of pairs){
   const arm=hero.rig.legs.find(a=>a.s===side),wrist=arm.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
   const gap=wrist.getWorldPosition(vec()).distanceTo(owner.localToWorld(vec().set(0,station,0)));
   maxGrip=Math.max(maxGrip,gap);assert(wrist.visible&&gap<.003);grips++;
  }
  const probeArgs=[hero.group,false,id,{pace:0,step:{phase:'idle',phaseProgress:0},variant:p.variant,weight:0,reaction:0,action:p.action+' '+id}];
  if(compareBroad){
   const call=fn=>{const t=performance.now();let error=null;try{fn(...probeArgs);}catch(e){error=e.message;}return [error,performance.now()-t];};
   let old,now;if(broadPairs%2===0){old=call(oldProbe);now=call(checkSpatial);}else{now=call(checkSpatial);old=call(oldProbe);}
   assert.equal(now[0],old[0]);assert.equal(now[0],null);exactMs+=old[1];broadMs+=now[1];broadPairs++;
  }else checkSpatial(...probeArgs);
  freeArmSamples+=checkUnoccupiedArm(hero.rig,id,p.action+' '+p.variant);poses++;
  const record=different.get(p.action)??{old:0,now:0,change:0,wristOldCss:0,wristNewCss:0,wristDeltaCss:0};
  record.old=Math.max(record.old,Math.hypot(...old.slice(0,19).map((v,k)=>v-neutral[k])));
  record.now=Math.max(record.now,Math.hypot(...now.slice(0,19).map((v,k)=>v-neutral[k])));
  record.change=Math.max(record.change,Math.hypot(...now.slice(0,19).map((v,k)=>v-old[k])));
  record.wristOldCss=Math.max(record.wristOldCss,wristPixels(old,neutral));
  record.wristNewCss=Math.max(record.wristNewCss,wristPixels(now,neutral));
  record.wristDeltaCss=Math.max(record.wristDeltaCss,wristPixels(now,old));
  different.set(p.action,record);
 }
 reports.push({id,gestures:Object.fromEntries(different)});
 console.log(id,'passed',poses);
}
console.log(JSON.stringify({tier,pure,variants:choices.size,selected:selected.length,poses,grips,plants,freeArmSamples,freeArmPenetrations,maxGrip,maxPlant,broadPairs,exactMs,broadMs,speedup:broadMs?exactMs/broadMs:null,reports},null,2));
