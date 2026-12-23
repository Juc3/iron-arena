import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {TOP_SPEED} from './dist/motion.js';
import {isoFrame,isoScreen} from './dist/isometric.js';
import {applyWeaponReady,readyWeight,WEAPON_READY_ART} from './dist/weapon-ready.js';
const ids=Object.keys(WEAPON_READY_ART),dt=1/60;
const tier=process.env.READY_TIER==='ultra'?'ultra':'standard';
const baselineDir=process.argv[2],oldFactory=baselineDir?(await import(pathToFileURL(resolve(baselineDir,'dist/combat-pose.js')))).makeCombatPose:null;
const reader=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const asset=await readRosterAsset(new GLTFLoader(),'praetor',reader,tier);
const oldAsset=oldFactory?asset.clone(true):null;
const scene=new T.Scene(),hero=makeFoundryHero(T,asset),oldHero=oldAsset?makeFoundryHero(T,oldAsset):null;
scene.add(hero.group);const oldScene=oldHero?new T.Scene():null;if(oldScene)oldScene.add(oldHero.group);
const build=(h,factory)=>{const pose=factory(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2);return {hero:h,pose,mounts,solve:buildFootIK(T,h.rig),links:makeHeroLinkages(T,h)};};
const current=build(hero,makeCombatPose),old=oldHero?build(oldHero,oldFactory):null;
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion();
let raw=0,gestureMin=Infinity;
// The carry-only envelopes follow observed displacement, not joystick intent.
const filterGait=makeGait(),filterRoot={x:0,z:0,heading:0};filterGait.reset(filterRoot);
for(let i=0;i<60;i++){filterRoot.z+=TOP_SPEED*dt;filterGait.step(filterRoot,dt,0,TOP_SPEED*dt,false,true);}
assert(filterGait.data.carryPace>.99&&filterGait.data.carryPace<filterGait.data.move);
assert(filterGait.data.carryThreat>.99);
filterGait.step(filterRoot,dt,0,0,false,false);
assert(filterGait.data.carryPace>filterGait.data.move&&filterGait.data.carryThreat<1);
for(let i=0;i<130;i++)filterGait.step(filterRoot,dt,0,0,false,false);
assert(filterGait.data.carryPace<.001&&filterGait.data.carryThreat<.001);
filterGait.reset(filterRoot);assert.equal(filterGait.data.carryPace,0);assert.equal(filterGait.data.carryThreat,0);
for(const id of ids){
 const sample=(dirX,dirZ,off=false,reduced=false,threat=0)=>Array.from({length:120},(_,i)=>{
  const phase=i*.1047,o=Array(7).fill(0);
  applyWeaponReady(o,id,null,i/60,.8,reduced,off,phase,Math.sin(phase),.8*Math.max(0,Math.cos(phase)),dirX,dirZ,.8,threat);
  assert(o.every(Number.isFinite));raw++;return o;
 });
 const forward=sample(0,.8),back=sample(0,-.8),right=sample(.8,0),left=sample(-.8,0);
 const compare=(a,b)=>Math.max(...a.map((row,i)=>Math.hypot(...row.map((v,k)=>v-b[i][k]))));
 for(const [a,b] of [[forward,back],[forward,right],[right,left]]){
  const d=compare(a,b);gestureMin=Math.min(gestureMin,d);assert(d>.012,id+' directions must not share one ready gesture');
 }
 const locked=sample(0,.8,false,false,1);assert(compare(forward,locked)>.018,id+' locked travel must restore a more deliberate guard');
 const reduced=sample(.8,0,false,true);
 assert(reduced.every(row=>row.every((v,k)=>v===reduced[0][k])),'reduced motion is a fixed ready pose');
 if(id==='weavers'){
  const paired=sample(0,.8,true);
  assert(compare(forward,paired)>.025,'paired carries must stagger instead of clone their step');
 }
}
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


let frames=0,grips=0,spatialSamples=0,feet=0,maxPlant=0,maxGrip=0,minElbow=Infinity,maxElbow=0;
let compareMin=Infinity,maxNewStep=0,maxOldStep=0,minLockDifference=Infinity;
const strides=[1,2,4],gapNew=[0,0,0],gapOld=[0,0,0];
const results=[];
const baseTracks=[['walk',0,2],['run',0,TOP_SPEED],['strafe-left',-2.6,0],['strafe-right',2.6,0],['backpedal',0,-2.2],['turn/stop',1.0,1.3]];
const tracks=[...baseTracks.map(a=>[...a,false]),...baseTracks.map(a=>[a[0]+'-locked',a[1],a[2],true]),['run-toggle-lock',0,TOP_SPEED,'toggle']];
function draw(env,g,state,time){
 const h=env.hero,data=g.data;h.group.position.set(state.x,0,state.z);h.group.rotation.y=state.heading;
 h.rig.hips.position.x=h.rig.hips.position.z=0;
 h.pose({phase:data.stride,move:data.move,time,grounded:true,strideBalance:true});
 const crouch=applyGroundedArt(h.rig,data),stanceY=env.solve(data,state.heading,crouch)??0;
 env.pose.draw({time,move:data.move,stanceY,carryPhase:data.stride,carrySupport:data.support,carryLoad:data.load,carryLateral:data.lateral,carryForward:data.forward,carryPace:data.carryPace,carryThreat:data.carryThreat});
 env.links.update();h.group.updateMatrixWorld(true);
}
function tipPose(env,id,off=false){
 const m=env.mounts[off?1:0],tip=m.localToWorld(vec().fromArray(ARMAMENT_ART[id].contact));
 env.hero.group.worldToLocal(tip);
 return {tip,grip:m.position.clone(),q:m.quaternion.clone()};
}
for(const id of ids){
 current.pose.equip(id);if(old)old.pose.equip(id);const matched=new Map();
 for(const [label,vx,vz,engaged] of tracks){
  const g=makeGait(),state={x:0,z:0,heading:0};g.reset(state);
  let prior=null,priorOld=null,maxDifference=0,maxAngle=0,maxMount=0,maxScreen=0,maxZoom=0;
  const history=[],oldHistory=[];
  for(let i=0;i<170;i++){
   const pace=i<120?1:0,turn=label.startsWith('turn/stop')?pace*.50*dt:0;
   state.heading+=turn;const dx=vx*dt*pace,dz=vz*dt*pace;state.x+=dx;state.z+=dz;
   const activeLock=engaged==='toggle'?i>=70&&i<105:engaged;
   g.step(state,dt,dx,dz,false,activeLock);
   const anchors=g.data.feet.map(f=>[f.x,f.y,f.z,f.yaw]);
   draw(current,g,state,.61+i*dt);
   assert.deepEqual(g.data.feet.map(f=>[f.x,f.y,f.z,f.yaw]),anchors,'ready art changed world plant targets');
   for(const limb of hero.rig.legs){
    const f=g.data.feet.find(v=>v.side===limb.s);
    if(f===g.data.active||f.y>.005)continue;
    const e=limb.ankle.getWorldPosition(vec()).distanceTo(vec().set(f.x,.163+f.y,f.z));
    maxPlant=Math.max(maxPlant,e);assert(e<.11,label+' unreachable plant');feet++;
   }
   const mounts=current.mounts;
   const pairs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
   for(const [side,m,station] of pairs){
    const arm=hero.rig.legs.find(a=>a.s===side),wrist=arm.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
    const gap=wrist.getWorldPosition(vec()).distanceTo(m.localToWorld(vec().set(0,station,0)));
    maxGrip=Math.max(maxGrip,gap);assert(wrist.visible&&gap<.003,id+' '+label+' lost grip at '+i+': '+gap);grips++;
    const up=arm.shoulder.getWorldPosition(vec()),e=arm.elbow.getWorldPosition(vec()),base=arm.elbow.localToWorld(vec().set(0,-.335,.042));
    const angle=T.MathUtils.radToDeg(up.sub(e).angleTo(base.sub(e)));minElbow=Math.min(minElbow,angle);maxElbow=Math.max(maxElbow,angle);
    assert(angle>32&&angle<174,id+' '+label+' carry elbow '+angle);
   }
   if(i%14===0||i===119||i===121||i===169){
    const context={pace:g.data.move,step:{phase:label,phaseProgress:i/169},variant:0,weight:0,reaction:0,action:'ready '+id};
    checkSpatial(hero.group,false,id,context);
    spatialSamples++;
   }
   const tips=(id==='weavers'?[false,true]:[false]).map(off=>tipPose(current,id,off));
   if(i===73&&engaged!=='toggle'){
    const key=label.replace(/-locked$/,'');
    if(!engaged)matched.set(key,tips);else {const unlocked=matched.get(key);let difference=0,angle=0;for(let k=0;k<tips.length;k++){difference=Math.max(difference,tips[k].tip.distanceTo(unlocked[k].tip));angle=Math.max(angle,tips[k].q.angleTo(unlocked[k].q));}
     minLockDifference=Math.min(minLockDifference,difference);assert(difference>.008||angle>.016,id+' '+label+' has no lock-ready distinction');}
   }
   if(prior)for(let k=0;k<tips.length;k++)maxNewStep=Math.max(maxNewStep,tips[k].tip.distanceTo(prior[k].tip));
   prior=tips;
   for(let j=0;j<strides.length;j++){const before=history.at(-strides[j]);if(before)for(let k=0;k<tips.length;k++)gapNew[j]=Math.max(gapNew[j],tips[k].tip.distanceTo(before[k].tip));}
   history.push(tips);if(history.length>4)history.shift();
   if(old){
    draw(old,g,state,.61+i*dt);const oldTips=(id==='weavers'?[false,true]:[false]).map(off=>tipPose(old,id,off));
    for(let k=0;k<tips.length;k++){
     const a=tips[k],b=oldTips[k];
     maxDifference=Math.max(maxDifference,a.tip.distanceTo(b.tip));maxAngle=Math.max(maxAngle,a.q.angleTo(b.q));maxMount=Math.max(maxMount,a.grip.distanceTo(b.grip));
     // True 390×844 CSS projection at ordinary and maximum isometric zoom.
     const aw=hero.group.localToWorld(a.tip.clone()),bw=oldHero.group.localToWorld(b.tip.clone());
     for(const zoom of [100,145]){const view=isoFrame({x:state.x,z:state.z,aspect:390/844,yaw:Math.PI/4,zoom});const ap=isoScreen(view,aw),bp=isoScreen(view,bw);const pixels=Math.hypot((ap.x-bp.x)*195,(ap.y-bp.y)*422);if(zoom===100)maxScreen=Math.max(maxScreen,pixels);else maxZoom=Math.max(maxZoom,pixels);}
     if(priorOld)maxOldStep=Math.max(maxOldStep,b.tip.distanceTo(priorOld[k].tip));
    }
    priorOld=oldTips;
    for(let j=0;j<strides.length;j++){const before=oldHistory.at(-strides[j]);if(before)for(let k=0;k<oldTips.length;k++)gapOld[j]=Math.max(gapOld[j],oldTips[k].tip.distanceTo(before[k].tip));}
    oldHistory.push(oldTips);if(oldHistory.length>4)oldHistory.shift();
   }
   frames++;
  }
  if(old){compareMin=Math.min(compareMin,maxDifference);assert(maxDifference>.008||maxAngle>.025,id+' '+label+' old/new grip path too similar');}
  results.push({id,label,maxDifference,maxAngle,maxMount,maxScreenCss:maxScreen,maxZoomCss:maxZoom});
 }
}
if(old){
 assert(maxNewStep<Math.max(.055,maxOldStep*1.25),'candidate worsens visual jitter excessively');
 for(let j=0;j<strides.length;j++)assert(gapNew[j]<Math.max(.055*strides[j],gapOld[j]*1.25),'candidate worsens skipped-render displacement');
}
console.log(JSON.stringify({tier,frames,grips,feet,spatialSamples,maxGrip,maxPlant,minElbow,maxElbow,raw,gestureMin,compareMin:old?compareMin:null,maxNewStep,maxOldStep:old?maxOldStep:null,minLockDifference,renderGapSteps:strides,renderGapNew:gapNew,renderGapOld:old?gapOld:null,results},null,2));
