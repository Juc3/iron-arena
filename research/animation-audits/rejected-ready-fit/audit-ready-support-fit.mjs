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
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
import {checkSpatial} from './qa-mesh-containment.mjs';
const tier=process.env.READY_TIER==='ultra'?'ultra':'standard';
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const h=makeFoundryHero(T,asset),world=new T.Group();world.add(h.group);
const pose=makeCombatPose(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),solve=buildFootIK(T,h.rig),links=makeHeroLinkages(T,h),gait=makeGait(),vec=()=>new T.Vector3();
const ids=['anvil','survey'],results=[];
const dt=1/60,mode='strict';
let samples=0,grips=0,failures=0,propFailures=0,maxGrip=0;
for(const id of ids){
 if(process.env.READY_WEAPON&&process.env.READY_WEAPON!==id)continue;
 pose.equip(id);
 const result={id,tracks:[]};
 const base=[['stand',0,0],['walk',0,2],['run',0,2.85],['backpedal',0,-2.2],['strafe-left',-2.6,0],['strafe-right',2.6,0]];
 for(const [label,vx,vz,lock] of [...base.map(a=>[...a,false]),...base.map(a=>[a[0]+'-locked',a[1],a[2],true])]){
  if(process.env.READY_TRACK&&process.env.READY_TRACK!==label)continue;
  const state={x:0,z:0,heading:0};gait.reset(state);let n=0,left=0,right=0,prop=0;const labels=[];
  for(let i=0;i<Number(process.env.READY_FRAMES??150);i++){
   const drive=i<110?1:0,dx=vx*dt*drive,dz=vz*dt*drive;state.x+=dx;state.z+=dz;gait.step(state,dt,dx,dz,false,lock);
   if(i%10!==0&&i!==98&&i!==111&&i!==149)continue;
   h.group.position.set(state.x,0,state.z);h.rig.hips.position.x=h.rig.hips.position.z=0;
   h.pose({phase:gait.data.contactPhase??gait.data.stride,move:gait.data.move,time:.61+i*dt,grounded:true,strideBalance:true});
   const crouch=applyGroundedArt(h.rig,gait.data),stanceY=solve(gait.data,state.heading,crouch)??0;
   pose.draw({time:.61+i*dt,move:gait.data.move,stanceY,carryPhase:gait.data.contactPhase??gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carryThreat:gait.data.carryThreat});
   links.update();h.group.updateMatrixWorld(true);
   for(const side of [-1,1]){
    try{checkArmBodyFull(h.rig,side,id+' '+label+' '+i);}catch(e){failures++;if(side===-1)left++;else right++;if(labels.length<3)labels.push(e.message);}
    const a=h.rig.legs.find(v=>v.s===side),w=a.elbow.getObjectByName('combat-grip-'+(side===1?'R':'L'));
    const station=side===1?0:ARMAMENT_ART[id].support[1],err=w.getWorldPosition(vec()).distanceTo(mounts[0].localToWorld(vec().set(0,station,0)));
    maxGrip=Math.max(maxGrip,err);assert(err<.003);grips++;
    if(process.env.READY_DUMP==='1')console.log(id,side,'shoulder',a.shoulder.getWorldPosition(vec()).toArray(),'elbow',a.elbow.getWorldPosition(vec()).toArray(),'wrist',w.getWorldPosition(vec()).toArray());
   }
   if(mode==='strict')try{checkSpatial(h.group,false,id,{pace:gait.data.move,step:{phase:label,phaseProgress:i/150},variant:0,weight:0,reaction:0,action:id+' '+label});}catch(e){propFailures++;prop++;if(labels.length<3)labels.push(e.message);}
   n++;samples++;
  }
  result.tracks.push({label,n,left,right,prop,labels});
 }
 results.push(result);
}
console.log(JSON.stringify({tier,mode,samples,grips,failures,propFailures,maxGrip,results},null,2));
assert.equal(failures+propFailures,0);
