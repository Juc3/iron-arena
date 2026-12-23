import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeGait,buildFootIK,applyGroundedArt,locomotionBlend} from './dist/foot-gait.js';
import {createState,step,TOP_SPEED} from './dist/motion.js';

const dt=1/60,reader=async url=>{const b=fs.readFileSync(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
let prior=locomotionBlend(0);
for(let k=1;k<=1000;k++){
 const p=locomotionBlend(k/1000);assert(Math.abs(p.walk+p.jog+p.run-1)<1e-10);
 for(const mode of ['walk','jog','run'])assert(p[mode]>=0&&p[mode]<=1&&Math.abs(p[mode]-prior[mode])<.006,'abrupt analog pose transition');
 prior=p;
}
assert(locomotionBlend(.25).walk>.99&&locomotionBlend(.55).jog>.99&&locomotionBlend(.95).run>.99);

const rows=[];const tip=new T.Vector3(),target=new T.Vector3();
for(const tier of ['standard','ultra']){
 const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,tier)),solve=buildFootIK(T,hero.rig);
 const tracks=[];
 for(const power of [.25,.55,.95]){
  const r=createState(),control=createState(),g=makeGait();r.x=r.z=control.x=control.z=0;g.reset(r);
  const strides=[],plants=new Map();let last=null,peakLift=0,error=0,slip=0,velocity=0;
  for(let k=0;k<360;k++){
   const oldX=r.x,oldZ=r.z,before=g.data.landings,input={x:0,z:power,faceYaw:0};
   step(r,input,dt,100);step(control,input,dt,100);g.step(r,dt,r.x-oldX,r.z-oldZ,false,false,100);assert.deepEqual(r,control);
   hero.group.position.set(r.x,0,r.z);hero.group.rotation.y=r.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.data.contactPhase,move:g.data.move,grounded:true,strideBalance:true});solve(g.data,r.heading,applyGroundedArt(hero.rig,g.data));
   if(k<120)continue;
   for(const leg of hero.rig.legs){
    const f=g.data.feet.find(f=>f.side===leg.s),old=plants.get(f.side);
    if(f!==g.data.active&&old?.plant===f.plant)slip=Math.max(slip,Math.hypot(f.x-old.x,f.z-old.z));
    if(f!==g.data.active)plants.set(f.side,{x:f.x,z:f.z,plant:f.plant});else plants.delete(f.side);
    leg.ankle.getWorldPosition(tip);error=Math.max(error,tip.distanceTo(target.set(f.x,.163+f.y,f.z)));peakLift=Math.max(peakLift,f.y);
   }
   if(g.data.landings!==before){if(last!==null)strides.push(r.z-last);last=r.z;}
   velocity=(r.z-oldZ)/dt;
  }
  assert(Math.abs(velocity-power*TOP_SPEED)<1e-5);assert(error<.005&&slip<1e-10);
  const record={tier,power,velocity,stride:median(strides),cadence:velocity/median(strides),peakLift,blend:locomotionBlend(g.data.carryPace),error,slip};
  rows.push(record);tracks.push(record);
 }
 assert(tracks[0].stride<tracks[1].stride&&tracks[1].stride<tracks[2].stride,'stride span did not grow with analog input');
 assert(tracks[0].peakLift<tracks[1].peakLift&&tracks[1].peakLift<tracks[2].peakLift,'lift did not grow with analog input');
 // Shooting from walk to jog to run, then blocked by wall. Blend follows
 // observed traveled distance; holding the stick cannot keep the run pose.
 const r=createState(),g=makeGait();r.x=0;r.z=0;g.reset(r);
 let maximumBlendChange=0,blockedBlendChange=0,previous=locomotionBlend(0);
 for(let k=0;k<720;k++){
  const oldX=r.x,oldZ=r.z;step(r,{x:0,z:Math.min(1,k/180),faceYaw:0},dt,8);g.step(r,dt,r.x-oldX,r.z-oldZ,false,false,8);
  const current=locomotionBlend(g.data.carryPace);for(const mode of ['walk','jog','run']){const d=Math.abs(current[mode]-previous[mode]);if(r.z<7.9)maximumBlendChange=Math.max(maximumBlendChange,d);else blockedBlendChange=Math.max(blockedBlendChange,d);}previous=current;
 }
 assert(r.z===8&&g.data.move<.002&&!g.data.active&&locomotionBlend(g.data.carryPace).run===0,'held joystick is still running at wall');
 assert(maximumBlendChange<.08,'gait blend snapped between analog ramps '+maximumBlendChange);
 // Emergency deceleration is allowed to blend faster than a thumb ramp,
 // without an actual animation-mode discontinuity. Largest extra torso
 // offset is .011 radians, so even the measured abrupt wall stop is tiny.
 assert(blockedBlendChange<.40,'blocked pace blend discontinuity');
}
console.log(JSON.stringify({rows},null,2));
