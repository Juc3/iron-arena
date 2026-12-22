import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {forgeMoveFor} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {createCombatant,startAttack,advanceCombat,resolveHit} from './dist/combat-core.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
const read=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const vec=()=>new T.Vector3(),dt=1/60;
let scene;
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


let poses=0,grips=0,footContacts=0,maxGrip=0,maxFoot=0;
const summaries=[];
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',read,tier),hero=makeFoundryHero(T,asset);
 scene=new T.Scene();scene.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mount=hero.group.children.at(-2),solve=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero);
 pose.equip('survey');
 const thrust=forgeMoveFor('survey',0),jab=forgeMoveFor('survey',2);
 const variants=[thrust,jab,forgeFollowupFor(forgeMoveFor('survey',2).action).move,forgeFollowupFor(forgeMoveFor('survey',1).action).move,forgeChargedMoveFor('survey')];
 for(const [seq,move] of variants.entries())for(const confirmed of move.combo?[false]:[false,true])for(const pace of [0,.8]){
  const actor=createCombatant('hero'),target=createCombatant('target',500),gait=makeGait(),footwork=makeForgeFootwork(),st={x:0,z:0,crouch:0},root={x:0,z:0,heading:0};
  gait.reset(root);gait.data.move=pace;
  assert(startAttack(actor,move,0));let prior=null,maxStep=0,ticks=0;
  function sample(f){
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({grounded:true,phase:2.4,move:pace,time:.4+ticks*dt,strideBalance:!f});
   const authored=hero.rig.hips.position.y,brace=sampleForgeStance(f,st,true),turn=brace?(st.turn??0):0;
   if(brace){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;}
   const feet=footwork.sample(brace?f:null,gait.data,0,dt);let y=solve(feet,0,st.crouch)??0;
   if(brace){const p=f.phaseProgress,u=p*p*(3-2*p),env=f.phase==='windup'?u:f.phase==='active'?1:1-u;y+=(hero.rig.hips.position.y-authored-y)*env;}
   pose.draw({frame:f,time:.4+ticks*dt,move:pace,stanceX:st.x,stanceY:y,stanceZ:st.z,stanceTurn:turn,carryPhase:2.4,carrySupport:0,carryLoad:0});
   links.update();scene.updateMatrixWorld(true);
   const tip=mount.localToWorld(vec().fromArray(ARMAMENT_ART.survey.contact));
   if(f?.phase==='recovery'){
    if(prior)maxStep=Math.max(maxStep,tip.distanceTo(prior));
    for(const side of [-1,1]){
     const l=hero.rig.legs.find(a=>a.s===side),station=side<0?ARMAMENT_ART.survey.support[1]:0;
     const hand=l.elbow.getObjectByName('combat-grip-'+(side<0?'L':'R'));
     const err=hand.getWorldPosition(vec()).distanceTo(mount.localToWorld(vec().set(0,station,0)));
     maxGrip=Math.max(maxGrip,err);assert(hand.visible&&err<.003);grips++;
     const plant=feet.feet.find(a=>a.side===side);
     if(plant?.y<.001){const e=l.ankle.getWorldPosition(vec()).distanceTo(vec().set(plant.x,.163+plant.y,plant.z));maxFoot=Math.max(maxFoot,e);assert(e<.07);footContacts++;}
    }
    checkSpatial(hero.group,false,'survey',{pace,step:f,variant:seq,weight:0,reaction:0,action:move.action+(confirmed?' hit':' miss')});
    poses++;
   }
   prior=tip;
  }
  sample(null);
  while(actor.attack&&ticks<300){
   const f=advanceCombat(actor,dt);ticks++;if(f.canHit&&confirmed)resolveHit(f,{x:0,z:0},target,{x:0,z:1});
   sample(f);
  }
  // Public baseline's longest ordinary 60Hz Survey recovery step was
  // 14.7cm. Moving stress and shortened link/charged paths are bounded
  // separately, as those need not have the same physical duration.
  if(!move.combo&&!confirmed&&pace===0)assert(maxStep<.15,move.action+' ordinary recovery tip step '+maxStep);
  assert(maxStep<.21,move.action+' severe recovery tip step '+maxStep);
  summaries.push({tier,action:move.name,confirmed,pace,maxStep});
 }
}
console.log(JSON.stringify({poses,grips,footContacts,maxGrip,maxFoot,summaries},null,2));
