import assert from 'node:assert/strict';
import {sampleSignature,sampleSignatureFeet,SIGNATURE_MOVES} from './dist/machine-signature.js';
import {ENEMY_MOVES} from './dist/combat-core.js';
import {createArmament} from './dist/combat-art.js';
import * as T from './dist/vendor/three.module.min.js';

const frame=(id,phase,phaseProgress)=>({move:{id},phase,phaseProgress});
const primary='actuator',secondary='actuator-secondary';
const art={
 'rook':['actuator','actuator-secondary'],
 'kilnback':['actuator','actuator-secondary'],
 'loomstalker':['actuator','actuator-secondary'],
 'trunnion':['actuator','actuator-secondary'],
 'ray':['actuator',...Array.from({length:6},(_,i)=>'iris-'+i)]
};
const output = new Float64Array(6);
const pose=(p,j)=>Array.from(sampleSignature(p,j,output));
const mark=(prop,node)=>{const m=prop.getObjectByName(node).children[0];return m.localToWorld(new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,0));};
const stages=['windup','active','recovery'];
let auditSamples=0, distinct=new Set();
for(const [id,moves] of Object.entries(ENEMY_MOVES)){
 const prop=createArmament(T,id);
 const parts=art[id];
 for(const name of parts){
  const n=prop.getObjectByName(name);
  assert(n?.children.length>0,id+': '+name+' is real visible dedicated geometry, not a dummy pivot');
 }
 for(const move of moves){
  const f=(phase,t)=>frame(move.id,phase,t);
  const style=[];
  for(const joint of parts){
   const norm=p=>pose(p,joint).map(v=>+v.toFixed(9));
   assert.deepEqual(norm(f('windup',1)),norm(f('active',0)));
   assert.deepEqual(norm(f('active',1)),norm(f('recovery',0)));
   assert.deepEqual(norm(f('recovery',1)),norm(null));
   for(const stage of stages)for(let k=0;k<=60;k++){
    const full=pose(f(stage,k/60),joint);assert(full.every(Number.isFinite));auditSamples++;
    sampleSignature(f(stage,k/60),joint,output,true);
    assert(Math.hypot(...output)<=Math.hypot(...full)+1e-10);
   }
   for(const [stage,points] of [['windup',[.18,.91]],['active',[.13,.37,.68]],['recovery',[.38,.74]]])for(const p of points)style.push(...norm(f(stage,p)));
   let changed=0;const a=prop.getObjectByName(joint),orig=a.position.clone(),origQ=a.quaternion.clone();
   const before=mark(prop,joint);
   for(let k=0;k<=30;k++){
    const [x,y,z,px,py,pz]=pose(f('active',k/30),joint);
    a.position.set(orig.x+px,orig.y+py,orig.z+pz);a.quaternion.copy(origQ).multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));
    prop.updateMatrixWorld(true);changed=Math.max(changed,mark(prop,joint).distanceTo(before));
   }
   assert(changed>.015,move.id+' visible articulated part '+joint);
   a.position.copy(orig);a.quaternion.copy(origQ);
  }
  distinct.add(JSON.stringify(style));
 }
}
assert.equal(distinct.size,10);assert.equal(SIGNATURE_MOVES.length,10);
const rook=pose(frame('rook-nod','active',.35),primary);
assert(rook[0]>.7&&rook[4]<-.04,'bell clapper actually swings down');
const vent=frame('kilnback-vent','active',.46);
assert(pose(vent,primary)[0]<-.60&&pose(vent,secondary)[0]>.60,'two gate halves open opposite directions');
const scissors=frame('loomstalker-snip','active',.31);
assert(pose(scissors,primary)[1]>.30&&pose(scissors,secondary)[1]<.10,'lead jaw closes before its counter-jaw');
for(const phase of stages)for(let i=0;i<=60;i++){
 const v=pose(frame('trunnion-rail',phase,i/60),primary);assert(v.slice(0,5).every(x=>x===0));
 assert.deepEqual(pose(frame('trunnion-rail',phase,i/60),secondary),v);
}
const ray=frame('ray-fold','active',.30);
assert(pose(ray,'iris-0')[1]*pose(ray,'iris-3')[1]<0,'opposed leaf hinges physically invert');
for(const id of ['kilnback-stamp','loomstalker-snip','loomstalker-thread']){
 const take=(p,t)=>sampleSignatureFeet(frame(id,p,t),{});
 assert(take('windup',1).lift>.09);assert.equal(take('active',1).lift,0);assert(take('recovery',.45).lift>.02);
 for(const [a,b] of [['windup','active'],['active','recovery']])assert.deepEqual(take(a,1),take(b,0));
 assert.deepEqual(take('recovery',1),{lift:0,reach:0});
}
console.log('Two attack signatures per enemy:',auditSamples,'samples, trajectory uniqueness, continuity, reduced-motion, active GLB attachment pivots, foot lift/landing/return.');
