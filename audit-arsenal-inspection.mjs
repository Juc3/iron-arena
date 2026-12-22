import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {fitArsenalRange} from './dist/arsenal-inspection.js';
const camera=new T.PerspectiveCamera(),target=new T.Vector3(0,1.53,0),v=new T.Vector3();let maxX=0,maxY=0,cases=0;
for(const [w,h] of [[320,568],[390,844],[430,932],[844,390],[568,320]])for(const angle of Array.from({length:16},(_,i)=>i*Math.PI/8))for(const pitch of [-.15,.12,.44])for(const fov of [42,55,67])for(const size of [[.8,1,1.4],[2.3,1.5,1.0],[1.3,2.1,1.9]]){
 const center=new T.Vector3(.34,1.55,.51),half=new T.Vector3(...size).multiplyScalar(.5),box=new T.Box3(center.clone().sub(half),center.clone().add(half));
 const aspect=w/h,range=fitArsenalRange(box,target,angle,pitch,3.25,fov,aspect);
 assert(range>=3.25&&Number.isFinite(range));camera.fov=fov;camera.aspect=aspect;camera.position.set(Math.sin(angle)*range,target.y+.28+pitch*range,Math.cos(angle)*range);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 for(let x of [box.min.x,box.max.x])for(let y of [box.min.y,box.max.y])for(let z of [box.min.z,box.max.z]){
  v.set(x,y,z).project(camera);maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y));assert(Math.abs(v.x)<=.825&&Math.abs(v.y)<=.735,JSON.stringify({v,w,h,angle,pitch,size,range}));
 }
 cases++;
}
console.log(JSON.stringify({cases,maxX,maxY}));
