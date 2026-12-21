import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import fs from 'node:fs';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {buildFootIK,makeGait} from './dist/foot-gait.js';
import {createState,step,ROLL,TOP_SPEED} from './dist/motion.js';
import {targetBearing} from './dist/lock.js';
import {motionCues,MAX_BLUR_PIXELS} from './dist/motion-lens.js';
const assets=await loadRoster(()=>{},async u=>{const b=fs.readFileSync(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);});
const robot=makeFoundryHero(T,assets.praetor),world=new T.Group(),actor=new T.Group();
world.add(actor);actor.add(robot.group);
const solve=buildFootIK(T,robot.rig);assert(solve);
const answer=[],dt=1/60,tip=new T.Vector3();
for(const play of [
 ['walk forward',0,2.0,0],['run forward',0,TOP_SPEED,0],['strafe left',-2.8,0,0],['strafe right',2.8,0,.02],['backpedal',0,-2.2,0],['turn and stop',1.3,.8,.45]
]){
 const [label,vx,vz,turn]=play, gait=makeGait(),data=gait.data,s={x:0,z:0,heading:0};
 gait.reset(s);let oldFeet=new Map(),largest=0,bad=0,count=0,penetration=0;
 for(let i=0;i<270;i++){
  const speed=(i<210?1:0);s.heading+=turn*dt*speed;
  let dx=vx*dt*speed,dz=vz*dt*speed;s.x+=dx;s.z+=dz;
  gait.step(s,dt,dx,dz,false);
  actor.position.set(s.x,0,s.z);actor.rotation.y=s.heading;
  robot.pose({phase:data.stride,move:data.move,time:i*dt,grounded:true});solve(data,s.heading);
  for(const l of robot.rig.legs){
   const f=data.feet.find(x=>x.side===l.s);l.ankle.getWorldPosition(tip);
   if(f===data.active||f.y>.005)continue;
   const e=Math.hypot(tip.x-f.x,tip.z-f.z);largest=Math.max(largest,e);count++;
   if(e>.042)bad++;
   penetration=Math.max(penetration,.163-tip.y);
   const old=oldFeet.get(l.s);
   if(old?.plant===f.plant)assert.equal(Math.hypot(old.x-f.x,old.z-f.z),0, 'planted anchor moved');
   oldFeet.set(l.s,{x:f.x,z:f.z,plant:f.plant});
  }
 }
 answer.push({label,landings:data.landings,maxError:+largest.toFixed(4),outliers:bad,contacts:count,maxPenetration:+penetration.toFixed(4)});
 assert(data.landings>2);assert(bad/count<.04,label+' too many unreachable plants');assert(largest<.10,label+' planted max '+largest);assert(penetration<.025,label+' crossed ground');
}
const s=createState(),t={x:0,z:11.5};let lastDir=null;
for(let i=0;i<75;i++){
 const face=targetBearing(s.x,s.z,t);
 step(s,{x:1,z:0,roll:i===15,faceYaw:face},dt,17);
 assert.equal(s.heading,face);
 if(s.rollTime!==null){const direction=[s.rollX,s.rollZ].join(',');if(lastDir)assert.equal(direction,lastDir);lastDir=direction;}
}
assert(lastDir);
const options={speed:.8,impulse:.6,perspective:'first',rolling:false,yaw:.13,previousYaw:0,dt,mode:'auto',reduced:false,bobEnabled:true,blurEnabled:true,healthy:true};
const on=motionCues(options);assert(on.bob<0&&Math.abs(on.bob)<.02);assert(Math.abs(on.blur)<=MAX_BLUR_PIXELS&&Math.abs(on.blur)>.1);
assert.deepEqual(motionCues({...options,reduced:true}),{bob:0,blur:0});
assert.deepEqual(motionCues({...options,hardCut:true}),{bob:0,blur:0});
assert.equal(motionCues({...options,mode:'steady'}).blur,0);
assert.equal(motionCues({...options,healthy:false}).blur,0);
assert.equal(motionCues({...options,rolling:true,rollPhase:.45}).bob,0);
console.log(JSON.stringify(answer,null,2));
console.log('PASS: planted contacts, locked facing independent of committed dodge, and optional bounded camera effects.');
