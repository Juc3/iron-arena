import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {createState,step,TOP_SPEED} from './dist/motion.js';
import {isoFrame,isoScreen} from './dist/isometric.js';
import {gameTempoForMode} from './dist/game-tempo.js';
const dt=1/60,median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const reader=async url=>{const b=fs.readFileSync(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
// Captured before the scheduler-only revision, on the same constant-pace
// tracks. Measure root meters per alternating land, not an animation clock.
const baseline={slow:.141667,medium:.35,walk:.433333,run:.5225,side:.475,back:.4275};
const rows=[],tip=new T.Vector3(),wanted=new T.Vector3();
let actualVertices=0;
for(const tier of ['standard','ultra']){
 const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,tier)),solve=buildFootIK(T,hero.rig);
 const feet=hero.rig.legs.map(l=>{const meshes=[];l.ankle.traverse(m=>{if(m.isMesh)meshes.push(m);});return {l,meshes};});
 for(const [name,vx,vz] of [['slow',0,.5],['medium',0,1.4],['walk',0,2],['run',0,TOP_SPEED],['side',TOP_SPEED,0],['back',0,-TOP_SPEED]]){
  const r={x:0,z:0,heading:0},g=makeGait(),samples=[],leads=[],spreads=[],hip=[],plants=new Map();
  let lastLand=null,landings=0,maxAnchor=0,minFloor=Infinity,maxRootDistance=0;
  g.reset(r);
  for(let i=0;i<360;i++){
   const dx=vx*dt,dz=vz*dt;r.x+=dx;r.z+=dz;
   const before=g.data.landings,active=g.data.active;
   const expected={...r};g.step(r,dt,dx,dz,false,name==='side'||name==='back',Infinity);
   assert.deepEqual(r,expected,'visual gait mutated the authoritative root');
   hero.group.position.set(r.x,0,r.z);hero.group.rotation.y=r.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.data.contactPhase,move:g.data.move,strideBalance:true});
   solve(g.data,r.heading,applyGroundedArt(hero.rig,g.data));
   hero.group.updateMatrixWorld(true,true);
   if(i>=120)hip.push(hero.rig.hips.position.y);
   for(const {l,meshes} of feet){
    const f=g.data.feet.find(f=>f.side===l.s),prev=plants.get(l.s);
    if(f!==g.data.active&&prev?.plant===f.plant)assert.equal(Math.hypot(f.x-prev.x,f.z-prev.z),0,'stationary planted foot slipped');
    if(f!==g.data.active)plants.set(l.s,{x:f.x,z:f.z,plant:f.plant});else plants.delete(l.s);
    if(i<120)continue;
    l.ankle.getWorldPosition(tip);
    maxAnchor=Math.max(maxAnchor,tip.distanceTo(wanted.set(f.x,.163+f.y,f.z)));
    maxRootDistance=Math.max(maxRootDistance,Math.hypot(f.x-r.x,f.z-r.z));
    // Every actual physical boot vertex, not a synthetic contact sphere.
    for(const m of meshes){const p=m.geometry.getAttribute('position'),a=m.matrixWorld.elements;
     for(let j=0;j<p.count;j++)minFloor=Math.min(minFloor,a[1]*p.getX(j)+a[5]*p.getY(j)+a[9]*p.getZ(j)+a[13]);actualVertices+=p.count;
    }
   }
   if(g.data.landings!==before){
    if(i>=120&&lastLand!==null&&active){
     samples.push(Math.hypot(vx,vz)*dt*(i-lastLand));landings++;
     const speed=Math.hypot(vx,vz);
     leads.push(((active.x-r.x)*vx+(active.z-r.z)*vz)/speed);
     const [a,b]=g.data.feet;spreads.push(Math.abs(((a.x-b.x)*vx+(a.z-b.z)*vz)/speed));
    }
    lastLand=i;
   }
  }
  const distance=median(samples),lead=median(leads),spread=median(spreads),hipMedian=median(hip);
  if(name==='side'||name==='back'){
   assert(Math.abs(distance-baseline[name])<.001,name+' defensive cadence changed');
  }else{
   assert(distance>baseline[name]*(name==='slow'?1.08:1.15),name+' did not deliver longer travel per step');
   assert(spread>baseline[name]*1.10,name+' projected fore-aft separation too small');
   assert(lead>.035,name+' new foot does not lead the root at contact');
  }
  assert(maxAnchor<.003,name+' actual ankle missed visual contact');
  assert(minFloor>=-.004,name+' actual boot penetrated floor');
  assert(maxRootDistance<.78,name+' stride overstretched root-foot reach');
  rows.push({tier,name,metersPerStep:distance,forwardContactLead:lead,spread,landingsPerSecond:Math.hypot(vx,vz)/distance,hipMedian,minHip:Math.min(...hip),maxRootDistance,maxAnchor,minFloor});
 }
}
// Actual simulator paths remain exactly equal at all fixed ticks while the
// gait runs and contacts reset through direction and dodge transitions.
const g=makeGait(),a=createState(),b=createState();
g.reset(a);
for(let i=0;i<1200;i++){
 const t=i*dt,input={x:Math.sin(t*2),z:Math.cos(t*3),faceYaw:Math.sin(t*1.7)*Math.PI,roll:i%89===0,directionalRoll:true};
 const x=a.x,z=a.z;
 step(a,input,dt,17);step(b,input,dt,17);g.step(a,dt,a.x-x,a.z-z,a.rollTime!==null,true);
 assert.deepEqual(a,b,'gait changed gameplay root, clocks or stamina');
 if(a.rollTime!==null)assert.equal(g.data.valid,false);
}
// Actual fixed-step input at each game tempo and three display cadences,
// including a full-speed locked 180° reversal or quick lateral correction.
// Use the same actual rig + isometric phone projection, not a guessed cycle.
const cadenceRows=[];
for(const tier of ['standard','ultra']){
 const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,tier)),solve=buildFootIK(T,hero.rig);
 for(const tempo of [100,115,125])for(const hz of [30,60,120]){
  const gait=makeGait(),s=createState(),control=createState();s.x=s.z=control.x=control.z=0;gait.reset(s);
  let acc=0,ticks=0,maxError=0,maxSlip=0,maxGap=0,maxAnkleJump=0,maxReach=0,prevTips=new Map(),plants=new Map();
  const phases={forward:[],back:[],side:[]};
  const last={forward:null,back:null,side:null};
  const phaseFor=t=>t<2.7?'forward':t<5.4?'back':t<8.1?'side':t<9.3?'forward':'side';
  for(let draw=0;draw<Math.ceil(10.5*hz/gameTempoForMode('combat',tempo));draw++){
   acc+=gameTempoForMode('combat',tempo)/hz;
   while(acc>=dt-1e-9){
    acc-=dt;const time=ticks*dt,phase=phaseFor(time);
    const input=phase==='forward'?{x:0,z:1,faceYaw:0}:phase==='back'?{x:0,z:-1,faceYaw:0}:{x:1,z:0,faceYaw:0};
    const x=s.x,z=s.z,before=gait.data.landings;
    step(s,input,dt,100);step(control,input,dt,100);gait.step(s,dt,s.x-x,s.z-z,false,true);ticks++;
    assert.deepEqual(s,control);
    const stableWindow=(phase==='forward'&&time<2.7&&time>1.6)||(phase==='back'&&time>4.3&&time<5.4)||(phase==='side'&&time>7&&time<8.1);
    if(stableWindow&&before!==gait.data.landings){
     if(last[phase]!==null)phases[phase].push(Math.hypot(s.x-last[phase].x,s.z-last[phase].z));
     last[phase]={x:s.x,z:s.z};
    }
    for(const f of gait.data.feet){
     const old=plants.get(f.side);
     if(f!==gait.data.active&&old?.plant===f.plant)maxSlip=Math.max(maxSlip,Math.hypot(f.x-old.x,f.z-old.z));
     if(f!==gait.data.active)plants.set(f.side,{x:f.x,z:f.z,plant:f.plant});else plants.delete(f.side);
     maxReach=Math.max(maxReach,Math.hypot(f.x-s.x,f.z-s.z));
    }
   }
   hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:gait.data.contactPhase,move:gait.data.move,strideBalance:true});
   solve(gait.data,s.heading,applyGroundedArt(hero.rig,gait.data));
   const camera=isoFrame({x:s.x,z:s.z,aspect:390/844,target:{x:s.x,z:s.z+4},zoom:100});
   const projected=[];
   for(const leg of hero.rig.legs){
    const f=gait.data.feet.find(x=>x.side===leg.s);leg.ankle.getWorldPosition(tip);
    maxError=Math.max(maxError,tip.distanceTo(wanted.set(f.x,.163+f.y,f.z)));
    const prior=prevTips.get(leg.s);if(prior)maxAnkleJump=Math.max(maxAnkleJump,tip.distanceTo(prior));prevTips.set(leg.s,tip.clone());
    projected.push(isoScreen(camera,tip));
   }
   maxGap=Math.max(maxGap,Math.hypot((projected[0].x-projected[1].x)*195,(projected[0].y-projected[1].y)*422));
  }
  const steps=Object.fromEntries(Object.entries(phases).map(([k,v])=>[k,median(v)]));
  assert(steps.forward>.74,'full-locked forward undershot stride');
  assert(Math.abs(steps.back-.4275)<.03&&Math.abs(steps.side-.475)<.03,'defensive stride changed');
  assert.equal(maxSlip,0);assert(maxError<.03,'unreachable transition ankle target');
  assert(maxReach<.78,'excessive stride reach under direction change');
  // Actual original rig from this exact stress path, by tempo and display cadence.
  // 4 cm allows less than one 60 Hz root step at full speed (.0475 m)
  // at coarser render sampling, without relaxing IK or reach.
  const baselineJump={100:{30:.338742,60:.181057,120:.181057},115:{30:.460519,60:.316409,120:.181057},125:{30:.471048,60:.330429,120:.181057}};
  assert(maxAnkleJump<=baselineJump[tempo][hz]+(hz===120?.002:.04),'directional handoff discontinuity exceeds original path tolerance');
  assert(maxGap>25,'isometric ankle separation visually too small');
  cadenceRows.push({tier,tempo,hz,ticks,steps,maxError,maxSlip,maxGap,maxAnkleJump,maxReach});
 }
}
console.log(JSON.stringify({rows,cadenceRows,actualVertices,unchangedMotionTicks:1200},null,2));
