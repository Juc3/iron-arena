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
for(const id of ids){
 const move=WEAPONS[id];assert.ok(move,id);
 pose.equip(id);
 const right=hero.rig.legs.find(a=>a.s===1),left=hero.rig.legs.find(a=>a.s===-1);
 const rightGrip=right.elbow.getObjectByName('combat-grip-R'),leftGrip=left.elbow.getObjectByName('combat-grip-L');
 assert.ok(rightGrip&&leftGrip,'real elbow carries articulated grip');
 for(const pace of [0,.48,.91])for(const heading of [0,.91,2.60])for(const step of stages){
  const frame=step?{move,...step}:null;
  hero.group.rotation.y=heading;hero.group.position.set(-.3,.12,.5);
  hero.pose({time:.25,phase:1.8,move:pace,strideBalance:!frame});pose.draw({frame,time:.25,move:pace});
  scene.updateMatrixWorld(true);
  const [main,secondary]=hero.group.children.slice(-2);
  const leadRig=id==='aegis'?left:right,leadGrip=id==='aegis'?leftGrip:rightGrip;
  const support=id==='anvil'||id==='survey'||id==='weavers';
  assert.ok(leadGrip.visible,id+' should display its lead gauntlet');
  assert.equal((id==='aegis'?rightGrip:leftGrip).visible,support,id+' should show only its actual supporting gauntlet');
  const checkHand=(rig,wrist,owner,type,offset=0,alongX=false)=>{
   owner.getWorldQuaternion(mountQ);wrist.getWorldQuaternion(wristQ);
   wrist.getWorldPosition(m);
   owner.localToWorld(tmp.set(0,offset,0));
   const err=m.distanceTo(tmp);gripErrors[type]=Math.max(gripErrors[type],err);
   assert.ok(err<.003,id+' '+type+' hand lost handle: '+err);
   const armedCuffs=rig.elbow.children.filter(n=>n.name.endsWith('(armed cuff)'));
   assert.ok(armedCuffs.length>=2 && armedCuffs.every(n=>n.visible),id+' active glove should replace original arm fist volumes');
   for(const cuff of armedCuffs){
    const source=rig.elbow.getObjectByName(cuff.name.replace(' (armed cuff)',''));
    assert.equal(source.visible,false,id+' must not draw baked resting fist over active glove');
    const cuffPosition=cuff.geometry.getAttribute('position');
    for(let j=0;j<cuffPosition.count;j++)assert.ok(cuffPosition.getY(j)>=-.28201,'armed cuff is truly capped instead of leaving distal tips');
    assert.ok(cuff.geometry.index.count < (source.geometry.index?.count ?? source.geometry.getAttribute('position').count), 'armed cuff filters baked distal geometry');
   }
   toolAxis.set(alongX?1:0,alongX?0:1,0).applyQuaternion(mountQ);
   handAxis.set(0,1,0).applyQuaternion(wristQ);
   assert.ok(toolAxis.dot(handAxis)>.999,id+' '+type+' gauntlet sleeve axis diverged');
   rig.elbow.localToWorld(tmp.copy(grip));
   const gap=tmp.distanceTo(m);
   palmGaps.min=Math.min(palmGaps.min,gap);palmGaps.max=Math.max(palmGaps.max,gap);
   assert.ok(gap>.075&&gap<.149,id+' '+type+' cuff must end outside handle: '+gap);
   rig.shoulder.getWorldPosition(shoulder);rig.elbow.getWorldPosition(elbow);
   shoulder.sub(elbow).normalize();tmp.sub(elbow).normalize();
   const angle=Math.acos(T.MathUtils.clamp(shoulder.dot(tmp),-1,1))*180/Math.PI;
   reach.min=Math.min(reach.min,angle);reach.max=Math.max(reach.max,angle);
   assert.ok(angle>32&&angle<174,id+' '+type+' elbow exceeded authored joint bounds: '+angle);
   checkedGrips++;
  };
  checkHand(leadRig,leadGrip,main,'primary',0,id==='aegis');
  if(id==='anvil'||id==='survey'){
   checkHand(left,leftGrip,main,'support',id==='anvil'?-.23:.31);
  }
  if(id==='weavers')checkHand(left,leftGrip,secondary,'paired');
 }
 hero.group.rotation.y=0;hero.group.position.set(0,0,0);
 for(const aspect of [320/568,390/844,932/430]){
  camera.aspect=aspect;camera.fov=viewFov('first',aspect);camera.updateProjectionMatrix();
  for(const step of stages){
   const frame=step?{move,...step}:null;
   pose.draw({frame,first:true,time:1,move:.7});scene.updateMatrixWorld(true);
   const b=inspect(pose.viewmodel);
   assert.ok(b.maxDepth<-.1,`${id} ${aspect.toFixed(2)} ${step?.phase}: viewmodel near plane`);
   assert.ok(b.matches>10,`${id} ${aspect.toFixed(2)} ${step?.phase}: viewmodel left viewport`);
   assert.ok(b.art>10,`${id} ${aspect.toFixed(2)} ${step?.phase}: prop left viewport`);
   if(!step)assert.ok(b.center===0,`${id} ${aspect.toFixed(2)} rest: ${b.center} vertices enter center sightline`);
  }
 }
 assert.deepEqual(combatPosePhase({move,phase:'windup',phaseProgress:1}),[0,1,1]);
 assert.deepEqual(combatPosePhase({move,phase:'active',phaseProgress:0}),[1,2,0]);
 assert.deepEqual(combatPosePhase({move,phase:'active',phaseProgress:1}),[2,3,1]);
 assert.deepEqual(combatPosePhase({move,phase:'recovery',phaseProgress:0}),[3,0,0]);
 pose.draw({first:true,rolling:true});assert.equal(pose.viewmodel.visible,false);
 for(const [mesh,geometry] of originalArmGeometry){
  assert.equal(mesh.geometry,geometry,'armed copy must not alter underlying detail-switch source');
  assert.equal(mesh.visible,true,'roll restores original closed arm/cuff');
 }
 pose.draw({first:true,visible:false});assert.equal(pose.viewmodel.visible,false);
}
// Compare palm attitude relative to its prop, not absolute attack speed.
let largestTwistStep=0;
const prevAngles=new Map();
for(const id of ids)for(const pace of [0,.45,.9])for(const stride of [0,1,2.1,3.8]){
 pose.equip(id);prevAngles.clear();
 const fighter=createCombatant('pose-check');startAttack(fighter,WEAPONS[id],0);
 const ticks=Math.ceil(WEAPONS[id].duration*60)+6;
 for(let tick=0;tick<ticks;tick++){
  const frame=advanceCombat(fighter,1/60);
  hero.pose({move:pace,phase:stride+tick*.17,strideBalance:!frame});pose.draw({frame,move:pace,time:tick/60});
  scene.updateMatrixWorld(true);
  const pair=hero.group.children.slice(-2);
  for(const a of hero.rig.legs){
   const wrist=a.elbow.getObjectByName(a.s>0?'combat-grip-R':'combat-grip-L');
   if(!wrist.visible)continue;
   const g=id==='weavers'&&a.s<0?pair[1]:pair[0];
   g.getWorldQuaternion(mountQ);wrist.getWorldQuaternion(wristQ);
   const relative=mountQ.invert().multiply(wristQ);
   const prior=prevAngles.get(a.s);
   if(prior)largestTwistStep=Math.max(largestTwistStep,prior.angleTo(relative)*180/Math.PI);
   prevAngles.set(a.s,relative.clone());
  }
 }
}
assert.ok(largestTwistStep<25,'palm relative to grip should not snap during playback: '+largestTwistStep);
pose.equip('weavers');
hero.pose();
let before=observedDetail.length;
pose.draw({frame:{move:WEAPONS.weavers,phase:'windup',phaseProgress:.5},reduced:true});
assert.equal(observedDetail.length-before,2,'both hand props receive detail control');
assert.notEqual(observedDetail.at(-1).object,observedDetail.at(-2).object,'mirrored prop is distinct');
assert.deepEqual(observedDetail.slice(-2).map(({phase,progress,reduced})=>[phase,progress,reduced]),[['windup',.5,true],['windup',.5,true]]);
before=observedDetail.length;
pose.draw({frame:{move:WEAPONS.weavers,phase:'active',phaseProgress:.5},staged:true});
assert.equal(observedDetail.length-before,2);
assert.deepEqual(observedDetail.slice(-2).map(({phase,progress})=>[phase,progress]),[['idle',0],['idle',0]],'model showcase uses neutral prop detail');
console.log('Combat pose: 5 real GLB/prop variants, 240 sampled camera poses, '+checkedGrips+' world hand samples, contact maxima '+JSON.stringify(gripErrors)+'; elbow '+reach.min.toFixed(1)+'–'+reach.max.toFixed(1)+'°; cuff clearance '+palmGaps.min.toFixed(3)+'–'+palmGaps.max.toFixed(3)+'m; max palm twist change '+largestTwistStep.toFixed(1)+'°; phase boundaries pass.');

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
for(const id of ids){
 pose.equip(id);
 const denseAnvil=id==='anvil'?[0,.8].flatMap(pace=>[0,1,2].flatMap(variant=>loads.flatMap(([weight,reaction])=>
  phaseSteps.map(phaseProgress=>({pace,step:{phase:'active',phaseProgress},variant,weight,reaction}))))):[];
 const broad=stress&&id!=='anvil'?[0,.8].flatMap(pace=>[0,1,2].flatMap(variant=>
  ['windup','active','recovery'].flatMap((phase,i)=>[.12,.29,.48,.65,.81,.94].map((phaseProgress,j)=>({
   pace,step:{phase,phaseProgress},variant,weight:j%2?-1:1,reaction:i%2?-1:1
  }))))):[];
 for(const {pace,step,variant,weight,reaction} of [...baseline,...denseAnvil,...broad]){
  const frame=step?{move:WEAPONS[id],...step}:null;
  const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
  hero.pose({move:pace,phase:2.4,time:.61,strideBalance:false});
  hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
  pose.draw({frame,move:pace,time:.61,variant,weight,reaction,leanX,leanZ});
  checkSpatial(hero.group,false,id,{pace,step,variant,weight,reaction});
  spatialSamples++;
 }
}
let archivedSamples=0;
for(const id of ids){
 pose.equip(id);
 const phases=id==='weavers'?[null,...['windup','active','recovery'].flatMap(phase=>
  (phase==='active'?[.15,.25,.35,.45,.55,.65,.75,.85,.95]:[0,.5,1]).map(phaseProgress=>({phase,phaseProgress})))]:[null,...['windup','active','recovery'].map(phase=>({phase,phaseProgress:.5}))];
 for(const aspect of [390/844,932/430]){
  camera.aspect=aspect;camera.fov=viewFov('first',aspect);camera.updateProjectionMatrix();
  for(const variant of [0,1,2])for(const step of phases){
   const reaction=variant===2?-.8:.8,weight=variant===1?.8:-.8,pace=.6;
   const frame=step?{move:WEAPONS[id],...step}:null;
   pose.draw({frame,first:true,time:.61,move:pace,variant,reaction,weight});
   checkSpatial(pose.viewmodel,true,id,{pace,step,variant,weight,reaction});archivedSamples++;
   const projected=inspect(pose.viewmodel);
   assert(projected.maxDepth<-.10 && projected.art>10,`${id} variant ${variant} archived prop clipping viewport or camera near plane`);
   if(!step)assert.equal(projected.center,0,id+' archived idle sightline');
  }
 }
}
console.log('Actual mesh containment: '+spatialSamples+' world and '+archivedSamples+' archived first-person idle/strike poses; no sampled penetration beyond authored grip contacts.');

// Same selectors/specs as actual attack pad, not a relabeled baseline slot.
const actionLinkages=makeHeroLinkages(T,hero),actionGait=makeGait(),footwork=makeForgeFootwork(),actionFeet=buildFootIK(T,hero.rig),stance={x:0,crouch:0,z:0};
actionGait.reset({x:0,z:0,heading:0});
let actionWorld=0,actionGrounded=0,actionEye=0;
const samplesByPhase=stress?[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95]:[.15,.45,.75,.95];
for(const [id,moves] of Object.entries(FORGE_MOVES)){
 pose.equip(id);
 for(const move of moves)for(const phase of ['windup','active','recovery'])for(const phaseProgress of samplesByPhase){
  const step={phase,phaseProgress},frame={move,...step};
  for(const fullGrounding of [false,true])for(const load of stress?[0,1]:[1]){
   const weight=load*Math.cos(phaseProgress*6.6),reaction=load*(phase==='active'?-.8:phase==='recovery'?-.4:0);
   const ease=phaseProgress*phaseProgress*(3-2*phaseProgress);
   const groundBlend=phase==='windup'?ease:phase==='recovery'?1-ease:1;
   const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   for(const pace of [0,.8]){
    hero.pose({move:pace,phase:2.4,time:.61,strideBalance:false});
    sampleForgeStance(frame,stance);
    const stanceX=stance.x,stanceZ=stance.z;
    hero.rig.hips.position.x=stanceX;hero.rig.hips.position.z=stanceZ;
    const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;actionGait.data.move=pace;
    const grounded=pace===0?footwork.sample(frame,actionGait.data,0):actionGait.data;
    const authored=hero.rig.hips.position.y,crouchApplied=actionFeet(fullGrounding?grounded:actionGait.data,0,stance.crouch)??0;
    const stanceY=crouchApplied+(fullGrounding?(hero.rig.hips.position.y-authored-crouchApplied)*groundBlend:0);
    hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
    pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX,stanceY,stanceZ,stanceTurn});
    actionLinkages.update();
    checkSpatial(hero.group,false,id,{pace,step,variant:0,weight,reaction,action:move.action+(fullGrounding?' grounded':' crouch-only')});
    if(fullGrounding)actionGrounded++;else actionWorld++;
   }
  }
  if(stress||phaseProgress===.75){
   for(const aspect of [390/844,932/430]){
    camera.aspect=aspect;camera.fov=viewFov('first',aspect);camera.updateProjectionMatrix();
    pose.draw({frame,first:true,time:.61,move:.6});
    checkSpatial(pose.viewmodel,true,id,{pace:.6,step,variant:0,weight:0,reaction:0,action:move.action});actionEye++;
    const projected=inspect(pose.viewmodel);
    assert(projected.maxDepth<-.10&&projected.art>10,move.name+' near-plane or viewmodel issue');
   }
  }
 }
}
console.log('Distinct moves: '+actionWorld+' crouch-only world, '+actionGrounded+' fully grounded world and '+actionEye+' archived first-person real mesh samples using all 15 action specs, including deployed linkage instances.');
