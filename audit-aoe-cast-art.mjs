import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {ALL_SPELLS as SPELLS,makeAllSpellState as makeSpellState,requestAllSpell as requestSpell,stepAllSpell as stepSpell} from './dist/aoe-protocols.js';
import {sampleAllForgeCast as sampleForgeCast,makeAllCastArt as makeForgeCastArt,ALL_CAST_POSES as FORGE_CAST_POSES} from './dist/aoe-cast-art.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
const tier=process.env.CAST_TIER==='ultra'?'ultra':'standard';
const dt=1/60,ids=['rivet','anvil','survey','weavers','aegis'];
let pure=0,simulations=0;
const output=new Float64Array(17),zero=Array.from(output);
const signatures=new Set();
for(const id of Object.keys(SPELLS)){
 const spell=SPELLS[id],rows=[];
 for(let i=0;i<=200;i++){
  assert(sampleForgeCast(id,i/200,output));
  assert([...output].every(Number.isFinite));
  if(i===0||i===200)assert.deepEqual([...output],zero);
  rows.push(...output);
  pure++;
 }
 assert(output.every(v=>v===0),'spell art cannot keep a sticky pose');
 signatures.add(rows.join('/'));
 const spellState=makeSpellState(),player={x:0,z:0,stamina:100},target={x:0,z:1},mob={actor:{hp:120},target,collider:{radius:.55}};
 assert.equal(requestSpell(spellState,id,player,mob,target,false),null);
 const controller=makeForgeCastArt();let ticks=0,commit;
 while(spellState.pending){
  const before=spellState.pending.left;
  const sampled=controller.sample(spellState.pending,{dt});
  assert(sampled.active&&sampled.id===id);
  assert.equal(spellState.pending.left,before,'art cannot mutate simulation');
  commit=stepSpell(spellState,player,mob,dt,target);ticks++;
  assert(ticks<100);
 }
 assert.equal(ticks,Math.ceil((spell.windup-1e-9)/dt));
 assert.equal(commit.kind,'cast');
 assert.equal(player.stamina,100-spell.cost);
 for(let k=0;k<9;k++)controller.sample(null,{dt});
 assert(!controller.sample(null,{dt}).active);
 simulations++;
 // Explicit mid-windup cancel: output decays continuously; no new cost,
 // target, cast effect or mutation; freeze/resume retains exact display.
 const pending={id,left:spell.windup*.36},data=controller.sample(pending,{dt});
 const before=Array.from(data.channels);
 const frozen=controller.sample(pending,{dt:.061,paused:true});
 assert.deepEqual([...frozen.channels],before);
 const cancel=controller.sample(null,{dt:.001});
 assert(cancel.active);
 assert(Math.hypot(...cancel.channels.map((n,i)=>n-before[i]))<1e-4,'cancel should not snap');
 for(let k=0;k<9;k++)controller.sample(null,{dt});
 assert(!controller.sample(null,{dt}).active);
 for(const opts of [{reduced:true},{enabled:false}]){
  controller.sample(pending,{dt});
  const reset=controller.sample(pending,{dt,...opts});
  assert(!reset.active&&reset.channels.every(n=>n===0),'roll/death/motion-reduction guard leaves no cast overlay');
 }
}
assert.equal(signatures.size,6);assert(!sampleForgeCast('__proto__',.5,output));assert(output.every(v=>v===0));
const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const mounts=hero.group.children.slice(-2),solve=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero),gait=makeGait();
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion();
// Actual GLB/prop vertex containment, not screen-pixel overlap. A small
// inset avoids counting shared seam/contact surfaces as hard penetration.
// Intentional finger/sleeve embrace is omitted only near its authored grip.
const collisionCache=new WeakMap(),collisionBounds=new WeakMap();
const rayDir=new T.Vector3(.996123,.05941,.06021).normalize();
const rayProbe=new T.Ray(new T.Vector3(),rayDir),hitPoint=new T.Vector3();
function intersectVolume(geometry,point){
 let triangles=collisionCache.get(geometry);
 if(!triangles){
  triangles=[];
  const p=geometry.getAttribute('position'),ix=geometry.index,n=ix?.count??p.count;
  for(let i=0;i<n;i+=3){
   const a=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i):i),b=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+1):i+1),c=new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+2):i+2);
   triangles.push([a,b,c,Math.max(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.max(a.y,b.y,c.y),Math.min(a.z,b.z,c.z),Math.max(a.z,b.z,c.z)]);
  }
  collisionCache.set(geometry,triangles);
 }
 rayProbe.origin.copy(point);
 const crossings=[];
 for(const [a,b,c,maxX,minY,maxY,minZ,maxZ] of triangles){
  const deltaX=maxX-point.x;
  if(deltaX<=0||point.y>maxY||point.z>maxZ||point.y+deltaX*.061<minY||point.z+deltaX*.062<minZ)continue;
  if(!rayProbe.intersectTriangle(a,b,c,false,hitPoint))continue;
  const dx=hitPoint.x-point.x;
  if(dx>.001&&!crossings.some(d=>Math.abs(d-dx)<.00003))crossings.push(dx);
 }
 return crossings.length%2!==0;
}
function holdNode(o,stop,predicate){
 for(let n=o;n&&n!==stop;n=n.parent)if(predicate(n))return n;
 return null;
}
const localPoint=new T.Vector3(),propPoint=new T.Vector3(),bodyPoint=new T.Vector3(),
 instance=new T.Matrix4(),instanceScale=new T.Vector3();
function checkSpatial(assembly,first,id,{pace,step,variant,weight,reaction,action=null}){
  scene.updateMatrixWorld(true);
  const geometry=[];const pieces=[];
  assembly.traverseVisible(n=>{
   if(!n.isMesh)return;
   const prop=holdNode(n,assembly,o=>o.userData.armamentId),
    hand=holdNode(n,assembly,o=>o.name.startsWith(first?'view-grip-':'combat-grip-'));
   if(!collisionBounds.has(n.geometry)){
    if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
    collisionBounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.007));
   }
   if(n.isInstancedMesh){
    for(let i=0;i<n.count;i++){
     n.getMatrixAt(i,instance);instanceScale.setFromMatrixScale(instance);
     // Mechanisms stowed by reveal() intentionally have no visible radius.
     if(Math.min(instanceScale.x,instanceScale.y,instanceScale.z)<.006)continue;
     const part={name:n.name+' instance '+i,geometry:n.geometry};
     geometry.push({n:part,prop:null,hand:null,box:collisionBounds.get(n.geometry),inv:instance.clone().premultiply(n.matrixWorld).invert()});
    }
    return;
   }
   const data={n,prop,hand,box:collisionBounds.get(n.geometry),inv:n.matrixWorld.clone().invert()};
   geometry.push(data);if(prop)pieces.push(data);
  });
  const roots=new Map();
  for(const a of pieces)if(!roots.has(a.prop))roots.set(a.prop,a.prop.matrixWorld.clone().invert());
  for(const a of pieces){
   const p=a.n.geometry.getAttribute('position'),inverse=roots.get(a.prop);
   for(let j=0;j<p.count;j++){
    localPoint.fromBufferAttribute(p,j).applyMatrix4(a.n.matrixWorld);
    propPoint.copy(localPoint).applyMatrix4(inverse);
    const axial=id==='aegis'?propPoint.x:propPoint.y,radial=id==='aegis'?Math.hypot(propPoint.y,propPoint.z):Math.hypot(propPoint.x,propPoint.z);
    for(const b of geometry){
     if(b.prop===a.prop)continue;
     // Hand-centered grasp is the one intended contact; metal cuff and
     // all volume outside the wrist zone must remain physically separate.
     const gripY=id==='survey'?.31:id==='anvil'?-.23:0;
     const intentionalGrip=b.hand&&radial<.066&&(Math.abs(axial)<.069||(gripY!==0&&Math.abs(axial-gripY)<.069));
     if(intentionalGrip)continue;
     bodyPoint.copy(localPoint).applyMatrix4(b.inv);
     if(b.box.containsPoint(bodyPoint)&&intersectVolume(b.n.geometry,bodyPoint))assert.fail(`${first?'viewmodel':'world'} ${action??id} variant ${variant} ${step?.phase??'idle'} ${step?.phaseProgress??0}/${pace} (weight ${weight}, reaction ${reaction}): ${a.n.name} enters ${b.n.name}`);
    }
   }
  }
}

let freeArmSamples=0,freeArmPenetrations=0;
// A distinct casting gesture must not run the unarmed distal forearm into
// the torso. Deliberate shoulder attachments are excluded; probe the actual
// elbow skin's vertices against inset chest skin triangles in each local frame.
function checkFreeArm(id,spell,progress,pace){
 if(id!=='rivet'&&id!=='aegis')return;
 const arm=hero.rig.legs.find(a=>a.s===(id==='rivet'?-1:1));
 const chest=hero.rig.torso.children.filter(n=>n.isMesh&&n.visible).map(n=>{
  if(!collisionBounds.has(n.geometry)){
   if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
   collisionBounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.007));
  }
  return {n,box:collisionBounds.get(n.geometry),inv:n.matrixWorld.clone().invert()};
 });
 for(const mesh of arm.elbow.children.filter(n=>n.isMesh&&n.visible)){
  const a=mesh.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
   localPoint.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   for(const b of chest){
    bodyPoint.copy(localPoint).applyMatrix4(b.inv);
    if(b.box.containsPoint(bodyPoint)&&intersectVolume(b.n.geometry,bodyPoint)){
     freeArmPenetrations++;
     assert.fail(spell+' '+id+' free arm penetrates chest at '+progress+' / '+pace+': '+mesh.name+' into '+b.n.name);
    }
   }
  }
 }
 freeArmSamples++;
}
let world=0,grips=0,contacts=0,maxGrip=0,maxPlant=0,minElbow=Infinity,maxElbow=0;
let smallestDistinct=Infinity;
const controller=makeForgeCastArt();
function capture(id,spell,progress,pace,sequence,heading=0){
 const state={x:0,z:0,heading};gait.reset(state);
 for(let i=0;i<sequence;i++){const dx=pace*.036*Math.sin(i*.27),dz=pace*.055;state.x+=dx;state.z+=dz;gait.step(state,dt,dx,dz,false);}
 hero.group.position.set(state.x,0,state.z);hero.group.rotation.y=state.heading;
 hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({move:gait.data.move,phase:gait.data.stride,time:.61,grounded:true,strideBalance:true});
 const cast=controller.sample({id:spell,left:SPELLS[spell].windup*(1-progress)},{dt});
 const c=cast.channels,gaitCrouch=applyGroundedArt(hero.rig,gait.data);
 const stanceY=solve(gait.data,state.heading,gaitCrouch+c[6])??0;
 hero.rig.torso.rotation.x+=c[0];hero.rig.torso.rotation.y+=c[1];hero.rig.torso.rotation.z+=c[2];
 hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
 pose.draw({time:.61,move:gait.data.move,leanX:c[0],leanZ:c[2],stanceY,carryPhase:gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carryThreat:gait.data.carryThreat,castArt:cast});
 links.update();scene.updateMatrixWorld(true);
 for(const l of hero.rig.legs){
  const plant=gait.data.feet.find(f=>f.side===l.s),ankle=l.ankle.getWorldPosition(vec());
  if(plant!==gait.data.active&&plant.y<.005){
   const err=ankle.distanceTo(vec().set(plant.x,plant.y+.163,plant.z));
   maxPlant=Math.max(maxPlant,err);assert(err<.030,id+' interrupted planted foot: '+err);contacts++;
  }
 }
 const pairs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
 for(const [side,owner,station] of pairs){
  const arm=hero.rig.legs.find(a=>a.s===side),wrist=arm.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
  const gap=wrist.getWorldPosition(vec()).distanceTo(owner.localToWorld(vec().set(0,station,0)));
  maxGrip=Math.max(maxGrip,gap);assert(wrist.visible&&gap<.003);grips++;
  const upper=arm.shoulder.getWorldPosition(vec()),elbow=arm.elbow.getWorldPosition(vec()),wristBase=arm.elbow.localToWorld(vec().set(0,-.335,.042));
  const angle=T.MathUtils.radToDeg(upper.sub(elbow).angleTo(wristBase.sub(elbow)));
  minElbow=Math.min(minElbow,angle);maxElbow=Math.max(maxElbow,angle);
  assert(angle>32&&angle<174,id+' cast elbow out of range: '+angle);
 }
 checkSpatial(hero.group,false,id,{pace,step:{phase:'cast',phaseProgress:progress},variant:0,weight:0,reaction:0,action:spell+' '+id});
 checkFreeArm(id,spell,progress,pace);
 world++;
 return [...mounts[0].position.toArray(),...mounts[0].quaternion.toArray(),...hero.rig.torso.rotation.toArray().slice(0,3),...hero.rig.head.rotation.toArray().slice(0,3),hero.rig.hips.position.y];
}
for(const id of ids){
 pose.equip(id);links.update();
 const peaks=new Map();
 for(const spell of Object.keys(SPELLS))for(const pace of [0,.36])for(const heading of [0,1.27]){
  for(const p of [.05,.23,.46,.62,.68,.84,.94,1]){
   const got=capture(id,spell,p,pace,45,heading);
   if(p===.68&&pace===0&&heading===0)peaks.set(spell,got);
  }
 }
 const rows=[...peaks.values()];
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
  const d=Math.hypot(...rows[i].map((v,k)=>v-rows[j][k]));
  smallestDistinct=Math.min(smallestDistinct,d);assert(d>.035,id+' cast peak signatures too similar');
 }
}
console.log(JSON.stringify({tier,pure,simulations,world,grips,contacts,freeArmSamples,freeArmPenetrations,maxGrip,maxPlant,minElbow,maxElbow,smallestDistinct},null,2));
