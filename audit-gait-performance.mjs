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
let poses=0,vertices=0,minFloor=Infinity,maxPitch=0,maxAnchor=0;
for(const tier of ['standard','ultra']){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',reader,tier),hero=makeFoundryHero(T,asset),
  solve=buildFootIK(T,hero.rig),tip=new T.Vector3(),stance={x:0,z:0,crouch:0},p=new T.Vector3();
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
   poses++;
  }
  assert(rocker>.05,move.action+' boot lift should articulate');maxPitch=Math.max(maxPitch,rocker);
 }
}
assert(maxAnchor<.019,'reachable anchor: '+maxAnchor);
assert(minFloor>=-.004,'actual boot vertex crossed floor: '+minFloor);
console.log(JSON.stringify({cancelCases,chainCases,rollEpochs,maxCancelJump,maxHeightLoss,maxChainJump,maxSettle,poses,vertices,minFloor,maxAnchor,maxPitch},null,2));
console.log('PASS: cut-aware footsteps and continuous release at three frame cadences, 15 move rhythms, combo transitions, and glTF boot-rocker clearance in Standard/Ultra.');

