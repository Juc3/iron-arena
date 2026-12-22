// Actual fixed-step idle/hold→action and canceled preparation replay on the
// production model. All signals are deterministic, no runtime state changes.
// Run on before and after checkouts with the same files; compare JSON cases.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeIdleDirector,applyIdleArt} from './dist/hero-idles.js';
import {makeArmedIdleArt} from './dist/armed-idle-art.js';
import {makeForgeChargeArt} from './dist/forge-charge-art.js';
import {makeForgeCharge,beginForgeCharge,forgeChargeCue,releaseForgeCharge,clearForgeCharge,forgeChargedMoveFor} from './dist/forge-charge.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat,cancelAttack} from './dist/combat-core.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
const tier=process.env.SUPPORT_TIER==='ultra'?'ultra':'standard',dt=1/60;
const read=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const h=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',read,tier)),world=new T.Group();world.add(h.group);
const factory=process.env.SUPPORT_FACTORY?(await import(pathToFileURL(resolve(process.env.SUPPORT_FACTORY,'dist/combat-pose.js')))).makeCombatPose:makeCombatPose;
const pose=factory(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),links=makeHeroLinkages(T,h),solve=buildFootIK(T,h.rig);
const idleDirector=makeIdleDirector(0x137a73),idlePeaks=new Map();
for(let i=0;i<16000;i++){
 const p=idleDirector.update({dt:.1,active:true});if(!['wrist-diagnostic','collar-check'].includes(p.action))continue;
 const key=p.action+'/'+p.side,n=Math.hypot(...p.channel);if(n>(idlePeaks.get(key)?.norm??0))idlePeaks.set(key,{...p,norm:n,channel:Float32Array.from(p.channel)});
}
const peak=Object.fromEntries(idlePeaks),quiet={channel:new Float32Array(14),weight:0,action:'idle',side:1,variant:null,breath:0},vec=()=>new T.Vector3();
assert.equal(idlePeaks.size,4);
const cases=[],summary={ready:{n:0,left:0,right:0,prop:0},windup:{n:0,left:0,right:0,prop:0},active:{n:0,left:0,right:0,prop:0},recovery:{n:0,left:0,right:0,prop:0}};
let samples=0,grips=0,maxGrip=0,plants=0,maxPlant=0;const readyTrace=[];
for(const id of ['anvil','survey']){
 if(process.env.SUPPORT_WEAPON&&process.env.SUPPORT_WEAPON!==id)continue;
 pose.equip(id);
 const regular=FORGE_MOVES[id],charged=forgeChargedMoveFor(id);
 const recipes=[...regular.map((move,i)=>({name:'idle-'+move.action,move,idle:peak[i%2?'collar-check/-1':'wrist-diagnostic/1'],hold:false,cancel:false})),
  {name:'charge-release',move:charged,idle:peak['wrist-diagnostic/1'],hold:true,cancel:false},
  {name:'charge-cancel',move:charged,idle:peak['collar-check/-1'],hold:true,cancel:true},
  {name:'idle-cancel',move:regular[2],idle:peak['collar-check/1'],hold:false,cancel:true}];
 for(const recipe of recipes)for(const pace of [0,.68]){
  const state={x:0,z:0,heading:0},gait=makeGait(),foot=makeForgeFootwork(),idle=makeArmedIdleArt(),charge=makeForgeChargeArt(),input=makeForgeCharge(),actor=createCombatant('hero'),stance={x:0,z:0,crouch:0,turn:0};
  gait.reset(state);let frame=null,previousPhase=null;
  const pre=recipe.hold?48:0,end=pre+Math.ceil(recipe.move.duration*60)+16;
  if(recipe.hold)beginForgeCharge(input,17,id,0);else assert(startAttack(actor,recipe.move,0));
  for(let tick=0;tick<=end;tick++){
   if(recipe.hold&&tick===pre){
    if(recipe.cancel)clearForgeCharge(input);else{const intent=releaseForgeCharge(input,17,id,pre*dt);assert(intent.charged);assert(startAttack(actor,recipe.move,0));}
   }
   if(!recipe.hold&&recipe.cancel&&tick===Math.floor(recipe.move.windup*60*.6))cancelAttack(actor);
   if((!recipe.hold||tick>=pre)&&actor.attack){frame=advanceCombat(actor,dt);frame.presentationVariant=2;}else frame=null;
   // Observed movement advances whether held or released; moderate strafe
   // changes direction during preparation without teleporting root.
   const freedom=actor.attack?.spec?(frame?.phase==='recovery'?.38:.12):1,sign=tick>pre+14?-1:1,dx=pace*dt*freedom*sign,dz=.9*pace*dt*freedom;
   state.x+=dx;state.z+=dz;gait.step(state,dt,dx,dz,false,true);
   const cue=input.hold?forgeChargeCue(input,tick*dt):null,cArt=charge.sample(cue,id,{dt,frame});
   const idleDuty=recipe.hold?Math.exp(-24*tick*dt):Math.exp(-24*Math.max(0,tick)*dt),p={...recipe.idle,weight:idleDuty};
   const aArt=idle.sample(p,id,{frame,cast:cArt}),view=aArt.view;
   const g=gait.data,yaw=frame?.yaw??state.heading;
   h.group.position.set(state.x,0,state.z);h.group.rotation.y=yaw;h.rig.hips.position.x=h.rig.hips.position.z=0;
   h.pose({phase:g.contactPhase??g.stride,move:g.move,time:.61+tick*dt,grounded:true,strideBalance:!frame});
   applyIdleArt(h.rig,view);const crouch=!frame?applyGroundedArt(h.rig,g,view):0;
   const authored=h.rig.hips.position.y,brace=sampleForgeStance(frame,stance),stanceTurn=(stance.turn??0)*(1-.5*g.move);
   if(brace){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;h.rig.hips.rotation.y+=stanceTurn;h.rig.head.rotation.y-=stanceTurn*.78;}
   const feet=foot.sample(brace?frame:null,g,yaw,dt);
   if(brace&&frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,state.x,state.z,yaw,frame)){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;}
   const c=cArt.active?cArt.channels:new Float64Array(17);let sy=solve(feet,yaw,stance.crouch+crouch+c[6])??0;
   if(brace){const q=frame.phaseProgress,u=q*q*(3-2*q),w=frame.phase==='active'?1:frame.phase==='windup'?u:1-u;sy+=(h.rig.hips.position.y-authored-sy)*w;}
   // Same deterministic bounded chassis residual for before/after. No hit
   // or target/damage changes; actual simulation frame remains authoritative.
   const weight=frame?Math.cos(frame.phaseProgress*6.6)*.55:0,leanX=c[0]+weight*.043,leanZ=c[2];
   h.rig.torso.rotation.x+=leanX;h.rig.torso.rotation.y+=c[1];h.rig.torso.rotation.z+=leanZ;h.rig.head.rotation.x+=c[3];h.rig.head.rotation.y+=c[4];h.rig.head.rotation.z+=c[5];
   pose.draw({frame,time:.61+tick*dt,move:g.move,weight,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn,leanX:leanX+aArt.leanX,leanZ:leanZ+aArt.leanZ,idleLeanY:aArt.leanY+c[1],armedIdle:aArt,chargeArt:cArt,carryPhase:g.contactPhase??g.stride,carrySupport:g.support,carryLoad:g.load,carryLateral:g.lateral,carryForward:g.forward,carryPace:g.carryPace,carryThreat:g.carryThreat});
   links.update();h.group.updateWorldMatrix(true,true);
   const zone=frame?.phase??'ready',inspect=tick%4===0||zone!==previousPhase||tick===pre;previousPhase=zone;if(!inspect)continue;
   if(zone!=='ready')continue;
   const key=id+'/'+recipe.name+'/'+pace+'/'+tick+'/'+zone,out={key,id,recipe:recipe.name,pace,tick,zone,arms:[],prop:null};
   const values=[];for(const node of [mounts[0],...h.rig.legs.flatMap(a=>[a.shoulder,a.elbow])])node.traverseVisible(m=>{if(m.isMesh||m===node){values.push(m.name,...m.matrixWorld.elements.map(v=>Math.round(v*1e9)/1e9));}});
   const digest=createHash('sha256').update(JSON.stringify(values)).digest('hex');readyTrace.push({key,digest});
   for(const side of [-1,1]){
    const a=h.rig.legs.find(v=>v.s===side),w=a.elbow.getObjectByName('combat-grip-'+(side===1?'R':'L')),station=side===1?0:ARMAMENT_ART[id].support[1],e=w.getWorldPosition(vec()).distanceTo(mounts[0].localToWorld(vec().set(0,station,0)));maxGrip=Math.max(maxGrip,e);assert(w.visible&&e<.003);grips++;
    try{checkArmBodyFull(h.rig,side,key);}catch(err){out.arms.push({side,error:err.message});summary[zone][side===-1?'left':'right']++;}
    const f=feet.feet.find(x=>x.side===side);if(f!==feet.active&&f.y<.005){const err=a.ankle.getWorldPosition(vec()).distanceTo(vec().set(f.x,.163+f.y,f.z));maxPlant=Math.max(maxPlant,err);assert(err<.10);plants++;}
   }
   try{checkSpatial(h.group,false,id,{pace:g.move,step:frame??{phase:zone,phaseProgress:tick},variant:2,weight,reaction:0,action:recipe.name});}catch(err){out.prop=err.message;summary[zone].prop++;}
   summary[zone].n++;samples++;cases.push(out);
  }
 }
}
console.log(JSON.stringify({tier,samples,grips,plants,maxGrip,maxPlant,summary,cases,readyTrace},null,2));
