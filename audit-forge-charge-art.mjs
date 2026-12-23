// Production rig, existing charge input and combat clocks. Presentation only.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeForgeChargeArt,FORGE_CHARGE_ART} from './dist/forge-charge-art.js';
import {makeForgeCharge,beginForgeCharge,forgeChargeCue,releaseForgeCharge,forgeChargedMoveFor,clearForgeCharge} from './dist/forge-charge.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {isoFrame,isoScreen} from './dist/isometric.js';
import {checkSpatial,checkUnoccupiedArm} from './qa-mesh-containment.mjs';
const tier=process.env.CHARGE_TIER==='ultra'?'ultra':'standard',dt=1/60;
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const h=makeFoundryHero(T,asset),scene=new T.Group();scene.add(h.group);
const pose=makeCombatPose(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),solve=buildFootIK(T,h.rig),links=makeHeroLinkages(T,h);
const gait=makeGait(),foot=makeForgeFootwork(),art=makeForgeChargeArt(),stance={x:0,z:0,crouch:0,turn:0},vec=()=>new T.Vector3();
const state={x:0,z:0,heading:0};
let actual=0,grips=0,free=0,plants=0,activeMatched=0,maxGrip=0,maxPlant=0,maxActiveDiff=0;
function capture(id,frame,charge,tick,{check=false}={}){
 const g=gait.data;h.group.position.set(state.x,0,state.z);h.group.rotation.y=state.heading;h.rig.hips.position.x=h.rig.hips.position.z=0;
 h.pose({move:g.move,phase:g.contactPhase??g.stride,time:.61+tick*dt,grounded:true,strideBalance:!frame});
 const crouch=!frame?applyGroundedArt(h.rig,g):0;
 const c=charge?.active?charge.channels:new Float64Array(17),brace=sampleForgeStance(frame,stance);
 const baseY=h.rig.hips.position.y,stanceTurn=(stance.turn??0)*(1-.5*g.move);
 if(brace){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;h.rig.hips.rotation.y+=stanceTurn;h.rig.head.rotation.y-=stanceTurn*.78;}
 const feet=foot.sample(brace?frame:null,g,state.heading,dt);
 if(brace&&frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,state.x,state.z,state.heading,frame)){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;}
 let sy=solve(feet,state.heading,stance.crouch+crouch+c[6])??0;
 if(brace){const p=frame.phaseProgress,u=p*p*(3-2*p),w=frame.phase==='active'?1:frame.phase==='windup'?u:1-u;sy+=(h.rig.hips.position.y-baseY-sy)*w;}
 h.rig.torso.rotation.x+=c[0];h.rig.torso.rotation.y+=c[1];h.rig.torso.rotation.z+=c[2];
 h.rig.head.rotation.x+=c[3];h.rig.head.rotation.y+=c[4];h.rig.head.rotation.z+=c[5];
 pose.draw({frame,chargeArt:charge,time:.61+tick*dt,move:g.move,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn,leanX:c[0],leanZ:c[2],idleLeanY:c[1],carryPhase:g.contactPhase??g.stride,carrySupport:g.support,carryLoad:g.load,carryLateral:g.lateral,carryForward:g.forward,carryPace:g.carryPace,carryThreat:g.carryThreat});
 links.update();h.group.updateMatrixWorld(true);
 if(check){
  const pairs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
  for(const [side,owner,station] of pairs){
   const a=h.rig.legs.find(a=>a.s===side),w=a.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L')),e=w.getWorldPosition(vec()).distanceTo(owner.localToWorld(vec().set(0,station,0)));
   maxGrip=Math.max(maxGrip,e);assert(w.visible&&e<.003,id+' grip');grips++;
  }
  for(const l of h.rig.legs){const f=feet.feet.find(f=>f.side===l.s);if(f===feet.active||f.y>.005)continue;const e=l.ankle.getWorldPosition(vec()).distanceTo(vec().set(f.x,.163+f.y,f.z));maxPlant=Math.max(maxPlant,e);assert(e<.09,'plant');plants++;}
  checkSpatial(h.group,false,id,{pace:g.move,step:frame??{phase:'hold',phaseProgress:tick},variant:0,weight:0,reaction:0,action:id+' charge'});
  free+=checkUnoccupiedArm(h.rig,id,id+' charge '+tick);actual++;
 }
 return {pos:mounts[0].position.clone(),q:mounts[0].quaternion.clone(),tip:mounts[0].localToWorld(vec().fromArray(ARMAMENT_ART[id].contact)),torso:h.rig.torso.quaternion.clone()};
}
function delta(a,b){return Math.max(a.tip.distanceTo(b.tip),a.pos.distanceTo(b.pos));}
function walk(pace){const dz=pace*dt;state.z+=dz;gait.step(state,dt,0,dz,false,true);}
const results=[];
for(const id of Object.keys(FORGE_CHARGE_ART)){
 if(process.env.CHARGE_WEAPON&&id!==process.env.CHARGE_WEAPON)continue;
 pose.equip(id);let maxTip=0,maxScreen=0,maxStep=0;
 for(const pace of [0,1.1,2.3])for(const action of ['cancel','release']){
  state.x=state.z=0;gait.reset(state);foot.reset();art.reset();const input=makeForgeCharge();
  beginForgeCharge(input,17,id,2);let prev=null;
  // Sample at actual 60Hz, holding long enough to reach every qualification.
  for(let i=0;i<=48;i++){
   walk(pace);const cue=forgeChargeCue(input,2+i*dt),form=art.sample(cue,id,{dt});
   const sample=i%5===0||i===48;
   const plain=sample?capture(id,null,null,i):null,posed=capture(id,null,form,i,{check:sample});
   if(plain){
    maxTip=Math.max(maxTip,plain.tip.distanceTo(posed.tip));
    const camera=isoFrame({x:state.x,z:state.z,aspect:390/844,yaw:Math.PI/4,zoom:100}),a=isoScreen(camera,plain.tip),b=isoScreen(camera,posed.tip);
    maxScreen=Math.max(maxScreen,Math.hypot((a.x-b.x)*195,(a.y-b.y)*422));
   }
   if(prev)maxStep=Math.max(maxStep,delta(prev,posed));prev=posed;
   assert.equal(input.hold.weapon,id);
  }
  const actor=createCombatant('hero'),spec=forgeChargedMoveFor(id);
  if(action==='release'){
   const intent=releaseForgeCharge(input,17,id,2+48*dt);assert(intent.charged);assert(startAttack(actor,spec,0));
  }else clearForgeCharge(input);
  for(let i=1;i<=Math.ceil(spec.windup/dt)+3;i++){
   walk(pace);const frame=action==='release'?advanceCombat(actor,dt):null,form=art.sample(null,id,{dt,frame}),sample=i===1||i===3||i===6||i===9;
   const posed=capture(id,frame,form,48+i,{check:sample});
   if(frame?.phase==='active'){
    assert(!form.active);const plain=capture(id,frame,null,48+i);
    maxActiveDiff=Math.max(maxActiveDiff,plain.pos.distanceTo(posed.pos),plain.q.angleTo(posed.q));activeMatched++;
   }
  }
 }
 assert(maxTip>.025,id+' hold has no actual visible motion');
 results.push({id,maxTip,maxScreen,maxStep});console.log(results.at(-1));
}
 assert(maxActiveDiff<1e-5,'charge layer perturbed active pose');
console.log(JSON.stringify({tier,actual,grips,free,plants,maxGrip,maxPlant,activeMatched,maxActiveDiff,results},null,2));
