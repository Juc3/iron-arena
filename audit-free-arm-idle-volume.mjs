import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import * as Armament from './dist/combat-art.js';
const {createArmament}=Armament;
import {makeCombatPose,combatPosePhase} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {viewFov} from './dist/view-mode.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},process.env.IRON_ROSTER_DETAIL??false);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.4,.1,122);
const observedDetail=[];
const originalArmGeometry=hero.rig.legs.flatMap(a=>a.elbow.children.filter(n=>n.isMesh).map(n=>[n,n.geometry]));
const pose=makeCombatPose(T,hero.rig,createArmament,(object,phase,progress,reduced)=>{
 observedDetail.push({object,phase,progress,reduced});
 Armament.poseArmamentDetail?.(object,phase,progress,reduced);
});
scene.add(hero.group,camera);camera.add(pose.viewmodel);
const ids=['rivet','anvil','survey','weavers','aegis'];
const tmp=new T.Vector3(),m=new T.Vector3(),grip=new T.Vector3(0,-.335,.042);
const palmGaps={min:Infinity,max:0};
const gripErrors={primary:0,support:0,paired:0},reach={min:Infinity,max:0},mountQ=new T.Quaternion(),wristQ=new T.Quaternion(),toolAxis=new T.Vector3(),handAxis=new T.Vector3(),shoulder=new T.Vector3(),elbow=new T.Vector3();
let checkedGrips=0;

const stages=[null,...['windup','active','recovery'].flatMap(phase=>[0,.24,.5,.73,1].map(phaseProgress=>({phase,phaseProgress})))];
const inspect=(part)=>{
 let matches=0,center=0,art=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,maxDepth=-Infinity;
 part.traverseVisible(n=>{
  if(!n.isMesh)return;
  const p=n.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
   m.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);assert.ok(m.toArray().every(Number.isFinite));
   maxDepth=Math.max(maxDepth,m.z);
   m.project(camera);if(Math.abs(m.x)<1&&Math.abs(m.y)<1){matches++;if(n.parent?.userData.armamentId)art++;}
   if(Math.abs(m.x)<.10&&Math.abs(m.y)<.13)center++;
   minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minY=Math.min(minY,m.y);maxY=Math.max(maxY,m.y);
  }
 });
 return {matches,center,art,minX,maxX,minY,maxY,maxDepth};
};
assert.equal(pose.equip('bad'),false);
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
const spatialPhases=[null,...['windup','active','recovery'].flatMap(phase=>[0,.25,.50,.75,1].map(phaseProgress=>({phase,phaseProgress})))];
const localPoint=new T.Vector3(),propPoint=new T.Vector3(),bodyPoint=new T.Vector3(),
 instance=new T.Matrix4(),instanceScale=new T.Vector3();
const baseline=[0,.8].flatMap(pace=>spatialPhases.map(step=>({pace,step,variant:0,weight:0,reaction:0})));
const stress=process.env.IRON_FORGE_MESH_STRESS==='1';
const loads=stress?[[0,0],[-1,-1],[-1,1],[1,-1],[1,1]]:[[0,0],[-1,-1],[1,1]];
const phaseSteps=stress?Array.from({length:15},(_,i)=>.54+i*.36/14):[.60,.66,.715,.745,.775,.84,.90];
let spatialSamples=0;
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
// Same selectors/specs as actual attack pad, not a relabeled baseline slot.

const actionLinkages=makeHeroLinkages(T,hero),gait=makeGait(),footwork=makeForgeFootwork(),solve=buildFootIK(T,hero.rig),stance={};
const failures=[],freeFailures=[];let samples=0;
const wp=new T.Vector3(),lp=new T.Vector3(),bounds=new WeakMap();
function getBox(n){
 if(!bounds.has(n.geometry)){n.geometry.computeBoundingBox();bounds.set(n.geometry,n.geometry.boundingBox.clone().expandByScalar(-.008));}
 return bounds.get(n.geometry);
}
function containsFree(a,b){
 const ba=getBox(a).clone().applyMatrix4(a.matrixWorld),bb=getBox(b).clone().applyMatrix4(b.matrixWorld);
 if(!ba.intersectsBox(bb))return false;
 const inv=b.matrixWorld.clone().invert(),p=a.geometry.attributes.position;
 for(let j=0;j<p.count;j++){
  wp.fromBufferAttribute(p,j).applyMatrix4(a.matrixWorld);
  if(!bb.containsPoint(wp))continue;
  lp.copy(wp).applyMatrix4(inv);
  if(getBox(b).containsPoint(lp)&&intersectVolume(b.geometry,lp))return true;
 }
 return false;
}
const allNodes=[];
hero.rig.hips.traverseVisible(n=>{if(n.isMesh&&n.geometry.attributes.position)allNodes.push(n)});
function inTree(node,parent){for(let n=node;n;n=n.parent)if(n===parent)return true;return false;}
function freeSpatial(free){
 const upper=[],fore=[];free.shoulder.traverseVisible(n=>{if(!n.isMesh||n.isInstancedMesh||!n.geometry?.attributes.position)return;(inTree(n,free.elbow)?fore:upper).push(n);});
 for(const a of [...fore,...upper]){
  for(const b of allNodes){
   if(inTree(b,free.shoulder))continue;
   // Shoulder arm surfaces intentionally seat to torso mount; forearm
   // is nonadjacent to torso and must remain distinct. No seam claim.
   if(upper.includes(a)&&inTree(b,hero.rig.torso)&&!inTree(b,hero.rig.head)&&!hero.rig.legs.some(k=>inTree(b,k.elbow)))continue;
   if(!b.visible||!a.visible)continue;
   if(containsFree(a,b))return a.name+' enters '+b.name;
  }
 }
 return null;
}

import {makeIdleDirector,applyIdleArt,IDLE_FAMILIES} from './dist/hero-idles.js';
import {applyGroundedArt} from './dist/foot-gait.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {makePlayerHitArt} from './dist/player-hit-art.js';
import {SPELLS} from './dist/combat-spells.js';
import {ROLL,DIRECTIONAL_ROLLS,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig} from './dist/forge-dodge-rig.js';
const idle=makeIdleDirector(0x3a05341),sampledIdle=new Map(),cast=makeForgeCastArt(),hit=makePlayerHitArt(),dt=1/60;
let lastVariant=null,peak=null;
function recordPeak(){
 if(!peak)return;
 const key=peak.action+':'+peak.side;
 if(!sampledIdle.has(key)||sampledIdle.get(key).score<peak.score)sampledIdle.set(key,peak);
 peak=null;
}
for(let t=0;t<25000&&sampledIdle.size<16;t++){
 const p=idle.update({dt:.1,active:true});
 if(p.variant!==lastVariant){recordPeak();lastVariant=p.variant;}
 if(p.variant!==null&&((p.variant%32)>>3)===3){
  const score=Math.hypot(...p.channel);
  if(!peak||score>peak.score)peak={action:p.action,side:p.side,channel:p.channel.slice(),weight:p.weight,breath:p.breath,score};
 }
}
recordPeak();assert.equal(sampledIdle.size,16);
const checks={},rollDigests=[];
for(const id of ['rivet','aegis']){
 const state={x:0,z:0,heading:0};
 const free=hero.rig.legs.find(v=>v.s===(id==='rivet'?-1:1));
 pose.equip(id);
 function setBase(move=0,time=.61,options={}){
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({phase:gait.data.stride,move,roll:options.roll??null,time,grounded:true,strideBalance:true});
 }
 function sample(tag,{idleArt=null,castArt=null,hitArt=null,reduced=false,moving=false,time=.61}={}){
  const move=moving?gait.data.move:0;setBase(move,time);
  if(idleArt)applyIdleArt(hero.rig,idleArt);
  const gaitCrouch=!reduced?applyGroundedArt(hero.rig,gait.data,idleArt):0;
  const c=castArt?.active?castArt.channels:null,h=hitArt?.active?hitArt.channels:null;
  let leanX=0,leanZ=0;
  if(c){leanX=c[0];leanZ=c[2];hero.rig.torso.rotation.y+=c[1];hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];}
  if(h){leanX+=h[0];leanZ+=h[1];hero.rig.head.rotation.x+=h[2];hero.rig.head.rotation.y+=h[3];hero.rig.head.rotation.z+=h[4];}
  hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
  const data=footwork.sample(null,gait.data,state.heading,dt),stanceY=solve(data,state.heading,gaitCrouch+(c?.[6]??0)+(h?.[5]??0))??0;
  pose.draw({time,move,leanX,leanZ,stanceY,castArt,hitArt,reduced,carryPhase:gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carryThreat:gait.data.carryThreat});
  actionLinkages.update();scene.updateMatrixWorld(true);
  const f=freeSpatial(free);if(f)freeFailures.push({id,tag,collision:f});
  try{checkSpatial(hero.group,false,id,{pace:move,step:null,variant:0,weight:0,reaction:0,action:tag});}catch(e){failures.push(e.message);}
  samples++;checks[tag.split(':')[0]]=(checks[tag.split(':')[0]]??0)+1;
 }
 const reset=()=>{state.x=state.z=state.heading=0;hero.group.position.set(0,0,0);hero.group.rotation.y=0;gait.reset(state);footwork.reset();};
 reset();
 if(process.env.IRON_ROLL_ONLY!=='1'){
 for(const reduced of [false,true])for(const t of [.0,.4,.8,1.4,2.5])sample('neutral:'+reduced,{reduced,time:t});
 for(const [key,p] of sampledIdle){reset();sample('idle:'+key,{idleArt:p});}
 for(const engaged of [false,true])for(const [dx,dz] of [[0,.035],[0,-.026],[.027,0],[-.02,.02]]){
  reset();
  for(let i=0;i<45;i++){state.x+=dx;state.z+=dz;hero.group.position.set(state.x,0,state.z);gait.step(state,dt,dx,dz,false,engaged);
   if(i%8===0)sample('gait:'+engaged+':'+dx+':'+dz,{moving:true,time:i*dt});}
 }
 for(const id of Object.keys(SPELLS)){
  reset();cast.reset();
  for(let i=0;i<=10;i++){const art=cast.sample({id,left:SPELLS[id].windup*(1-i/10)},{dt});sample('cast:'+id+':'+i,{castArt:art,time:i*dt});}
 }
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  reset();hit.reset();hit.hit({yaw,heading:0,damage:30,mass:1.2});
  for(let i=0;i<17;i++){const art=hit.sample(dt);if(i%3===0)sample('hit:'+yaw+':'+i,{hitArt:art,time:i*dt});}
 }
 }
 // The weapon pose early-return for dodge must not modify the roll pose;
 // immediately returning from the roll must recover the clear neutral.
 for(const plans of Object.values(DIRECTIONAL_ROLLS))for(const plan of plans){
  reset();for(const u of [0,.25,.5,.75,1]){
   const r=rollPose(ROLL.duration*u,plan);setBase(0,.61,{roll:r?.u??u});if(r)applyForgeDodgeRig(hero.rig,r);
   const before=[free.shoulder.rotation.toArray(),free.elbow.rotation.toArray()];assert(before.flat().slice(0,3).every(Number.isFinite));
   pose.draw({rolling:true,visible:true});
   assert.deepEqual([free.shoulder.rotation.toArray(),free.elbow.rotation.toArray()],before,'neutral clearance must not alter roll');
   rollDigests.push(before);
  }
  reset();sample('roll-return');
 }
}
console.log(JSON.stringify({samples,checks,rollFrames:rollDigests.length,failures,freeFailures},null,2));
if(process.env.IRON_REPORT_ONLY!=='1'){assert.equal(failures.length,0);assert.equal(freeFailures.length,0);}
