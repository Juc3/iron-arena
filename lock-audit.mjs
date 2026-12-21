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
const {makeEnemies}=await import('./dist/enemies.js');
const {acquireTarget,cycleTarget}=await import('./dist/lock.js');
const group=new T.Scene(), patrol=makeEnemies(T,group);
let positions=new Map(), seenMovement=new Set();
assert.equal(patrol.targets.length,5);
assert.equal(new Set(patrol.targets.map(e=>e.id)).size,5);
for(const e of patrol.targets){assert(e.name&&e.height>0&&e.radius>0);positions.set(e.id,[e.x,e.z]);}
const spawn={x:0,z:7},first=acquireTarget(patrol.targets,spawn,0,true);
assert(first);assert.equal(acquireTarget(patrol.targets,spawn,Math.PI,true),null);
assert.equal(acquireTarget([{x:2.9,z:11}],spawn,0,.25),null);
const ids=new Set([first.id]);let cursor=first;
for(let i=0;i<4;i++){cursor=cycleTarget(patrol.targets,cursor,spawn);ids.add(cursor.id);}
assert.equal(ids.size,5);assert.equal(cycleTarget(patrol.targets,cursor,spawn).id,first.id);
for(let i=0;i<=240;i++){
 patrol.update(i*.25);
 for(let j=0;j<5;j++){const a=patrol.targets[j];if(Math.hypot(a.x-positions.get(a.id)[0],a.z-positions.get(a.id)[1])>.05)seenMovement.add(a.id);assert(Math.hypot(a.x,a.z)<17);assert(Number.isFinite(a.x+a.z));for(let k=j+1;k<5;k++){const b=patrol.targets[k];assert(Math.hypot(a.x-b.x,a.z-b.z)>a.radius+b.radius);}}
}
assert.equal(seenMovement.size,5);
console.log('PASS: five separate 3D targets, all patrol without overlap; lock chooses a visible target and cycles all five.');
