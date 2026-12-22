import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor,forgeLinkWait} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {createCombatant,startAttack,advanceCombat,resolveHit} from './dist/combat-core.js';
import {FORGE_ACTION_POSES,FORGE_TRANSITION_ART,sampleForgeAction,forgeContactTwist,visualRecoveryEnd,visualRecoveryProgress} from './dist/forge-actions.js';
import {applyWeaponReady,readyWeight} from './dist/weapon-ready.js';
const dt=1/60,moves=Object.values(FORGE_MOVES).flat();
const variants=[...moves,...moves.map(m=>forgeFollowupFor(m.action).move),...Object.keys(FORGE_MOVES).map(k=>forgeChargedMoveFor(k))];
const roster=await loadRoster(()=>{},async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,390/844,.1,122);
scene.add(hero.group,camera);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);camera.add(pose.viewmodel);
const mounts=hero.group.children.slice(-2);
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion();
const sample=(frame,first=false,off=false)=>{
 const out=Array(first?6:7);
 assert.ok(sampleForgeAction(frame,out,first,off));
 return out;
};
const distance=(a,b)=>Math.hypot(...a.slice(0,3).map((v,i)=>v-b[i]));
const angular=(a,b)=>Math.hypot(...a.slice(3).map((v,i)=>v-b[i+3]));
const active=createHash('sha256'),protectedActive=createHash('sha256');
let protectedSamples=0;
let activeSamples=0,frames=0,grips=0,maxGrip=0;
for(const move of variants)for(const off of move.id==='weavers'?[false,true]:[false])for(const first of [false,true]){
 for(let i=0;i<=120;i++){
  const f={move,phase:'active',phaseProgress:i/120};
  const q=sample(f,first,off),row=JSON.stringify([q,forgeContactTwist(f,off)]);active.update(row);
  const reviewedLead=!first&&f.phaseProgress<(move.hitWindows?.[0]?.[0]??move.contactFrom)&&((!off&&move.action==='rivet-cleave')||move.action==='weavers-shear');
  if(!reviewedLead){protectedActive.update(row);protectedSamples++;}
  const v=q.slice();applyWeaponReady(v,move.id,f,.7,.64,false,off,2.2,.4,.4);assert.deepEqual(v,q);
  activeSamples++;
 }
}
const activeDigest=active.digest('hex'),protectedDigest=protectedActive.digest('hex');
const endpoint=(frame,time,first=false)=>{
 hero.pose({time,move:0,grounded:true});
 pose.draw({frame,time,move:0,first});
 scene.updateMatrixWorld(true);
 const id=frame.move.id,off=id==='weavers';
 const primary=mounts[0],pairs=first?[]:id==='weavers'?[[1,primary,0],[-1,mounts[1],0]]:
  ARMAMENT_ART[id].support?[[1,primary,0],[-1,primary,ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,primary,0]];
 for(const [side,mount,station] of pairs){
  const rig=hero.rig.legs.find(a=>a.s===side),hand=rig.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
  const d=hand.getWorldPosition(vec()).distanceTo(mount.localToWorld(vec().set(0,station,0)));
  assert(hand.visible&&d<.003);maxGrip=Math.max(maxGrip,d);grips++;
 }
 const firstParts=pose.viewmodel.children.filter(p=>p.visible),parts=first?firstParts:off?mounts:[primary];
 frames++;
 return parts.map(m=>[m.getWorldPosition(vec()),m.getWorldQuaternion(quat())]);
};
// Geometric bend of each non-contact path from its original straight chord.
function chordBend(point,a,b){
 const d=b.slice(0,3).map((v,i)=>v-a[i]);
 const w=point.slice(0,3).map((v,i)=>v-a[i]);
 const u=Math.max(0,Math.min(1,w.reduce((s,v,i)=>s+v*d[i],0)/d.reduce((s,v)=>s+v*v,0)));
 return Math.hypot(...w.map((v,i)=>v-u*d[i]));
}
const arcMin={load:Infinity,recover:Infinity},arcMax={load:0,recover:0};
let curved=0,variantDifferences=0;
for(const move of moves){
 const art=FORGE_TRANSITION_ART[move.action],p=FORGE_ACTION_POSES[move.action];
 const frame=(phase,phaseProgress)=>({move,phase,phaseProgress});
 const neutral=sample(frame('windup',0)),load=sample(frame('windup',1)),follow=sample(frame('recovery',0)),settle=sample(frame('recovery',art.settleAt));
 const reviewedOffset=move.action==='rivet-cleave'?[-0.04561906618468231,-0.15,0.15,0.31562930717347193,-0.1817434955753386,-0.04075987804120457]:move.action==='weavers-shear'?[-0.11644745422018168,-0.1369107719101635,0.15,-0.08526448920026306,-0.034478610697988174,0.341080912867398]:null;
 const reviewedLoad=reviewedOffset?p.load.map((v,i)=>v+(reviewedOffset[i]??0)):p.load;
 for(const [got,want] of [[load,reviewedLoad],[follow,p.follow],[settle,p.settle]])assert(Math.hypot(...got.map((v,i)=>v-want[i]))<1e-12);
 let loadBend=0,recBend=0;
 for(let i=1;i<100;i++){
  const t=i/100;
  loadBend=Math.max(loadBend,chordBend(sample(frame('windup',t)),neutral,load));
  recBend=Math.max(recBend,chordBend(sample(frame('recovery',art.settleAt*t)),follow,settle));
 }
 assert(loadBend>=.01&&recBend>=.008,move.action+' needs a real non-contact 3D curve, not a re-timed chord');
 arcMin.load=Math.min(arcMin.load,loadBend);arcMin.recover=Math.min(arcMin.recover,recBend);
 arcMax.load=Math.max(arcMax.load,loadBend);arcMax.recover=Math.max(arcMax.recover,recBend);curved++;
 // For the matching action, a link and charge have distinguishable
 // anticipation despite the same contact key and active track.
 const link=variants.find(m=>m.combo&&!m.charged&&m.action===move.action);
 const charge=variants.find(m=>m.charged&&m.action===move.action);
 const idle=sample(frame('windup',.5));
 for(const variant of [link,charge].filter(Boolean)){
  const changed=sample({move:variant,phase:'windup',phaseProgress:.5});
  assert(distance(idle,changed)>.002||angular(idle,changed)>.005);
  variantDifferences++;
 }
}
const max={rawLinear:0,rawAngular:0,readyLinear:0,readyAngular:0,mountLinear:0,mountAngular:0,eyeLinear:0,eyeAngular:0,twist:0};
let count=0;
for(const move of moves){
 pose.equip(move.id);
 const actor=createCombatant('hero'),foe=createCombatant('target',500),route=forgeFollowupFor(move.action);
 startAttack(actor,move,0);let old;
 while(forgeLinkWait(actor,move.id,route.slot)>0){
  old=advanceCombat(actor,dt);
  assert(old,'link expired before it could be sampled');
  if(old.canHit)resolveHit(old,{x:0,z:0},foe,{x:0,z:1});
 }
 assert(old.phase==='recovery'&&old.phaseProgress+1e-9>=route.finish);
 assert.equal(visualRecoveryEnd(old),route.finish);
 assert.equal(visualRecoveryProgress(old),1);
 assert.equal(readyWeight(old),1);
 // A miss, a snapshot without the actor, a stale spec, and every
 // linked/charged finisher must never receive early guard credit.
 const hidden={...old,actor:undefined,phaseProgress:route.finish};
 const miss={...old,actor:{attack:{spec:move,confirmedHit:false}},phaseProgress:route.finish};
 const stale={...old,actor:{attack:{spec:route.move,confirmedHit:true}},phaseProgress:route.finish};
 for(const f of [hidden,miss,stale]){
  assert.equal(visualRecoveryEnd(f),1);
  assert.equal(visualRecoveryProgress(f),route.finish);
  assert(readyWeight(f)<1);
 }
 const beforeGate={...old,phaseProgress:route.finish-.02};
 assert(visualRecoveryProgress(beforeGate)<1&&readyWeight(beforeGate)<1);
 // Snapshot before the real attack replacement; frame.actor is mutable
 // and the old confirmed hit is no longer true once replacement starts.
 const raw=[],ready=[],twists=[];
 const hands=move.id==='weavers'?[false,true]:[false];
 for(const off of hands){
  const q=sample(old,false,off),r=q.slice();
  applyWeaponReady(r,move.id,old,0,0,false,off);
  raw.push(q);ready.push(r);twists.push(forgeContactTwist(old,off));
 }
 const world=endpoint(old,0),eye=endpoint(old,0,true);
 assert(startAttack(actor,route.move,0,{replace:actor.attack}));
 const next=advanceCombat(actor,0),worldNext=endpoint(next,0),eyeNext=endpoint(next,0,true);
 assert.equal(next.phase,'windup');
 for(const candidate of [route.move,forgeChargedMoveFor(move.id)]){
  const f={move:candidate,phase:'recovery',phaseProgress:.9,actor:{attack:{spec:candidate,confirmedHit:true}}};
  assert.equal(visualRecoveryEnd(f),1);
  assert.equal(visualRecoveryProgress(f),.9);
 }
 for(let i=0;i<hands.length;i++){
  const q=sample(next,false,hands[i]),r=q.slice();
  applyWeaponReady(r,next.move.id,next,0,0,false,hands[i]);
  max.rawLinear=Math.max(max.rawLinear,distance(q,raw[i]));max.rawAngular=Math.max(max.rawAngular,angular(q,raw[i]));
  max.readyLinear=Math.max(max.readyLinear,distance(r,ready[i]));max.readyAngular=Math.max(max.readyAngular,angular(r,ready[i]));
  max.twist=Math.max(max.twist,Math.abs(forgeContactTwist(next,hands[i])-twists[i]));
 }
 for(const [a,b,l,g] of [[world,worldNext,'mountLinear','mountAngular'],[eye,eyeNext,'eyeLinear','eyeAngular']]){
  assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++){
   max[l]=Math.max(max[l],a[i][0].distanceTo(b[i][0]));max[g]=Math.max(max[g],a[i][1].angleTo(b[i][1]));
  }
 }
 count++;
}
console.log(JSON.stringify({activeSamples,activeDigest,protectedSamples,protectedDigest,curved,arcMin,arcMax,variantDifferences,links:count,frames,grips,maxGrip,max},null,2));
assert.equal(count,15);
assert.equal(curved,15);
assert.equal(variantDifferences,20);
// Contact interpolation is pinned to the previous release for all 35 attacks
// in both views; every phase of their active windows must be bit-identical.
// Only the independently reviewed Cleave/Shear lead-ins are changed. The
// remaining previous-release digest is calculated directly from R3 source.
assert.equal(protectedSamples,9814);
assert.equal(protectedDigest,'772f26df7d6ce191826d31a410336a718d616d780d053e94fed5afaaaee1d888');
assert(max.rawLinear<1e-10&&max.rawAngular<1e-10&&max.readyLinear<1e-10&&max.readyAngular<1e-10,'confirmed follow-up guard must be continuous');
assert(max.twist<1e-10,'contact index must settle to the neutral angle by the link gate');
assert(max.mountLinear<.01&&max.mountAngular<.06,'rendered grip/prop seam remains visibly continuous');
assert(max.eyeLinear<.003&&max.eyeAngular<.003,'archived view linkage must also be continuous');
