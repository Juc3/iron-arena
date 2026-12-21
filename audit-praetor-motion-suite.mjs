import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import fs from 'node:fs';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {applyGroundedArt,buildFootIK,makeGait} from './dist/foot-gait.js';
import {TOP_SPEED} from './dist/motion.js';
import {makeIdleDirector,applyIdleArt} from './dist/hero-idles.js';
const assets=await loadRoster(()=>{},async u=>{const b=fs.readFileSync(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);});
const robot=makeFoundryHero(T,assets.praetor),world=new T.Group(),actor=new T.Group();
world.add(actor);actor.add(robot.group);
const solve=buildFootIK(T,robot.rig);assert(solve);
const answer=[],dt=1/60,tip=new T.Vector3(),signature=[];
for(const play of [
 ['walk forward',0,2.0,0],['run forward',0,TOP_SPEED,0],['strafe left',-2.8,0,0],['strafe right',2.8,0,.02],['backpedal',0,-2.2,0],['turn and stop',1.3,.8,.45]
]){
 const [label,vx,vz,turn]=play, gait=makeGait(),data=gait.data,s={x:0,z:0,heading:0};
 gait.reset(s);let oldFeet=new Map(),largest=0,bad=0,count=0,penetration=0,highSupport=0,overlay=0,maxPitch=0;
 for(let i=0;i<270;i++){
  const speed=(i<210?1:0);s.heading+=turn*dt*speed;
  let dx=vx*dt*speed,dz=vz*dt*speed;s.x+=dx;s.z+=dz;
  gait.step(s,dt,dx,dz,false);
  actor.position.set(s.x,0,s.z);actor.rotation.y=s.heading;
  robot.rig.hips.position.x=robot.rig.hips.position.z=0;
  robot.pose({phase:data.stride,move:data.move,time:i*dt,grounded:true});
  const anchors=data.feet.map(({x,y,z,yaw})=>[x,y,z,yaw]);
  const crouch=applyGroundedArt(robot.rig,data);solve(data,s.heading,crouch);
  assert.deepEqual(data.feet.map(({x,y,z,yaw})=>[x,y,z,yaw]),anchors,'visual overlay edited the stored contact');
  highSupport=Math.max(highSupport,Math.abs(data.support));overlay=Math.max(overlay,Math.abs(robot.rig.hips.position.x));
  maxPitch=Math.max(maxPitch,...data.feet.map(f=>Math.abs(f.pitch)));
  if(i===72)signature.push(robot.rig.torso.rotation.toArray().slice(0,3).map(v=>+v.toFixed(4)).join(','));
  assert.deepEqual(actor.position.toArray(),[s.x,0,s.z]);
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
 assert(data.landings>2);assert(highSupport>.20);assert(overlay>.010);if(vz!==0)assert(maxPitch>.01);assert(bad/count<.04,label+' too many unreachable plants');assert(largest<.10,label+' planted max '+largest);assert(penetration<.025,label+' crossed ground');
}

assert.equal(new Set(signature).size,signature.length,'directional poses should visibly differ');
const idle=makeIdleDirector(8),gait=makeGait();gait.reset({x:0,z:0,heading:0});
actor.position.set(0,0,0);actor.rotation.y=0;
let idleTransfer=0;
for(let i=0;i<440;i++){
 const sample=idle.update({dt,active:true});
 robot.rig.hips.position.x=robot.rig.hips.position.z=0;
 robot.pose({grounded:true});applyIdleArt(robot.rig,sample);
 solve(gait.data,0,applyGroundedArt(robot.rig,gait.data,sample));
 idleTransfer=Math.max(idleTransfer,Math.abs(robot.rig.hips.position.x),Math.abs(robot.rig.hips.position.z));
 for(const l of robot.rig.legs){
  const f=gait.data.feet.find(x=>x.side===l.s);
  l.ankle.getWorldPosition(tip);assert(tip.distanceTo(new T.Vector3(f.x,.163,f.z))<.006,'idle shift broke a plant');
 }
}
assert(idleTransfer>.004,'idles need visible grounded transfer');
console.log(JSON.stringify(answer,null,2));
console.log('PASS: six direction-specific grounded poses, unchanged movement and foot anchor data, and full-body idle shifts over planted feet.');
