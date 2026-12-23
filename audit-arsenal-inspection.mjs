import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {fitArsenalRange,arsenalViewWindow,centerArsenalAssembly} from './dist/arsenal-inspection.js';
const camera=new T.PerspectiveCamera(),target=new T.Vector3(0,1.53,0),v=new T.Vector3();let maxX=0,maxY=0,cases=0;
for(const [w,h] of [[320,568],[390,844],[430,932],[844,390],[568,320]])for(const angle of Array.from({length:16},(_,i)=>i*Math.PI/8))for(const pitch of [-.15,.12,.44])for(const fov of [42,55,67])for(const size of [[.8,1,1.4],[2.3,1.5,1.0],[1.3,2.1,1.9]])for(const limits of [null,{side:.82,top:.84,bottom:.13},{side:.82,top:.84,bottom:.44}]){
 const center=new T.Vector3(.34,1.55,.51),half=new T.Vector3(...size).multiplyScalar(.5),box=new T.Box3(center.clone().sub(half),center.clone().add(half));
 const aspect=w/h,range=fitArsenalRange(box,target,angle,pitch,3.25,fov,aspect,limits);
 assert(range>=3.25&&Number.isFinite(range));camera.fov=fov;camera.aspect=aspect;camera.position.set(Math.sin(angle)*range,target.y+.28+pitch*range,Math.cos(angle)*range);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 for(let x of [box.min.x,box.max.x])for(let y of [box.min.y,box.max.y])for(let z of [box.min.z,box.max.z]){
  v.set(x,y,z).project(camera);maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y));assert(Math.abs(v.x)<=.825&&v.y<=(limits?.top??.73)+.005&&v.y>=-(limits?.bottom??.73)-.005,JSON.stringify({v,w,h,angle,pitch,size,range}));
 }
 cases++;
}
console.log(JSON.stringify({cases,maxX,maxY}));

let shifted=0,maxBottomOver=0,maxTopOver=0;
for(const [w,h] of [[320,568],[390,844],[430,932],[844,390],[568,320]])for(const panelTop of [h*.30,h*.48,h*.60,h*.82])for(const angle of Array.from({length:16},(_,i)=>i*Math.PI/8))for(const pitch of [-.15,.12,.44])for(const size of [[.8,1,1.4],[2.3,1.5,1],[1.3,2.1,1.9]]){
 const window=arsenalViewWindow(panelTop,h),half=new T.Vector3(...size).multiplyScalar(.5),box=new T.Box3(target.clone().sub(half),target.clone().add(half));
 const aspect=w/h,range=fitArsenalRange(box,target,angle,pitch,1.85,55,aspect,{side:.82,top:window.half,bottom:window.half});
 camera.fov=55;camera.aspect=aspect;camera.setViewOffset(w,h,0,window.center*h*.5,w,h);camera.position.set(Math.sin(angle)*range,target.y+.28+pitch*range,Math.cos(angle)*range);camera.lookAt(target);camera.updateMatrixWorld(true);
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){v.set(x,y,z).project(camera);assert(Math.abs(v.x)<=.825);assert(v.y>=window.bottom-.005&&v.y<=window.top+.005,JSON.stringify({window,v,w,h,range}));maxBottomOver=Math.max(maxBottomOver,window.bottom-v.y);maxTopOver=Math.max(maxTopOver,v.y-window.top);}
 shifted++;
}
camera.clearViewOffset();assert(!camera.view.enabled);console.log(JSON.stringify({shifted,maxBottomOver,maxTopOver}));

// Repeated Relic item switches after a prior scene render reset the
// ancestor matrix too. Exact production helper, varied prior transforms.
const scene=new T.Scene(),display=new T.Group(),assembly=new T.Group(),bx=new T.Box3(),cc=new T.Vector3();scene.add(display);display.add(assembly);let rebuilds=0;
for(let i=0;i<90;i++){
 display.position.set(2*Math.sin(i),1.45,-7+Math.cos(i));display.rotation.y=i*.23;scene.updateMatrixWorld(true);
 assembly.clear();assembly.position.set(0,0,0);display.position.set(0,0,0);display.rotation.set(0,0,0);
 const clones=Array.from({length:i%3===0?2:1},(_,k)=>{const mesh=new T.Mesh(new T.BoxGeometry(.4+i*.002,1.2,.15),new T.MeshBasicMaterial());mesh.position.set(.8*k-.2,.3*i,.1*k-.2);return mesh;});
 centerArsenalAssembly(display,assembly,clones,bx,cc);bx.setFromObject(assembly);bx.getCenter(cc);display.worldToLocal(cc);assert(cc.length()<1e-10,JSON.stringify({i,cc}));
 for(const mesh of clones){mesh.geometry.dispose();mesh.material.dispose();}rebuilds++;
}
console.log({repeatedRelicRebuilds:rebuilds});
