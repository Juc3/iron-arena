import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryMobs,MACHINES,patrolAt,trackTravel} from './dist/roster-runtime.js';
import {makeCombatMobs} from './dist/combat-mobs.js';
import {createArmament} from './dist/combat-art.js';
import {ENEMY_MOVES} from './dist/combat-core.js';
import {sampleEnemyPose,ENEMY_MOTION_IDS} from './dist/enemy-motion.js';

const keys=['rx','ry','rz','dy','dz','load','drive','echo','fan'];
const pose=(id,move,phase,phaseProgress,reduced=false)=>sampleEnemyPose(id,{move,phase,phaseProgress},2.25,{},reduced);
const signature=(x)=>keys.map(k=>x[k]);
const compare=(a,b,context)=>assert(Math.max(...signature(a).map((x,i)=>Math.abs(x-signature(b)[i])))<1e-9,context);
const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const scene=new T.Scene(),mobs=makeFoundryMobs(T,scene,roster),combat=makeCombatMobs(T,scene,mobs,createArmament);
const sourceHashMap={bellrook:'rook',lanternray:'ray'};
let sampled=0;
for(const t of mobs.targets){
 const [a,b]=ENEMY_MOVES[sourceHashMap[t.id]??t.id], root=t.group.matrix.clone();
 compare(pose(t.id,a,'windup',0),sampleEnemyPose(t.id,null,2.25,{}),a.id+' starts in the authored idle');
 for(const m of [a,b]){
  // Exact value match at phase boundaries, and no snap back into idle when a
  // move completes. Root and footprint remain outside the animation sampler.
  compare(pose(t.id,m,'windup',1),pose(t.id,m,'active',0),m.id+' windup → active');
  compare(pose(t.id,m,'active',1),pose(t.id,m,'recovery',0),m.id+' active → recovery');
  compare(pose(t.id,m,'recovery',1),sampleEnemyPose(t.id,null,2.25,{}),m.id+' recovery → idle');
  for(const phase of ['windup','active','recovery'])for(let k=0;k<=120;k++){
   const s=pose(t.id,m,phase,k/120);
   assert(signature(s).every(Number.isFinite));assert(Math.abs(s.dy)<.16&&Math.abs(s.dz)<.20);
   const q=pose(t.id,m,phase,k/120,true);
   assert(Math.hypot(q.rx,q.ry,q.rz,q.dy,q.dz)<.90);
   if(k%6===0){combat.draw({target:t,frame:{move:m,phase,phaseProgress:k/120,yaw:.3},time:2.25});scene.updateMatrixWorld(true);assert(root.equals(t.group.matrix),m.id);}
   sampled++;
  }
 }
 assert.notDeepEqual(signature(pose(t.id,a,'windup',.90)),signature(pose(t.id,b,'windup',.90)));
 combat.setTarget(null);
}
assert.equal(ENEMY_MOTION_IDS.length,10);

const tracker=MACHINES.find(m=>m.id==='trunnion');
let truth=0, prev=patrolAt(tracker,0,{}),last=0;
for(let i=1;i<=7200;i++){
 const time=i/120,p=patrolAt(tracker,time,{});
 truth+=Math.hypot(p.x-prev.x,p.z-prev.z);prev=p;
 const travel=trackTravel(tracker,time);
 assert(travel>=last&&Number.isFinite(travel));last=travel;
}
assert(Math.abs(last-truth)/truth<.001);
const dt=1/60,stationary=[];
for(const r of mobs.rigs.filter(r=>r.chains.length)){
 const count=200,world=new T.Vector3(),q=new T.Quaternion(),past=r.chains.map(()=>new T.Vector3()),prior=r.chains.map(()=>new T.Quaternion());
 const station=r.chains.map(()=>0),slip=r.chains.map(()=>0);
 for(let i=0;i<count;i++){
  const s=i*dt,heading=Math.sin(s*.3)*.26;
  r.t.x=Math.sin(s*.45)*.42+r.m.x;r.t.z=.36*s+r.m.z;
  mobs.presentCombat(r.t,heading,.36*s,0,100,null,s,dt);
  scene.updateMatrixWorld(true);
  for(let j=0;j<r.chains.length;j++){
   const f=r.chains[j].foot;f.getWorldPosition(world);f.getWorldQuaternion(q);
   assert(world.toArray().every(Number.isFinite)&&q.toArray().every(Number.isFinite));
   if(i>0&&world.distanceTo(past[j])<.0004){station[j]++;if(q.angleTo(prior[j])>.002)slip[j]++;}
   past[j].copy(world);prior[j].copy(q);
  }
 }
 assert(station.every(x=>x>45),r.t.id+' planted duration '+station);
 assert(slip.every(x=>x<=1),r.t.id+' grounded shoe spun '+slip);
 stationary.push(r.t.id+' '+Math.min(...station)+' fixed frames/foot');
}
console.log('Enemy motion:',sampled,'curve samples, ten original phase paths, fixed root and continuous edges; track arc error',((last-truth)/truth*100).toFixed(3)+'%;',stationary.join(', '));
