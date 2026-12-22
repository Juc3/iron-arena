import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const tri=new T.Triangle(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3(),h=new T.Vector3(),ray=new T.Ray(),axis=new T.Vector3(),v=new T.Vector3();
const axes={forward:0,left:Math.PI/2,right:-Math.PI/2,back:Math.PI};
function surfaces(root,filter=()=>true){const result=[];root.traverseVisible(m=>{if(m.isMesh&&filter(m))result.push(m);});return result;}
function forTriangles(meshes,fn){
 for(const mesh of meshes){
  const pos=mesh.geometry.getAttribute('position'),idx=mesh.geometry.index;
  for(let i=0,n=idx?.count??pos.count;i<n;i+=3){
   a.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld);
   b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);
   c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);
   fn(a,b,c,mesh);
  }
 }
}
function rayFirst(meshes,origin,dir){ray.set(origin,dir);let best=Infinity,name=null;
 forTriangles(meshes,(a,b,c,m)=>{const r=ray.intersectTriangle(a,b,c,false,h);if(r){const d=r.distanceTo(origin);if(d<best){best=d;name=m.name;}}});
 return {distance:best,name};
}
function capDistance(meshes,rail,y){
 // actual cap center + 8 evenly spaced ring samples; radius follows CylinderGeometry
 const radius=y>0?.019:.033,pts=[new T.Vector3(0,y,0)];
 for(let i=0;i<8;i++)pts.push(new T.Vector3(radius*Math.sin(i*Math.PI/4),y,radius*Math.cos(i*Math.PI/4)));
 pts.forEach(p=>rail.localToWorld(p));let best=Infinity,name=null;
 forTriangles(meshes,(a,b,c,m)=>{tri.set(a,b,c);for(const p of pts){tri.closestPointToPoint(p,q);const d=q.distanceTo(p);if(d<best){best=d;name=m.name;}}});
 return {distance:best,name};
}
const records=[];
for(const tier of ['standard','ultra']){
 const src=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,src.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2);
 const rails=[0,1].map(i=>hero.group.getObjectByName('phase-dock-latch-'+i));
 for(const id of ['rivet','anvil','survey','weavers','aegis']){
  pose.equip(id);
  for(const dir of Object.keys(axes))for(const variant of [0,1,2]){
   const r=rollPose(ROLL.duration*.5,DIRECTIONAL_ROLLS[dir][variant]);
   hero.pose({roll:r.u});applyForgeDodgeRig(hero.rig,r);
   actor.position.y=r.lift+forgeDodgeLift(r);body.quaternion.setFromAxisAngle(axis.set(Math.cos(axes[dir]),0,-Math.sin(axes[dir])),r.angle);
   pose.draw({rolling:true,rollArt:r});actor.updateMatrixWorld(true);
   const torsoMeshes=surfaces(hero.rig.torso,m=>m.parent===hero.rig.torso&&!m.name.startsWith('phase-dock-latch'));
   for(let i=0;i<(id==='weavers'?2:1);i++){
    const rail=rails[i];assert(rail.visible&&mounts[i].visible);
    const origin=rail.localToWorld(new T.Vector3(0,-.5,0)),tip=rail.localToWorld(new T.Vector3(0,.5,0)),length=origin.distanceTo(tip);
    v.copy(tip).sub(origin).normalize();
    const bodyHit=rayFirst(torsoMeshes,origin,v),propMeshes=surfaces(mounts[i]),propHit=rayFirst(propMeshes,origin,v);
    const baseCap=capDistance(torsoMeshes,rail,-.5),propCap=capDistance(propMeshes,rail,.5);
    records.push({tier,id,dir,variant,lane:i,length,bodyExit:bodyHit.distance,bodySurface:bodyHit.name,propGap:propHit.distance-length,propSurface:propHit.name,baseCapDistance:baseCap.distance,baseCapMesh:baseCap.name,propCapDistance:propCap.distance,propCapMesh:propCap.name});
   }
  }
 }
}
console.log(JSON.stringify(records));
