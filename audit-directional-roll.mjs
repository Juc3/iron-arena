import assert from 'node:assert/strict';
import {ROLL,DIRECTIONAL_ROLLS,MAX_STAMINA,createState,classifyRollDirection,rollPose,rollTravel,step} from './dist/motion.js';

const stepTime=1/60;
const approx=(a,b,e=1e-9)=>assert(Math.abs(a-b)<=e,`${a} should equal ${b}`);
const vector=(side,forward,yaw)=>({x:side*Math.cos(yaw)+forward*Math.sin(yaw),z:forward*Math.cos(yaw)-side*Math.sin(yaw)});
const fixtures={
 forward:[0,1],back:[0,-1],left:[1,0],right:[-1,0]
};
let passes=0;
const audit=(name,fn)=>{fn();passes++;console.log('PASS:',name);};

audit('Facing-space classification rotates with the reference and preserves anatomical handedness',()=>{
 for(let i=0;i<192;i++){
  const yaw=(i-48)*Math.PI/48;
  for(const [id,[side,forward]] of Object.entries(fixtures)){
   const p=vector(side,forward,yaw);
   assert.equal(classifyRollDirection(p.x,p.z,yaw),id);
  }
  for(const [side,forward,id] of [[1,1,'forward'],[-1,1,'forward'],[1,-1,'back'],[-1,-1,'back'],[1,.7,'left'],[-1,-.7,'right']]){
   const p=vector(side,forward,yaw);
   assert.equal(classifyRollDirection(p.x,p.z,yaw),id);
  }
 }
 assert.equal(classifyRollDirection(NaN,3,0),'forward');
});

function simulate(side,forward,yaw,{locked=false,enabled=true,changes=false,dt=stepTime,variant=0}={}){
 const s=createState();s.z=0;s.heading=yaw+1.7;
 s.rollPattern=variant*0b01010101;
 const stick=vector(side,forward,yaw);
 const first={...stick,roll:true,rollReferenceYaw:yaw,directionalRoll:enabled};
 if(locked)first.faceYaw=yaw;
 step(s,first,dt,30);
 const original=[s.rollX,s.rollZ,s.rollSpec,s.heading],trace=[[s.x,s.z,s.rollTime,s.iFrames]];
 while(s.rollTime!==null){
  const n=trace.length;
  const opposite={x:-stick.x,z:-stick.z,roll:changes,directionalRoll:false,rollReferenceYaw:yaw-n*.07};
  if(locked)opposite.faceYaw=yaw+n*.04;
  step(s,opposite,dt,30);
  assert.deepEqual([s.rollX,s.rollZ,s.rollSpec],original.slice(0,3));
  if(!locked)approx(s.heading,original[3]);
  trace.push([s.x,s.z,s.rollTime,s.iFrames]);
  assert(trace.length<120,'roll did not complete');
 }
 return {s,trace};
}

audit('All directions and variants retain 25 stamina, shared duration, and the original fixed-step iframe ticks',()=>{
 const old=simulate(0,1,0,{enabled:false});
 assert.equal(old.s.rollSpec,null);
 assert.equal(old.s.rollDirection,null);
 approx(Math.hypot(old.s.x,old.s.z),ROLL.distance);
 const baseline=old.trace.map(t=>t[3]);
 for(const [direction,[side,forward]] of Object.entries(fixtures)) for(let variant=0;variant<3;variant++){
  const {s,trace}=simulate(side,forward,.72,{locked:true,changes:true,variant});
  const p=DIRECTIONAL_ROLLS[direction][variant], aim=vector(side,forward,.72);
  assert(Object.isFrozen(p));
  assert.equal(s.rollVariant,variant);assert.equal(s.rollDirection,direction);
  assert.equal(s.rolls,1);assert.equal(s.stamina,MAX_STAMINA-25);
  assert.deepEqual(trace.map(t=>t[3]),baseline);
  approx(s.x,aim.x*p.distance);approx(s.z,aim.z*p.distance);
  assert(trace.length===Math.ceil(ROLL.duration/stepTime));
  assert(!s.iFrames);
 }
});

audit('Analog diagonals keep their world direction even when lock bearing or camera changes during recovery',()=>{
 for(const locked of [false,true])for(const [side,forward] of [[.77,.51],[-.71,.45],[.41,-.81],[-.74,-.37]]){
  const yaw=1.614,{s,trace}=simulate(side,forward,yaw,{locked,changes:true});
  const aim=vector(side,forward,yaw), d=Math.hypot(aim.x,aim.z);
  for(const [x,z] of trace)approx((x*aim.z-z*aim.x)/d,0);
  approx(Math.hypot(s.x,s.z),s.rollSpec.distance);
  assert.equal(s.rollDirection,classifyRollDirection(aim.x,aim.z,yaw));
 }
});

audit('Dead zone takes a forward roll on the prior heading, not on the turned camera',()=>{
 const s=createState();s.heading=.63;s.z=0;
 step(s,{x:.11,z:.01,roll:true,directionalRoll:true,rollReferenceYaw:2.37},stepTime);
 assert.equal(s.rollDirection,'forward');
 approx(s.rollX,Math.sin(.63));approx(s.rollZ,Math.cos(.63));approx(s.heading,.63);
});

audit('Independent deterministic variation cycles; denied and legacy rolls cannot consume a variant',()=>{
 const yaw=.7,s=createState();
 const directionSequence=['forward','back','left','right','forward','left','right','left','right','right','forward','back','left'];
 const visit=accept=>{
  const counts=Object.fromEntries(Object.keys(fixtures).map(k=>[k,0])), sequence=[];
  for(const dir of directionSequence){
   const [side,fwd]=fixtures[dir], p=vector(side,fwd,yaw);
   const inDir={...p,roll:true,rollReferenceYaw:yaw,directionalRoll:true};
   s.x=s.z=0;s.stamina=23;s.rollTime=null;
   const before=s.rollPattern;step(s,inDir,0);assert.equal(s.rollPattern,before);
   s.stamina=MAX_STAMINA;step(s,inDir,stepTime,30);
   assert(s.rollSpec);assert.equal(s.rollVariant,counts[dir]++%3);
   const chosen=s.rollSpec, updated=s.rollPattern;
   for(let i=0;s.rollTime!==null&&i<80;i++)step(s,inDir,stepTime,30);
   assert.equal(s.rollPattern,updated);
   if(accept&&dir==='back'){
    s.stamina=MAX_STAMINA;step(s,{...inDir,directionalRoll:false},stepTime,30);
    assert.equal(s.rollPattern,updated);assert.equal(s.rollSpec,null);
    for(let i=0;s.rollTime!==null&&i<80;i++)step(s,{roll:false},stepTime,30);
   }
   sequence.push(chosen.variant);
  }
  return sequence;
 };
 const a=visit(true);s.rollPattern=0;const b=visit(false);assert.deepEqual(a,b);
});

audit('All 12 trajectories are finite, monotone, arrive by recovery, and have distinct class speed envelopes',()=>{
 const stats={};
 for(const [direction,plans] of Object.entries(DIRECTIONAL_ROLLS))for(const p of plans){
  let prior=-1,peak=0;
  for(let i=0;i<=680;i++){
   const t=i/1000,value=rollTravel(t,p),pose=rollPose(t,p);
   assert(value>=0&&value<=p.distance+1e-8);
   if(i){assert(value>=prior-1e-9);peak=Math.max(peak,(value-prior)*1000);}
   prior=value;
   assert(Object.values(pose).every(v=>typeof v==='string'||Number.isFinite(v)));
   assert(pose.lift>=-1e-10&&pose.lift<=.115);
   assert(Math.abs(pose.bank)<=.16&&Math.abs(pose.twist)<=.09);
   if(i===0||i===680){approx(pose.tuck,0);approx(pose.lift,0);approx(pose.bank,0);approx(pose.twist,0);}
  }
  approx(rollTravel(.51,p),p.distance);
  approx(rollPose(ROLL.duration,p).angle,Math.PI*2);
  if(p.variant===1)stats[direction]={peak,duration:p.activeEnd-p.activeStart,distance:p.distance};
 }
 assert(stats.forward.peak>stats.left.peak&&stats.left.peak>stats.back.peak);
 assert(stats.back.duration<stats.left.duration&&stats.left.duration<stats.forward.duration);
 assert.equal(stats.left.peak,stats.right.peak);
 assert(stats.forward.distance>stats.left.distance&&stats.left.distance>stats.back.distance);
});

audit('Variable frame partitions preserve total displacement and retained boundary radius',()=>{
 for(const dt of [1/100,1/70,1/60,1/40,1/15])for(const [x,z] of Object.values(fixtures)){
  const predicted=simulate(x,z,-2.277,{dt});
  approx(Math.hypot(predicted.s.x,predicted.s.z),predicted.s.rollSpec.distance);
 }
 const s=createState();s.z=17.34;s.stamina=MAX_STAMINA;
 step(s,{x:.1,z:1,roll:true,directionalRoll:true,rollReferenceYaw:0},stepTime,17.37);
 for(let i=0;i<50;i++){
  step(s,{x:-1,z:0,roll:false},stepTime,17.37);
  assert(Math.hypot(s.x,s.z)<=17.37+1e-8);
 }
});

console.log(`Directional dodge: ${passes} groups pass; 12 procedural plans and unchanged shared combat windows.`);
