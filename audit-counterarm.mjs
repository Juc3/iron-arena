import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {sampleCounterarm,COUNTERARM_CLIPS} from './dist/forge-counterarm.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
const actions=[...FORGE_MOVES.rivet,...FORGE_MOVES.aegis];
const vector=new Float64Array(4);
const value=(move,phase,phaseProgress,extra={})=>{
 const ok=sampleCounterarm({move,phase,phaseProgress,...extra},vector);
 assert(ok);return Array.from(vector);
};
let checks=0,maxStep=0;
for(const move of actions){
 const exact=[0,0,0,0];
 assert.deepEqual(value(move,'windup',0),exact);
 assert.deepEqual(value(move,'recovery',1),exact);
 assert.deepEqual(value(move,'windup',1),value(move,'active',0));
 assert.deepEqual(value(move,'active',1),value(move,'recovery',0));
 const gate=forgeFollowupFor(move.action).finish;
 const actor={attack:{spec:move,confirmedHit:true}};
 assert.deepEqual(value(move,'recovery',gate,{actor}),exact);
 assert(value(move,'recovery',gate).some(n=>Math.abs(n)>.0001),'whiff must not rush to zero');
 for(const phase of ['windup','active','recovery']){
  let prev=value(move,phase,0);
  for(let i=1;i<=120;i++){
   const curr=value(move,phase,i/120);
   assert(curr.every(Number.isFinite));
   assert(curr[1]>=0&&curr[1]<.60);assert(curr[3]<=0&&curr[3]>=-.62);
   const d=Math.hypot(...curr.map((v,c)=>v-prev[c]));
   maxStep=Math.max(maxStep,d);
   prev=curr;checks++;
  }
 }
}
for(const family of [FORGE_MOVES.rivet,FORGE_MOVES.aegis]){
 const keys=family.map(m=>value(m,'windup',1));
 assert.equal(new Set(keys.map(k=>k.join(','))).size,3);
}
assert(!sampleCounterarm(null,vector));
assert.deepEqual([...vector],[0,0,0,0]);
assert.equal(Object.keys(COUNTERARM_CLIPS).length,6);
async function measure(path){
 const load=async file=>import(pathToFileURL(resolve(path,'dist',file)).href);
 const T=await load('vendor/three.module.min.js'),{loadRoster}=await load('roster-assets.js'),
  {makeFoundryHero}=await load('roster-runtime.js'),{createArmament,poseArmamentDetail}=await load('combat-art.js'),
  {makeCombatPose}=await load('combat-pose.js'),{FORGE_MOVES}=await load('forge-moves.js');
 const roster=await loadRoster(()=>{},async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},'standard');
 const hero=makeFoundryHero(T,roster.praetor),root=new T.Group();root.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
 const sample=(side)=>side.elbow.localToWorld(new T.Vector3(0,-.335,.042));
 const rows=[];
 for(const id of ['rivet','aegis']){
  pose.equip(id);const side=hero.rig.legs.find(a=>a.s===(id==='rivet'?-1:1));
  for(const move of FORGE_MOVES[id]){
   const points=[];
   for(const phase of ['windup','active','recovery']){
    for(let i=0;i<=80;i++){
     const frame={move,phase,phaseProgress:i/80};
     hero.pose({phase:.34,move:0,grounded:true});
     pose.draw({frame,move:0,time:.4,authoredMotion:true});
     root.updateMatrixWorld(true);points.push(sample(side).toArray());
    }
   }
   rows.push({action:move.action,points});
  }
 }
 return rows;
}
const after=await measure('.');
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const signature=(p,q)=>Math.sqrt(p.reduce((s,v,i)=>s+d(v,q[i])**2,0)/p.length);
for(const id of ['rivet','aegis']){
 const rows=after.filter(r=>r.action.startsWith(id));
 const distances=[signature(rows[0].points,rows[1].points),signature(rows[1].points,rows[2].points),signature(rows[0].points,rows[2].points)];
 assert(Math.min(...distances)>.045,id+' free-arm trajectories should be legibly different');
 console.log(id,'pairwise real-rig secondary hand RMS separation (m)',distances.map(x=>x.toFixed(3)).join(', '));
}
if(process.argv[2]){
 const before=await measure(process.argv[2]);
 for(const [i,row] of after.entries()){
  const trace=before[i].points,delta=signature(row.points,trace);
  console.log(row.action,'baseline-to-candidate free-hand RMS',delta.toFixed(3),'m','max',Math.max(...row.points.map((v,j)=>d(v,trace[j]))).toFixed(3),'m');
 }
}
console.log('PASS',checks,'phase samples and 6 exact neutral/phase/link endpoints; max per-sample additive step',maxStep.toFixed(4),'rad; 1458 actual Standard rig frames.');
