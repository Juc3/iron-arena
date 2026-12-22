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
import {makeIdleDirector,applyIdleArt} from './dist/hero-idles.js';
import {makeArmedIdleArt} from './dist/armed-idle-art.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {SPELLS} from './dist/combat-spells.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {checkSpatial,checkUnoccupiedArm} from './qa-mesh-containment.mjs';
const dt=1/60, tier=process.env.IDLE_TIER==='ultra'?'ultra':'standard';
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2);
const links=makeHeroLinkages(T,hero),solve=buildFootIK(T,hero.rig),gait=makeGait(),footwork=makeForgeFootwork(),idle=makeArmedIdleArt(),caster=makeForgeCastArt();
const state={x:0,z:0,heading:0},stance={x:0,z:0,crouch:0,turn:0};
const vec=()=>new T.Vector3();
const dir=makeIdleDirector(0x137a73),maxes=new Map();
for(let i=0;i<12000;i++){
 const p=dir.update({dt:.1,active:true});
 if(!['wrist-diagnostic','collar-check'].includes(p.action))continue;
 const k=p.action+':'+p.side,v=Math.hypot(...p.channel);
 if(v>(maxes.get(k)?.norm??0))maxes.set(k,{...p,norm:v,channel:Float32Array.from(p.channel)});
}
assert.equal(maxes.size,4);
const ids=Object.keys(FORGE_MOVES),results=[];
let total=0,actual=0,grips=0,free=0,active=0,maxGap=0;
function capture(id,p,frame,cast,tick,{check=true,hardCut=false}={}){
 hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({move:0,phase:gait.data.stride,time:.61+tick*dt,grounded:true,strideBalance:!frame});
 const art=idle.sample(p,id,{frame,cast,suppressed:hardCut});
 applyIdleArt(hero.rig,art.view);
 const crouch=!frame?applyGroundedArt(hero.rig,gait.data,art.view):0;
 const braced=sampleForgeStance(frame,stance,true);
 const authoredHipY=hero.rig.hips.position.y;
 if(braced){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=stance.turn;hero.rig.head.rotation.y-=stance.turn*.78;}
 const feet=footwork.sample(braced?frame:null,gait.data,state.heading,dt);
 if(braced&&frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,state.x,state.z,state.heading,frame)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
 const c=cast?.channels??Array(17).fill(0);
 let sy=solve(feet,state.heading,stance.crouch+crouch+c[6])??0;
 if(braced){const q=frame.phaseProgress,u=q*q*(3-2*q),w=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;sy+=(hero.rig.hips.position.y-authoredHipY-sy)*w;}
 hero.rig.torso.rotation.x+=c[0];hero.rig.torso.rotation.y+=c[1];hero.rig.torso.rotation.z+=c[2];
 hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
 pose.draw({frame,time:.61+tick*dt,move:0,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:stance.turn,leanX:art.leanX+c[0],leanZ:art.leanZ+c[2],idleLeanY:art.leanY,armedIdle:art,castArt:cast,carryPace:0,carryThreat:0});
 links.update();scene.updateMatrixWorld(true);
 if(frame?.phase==='active'){assert(!art.active);active++;}
 if(check){
  const pairs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
  for(const [side,owner,station] of pairs){
   const arm=hero.rig.legs.find(a=>a.s===side),wrist=arm.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
   const gap=wrist.getWorldPosition(vec()).distanceTo(owner.localToWorld(vec().set(0,station,0)));
   maxGap=Math.max(maxGap,gap);assert(wrist.visible&&gap<.003);grips++;
  }
  checkSpatial(hero.group,false,id,{pace:0,step:frame??{phase:'cast',phaseProgress:tick},variant:p.variant,weight:0,reaction:0,action:(frame?.move?.action??cast?.id??'idle')+' '+id+' '+p.action+'/'+p.side});
  free+=checkUnoccupiedArm(hero.rig,id,(frame?.move?.action??cast?.id??'idle')+' '+p.action+'/'+p.side+'/'+tick);
  actual++;
 }
 total++;
 const points=hero.rig.legs.map(a=>a.elbow.localToWorld(vec().set(0,-.335,.042)));
 points.push(mounts[0].localToWorld(vec().set(0,.5,0)));
 return points;
}
function stepDelta(a,b){return Math.max(...b.map((v,k)=>v.distanceTo(a[k])));}
for(const id of ids){
 if(process.env.IDLE_WEAPON&&id!==process.env.IDLE_WEAPON)continue;
 pose.equip(id);let maxCast=0,maxHard=0,maxAttack=0;
 for(const p of maxes.values())for(const spell of Object.keys(SPELLS)){
  let prev=null,prevHard=null;gait.reset(state);footwork.reset();caster.reset();
  for(let i=0;i<=8;i++){
   const c=i?caster.sample({id:spell,left:Math.max(0,SPELLS[spell].windup-i*dt)},{dt}):null;
   const q={...p,weight:p.weight*Math.exp(-24*i*dt)};
   const points=capture(id,q,null,c,i,{check:i===0||i===1||i===3||i===5});
   // Repeat the same stateless standing pose with the earlier hard mask.
   const hard=capture(id,q,null,c,i,{check:false,hardCut:!!c});
   if(prev){const step=stepDelta(prev,points),old=stepDelta(prevHard,hard);maxCast=Math.max(maxCast,step);maxHard=Math.max(maxHard,old);}
   prev=points;prevHard=hard;
  }
 }
 for(const p of maxes.values())for(const move of FORGE_MOVES[id]){
  gait.reset(state);footwork.reset();const actor=createCombatant('praetor');assert(startAttack(actor,move,0));
  let prev=capture(id,p,null,null,0,{check:false});
  for(let i=1;i<=Math.ceil(move.windup/dt)+1;i++){
   const frame=advanceCombat(actor,dt),q={...p,weight:p.weight*Math.exp(-24*i*dt)};
   const points=capture(id,q,frame,null,i,{check:i<=4&&i%2===0});
   maxAttack=Math.max(maxAttack,stepDelta(prev,points));prev=points;
  }
 }
 results.push({id,maxCast,maxHard,maxAttack});console.log(id,results.at(-1));
}
console.log(JSON.stringify({tier,total,actual,grips,free,active,maxGap,results},null,2));
