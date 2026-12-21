import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import { makeRobot } from './dist/robot.js';
import { IDLE_FAMILIES, IDLE_VARIANTS, makeIdleDirector, applyIdleArt } from './dist/hero-idles.js';

const one=makeIdleDirector(341), two=makeIdleDirector(341);
const seen=new Set();
const recent=[];
let previousVariant=null, previousCurve=null, maxFrameJump=0;
const dt=1/60;
// Test unique authored+parameter combinations through one complete action deck.
for(let frame=0;frame<60*60*36&&seen.size<IDLE_VARIANTS;frame++){
 const p=one.update({dt,active:true}), q=two.update({dt,active:true});
 assert.equal(p.action,q.action);assert.equal(p.variant,q.variant);
 assert.deepEqual(p.channel,q.channel);assert.equal(p.weight,q.weight);
 assert(p.channel.every(Number.isFinite));
 if(previousCurve){for(let i=0;i<p.channel.length;i++)maxFrameJump=Math.max(maxFrameJump,Math.abs(p.channel[i]-previousCurve[i]));}
 if(!previousCurve)previousCurve=new Float32Array(p.channel.length);
 previousCurve.set(p.channel);
 if(p.variant!==null&&p.variant!==previousVariant){
  assert(!seen.has(p.variant),'a variant is repeated before all 256 are used');
  assert(!recent.includes(p.action),'a recent hero idle is repeated');
  seen.add(p.variant);recent.push(p.action);if(recent.length>3)recent.shift();
 }
 previousVariant=p.variant;
}
assert.equal(seen.size,IDLE_VARIANTS);assert.equal(IDLE_FAMILIES.length,8);
assert(maxFrameJump<.16,'an animation channel snaps at a beat boundary');

const robot=makeRobot(T);
const d=makeIdleDirector(8);
let compared=0;
for(let frame=0;frame<60*70;frame++){
 const pose=d.update({dt,active:true});
 if(frame%3||pose.action==='idle')continue;
 robot.pose({time:frame*dt});
 robot.group.updateMatrixWorld(true);
 const rig=robot.rig;
 const ankles=rig.legs.map(l=>l.ankle.getWorldPosition(new T.Vector3()).toArray());
 const hipMatrix=rig.hips.matrixWorld.toArray();
 const shoulders=rig.legs.map(l=>l.shoulder.rotation.toArray());
 const head=rig.head.rotation.toArray();
 applyIdleArt(rig,pose);robot.group.updateMatrixWorld(true);
 assert.deepEqual(rig.hips.matrixWorld.toArray(),hipMatrix);
 rig.legs.forEach((l,i)=>assert.deepEqual(l.ankle.getWorldPosition(new T.Vector3()).toArray(),ankles[i]));
 if(pose.channel.some(v=>Math.abs(v)>.01)){
  assert(head.some((v,i)=>v!==rig.head.rotation.toArray()[i])||
   shoulders.some((v,i)=>v.some((x,j)=>x!==rig.legs[i].shoulder.rotation.toArray()[j])));
  compared++;
 }
}
assert(compared>400);
let p=d.update({dt,active:false}), previous=1;
for(let i=0;i<60;i++){
 assert(p.weight<=previous);previous=p.weight;p=d.update({dt,active:false});
}
assert.equal(p.weight,0);assert.equal(p.action,'idle');
const reuse=d.update({dt:NaN,active:true});assert.equal(reuse,p);assert(p.channel.every(Number.isFinite));
d.reset();assert.equal(d.update({dt,active:false}).variant,null);
console.log('PASS: 8 authored idle actions, 256 distinct non-repeating combinations, deterministic replay, smooth channel transitions and fade, '+compared+' sampled rig poses with unchanged foot and pelvis transforms.');
