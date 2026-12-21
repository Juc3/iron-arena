// Actual Foundry GLB geometry / legacy & current rigs; headless renderer-
// independent audit. It verifies kinematics, not material richness on iPhone.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {DIRECTIONAL_ROLLS,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig} from './dist/forge-dodge-rig.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {FORGE_ACTION_POSES} from './dist/forge-actions.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const reader=async url=>{
 const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const roster=await loadRoster(()=>{},reader);
const hero=makeFoundryHero(T,roster.praetor), scene=new T.Scene(), actor=new T.Group();
scene.add(actor);actor.add(hero.group);
const armament=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const mechanical=makeHeroLinkages(T,hero),[cylinders,shutters]=mechanical.group.children;
assert.deepEqual(mechanical.audit,{batches:2,linkages:4,shutters:4,triangles:992,instances:36,shadows:0});
assert(mechanical.group.children.every(mesh=>mesh.isInstancedMesh&&!mesh.castShadow&&!mesh.receiveShadow));
const localPos=new T.Vector3(), worldPos=new T.Vector3(), unit=new T.Vector3(.9871,.1314,.091).normalize();
const mx=new T.Matrix4(), raw=new T.Raycaster(), mat=new T.MeshBasicMaterial({side:T.DoubleSide});
const rig=hero.rig, joints=[rig.hips,rig.torso,rig.head,...rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee,a.ankle])];
const buildShell=joint=>{
 const box=new T.Box3(),parts=[];
 for(const n of joint.children){
  if(!n.isMesh||n.name.startsWith('combat'))continue;
  n.geometry.computeBoundingSphere();n.geometry.computeBoundingBox();n.updateMatrix();
  box.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrix));
  const p=new T.Mesh(n.geometry,mat);p.matrixAutoUpdate=false;p.matrix.copy(n.matrix);p.updateMatrixWorld(true);parts.push(p);
 }
 return {joint,box,parts};
};
const colliders=joints.map(buildShell);
function insideShell(shell,point){
 if(!shell.box.containsPoint(point))return false;
 raw.set(point,unit);
 for(const m of shell.parts){
  const candidates=raw.intersectObject(m,false);
  if(candidates.length&&candidates[0].face.normal.clone().transformDirection(m.matrixWorld).dot(unit)>.01)return true;
 }
 return false;
}
let samples=0,pinSamples=0,surfaceSamples=0,stowedFrames=0,ventMin=Infinity,ventMax=0;
const mins=[1,1,1,1],maxs=[0,0,0,0];
const offsets=[
 [[-.148,-.207,-.092],[-.144,-.115,-.065]],[[-.179,-.294,-.075],[-.208,-.140,-.088]],
 [[.148,-.207,-.092],[.144,-.115,-.065]],[[.179,-.294,-.075],[.208,-.140,-.088]]
];
const pairs=rig.legs.flatMap(l=>[[l.shoulder,l.elbow],[l.thigh,l.knee]]);
const readMatrix=(m,i)=>{m.getMatrixAt(i,mx);return mx.elements;};
function close(a,b,e=1e-6){assert(Math.abs(a-b)<=e,`${a} != ${b}`);}
function verify(name){
 const checkIk=joints.map(j=>j.quaternion.toArray());
 mechanical.update();
 assert.deepEqual(joints.map(j=>j.quaternion.toArray()),checkIk,'additional props cannot affect the animation solve');
 scene.updateMatrixWorld(true);
 const s=mechanical.stats();if(s.stowed)stowedFrames++;
 ventMin=Math.min(ventMin,s.opened);ventMax=Math.max(ventMax,s.opened);
 s.lengths.forEach((n,i)=>{mins[i]=Math.min(mins[i],n);maxs[i]=Math.max(maxs[i],n);});
 for(let l=0;l<4;l++)for(let end=0;end<2;end++){
  const m=readMatrix(cylinders,l*5+3+end);
  const pinShift=l%2===0?.032:.039;
  const alongY=Math.hypot(m[4],m[5],m[6]);
  worldPos.set(m[12]+m[4]*pinShift/alongY,m[13]+m[5]*pinShift/alongY,m[14]+m[6]*pinShift/alongY).applyMatrix4(hero.group.matrixWorld);
  localPos.fromArray(offsets[l][end]);
  pairs[l][end].localToWorld(localPos);
  assert(worldPos.distanceTo(localPos)<3e-6,name+' hinge pin must stay on the exact local mounting anchor');pinSamples++;
 }
 for(const mesh of [cylinders,shutters])for(let i=0;i<mesh.count;i++){
  const m=readMatrix(mesh,i);
  assert(m.every(Number.isFinite),name+' non-finite hardware pose');
  assert(new T.Vector3(m[12],m[13],m[14]).distanceTo(mesh.boundingSphere.center)<mesh.boundingSphere.radius-.12,name+' hardware escaped culling margin');
 }
 for(let l=0;l<4;l++){
  for(let k=0;k<5;k++){
   const m=readMatrix(cylinders,l*5+k), radius=Math.hypot(m[0],m[1],m[2]);
   if(radius<.0007)continue; // intentionally buried behind its own sleeve silhouette
   const [a,b]=pairs[l];
   for(const y of [-.40,0,.40])for(let i=0;i<5;i++){
    const theta=i*Math.PI*2/4, x=i===4?0:.97*Math.cos(theta),z=i===4?0:.97*Math.sin(theta);
    worldPos.set(x,y,z).applyMatrix4(mx).applyMatrix4(hero.group.matrixWorld);
    for(const c of colliders){
     if(c.joint===a||c.joint===b)continue; // physical assembly's own seats overlap intentionally
     c.joint.worldToLocal(localPos.copy(worldPos));
     assert(!insideShell(c,localPos),name+' '+c.joint.name+' contains visible linkage '+l+'/'+k);
    }
    surfaceSamples++;
   }
  }
 }
 samples++;
}

for(let i=0;i<54;i++){
 actor.rotation.set(.12*Math.sin(i),i*.17,0);actor.position.set(-.15+i*.14,.07,-2);
 hero.pose({phase:i*.23,move:.97,time:i/60});verify('gait/'+i);
}
for(const sets of Object.values(DIRECTIONAL_ROLLS))for(const plan of sets)for(let i=0;i<=18;i++){
 const p=rollPose(.68*i/18,plan);actor.rotation.x=p.angle;actor.rotation.z=p.bank;
 hero.pose({roll:p.u,time:i/60});applyForgeDodgeRig(rig,p);verify(plan.direction+'/'+plan.variant+'/'+i);
}
actor.rotation.set(0,0,0);
for(const [id,spec] of Object.entries(WEAPONS)){
 armament.equip(id);
 const moves=Object.keys(FORGE_ACTION_POSES).filter(key=>FORGE_ACTION_POSES[key].family===id);
 for(let v=0;v<moves.length;v++){
  const move={...spec,action:moves[v]},fighter=createCombatant('joint-fixture');
  startAttack(fighter,move,0);
  for(let i=0;i<Math.ceil(move.duration*60)+2;i+=2){
   const t=i/60,frame=advanceCombat(fighter,2/60);
   actor.rotation.y=t*.91;hero.pose({phase:t*7.2,move:.57,time:t});
   const weight=Math.cos(t*6),reaction=(v%2?-.65:.65)*Math.exp(-12*Math.abs(t-move.windup));
   armament.draw({frame,variant:v,time:t,move:.57,weight,reaction});
   verify(moves[v]+'/'+i);
  }
 }
}
assert(mins.every((n,i)=>maxs[i]-n>.07),'every mechanical cylinder should materially telescope');
assert(ventMax-ventMin>.27,'the shutters visibly open in a loaded motion');
assert(stowedFrames>0,'cross-chest hardware guard should be exercised');
hero.pose();mechanical.update();
const a=Array.from(cylinders.instanceMatrix.array),b=Array.from(shutters.instanceMatrix.array);
actor.rotation.set(2.5,.2,.45);actor.position.set(7,-.9,3);
mechanical.update();
a.forEach((n,i)=>close(n,cylinders.instanceMatrix.array[i]));
b.forEach((n,i)=>close(n,shutters.instanceMatrix.array[i]));
const seen=mechanical.stats().frames;
assert.equal(mechanical.update({visible:false}),false);assert.equal(mechanical.stats().frames,seen);
assert.equal(mechanical.group.visible,false);
mechanical.update();assert.equal(mechanical.group.visible,true);
console.log(`Hero linkages: ${samples} real GLB poses, ${pinSamples} fixed hinges, ${surfaceSamples} visible shell probes, ${stowedFrames} conservative sleeve states; 4 piston chains and 4 hinged vents, 2 draw batches / 992 triangles / no shadow casts.`);
