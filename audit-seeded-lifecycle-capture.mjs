// Test-only long mixed lifecycle stress with exact original game modules.
// No gameplay behavior modifications. Synthetic debug/equip/cancel/reset
// events intentionally exercise combinations beyond normal player cadence.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {createState,step,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
import {rollStowPhase} from './dist/forge-roll-stow.js';
import {createCombatant,startAttack,advanceCombat,cancelAttack,resetCombatant} from './dist/combat-core.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {armamentPhysics} from './dist/forge-physics.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
import {intersectVolume} from './qa-mesh-containment-grid.mjs';
const tier=process.env.IRON_FUZZ_TIER==='ultra'?'ultra':'standard';
let seed=Number(process.env.IRON_FUZZ_SEED||123456789)>>>0;
const originalSeed=seed,rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
const count=Number(process.env.IRON_FUZZ_TICKS||3600),dt=1/60,reduced=process.env.IRON_FUZZ_REDUCED==='1';
const ids=['rivet','anvil','survey','weavers','aegis'],moves=Object.values(FORGE_MOVES).flat();
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const h=makeFoundryHero(T,asset),actor=new T.Group(),body=new T.Group();body.position.y=1.04;h.group.position.y=-1.04;actor.add(body);body.add(h.group);
const pose=makeCombatPose(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),links=makeHeroLinkages(T,h),solve=buildFootIK(T,h.rig),g=makeGait(),f=makeForgeFootwork();
const rails=[0,1].map(i=>h.group.getObjectByName('phase-dock-latch-'+i)),axis=new T.Vector3(),unit=new T.Vector3(1,1,1),temp=new T.Vector3();
const knownSets=new Map(),geometryCount=()=>{
 const a=[];h.group.traverse(n=>{if(n.isMesh)a.push(n.geometry.uuid);});return a.sort().join(',');
};
// Warm actual visible hand solver, not merely equipment: armed cuff
// meshes are lazily derived from their authored source on first draw.
for(const id of ids){pose.equip(id);h.pose({});pose.draw({frame:null,time:0,move:0,visible:true});}
for(const id of ids){pose.equip(id);knownSets.set(id,geometryCount());}
let id='rivet';pose.equip(id);let root=createState();root.x=root.z=0;g.reset(root);const combat=createCombatant('p');
let frame=null,heading=null,inputX=0,inputZ=0,rollCount=0,attackCount=0,equips=0,resets=0,skipped=0,draws=0,maxAnchor=0,maxPlantAnchor=0,maxWorldFootGap=0,worstAnchor=null,worstPlant=null,anchorOver3cm=0,randomChecks=0,bodyChecks=0,minPropFloor=Infinity,failed=[],lastEpoch=g.data.generation,rollPoseFrames=0,postRollChecks=0,lastRoll=false,justReset=false,firstAfterRoll=false;
const failuresLimit=30;
function fail(type,tick,message,context){if(failed.length<failuresLimit)failed.push({type,tick,id,message,context});}
function inspectFloors(r,tick){
 let floor=Infinity,prop=Infinity;actor.updateMatrixWorld(true);
 h.group.traverseVisible(n=>{
  if(!n.isMesh||n.isInstancedMesh)return;
  const attr=n.geometry.attributes.position,e=n.matrixWorld.elements;
  let y=Infinity;for(let j=0;j<attr.count;j++)y=Math.min(y,e[1]*attr.getX(j)+e[5]*attr.getY(j)+e[9]*attr.getZ(j)+e[13]);
  floor=Math.min(floor,y);const mounted=mounts.some(m=>{for(let p=n;p;p=p.parent)if(p===m)return true;return false;});if(mounted)prop=Math.min(prop,y);
 });
 minPropFloor=Math.min(minPropFloor,prop);
 if(r&&floor<-.014)fail('floor',tick,'roll floor '+floor,r.u);
 if(prop<-.006)fail('prop-floor',tick,'prop floor '+prop,r?.u??frame?.phase??'idle');
}
// All actual material pairs at the captured failure, with local Euclidean
// nearest triangle surface depth for occupied vertices (rigid unit scale).
function occupiedPairDetails(){
 const point=new T.Vector3(),local=new T.Vector3(),near=new T.Vector3(),tri=new T.Triangle(),pairs=[];
 const chest=[...h.rig.torso.children,...h.rig.hips.children].filter(n=>n.isMesh&&n.visible).map(n=>{n.geometry.computeBoundingBox();return {n,box:n.geometry.boundingBox.clone().expandByScalar(-.007),inv:n.matrixWorld.clone().invert()};});
 for(const side of [-1,1]){
 const arm=h.rig.legs.find(a=>a.s===side);
 arm.elbow.traverseVisible(mesh=>{
 if(!mesh.isMesh)return;
 const p=mesh.geometry.attributes.position;
 for(const b of chest){let count=0,maxDepth=0,sum=0,deepest=null;
 for(let i=0;i<p.count;i++){
 point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);local.copy(point).applyMatrix4(b.inv);
 if(!b.box.containsPoint(local)||!intersectVolume(b.n.geometry,local))continue;
 count++;const bp=b.n.geometry.attributes.position,ix=b.n.geometry.index,n=ix?.count??bp.count;
 let depth=Infinity;for(let j=0;j<n;j+=3){tri.a.fromBufferAttribute(bp,ix?ix.getX(j):j);tri.b.fromBufferAttribute(bp,ix?ix.getX(j+1):j+1);tri.c.fromBufferAttribute(bp,ix?ix.getX(j+2):j+2);tri.closestPointToPoint(local,near);depth=Math.min(depth,near.distanceTo(local));}
 if(depth>maxDepth){maxDepth=depth;
 const rays=[[.996123,.05941,.06021],[-.996123,-.05941,-.06021],[.323,.771,.549],[-.323,-.771,-.549],[.2,-.65,.73],[-.2,.65,-.73]];
 const parity=rays.map(arr=>{const dir=new T.Vector3(...arr).normalize(),ray=new T.Ray(local.clone(),dir),hits=[],hit=new T.Vector3();for(let j=0;j<n;j+=3){tri.a.fromBufferAttribute(bp,ix?ix.getX(j):j);tri.b.fromBufferAttribute(bp,ix?ix.getX(j+1):j+1);tri.c.fromBufferAttribute(bp,ix?ix.getX(j+2):j+2);if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)){const d=hit.distanceTo(local);if(d>.001&&!hits.some(x=>Math.abs(x-d)<.00003))hits.push(d);}}return {direction:arr,count:hits.length,hits:hits.sort((a,b)=>a-b)};});
 deepest={index:i,world:point.toArray(),local:local.toArray(),parity};}sum+=depth;
 }
 if(count)pairs.push({side,from:mesh.name,to:b.n.name,count,maxDepth,meanDepth:sum/count,deepest});
 }
 });
 }
 return pairs;
}
for(let tick=0;tick<count;tick++){
 const t=tick*dt;
 if(tick%17===0){const raw=(rand()*2-1);inputX=rand()<.21?0:raw;inputZ=rand()<.21?0:rand()*2-1;heading=rand()<.25?null:(rand()*2-1)*Math.PI;}
 if(tick>0&&tick%191===0){
  // Explicit debug equipment change; the real game cancels combat but
  // does not replace the current gait object. Exercise that exact contract.
  id=ids[Math.floor(rand()*ids.length)];pose.equip(id);cancelAttack(combat);frame=null;equips++;
  assert.equal(geometryCount(),knownSets.get(id),'warmed model geometry identities grew or changed on equip');
 }
 if(tick>0&&tick%479===0){
  root=createState();root.x=root.z=0;resetCombatant(combat);frame=null;f.reset();g.reset(root);heading=null;inputX=inputZ=0;resets++;justReset=true;firstAfterRoll=false;
  pose.draw({rolling:false,visible:false});assert(mounts.every(m=>!m.visible&&m.scale.distanceTo(unit)===0)&&rails.every(r=>!r.visible));
 }
 let requestRoll=false;
 if(root.rollTime===null){
  if(tick%61===0&&root.stamina>=25){cancelAttack(combat);frame=null;requestRoll=true;} // explicit synthetic cancellation stress
  else if(!combat.attack&&tick%47===0){const all=moves.filter(m=>m.id===id);startAttack(combat,all[Math.floor(rand()*all.length)],root.heading);attackCount++;}
 }
 const x=root.x,z=root.z,wasRolling=root.rollTime!==null,freedom=combat.attack?(frame?.phase==='recovery'?.38:.12)*(1-armamentPhysics(id).mass*.21):1;
 step(root,{x:inputX*freedom,z:inputZ*freedom,roll:requestRoll,directionalRoll:true,rollReferenceYaw:heading??root.heading,...(heading!==null?{faceYaw:heading}:{})},dt,17);
 g.step(root,dt,root.x-x,root.z-z,root.rollTime!==null,heading!==null);
 if(requestRoll)rollCount++;
 if(wasRolling&&root.rollTime===null){firstAfterRoll=true;assert(g.data.generation>lastEpoch,'completed roll did not refresh contacts');}
 lastEpoch=g.data.generation;
 if(combat.attack)frame=advanceCombat(combat,dt);else frame=null;
 assert(Number.isFinite(root.x+root.z+root.heading+root.stamina+g.data.contactPhase+g.data.move));
 // Adversarial draw skips including roll transitions and debug resets. A
 // real app also suppresses hidden/paused rendering; simulator here keeps
 // fixed ticks explicit so the epoch gate receives the worst stale pose.
 if(!justReset&&tick%11===0){skipped++;continue;}
 const r=root.rollTime===null?null:rollPose(root.rollTime,root.rollSpec);
 const yaw=frame?.yaw??(process.env.IRON_FUZZ_SNAP_HEADING==='1'&&heading!==null?heading:root.heading);
 actor.position.set(root.x,(r?.lift??0)+forgeDodgeLift(r),root.z);actor.rotation.y=yaw;
 if(r){const delta=Math.atan2(root.rollX,root.rollZ)-yaw;body.quaternion.setFromAxisAngle(axis.set(Math.cos(delta),0,-Math.sin(delta)),r.angle);}
 else body.quaternion.identity();
 h.rig.hips.position.x=h.rig.hips.position.z=0;h.pose({phase:g.data.contactPhase,move:r?0:g.data.move,roll:r?.u??null,time:t,strideBalance:!frame});
 const stance={x:0,z:0,crouch:0,turn:0};let sy=0,turn=0,feet=null;
 if(r){
  assert(h.rig.legs.every(l=>l.thigh.position.distanceTo(l.hipSocketRest)<1e-10));applyForgeDodgeRig(h.rig,r);rollPoseFrames++;
 }else if(g.data.valid){
  const c=frame||reduced?0:applyGroundedArt(h.rig,g.data),y0=h.rig.hips.position.y,brace=sampleForgeStance(frame,stance,!reduced);
  if(brace){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;turn=stance.turn*(1-.5*g.data.move);h.rig.hips.rotation.y+=turn;h.rig.head.rotation.y-=turn*.78;}
  feet=f.sample(brace?frame:null,g.data,yaw,dt);
  if(brace&&frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,root.x,root.z,yaw,frame)){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;}
  sy=solve(feet,yaw,stance.crouch+c)??0;
  if(brace){const p=frame.phaseProgress,u=p*p*(3-2*p),e=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;sy+=(h.rig.hips.position.y-y0-sy)*e;}
  if(firstAfterRoll||justReset){
   if(!frame){assert.equal(feet,g.data,'stale attack foot through roll/reset boundary');postRollChecks++;}
   firstAfterRoll=false;justReset=false;
  }
  for(const l of h.rig.legs){
   const target=feet.feet.find(q=>q.side===l.s);assert(target&&Number.isFinite(target.x+target.y+target.z+target.yaw));
   const gap=l.ankle.getWorldPosition(temp).distanceTo(new T.Vector3(target.x,.163+target.y,target.z));
   const context={tick,id,side:l.s,hipHeight:h.rig.hips.position.y,legReach:l.knee.position.length()+l.ankle.position.length()-.006,rawReach:l.thigh.getWorldPosition(temp).distanceTo(new T.Vector3(target.x,.163+target.y,target.z)),rootFootDistance:Math.hypot(target.x-root.x,target.z-root.z),swing:target.poseU,agility:g.data.agility,phase:frame?.phase??'idle',contact:feet.contact??'gait',profile:feet.profile??null,y:target.y,active:feet.active===target,heading:yaw,move:g.data.move};
   if(gap>maxAnchor){maxAnchor=gap;worstAnchor=context;}
   if(target.y<.005&&feet.active!==target&&gap>maxPlantAnchor){maxPlantAnchor=gap;worstPlant=context;}
   if(gap>.03)anchorOver3cm++;
   const rootGap=Math.hypot(target.x-root.x,target.z-root.z);maxWorldFootGap=Math.max(maxWorldFootGap,rootGap);
   if(gap>.12||rootGap>1.35)fail('foot',tick,'excessive anchor/reach '+gap+'/'+rootGap,feet.contact);
  }
 }
 pose.draw({frame,rolling:!!r,rollArt:process.env.IRON_NO_STOW==="1"?null:r,visible:true,time:t,move:g.data.move,reduced,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:turn,carryPhase:g.data.contactPhase,carrySupport:g.data.support,carryLoad:g.data.load,carryLateral:g.data.lateral,carryForward:g.data.forward,carryPace:g.data.carryPace,carryThreat:g.data.carryThreat});links.update();actor.updateMatrixWorld(true);
 if(!r){assert(rails.every(x=>!x.visible)&&mounts.every(m=>m.scale.distanceTo(unit)<1e-10),'stow remained after return/reset');}
 h.group.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite),'nonfinite transform');});
 // Sparse actual mesh holdout; exact complete stow grids run separately.
 if(tick===Number(process.env.IRON_FUZZ_CAPTURE)||process.env.IRON_FUZZ_GEOMETRY!=="0"&&(process.env.IRON_FUZZ_DENSE==="1"||tick%13===0||r&&(tick%7===0))){
  randomChecks++;if(tick===Number(process.env.IRON_FUZZ_CAPTURE)){console.log("pairs",JSON.stringify(occupiedPairDetails()));console.log("capture",JSON.stringify({tick,id,t,inputX,inputZ,heading,yaw,move:g.data.move,pace:g.data.carryPace,threat:g.data.carryThreat,phase:g.data.contactPhase,support:g.data.support,load:g.data.load,lateral:g.data.lateral,forward:g.data.forward,root,frame,r,hips:h.rig.hips.position.toArray(),torso:h.rig.torso.quaternion.toArray(),left:h.rig.legs.find(v=>v.s===-1).elbow.quaternion.toArray()}));}inspectFloors(r,tick);
  try{checkSpatial(h.group,false,id,{pace:g.data.move,step:frame,variant:0,weight:0,reaction:0,action:'seeded '+originalSeed+' tick'+tick});}catch(e){fail('prop',tick,e.message,r?.u??frame?.phase??'idle');}
  if(r||!frame&&id!=='anvil'&&id!=='survey'){
   for(const side of [-1,1])try{checkArmBodyFull(h.rig,side,'seeded '+originalSeed+' tick'+tick);}catch(e){fail('arm',tick,e.message,r?.u??'idle');}bodyChecks++;
  }
 }
 draws++;
}
console.log(JSON.stringify({seed:originalSeed,tier,reduced,count,draws,skipped,rollCount,rollPoseFrames,attackCount,equips,resets,postRollChecks,randomChecks,bodyChecks,maxAnchor,maxPlantAnchor,worstAnchor,worstPlant,anchorOver3cm,maxWorldFootGap,minPropFloor,failures:failed},null,2));
