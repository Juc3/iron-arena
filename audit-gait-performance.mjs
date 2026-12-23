import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork,FORGE_FOOTWORK} from './dist/forge-footwork.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {sampleForgeStance} from './dist/forge-stance.js';

const moveList=Object.values(FORGE_MOVES).flat();
const copy=out=>out.feet.map(f=>({...f}));
const gap=(a,b)=>Math.max(...a.map((f,i)=>Math.hypot(f.x-b[i].x,f.y-b[i].y,f.z-b[i].z)));
const frame=(move,t,yaw=0)=>({move,t,yaw,phase:t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',
 phaseProgress:t<move.windup?t/move.windup:t<move.windup+move.active?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery});
const sampleThrough=(f,g,move,t,dt,yaw=0)=>{let state=f.sample(frame(move,0,yaw),g.data,yaw,0);for(let at=dt;at<t-1e-8;at+=dt)state=f.sample(frame(move,at,yaw),g.data,yaw,dt);return f.sample(frame(move,t,yaw),g.data,yaw,dt);};
const reader=async url=>{const raw=await readFile(url);return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);};
let maxCancelJump=0,maxChainJump=0,maxSettle=0,rollEpochs=0,chainCases=0,cancelCases=0,maxHeightLoss=0;
for(const move of moveList){
 for(const dt of [1/30,1/60,1/120]){
  for(const t of [move.windup*.65,move.windup+move.active*.45,move.windup+move.active+move.recovery*.5]){
   const root={x:.6,z:-1.2,heading:.71},g=makeGait(),f=makeForgeFootwork();g.reset(root);
   const prior=copy(sampleThrough(f,g,move,t,dt,root.heading)),stationary=copy(g.data);
   const other=prior.findIndex(x=>x.side!==FORGE_FOOTWORK[move.action].side);
   const lead=1-other;
   let next=f.sample(null,g.data,root.heading,0);
   assert.equal(gap(prior,copy(next)),0,'cancel at zero dt must preserve both exact visible contacts');
   next=f.sample(null,g.data,root.heading,dt);
   maxCancelJump=Math.max(maxCancelJump,gap(prior,copy(next)));
   maxHeightLoss=Math.max(maxHeightLoss,prior[lead].y-next.feet[lead].y);
   assert(gap(prior,copy(next))<.065,move.action+' abrupt release');
   assert.equal(gap([next.feet[other]],[stationary[other]]),0,'unmoved support foot must not slide');
   let elapsed=dt,prev=copy(next);
   while(elapsed<.3&&next!==g.data){
    next=f.sample(null,g.data,root.heading,dt);elapsed+=dt;
    assert(gap(prev,copy(next))<.11,'release intermediate jump');
    assert.equal(gap([next.feet[other]],[stationary[other]]),0);
    prev=copy(next);
   }
   assert.equal(next,g.data,'finish release on real gait');assert.equal(gap(copy(next),stationary),0);
   maxSettle=Math.max(maxSettle,elapsed);cancelCases++;
   // Between draw calls, a roll invalidates then recreates gait contacts;
   // release must not reuse the old pre-roll world-space step.
   f.reset();sampleThrough(f,g,move,t,dt,root.heading);const epoch=g.data.generation;
   g.step(root,dt,0,0,true);root.z+=3;g.step(root,dt,0,0,false);
   assert(g.data.generation>epoch);
   assert.equal(f.sample(null,g.data,root.heading,dt),g.data,'no stale post-roll anchor');
   rollEpochs++;
  }
  const root={x:0,z:0,heading:0},g=makeGait(),f=makeForgeFootwork();g.reset(root);
  const link=forgeFollowupFor(move.action),t=move.windup+move.active+move.recovery*link.finish;
  const before=copy(sampleThrough(f,g,move,t,dt));
  const linked=f.sample(frame(link.move,0),g.data,0,0);
  assert(gap(before,copy(linked))<1e-8,move.action+' linked transition teleported feet');
  const after=copy(f.sample(frame(link.move,dt),g.data,0,dt));maxChainJump=Math.max(maxChainJump,gap(before,after));assert(gap(before,after)<.065);
  chainCases++;
  // The actual hit-confirmed opener shares the new visual-recovery clock.
  // Its returning lead boot should already have fully settled at the link gate.
  f.reset();
  const attacker={attack:{spec:move,confirmedHit:true}};
  for(let at=0;at<t-1e-8;at+=dt)f.sample({...frame(move,at),actor:attacker},g.data,0,dt);
  const atGate=f.sample({...frame(move,t),actor:attacker},g.data,0,dt);
  assert(gap(copy(atGate),copy(g.data))<1e-8,'confirmed-link lead foot not neutral at legal gate');
  attacker.attack={spec:link.move,confirmedHit:false};
  const firstLink=f.sample({...frame(link.move,0),actor:attacker},g.data,0,0);
  assert.equal(firstLink.profile,link.move.action,'linked step may start immediately, not postponed by stale return');
  assert(gap(copy(firstLink),copy(g.data))<1e-8);
  assert.equal(g.data.generation,1,'visual recovery may not reset physical gait');
 }
}

// Actual mesh-space foot clearance, standard and optional Ultra. Verify every
// normal authored step has visible ankle rocker, level contact, fixed support,
// no added render geometry, no below-ground vertices in the physical boots.
// Conservative 3D OBB audit from the actual physical boot geometry. This
// certifies separation of bounding volumes (not just ankle center distance).
function bootVolumeAudit(hero){
 hero.group.updateWorldMatrix(true,true);
 const inv=new T.Matrix4(),m=new T.Matrix4(),q=new T.Vector3(),cross=new T.Vector3();
 const boots=hero.rig.legs.map(l=>{
  const box=new T.Box3().makeEmpty();inv.copy(l.ankle.matrixWorld).invert();
  l.ankle.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox.clone().applyMatrix4(m.copy(inv).multiply(mesh.matrixWorld)));}});
  // Geometry budget: exact mesh union bound must match authored solver margin.
  assert(box.min.x>=-.126&&box.max.x<=.126&&box.min.y>=-.165&&box.max.y<=.054&&box.min.z>=-.154&&box.max.z<=.240);
  const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
  return {l,corners,axes:Array.from({length:3},()=>new T.Vector3())};
 });
 return ()=>{
  hero.group.updateWorldMatrix(true,true);
  for(const {l,axes} of boots)for(let i=0;i<3;i++)axes[i].setFromMatrixColumn(l.ankle.matrixWorld,i).normalize();
  const axisSet=[...boots[0].axes,...boots[1].axes];
  for(const a of boots[0].axes)for(const b of boots[1].axes){cross.crossVectors(a,b);if(cross.lengthSq()>1e-8)axisSet.push(cross.clone().normalize());}
  let best=-Infinity;
  for(const axis of axisSet){
   const [[loA,hiA],[loB,hiB]]=boots.map(({l,corners})=>{
    let lo=Infinity,hi=-Infinity;
    for(const c of corners){const v=q.copy(c).applyMatrix4(l.ankle.matrixWorld).dot(axis);lo=Math.min(lo,v);hi=Math.max(hi,v);}
    return [lo,hi];
   });
   best=Math.max(best,loA-hiB,loB-hiA);
  }
  return best;
 };
}

let poses=0,vertices=0,minFloor=Infinity,maxPitch=0,maxAnchor=0,attackGap=Infinity,attackOverlap=0;
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',reader,tier),hero=makeFoundryHero(T,asset),
  solve=buildFootIK(T,hero.rig),tip=new T.Vector3(),stance={x:0,z:0,crouch:0},p=new T.Vector3();
 const separation=bootVolumeAudit(hero);
 const boots=hero.rig.legs.map(l=>{const meshes=[];l.ankle.traverse(o=>{if(o.isMesh)meshes.push(o);});return {l,meshes};});
 for(const move of moveList){
  const root={x:0,z:0,heading:-.61},g=makeGait(),f=makeForgeFootwork();g.reset(root);
  let rocker=0;
  for(let i=0;i<=Math.ceil(move.duration*60);i++){
   const t=Math.min(i/60,move.duration),motion=frame(move,t,root.heading),out=f.sample(motion,g.data,root.heading,1/60);
   hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=root.heading;hero.pose({});
   sampleForgeStance(motion,stance);hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   solve(out,root.heading,stance.crouch);hero.group.updateWorldMatrix(true,true);
   for(const {l,meshes} of boots){
    const foot=out.feet.find(x=>x.side===l.s);
    l.ankle.getWorldPosition(tip);
    maxAnchor=Math.max(maxAnchor,tip.distanceTo(p.set(foot.x,.163+foot.y,foot.z)));
    const pitch=foot.pitch??0;rocker=Math.max(rocker,Math.abs(pitch));
    if(!foot.y)assert.equal(Math.abs(pitch),0);
    for(const m of meshes){
     const pos=m.geometry.getAttribute('position'),mat=m.matrixWorld.elements;
     for(let j=0;j<pos.count;j++)minFloor=Math.min(minFloor,mat[1]*pos.getX(j)+mat[5]*pos.getY(j)+mat[9]*pos.getZ(j)+mat[13]);
     vertices+=pos.count;
    }
   }
   const sep=separation();attackGap=Math.min(attackGap,sep);if(sep<0)attackOverlap++;
   poses++;
  }
  assert(rocker>.05,move.action+' boot lift should articulate');maxPitch=Math.max(maxPitch,rocker);
 }
}
assert(maxAnchor<.019,'reachable anchor: '+maxAnchor);
assert(minFloor>=-.004,'actual boot vertex crossed floor: '+minFloor);
assert.equal(attackOverlap,0,'attack boot bounding volumes overlap');
console.log(JSON.stringify({cancelCases,chainCases,rollEpochs,maxCancelJump,maxHeightLoss,maxChainJump,maxSettle,poses,vertices,minFloor,maxAnchor,maxPitch,attackGap,attackOverlap},null,2));
console.log('PASS: cut-aware footsteps and continuous release at three frame cadences, 15 move rhythms, combo transitions, and glTF boot-rocker clearance in Standard/Ultra.');

// Direction changes exercise the real motion integrator, not hand-edited
// coordinates. A fixed-support point must remain exactly planted in world
// space, while the renderer gets a reachable boot target.
{
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',reader,'standard'),hero=makeFoundryHero(T,asset),
  solve=buildFootIK(T,hero.rig),tip=new T.Vector3(),target=new T.Vector3();
 const {createState,step}=await import('./dist/motion.js');
 const {applyGroundedArt}=await import('./dist/foot-gait.js');
 const {createCombatant,startAttack,advanceCombat,cancelAttack}=await import('./dist/combat-core.js');
 const {armamentPhysics}=await import('./dist/forge-physics.js');
 const dt=1/60;
 const paths={
  'reversals':t=>({x:0,z:Math.sign(Math.cos(t*7))}),
  'circle':t=>({x:Math.cos(t*3),z:Math.sin(t*3)}),
  'turning lock-strafe':t=>({x:Math.sign(Math.cos(t*4)),z:0,faceYaw:Math.sin(t*2)*Math.PI*.65}),
  'rapid lock turn':t=>({x:0,z:0,faceYaw:Math.PI*(Math.floor(t*4)%2)}),
  'tap start stop':t=>({x:(Math.floor(t*60)%28<14?1:0),z:0}),
  'walk':t=>({x:0,z:1})
 };
 const summary=[],separation=bootVolumeAudit(hero);
 for(const [name,input] of Object.entries(paths)){
  const s=createState(),g=makeGait(),plants=new Map();s.x=s.z=0;g.reset(s);
  let error=0,bad=0,frames=0,minBootGap=Infinity,overlap=0,maxAnkleStep=0;const previousTips=new Map();
  for(let i=0;i<720;i++){
   const x=s.x,z=s.z;
   step(s,input(i*dt),dt,17);g.step(s,dt,s.x-x,s.z-z);
   hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.data.contactPhase,move:g.data.move});
   const crouch=applyGroundedArt(hero.rig,g.data);solve(g.data,s.heading,crouch);
   const bootGap=separation();minBootGap=Math.min(minBootGap,bootGap);if(bootGap<0)overlap++;
   for(const l of hero.rig.legs){
    const f=g.data.feet.find(x=>x.side===l.s),previous=plants.get(l.s);
    if(f!==g.data.active&&previous?.plant===f.plant)assert.equal(Math.hypot(f.x-previous.x,f.z-previous.z),0,'same planted contact moved');
    if(f!==g.data.active)plants.set(l.s,{x:f.x,z:f.z,plant:f.plant});
    else plants.delete(l.s);
    l.ankle.getWorldPosition(tip);
    const priorTip=previousTips.get(l.s);if(priorTip)maxAnkleStep=Math.max(maxAnkleStep,tip.distanceTo(priorTip));previousTips.set(l.s,tip.clone());
    const e=tip.distanceTo(target.set(f.x,.163+f.y,f.z));
    error=Math.max(error,e);if(e>.03)bad++;
    frames++;
   }
  }
  assert.equal(bad,0,name+' excessive IK target gap');
  assert(error<.03,name+' continuous motion foot error');
  assert.equal(overlap,0,name+' conservative boot volumes overlap');
  assert(maxAnkleStep<.30,name+' angular swing discontinuity');
  summary.push({name,maxAnchorError:error,bad,frames,landings:g.data.landings,minBootGap,overlap,maxAnkleStep});
 }
 console.log('Direction stress: '+JSON.stringify(summary));

 // Live handoff: fixed-step rules at the actual tempo, rendering every 1/30s.
 // Exercise strafe restart while loaded, cancellation at peak lift, and moving
 // unconfirmed recovery. No scene meshes/collision roots are edited by gait.
 let maxLive=0,maxTurnover=0,liveSamples=0,handoffs=0,liveDetails=null,turnDetails=null,lastContact=null,liveBootGap=Infinity,liveOverlap=0,overlapExamples=[],maxTurnoverByLock=[0,0,0],maxRun=0,groundSlide=0,slideDetails=null,doubleLift=0;
 const first={x:0,z:0,heading:0};
 for(const move of moveList)for(const tempo of [1,1.15,1.25])for(const cancel of [false,true])for(const lockTurn of [0,1,2]){
  const s=createState(),g=makeGait(),service=makeForgeFootwork(),fighter=createCombatant('p');
  s.x=first.x;s.z=first.z;s.heading=first.heading;g.reset(s);
  startAttack(fighter,move,s.heading);
  let accum=0,simTime=0,current=null,prev=null,run=0;
  const stance={x:0,z:0,crouch:0},renderDt=1/30;
  for(let i=0;i<60;i++){
   accum+=renderDt*tempo;
   while(accum>=dt-1e-9){
    accum-=dt;simTime+=dt;
    const attack=fighter.attack;
    if(cancel&&attack&&simTime>=move.windup*.66){cancelAttack(fighter);current=null;}
    const freedom=fighter.attack?(current?.phase==='recovery'?.38:.12)*(1-armamentPhysics(move.id).mass*.21):1;
    const moveInput=simTime>=move.windup*.45?{x:.8*freedom,z:.6*freedom}: {x:0,z:0};
    const bearing=lockTurn===1?Math.sin(simTime*2)*.9:lockTurn===2&&simTime>=move.windup*.75?Math.PI:0;
    const x=s.x,z=s.z;step(s,{...moveInput,faceYaw:bearing},dt,17);g.step(s,dt,s.x-x,s.z-z);
    current=advanceCombat(fighter,dt);
   }
   const heading=current?.yaw??s.heading;
   hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.data.contactPhase,move:g.data.move,strideBalance:!current});
   const crouch=current?0:applyGroundedArt(hero.rig,g.data);
   const braced=sampleForgeStance(current,stance);
   if(braced){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
   const feet=service.sample(braced?current:null,g.data,heading,renderDt);
   solve(feet,heading,stance.crouch+crouch);
   const sep=separation();liveBootGap=Math.min(liveBootGap,sep);if(sep<0){liveOverlap++;if(overlapExamples.length<6)overlapExamples.push({action:move.action,tempo,cancel,lockTurn,i,simTime,sep,contact:feet.contact,profile:feet.profile,current:current?.phase,feet:copy(feet),root:[s.x,s.z,s.heading],gait:copy(g.data)});}
   if(feet.contact==='gait turnover'){
    handoffs++;run++;maxRun=Math.max(maxRun,run);if(feet.feet.every(f=>f.y>.005))doubleLift++;
    if(prev){const d=gap(prev,copy(feet));maxTurnoverByLock[lockTurn]=Math.max(maxTurnoverByLock[lockTurn],d);for(let k=0;k<2;k++){const old=prev[k],f=feet.feet[k];if(old.y<.005&&f.y<.005){const slide=Math.hypot(old.x-f.x,old.z-f.z);if(slide>groundSlide){groundSlide=slide;slideDetails={action:move.action,tempo,cancel,lockTurn,i,k,simTime,prev,feet:copy(feet),gait:copy(g.data)};}}}}
    if(prev&&gap(prev,copy(feet))>maxTurnover){maxTurnover=gap(prev,copy(feet));turnDetails={move:move.action,tempo,cancel,lockTurn,i,simTime,side:feet.active?.side,previous:lastContact,prev,feet:copy(feet),gait:copy(g.data)};}
   }else run=0;
   for(const l of hero.rig.legs){
    const f=feet.feet.find(x=>x.side===l.s);l.ankle.getWorldPosition(tip);
    const e=tip.distanceTo(target.set(f.x,.163+f.y,f.z));
    if(e>maxLive){maxLive=e;liveDetails={action:move.action,tempo,cancel,lockTurn,i,simTime,phase:current?.phase,contact:feet.contact,side:l.s,root:[s.x,s.z],target:[f.x,f.y,f.z],gaitActive:g.data.active?.side,gaitU:g.data.active?.swing,pelvis:hero.rig.hips.position.toArray(),stance:{...stance}};}liveSamples++;
   }
   prev=copy(feet);lastContact=feet.contact??null;
  }
 }
 console.log('Live 30Hz/three tempo movement handoffs: '+JSON.stringify({maxLive,maxTurnover,liveSamples,handoffs,liveBootGap,liveOverlap,maxTurnoverByLock,maxRun,groundSlide,doubleLift}));
 assert(handoffs>0,'test exercised genuine footwork handoff');
 assert.equal(liveOverlap,0,'moving handoff boot bounding volumes overlap: '+JSON.stringify(overlapExamples));
 assert(groundSlide<.025,'near-ground correction slides: '+JSON.stringify({groundSlide,slideDetails}));
 assert(maxRun<=30,'hard-turn turnover never reconciled');
 assert(maxLive<.03,'unreachable foot during realized movement: '+JSON.stringify({maxLive,liveDetails}));
 // At 30Hz the same airborne swing covers roughly twice the 60Hz interval.
 assert(maxTurnoverByLock[0]<.24&&maxTurnover<.30,'visible handoff jump: '+JSON.stringify({maxTurnover,turnDetails}));
}
