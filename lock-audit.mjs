import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {TRAINING_TARGET as t,lockFrame,easeHeading,targetBearing,clearTargetOverlap} from './dist/lock.js';
assert(Math.abs(easeHeading(Math.PI-.01,-Math.PI+.03,1)-(Math.PI+.03))<.001);
let frames=0;
for(const aspect of [390/844,844/390,4/3]) for(const d of [1.06,3,8,12.9]) for(const a of [0,.7,1.6,3.2,5.9]){
 const x=t.x+Math.sin(a)*d,z=t.z+Math.cos(a)*d,yaw=targetBearing(x,z),portrait=aspect<.89;
 if(Math.hypot(x,z)>17.37)continue;
 const frame=lockFrame({x,z,yaw,pitch:.136,portrait,locked:true}),cam=new T.PerspectiveCamera(portrait?54:46,aspect,.1,122);
 cam.position.fromArray(frame.camera); const l=Math.hypot(cam.position.x,cam.position.z);if(l>20.6){cam.position.x*=20.6/l;cam.position.z*=20.6/l;}
 cam.lookAt(...frame.aim);cam.updateMatrixWorld();
 for(const pt of [[x,1,z],[x,.12,z],[t.x,t.height,t.z]]){
  const p=new T.Vector3(...pt).project(cam);
  assert(Math.abs(p.x)<.92&&Math.abs(p.y)<1&&p.z<1,`clipped subject at ${aspect} / ${d} / ${a}: ${p.toArray()}`);
 }
 frames++;
}
const s={x:0,z:t.z-.2,vx:0,vz:4,heading:0};
clearTargetOverlap(s,0,t.z-1.3);assert.equal(s.z,t.z-t.radius);assert.equal(s.vz,0);
console.log('PASS: smooth turn wrap, inert target overlap, and both subjects framed in '+frames+' camera cases');
