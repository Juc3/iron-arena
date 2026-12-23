// Measure the actual procedural gait, fixed-step gameplay and authored
// rig ankle reach. No browser/GPU or physical iPhone claim.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeGait,buildFootIK,applyGroundedArt,separatingDistance} from './dist/foot-gait.js';
import {createState,step,TOP_SPEED} from './dist/motion.js';
import {isoFrame,isoScreen} from './dist/isometric.js';

const median=a=>a.length?[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]:0;
const fixed=1/60, rows=[],transients=[];
const rates=[30,60,90,120];
const cases=[
 ['forward-slow',0,1,.5],['forward-walk',0,1,1.5],['forward-run',0,1,TOP_SPEED],
 ['strafe-right',1,0,TOP_SPEED],['strafe-left',-1,0,TOP_SPEED],['backpedal',0,-1,TOP_SPEED],
 ['forward-diagonal',Math.SQRT1_2,Math.SQRT1_2,TOP_SPEED]
];
const p=new T.Vector3(),q=new T.Quaternion(),other=new T.Vector3();
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);
 const solve=buildFootIK(T,hero.rig);assert(solve);
 for(const [label,dirX,dirZ,speed] of cases)for(const rate of rates)for(const tempo of [1,1.15,1.25]){
  const s=createState();s.x=s.z=s.heading=0;
  const gait=makeGait(),g=gait.data;gait.reset(s);
  const oldTargets=new Map(),lastLandingBySide=new Map(),previousPlantedTip=new Map(),previousQuats=new Map();
  let accum=0,ticks=0,sim=0,total=0,lastLanding=null,activeTicks=0,measuredSim=0;
  let targetSlip=0,reachMax=0,reachBad=0,contacts=0,renderedPlantDrift=0,groundPenetration=0,hipMin=Infinity,hipMax=-Infinity;
  let maxSpan=0,maxProjectedSpan=0,maxYawJump=0,maxLift=0,maxFootOffset=0,alternateCount=0,repeat=0;
  const steps=[],stride=[],angles=[];
  for(let f=0;f<rate*7;f++){
   accum+=tempo/rate;
   while(accum>=fixed-1e-10){
    accum-=fixed;ticks++;sim=ticks*fixed;
    const oldX=s.x,oldZ=s.z;
    step(s,{x:dirX*speed/TOP_SPEED,z:dirZ*speed/TOP_SPEED,faceYaw:0},fixed,1000);
    const dx=s.x-oldX,dz=s.z-oldZ;total+=Math.hypot(dx,dz);
    const oldActive=g.active?.side;gait.step(s,fixed,dx,dz,false,dirX!==0||dirZ<0,Infinity);
    if(sim>2){measuredSim++;if(g.active)activeTicks++;}
    for(const foot of g.feet){
     const old=oldTargets.get(foot.side);
     if(old&&old.plant===foot.plant&&oldActive!==foot.side&&g.active?.side!==foot.side)targetSlip=Math.max(targetSlip,Math.hypot(foot.x-old.x,foot.z-old.z));
     if(sim>2&&old&&old.plant!==foot.plant){
      if(lastLanding){steps.push({distance:total-lastLanding.total,time:sim-lastLanding.sim});if(lastLanding.side===foot.side)repeat++;else alternateCount++;}
      lastLanding={side:foot.side,total,sim};
      const same=lastLandingBySide.get(foot.side);if(same)stride.push(Math.hypot(foot.x-same.x,foot.z-same.z));lastLandingBySide.set(foot.side,{x:foot.x,z:foot.z});
     }
     oldTargets.set(foot.side,{x:foot.x,z:foot.z,plant:foot.plant});
    }
   }
   hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.contactPhase,move:g.move,time:(f+1)/rate,grounded:true,strideBalance:true});
   const crouch=applyGroundedArt(hero.rig,g);
   solve(g,s.heading,crouch);
   if(sim<=2)continue;
   hipMin=Math.min(hipMin,hero.rig.hips.position.y);hipMax=Math.max(hipMax,hero.rig.hips.position.y);
   const present=isoFrame({x:s.x,z:s.z,aspect:390/844});
   for(const l of hero.rig.legs){
    const foot=g.feet.find(v=>v.side===l.s);l.ankle.getWorldPosition(p);
    assert(p.toArray().every(Number.isFinite));
    maxLift=Math.max(maxLift,p.y-.163);maxFootOffset=Math.max(maxFootOffset,Math.hypot(p.x-s.x,p.z-s.z));
    if(foot!==g.active&&foot.y<.005){
     const err=Math.hypot(p.x-foot.x,p.z-foot.z);reachMax=Math.max(reachMax,err);reachBad+=Number(err>.042);contacts++;groundPenetration=Math.max(groundPenetration,.163-p.y);
     const last=previousPlantedTip.get(l.s);if(last?.plant===foot.plant)renderedPlantDrift=Math.max(renderedPlantDrift,Math.hypot(p.x-last.x,p.z-last.z));
     previousPlantedTip.set(l.s,{x:p.x,z:p.z,plant:foot.plant});
    }
    for(const k of ['thigh','knee','ankle']){
     l[k].getWorldQuaternion(q);const id=l.s+k,old=previousQuats.get(id);if(old){const deg=q.angleTo(old)*180/Math.PI;maxYawJump=Math.max(maxYawJump,deg);angles.push(deg);}previousQuats.set(id,q.clone());
    }
   }
   hero.rig.legs[0].ankle.getWorldPosition(p);hero.rig.legs[1].ankle.getWorldPosition(other);
   maxSpan=Math.max(maxSpan,Math.abs((p.x-other.x)*dirX+(p.z-other.z)*dirZ));
   const a=isoScreen(present,p),b=isoScreen(present,other);
   maxProjectedSpan=Math.max(maxProjectedSpan,Math.hypot((a.x-b.x)*195,(a.y-b.y)*422));
  }
  assert.equal(ticks,Math.round(420*tempo));
  assert(steps.length>3&&contacts>0);
  assert(targetSlip<1e-9,'world planted anchor drift '+label);
  rows.push({tier,label,rate,tempo,speed,ticks,total,x:s.x,z:s.z,reserve:s.stamina,stepMedian:median(steps.map(v=>v.distance)),cadence:1/median(steps.map(v=>v.time)),wallCadence:tempo/median(steps.map(v=>v.time)),sameFoot:median(stride),activeFraction:activeTicks/measuredSim,repeat,alternateCount,targetSlip,reachMax,reachBad,contacts,renderedPlantDrift,groundPenetration,hipMin,hipMax,maxSpan,maxProjectedSpan,maxLift,maxFootOffset,maxYawJump});
 }
 // Scripted abrupt user input after steady forward running: repeated
 // starts/stops, reversing while facing a target, diagonal direction,
 // lock yaw flip, rotating strafe and unlocked turns.
 for(const rate of rates)for(const tempo of [1,1.15,1.25]){
  const root=createState();root.x=root.z=root.heading=0;
  const gait=makeGait(),g=gait.data;gait.reset(root);
  let accum=0,ticks=0,contacts=0,reachMax=0,reachBad=0,plantDrift=0,hipMin=Infinity,maxJoint=0,minSeparation=Infinity, maxAnkleStep=0;
  let prevTargets=new Map(),prevPlanted=new Map(),prevQ=new Map(),prevAnkle=new Map(),peakFrame=null;
  for(let f=0;f<rate*8;f++){
   accum+=tempo/rate;
   while(accum>=fixed-1e-10){
    accum-=fixed;ticks++;
    const k=ticks%480;
    let input=k<100?{x:0,z:1,faceYaw:0}:k<125?{x:0,z:0,faceYaw:0}:k<175?{x:0,z:-1,faceYaw:0}:k<242?{x:.7,z:.7,faceYaw:0}:k<300?{x:1,z:0,faceYaw:Math.PI}:k<360?{x:1,z:0,faceYaw:Math.PI+(k-300)*.038}:k<410?{x:-.7,z:.7}:k<440?{x:0,z:0}:k<465?{x:0,z:1}:{x:-1,z:0};
    const oldX=root.x,oldZ=root.z,oldActive=g.active?.side;
    step(root,input,fixed,1000);gait.step(root,fixed,root.x-oldX,root.z-oldZ,false,Number.isFinite(input.faceYaw),Infinity);
    for(const foot of g.feet){
     const old=prevTargets.get(foot.side);
     if(old&&old.plant===foot.plant&&oldActive!==foot.side&&g.active?.side!==foot.side)plantDrift=Math.max(plantDrift,Math.hypot(foot.x-old.x,foot.z-old.z));
     prevTargets.set(foot.side,{x:foot.x,z:foot.z,plant:foot.plant});
    }
    const [l,r]=g.feet,theta=Math.atan2(r.z-l.z,r.x-l.x);
    minSeparation=Math.min(minSeparation,Math.hypot(r.z-l.z,r.x-l.x)-separatingDistance(l.yaw,r.yaw,theta,r.pitch,l.pitch));
   }
   hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=root.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.contactPhase,move:g.move,time:(f+1)/rate,grounded:true,strideBalance:true});
   solve(g,root.heading,applyGroundedArt(hero.rig,g));
   hipMin=Math.min(hipMin,hero.rig.hips.position.y);
   for(const l of hero.rig.legs){
    const foot=g.feet.find(v=>v.side===l.s);l.ankle.getWorldPosition(p);
    assert(p.toArray().every(Number.isFinite));
    const old=prevAnkle.get(l.s);if(old&&p.distanceTo(old)>maxAnkleStep){maxAnkleStep=p.distanceTo(old);peakFrame={tick:ticks,side:l.s,old:old.toArray(),current:p.toArray(),root:[root.x,root.z],active:g.active?.side,progress:g.active?.swing,duration:g.active?.duration};}prevAnkle.set(l.s,p.clone());
    if(foot!==g.active&&foot.y<.005){
     const err=Math.hypot(p.x-foot.x,p.z-foot.z);reachMax=Math.max(reachMax,err);reachBad+=Number(err>.042);contacts++;
     const last=prevPlanted.get(l.s);if(last?.plant===foot.plant)plantDrift=Math.max(plantDrift,Math.hypot(p.x-last.x,p.z-last.z));
     prevPlanted.set(l.s,{x:p.x,z:p.z,plant:foot.plant});
    }
    for(const k of ['thigh','knee','ankle']){
     l[k].getWorldQuaternion(q);const id=l.s+k,old=prevQ.get(id);if(old)maxJoint=Math.max(maxJoint,q.angleTo(old)*180/Math.PI);prevQ.set(id,q.clone());
    }
   }
  }
  assert.equal(ticks,Math.round(8*60*tempo));assert(contacts>0);
  assert(plantDrift<.04&&reachBad/contacts<.04&&reachMax<.10,'transient planted reach '+JSON.stringify({tier,rate,tempo,plantDrift,reachBad,contacts,reachMax}));
  if(!process.argv.includes('--baseline')){
   const oldJump=rate===30?{1:.338064,1.15:.4775,1.25:.482997}[tempo]:rate===60?{1:.1764,1.15:.3218,1.25:.338064}[tempo]:.1764;
   assert(maxAnkleStep<oldJump+.02&&reachMax<.005&&minSeparation>-1e-8,'mixed direction sequence '+JSON.stringify({tier,rate,tempo,maxAnkleStep,oldJump,reachMax,minSeparation,peakFrame}));
  }
  transients.push({tier,rate,tempo,ticks,x:root.x,z:root.z,heading:root.heading,reserve:root.stamina,landings:g.landings,contacts,reachMax,reachBad,plantDrift,hipMin,maxJoint,minSeparation,maxAnkleStep,peakFrame});
 }
}
// A second, sustained locked reversal deliberately hits the worst support
// extension; examine both airborne and planted targets at every render.
const lockedReversals=[];
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,asset),solve=buildFootIK(T,hero.rig);
 for(const rate of rates)for(const tempo of [1,1.15,1.25]){
  const root=createState(),control=createState();
  root.x=root.z=root.heading=control.x=control.z=control.heading=0;
  const gait=makeGait(),g=gait.data;gait.reset(root);
  let accum=0,ticks=0,reach=0,error=0,jump=0,slip=0,bootGap=Infinity,reachTick=0;
  const prevAnkle=new Map(),plants=new Map();
  for(let f=0;f<Math.ceil(10.5*rate/tempo);f++){
   accum+=tempo/rate;
   while(accum>=fixed-1e-10){
    accum-=fixed;
    const t=ticks*fixed,input=t<2.7||t>=8.1&&t<9.3?{x:0,z:1,faceYaw:0}:t<5.4?{x:0,z:-1,faceYaw:0}:{x:1,z:0,faceYaw:0};
    const x=root.x,z=root.z;step(root,input,fixed,100);step(control,input,fixed,100);ticks++;
    gait.step(root,fixed,root.x-x,root.z-z,false,true,100);
    assert.deepEqual(root,control);
    for(const foot of g.feet){
     const r=Math.hypot(foot.x-root.x,foot.z-root.z);
     if(r>reach){reach=r;reachTick=ticks;}
     const old=plants.get(foot.side);
     if(foot!==g.active&&old?.plant===foot.plant)slip=Math.max(slip,Math.hypot(foot.x-old.x,foot.z-old.z));
     if(foot!==g.active)plants.set(foot.side,{x:foot.x,z:foot.z,plant:foot.plant});else plants.delete(foot.side);
    }
    const [l,r]=g.feet;bootGap=Math.min(bootGap,Math.hypot(r.z-l.z,r.x-l.x)-separatingDistance(l.yaw,r.yaw,Math.atan2(r.z-l.z,r.x-l.x),r.pitch,l.pitch));
   }
   hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=root.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.contactPhase,move:g.move,strideBalance:true});
   solve(g,root.heading,applyGroundedArt(hero.rig,g));
   for(const leg of hero.rig.legs){
    const foot=g.feet.find(v=>v.side===leg.s);leg.ankle.getWorldPosition(p);
    error=Math.max(error,p.distanceTo(other.set(foot.x,.163+foot.y,foot.z)));
    const prev=prevAnkle.get(leg.s);if(prev)jump=Math.max(jump,p.distanceTo(prev));
    prevAnkle.set(leg.s,p.clone());
   }
  }
  if(!process.argv.includes('--baseline')){
   const oldJump=rate===30?{1:.338742,1.15:.460519,1.25:.471048}[tempo]:rate===60?{1:.181057,1.15:.316409,1.25:.330429}[tempo]:.181057;
   assert(reach<.78&&error<.005&&jump<oldJump+.04&&slip<1e-9&&bootGap>-1e-8,'locked reversal geometry '+JSON.stringify({tier,rate,tempo,reach,error,jump,slip,bootGap,reachTick}));
  }
  lockedReversals.push({tier,rate,tempo,ticks,reach,error,jump,slip,bootGap,reachTick});
 }
}
// The arena perimeter can stop the root in one tick, despite held forward
// input. A prediction must not keep extending a foot beyond its IK reach.
const perimeter=[];
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,asset),solve=buildFootIK(T,hero.rig);
 for(const rate of rates)for(const tempo of [1,1.15,1.25])for(const mode of ['held-forward','tangential']){
  const root=createState(),control=createState();root.x=root.z=root.heading=control.x=control.z=control.heading=0;
  const gait=makeGait(),g=gait.data;gait.reset(root);
  let accum=0,ticks=0,error=0,slip=0,maxReach=0,peak=null;
  const plants=new Map();
  for(let f=0;f<Math.ceil(12*rate/tempo);f++){
   accum+=tempo/rate;
   while(accum>=fixed-1e-10){
    accum-=fixed;
    const x=root.x,z=root.z,input=mode==='tangential'&&ticks>=420?{x:1,z:.2}:{x:0,z:1};
    step(root,input,fixed,17);step(control,input,fixed,17);ticks++;
    gait.step(root,fixed,root.x-x,root.z-z,false,false,17);assert.deepEqual(root,control);
    for(const foot of g.feet){
     maxReach=Math.max(maxReach,Math.hypot(foot.x-root.x,foot.z-root.z));
     const old=plants.get(foot.side);
     if(foot!==g.active&&old?.plant===foot.plant)slip=Math.max(slip,Math.hypot(foot.x-old.x,foot.z-old.z));
     if(foot!==g.active)plants.set(foot.side,{x:foot.x,z:foot.z,plant:foot.plant});else plants.delete(foot.side);
    }
   }
   hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=root.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.contactPhase,move:g.move});
   solve(g,root.heading,applyGroundedArt(hero.rig,g));
   for(const leg of hero.rig.legs){
    const foot=g.feet.find(v=>v.side===leg.s);leg.ankle.getWorldPosition(p);
    const e=p.distanceTo(other.set(foot.x,.163+foot.y,foot.z));
    if(e>error){error=e;peak={tick:ticks,side:leg.s,foot:[foot.x,foot.y,foot.z],root:[root.x,root.z]};}
   }
  }
  if(!process.argv.includes('--baseline'))assert(error<.005&&slip<1e-9,'perimeter held or tangential input grounding '+JSON.stringify({tier,rate,tempo,mode,error,slip,peak}));
  perimeter.push({tier,rate,tempo,mode,ticks,x:root.x,z:root.z,error,slip,maxReach,peak});
 }
}
for(const trial of transients){
 const peer=transients.find(r=>r.tier==='standard'&&r.rate===60&&r.tempo===trial.tempo);
 assert(peer&&Math.abs(peer.x-trial.x)<1e-9&&Math.abs(peer.z-trial.z)<1e-9&&Math.abs(peer.heading-trial.heading)<1e-9&&peer.landings===trial.landings&&peer.reserve===trial.reserve);
}
for(const row of rows){
 const peer=rows.find(r=>r.tier==='standard'&&r.label===row.label&&r.rate===60&&r.tempo===row.tempo);
 assert(peer&&Math.abs(peer.total-row.total)<1e-9&&Math.abs(peer.x-row.x)<1e-9&&Math.abs(peer.z-row.z)<1e-9,'render frequency/tier affects gameplay movement');
 assert(Math.abs(peer.stepMedian-row.stepMedian)<1e-9&&Math.abs(peer.cadence-row.cadence)<1e-9,'render frequency/tier affects gait authority');
 assert.equal(row.reserve,peer.reserve);
}
if(!process.argv.includes('--baseline')){
 for(const row of rows.filter(r=>r.label==='forward-run')){
  assert(row.stepMedian>=.74,'full forward stride insufficient '+JSON.stringify(row));
  assert(row.cadence<4.0,'full forward cadence remains too fast '+JSON.stringify(row));
 }
}
console.log(JSON.stringify({scenarios:rows.length,transientCases:transients.length,resourceCapacity:createState().stamina,rows,transients,lockedReversals,perimeter},null,2));
