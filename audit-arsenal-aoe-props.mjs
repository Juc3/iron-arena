// Independent comparison of all new props, original mapped vs new 6-protocol
// cast presentation. Actual GLB/Three.js transformed mesh samples, not
// continuous collision proof or physical-phone rendering measurements.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadAuditRoster} from './qa-arsenal-roster-tier.mjs';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';
import {AOE_SPELLS,visualSpellPending} from './dist/aoe-protocols.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {makeAllCastArt} from './dist/aoe-cast-art.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {checkSpatial,checkUnoccupiedArm} from './qa-mesh-containment.mjs';
const tier=process.env.CAST_TIER??'standard',moving=process.env.IRON_MOVING_CAST_QA!=='0',filter=process.env.IRON_ARSENAL_IDS?.split(',');
await hydrateAuditProps(T,filter);
const {result:source,heroTriangles}=await loadAuditRoster(tier);
const hero=makeFoundryHero(T,source.praetor),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail),mounts=hero.group.children.slice(-2),gait=makeGait(),solve=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero),original=makeForgeCastArt(),area=makeAllCastArt(),p=new T.Vector3(),q=new T.Vector3();let maxGrip=0,cases=0;
function render(item,spell,progress,newCast){
 const state={x:0,z:0,heading:moving?1.27:.17};gait.reset(state);
 if(moving)for(let i=0;i<45;i++){const dx=.36*.036*Math.sin(i*.27),dz=.36*.055;state.x+=dx;state.z+=dz;gait.step(state,1/60,dx,dz,false);}
 hero.group.position.set(state.x,0,state.z);hero.group.rotation.y=state.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({move:gait.data.move,phase:gait.data.stride,time:.61,grounded:true,strideBalance:true});
 const controller=newCast?area:original;controller.reset();const pending={id:spell,left:AOE_SPELLS[spell].windup*(1-progress)};
 const cast=controller.sample(newCast?pending:visualSpellPending(pending),{dt:1/60}),c=cast.channels;
 const gaitCrouch=applyGroundedArt(hero.rig,gait.data)??0,stanceY=solve(gait.data,state.heading,gaitCrouch+c[6])??0;
 hero.rig.torso.rotation.x+=c[0];hero.rig.torso.rotation.y+=c[1];hero.rig.torso.rotation.z+=c[2];hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
 pose.draw({time:.61,move:gait.data.move,leanX:c[0],leanZ:c[2],stanceY,carryPhase:gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carryThreat:gait.data.carryThreat,castArt:cast});
 links.update();scene.updateMatrixWorld(true);
 const stations=item.family==='weavers'?[[1,0,0],[-1,1,0]]:item.family==='anvil'?[[1,0,0],[-1,0,-.23]]:item.family==='survey'?[[1,0,0],[-1,0,.31]]:item.family==='aegis'?[[-1,0,0]]:[[1,0,0]];
 for(const [side,mount,offset] of stations){const hand=hero.rig.legs.find(a=>a.s===side).elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));assert(hand.visible);hand.getWorldPosition(p);mounts[mount].localToWorld(q.set(0,offset,0));const d=p.distanceTo(q);maxGrip=Math.max(maxGrip,d);assert(d<.003);}
 const flags=[];for(const check of [()=>checkSpatial(hero.group,false,item.family,{pace:moving?.36:0,step:{phase:'cast',phaseProgress:progress},variant:0,weight:0,reaction:0,action:item.id+' '+spell}),()=>checkUnoccupiedArm(hero.rig,item.family,item.id+' '+spell)])try{check();}catch(e){flags.push(e.message.split(': ').at(-1));}
 return flags;
}
const rows=[];
for(const item of NEW_ARSENAL.filter(x=>!filter||filter.includes(x.id))){
 pose.equip(item.family,item.id);const flags=[],oldFlags=[];let n=0;
 for(const spell of Object.keys(AOE_SPELLS))for(const progress of moving?[.18,.28,.46,.56,.67,.81,.87,.94]:[.28,.67,.87]){
  const old=render(item,spell,progress,false),next=render(item,spell,progress,true);if(old.length)oldFlags.push({spell,progress,old});if(next.length)flags.push({spell,progress,next});
  assert(next.every(f=>old.includes(f)),item.id+' new cast flags '+JSON.stringify({spell,progress,old,next}));cases++;n++;
 }
 rows.push({id:item.id,n,oldFlags,flags});console.error(item.id,n,flags.length);
}
console.log(JSON.stringify({tier,heroTriangles,moving,cases,actualPoses:cases*2,maxGrip,rows}));
