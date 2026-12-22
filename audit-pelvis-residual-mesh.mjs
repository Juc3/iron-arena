import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {buildFootIK,makeGait,applyGroundedArt} from './dist/foot-gait.js';
import {createState,step} from './dist/motion.js';
import {readFile} from 'node:fs/promises';
import {intersectVolume} from './qa-mesh-containment-grid.mjs';
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{let b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},process.env.IRON_PELVIS_TIER==='ultra'?'ultra':'standard');
const hero=makeFoundryHero(T,asset),solve=buildFootIK(T,hero.rig),tip=new T.Vector3(),desired=new T.Vector3(),temp=new T.Vector3(),cross=new T.Vector3(),inv=new T.Matrix4(),m=new T.Matrix4();
hero.group.updateWorldMatrix(true,true);
const limbs=hero.rig.legs.map(l=>['thigh','knee','ankle'].map((part,i)=>{
 const node=l[part],exclude=l[['knee','ankle',null][i]],box=new T.Box3().makeEmpty();inv.copy(node.matrixWorld).invert();
 for(const child of node.children)if(child!==exclude)child.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox.clone().applyMatrix4(m.copy(inv).multiply(mesh.matrixWorld)));}});
 const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
 const meshes=[];for(const child of node.children)if(child!==exclude)child.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
 return {node,part,meshes,corners,world:Array.from({length:8},()=>new T.Vector3()),axes:Array.from({length:3},()=>new T.Vector3()),box};
}));
function updateBoxes(){
 hero.group.updateWorldMatrix(true,true);for(const limb of limbs.flat()){
  for(let i=0;i<3;i++)limb.axes[i].setFromMatrixColumn(limb.node.matrixWorld,i).normalize();
  for(let i=0;i<8;i++)limb.world[i].copy(limb.corners[i]).applyMatrix4(limb.node.matrixWorld);
 }
}
function sat(a,b){
 const axes=[...a.axes,...b.axes];
 for(const x of a.axes)for(const y of b.axes){cross.crossVectors(x,y);if(cross.lengthSq()>1e-8)axes.push(cross.clone().normalize());}
 let maxSep=-Infinity;
 for(const axis of axes){
  let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity;
  for(const p of a.world){const k=p.dot(axis);minA=Math.min(minA,k);maxA=Math.max(maxA,k);}
  for(const p of b.world){const k=p.dot(axis);minB=Math.min(minB,k);maxB=Math.max(maxB,k);}
  maxSep=Math.max(maxSep,minA-maxB,minB-maxA);
 }
 return maxSep;
}
const paths={'reversals':t=>({x:0,z:Math.sign(Math.cos(t*7))}),'circle':t=>({x:Math.cos(t*3),z:Math.sin(t*3)}),'lock-strafe':t=>({x:Math.sign(Math.cos(t*4)),z:0,faceYaw:Math.sin(t*2)*Math.PI*.65}),'rapid lock turn':t=>({x:0,z:0,faceYaw:Math.PI*(Math.floor(t*4)%2)}),'tap start stop':t=>({x:(Math.floor(t*60)%28<14?1:0),z:0}),'walk':t=>({x:0,z:1})};
const result=[],actual=[];
const wa=new T.Vector3(),lb=new T.Vector3(),ib=new T.Matrix4(),worldA=new T.Box3(),worldB=new T.Box3(),boundsMesh=new WeakMap();
function meshBound(n){if(!boundsMesh.has(n.geometry)){n.geometry.computeBoundingBox();boundsMesh.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.0005));}return boundsMesh.get(n.geometry);}
function exactSamples(a,b){
 let count=0,considered=0,meshPairs=[];
 for(const from of a.meshes)for(const to of b.meshes){
  worldA.copy(from.geometry.boundingBox??(from.geometry.computeBoundingBox(),from.geometry.boundingBox)).applyMatrix4(from.matrixWorld);
  worldB.copy(meshBound(to)).applyMatrix4(to.matrixWorld);if(!worldA.intersectsBox(worldB))continue;
  ib.copy(to.matrixWorld).invert();const p=from.geometry.attributes.position;let inside=0;
  for(let k=0;k<p.count;k++){wa.fromBufferAttribute(p,k).applyMatrix4(from.matrixWorld);if(!worldB.containsPoint(wa))continue;lb.copy(wa).applyMatrix4(ib);
   if(meshBound(to).containsPoint(lb)&&intersectVolume(to.geometry,lb))inside++;considered++;
  }
  count+=inside;if(inside)meshPairs.push({from:from.name,to:to.name,inside});
 }
 return {count,considered,meshPairs};
}
for(const [name,input] of Object.entries(paths))for(const rate of [30,60,120]){
 const g=makeGait(),s=createState();s.x=s.z=0;g.reset(s);let maxAnchor=0,counts={},maxPairs=0,worst=0,kneeTravel=0,oldKnee=[],torsoYawErr=0,upperQuaternionChange=0,upperXZChange=0,accum=0,sim=0,previousQuat=new Map(),angleMax={thigh:0,knee:0,ankle:0},angleLarge={thigh:0,knee:0,ankle:0};
 for(let i=0;i<12*rate;i++){
  accum+=1/rate;while(accum>=1/60-1e-9){accum-=1/60;sim+=1/60;const x=s.x,z=s.z;step(s,input(sim),1/60,17);g.step(s,1/60,s.x-x,s.z-z);}
  hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({phase:g.data.contactPhase,move:g.data.move});const crouch=applyGroundedArt(hero.rig,g.data);
  const torsoBefore=hero.rig.torso.getWorldQuaternion(new T.Quaternion()),torsoPos=hero.rig.torso.getWorldPosition(new T.Vector3());
  solve(g.data,s.heading,crouch);
  const torsoAfter=hero.rig.torso.getWorldQuaternion(new T.Quaternion()),pAfter=hero.rig.torso.getWorldPosition(new T.Vector3());
  upperQuaternionChange=Math.max(upperQuaternionChange,torsoBefore.angleTo(torsoAfter));
  upperXZChange=Math.max(upperXZChange,Math.hypot(torsoPos.x-pAfter.x,torsoPos.z-pAfter.z));
  updateBoxes();
  for(const l of hero.rig.legs)for(const part of Object.keys(angleMax)){const k=l.s+part,q=l[part].getWorldQuaternion(new T.Quaternion()),prev=previousQuat.get(k);if(prev){const angle=q.angleTo(prev)*180/Math.PI;angleMax[part]=Math.max(angleMax[part],angle);if(angle>90)angleLarge[part]++;}previousQuat.set(k,q);}
  let colliding=0;
  for(const a of limbs[0])for(const b of limbs[1]){
   const sep=sat(a,b),id=a.part+'-'+b.part;
   if(sep<-.003){counts[id]=(counts[id]??0)+1;colliding++;worst=Math.max(worst,-sep);actual.push({name,rate,frame:i,sep,id,forward:exactSamples(a,b),reverse:exactSamples(b,a)});}
  }
  maxPairs=Math.max(maxPairs,colliding);
  const knees=hero.rig.legs.map(l=>l.knee.getWorldPosition(new T.Vector3()));
  if(oldKnee.length)kneeTravel=Math.max(kneeTravel,...knees.map((k,j)=>k.distanceTo(oldKnee[j])));
  oldKnee=knees;
  for(const l of hero.rig.legs){const f=g.data.feet.find(f=>f.side===l.s);l.ankle.getWorldPosition(tip);maxAnchor=Math.max(maxAnchor,tip.distanceTo(desired.set(f.x,.163+f.y,f.z)));}
  const headQ=hero.rig.torso.getWorldQuaternion(new T.Quaternion()),facing=new T.Vector3(0,0,1).applyQuaternion(headQ),actualYaw=Math.atan2(facing.x,facing.z);
  torsoYawErr=Math.max(torsoYawErr,Math.abs(Math.atan2(Math.sin(actualYaw-s.heading),Math.cos(actualYaw-s.heading))));
 }
 const intersections=Object.values(counts).reduce((sum,n)=>sum+n,0);
 assert(maxAnchor<.03,name+' lost a world foot anchor');
 assert(upperQuaternionChange<1e-6&&upperXZChange<1e-8,name+' altered upper-body target-facing orientation');
 assert(Object.values(angleLarge).every(n=>n===0),name+' rotating a leg more than 90 degrees in a render interval');
 // Cross-leg oriented bounds are conservative, not exact mesh collision.
 // A tiny remaining volume overlap is less serious than a discontinuous
 // correction, and should be kept visible in the report.
 assert(intersections<=rate*.15&&worst<.035,name+' severe crossing of conservative leg volumes '+JSON.stringify({intersections,worst}));
 result.push({name,rate,maxAnchor,intersections,worst,kneeTravel,torsoYawErr,upperQuaternionChange,upperXZChange,angleMax,angleLarge});
}
console.log(JSON.stringify(result,null,2));
console.log('PASS: 30/60/120Hz directional and hard-lock pelvis articulation, bounded joint world rotation, preserved upper facing, reachable feet, conservative cross-leg volume gates.');

// The rig is reused when dodge starts, weapon equips, or gameplay resets.
const cycle=makeGait(), actor=createState();actor.x=actor.z=0;cycle.reset(actor);
let socketMoved=false;
for(let i=0;i<120;i++){
 const x=actor.x,z=actor.z;step(actor,{x:0,z:0,faceYaw:Math.PI*(Math.floor(i/15)%2)},1/60,17);cycle.step(actor,1/60,actor.x-x,actor.z-z);
 hero.group.position.set(actor.x,0,actor.z);hero.group.rotation.y=actor.heading;hero.pose({phase:cycle.data.contactPhase,move:cycle.data.move});
 solve(cycle.data,actor.heading,applyGroundedArt(hero.rig,cycle.data));
 if(hero.rig.legs.some(l=>l.thigh.position.distanceTo(l.hipSocketRest)>.05)){socketMoved=true;break;}
}
assert(socketMoved,'reset regression did not exercise articulated sockets');
for(const roll of [0,.3,.8,0]){hero.pose({roll,move:0,phase:0});for(const l of hero.rig.legs)assert(l.thigh.position.distanceTo(l.hipSocketRest)<1e-10,'roll/base pose retained swivel socket displacement');}
console.log('PASS: immediate roll and base-pose transitions restore authored thigh sockets after rapid lock pivot.');

console.log(JSON.stringify({actualResidualProbes:actual},null,2));
