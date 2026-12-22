import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
const body=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,body),world=new T.Scene(),root=new T.Group();world.add(root);root.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),gait=makeGait(),foot=makeForgeFootwork(),solve=buildFootIK(T,hero.rig),stance={};
const hips=new T.Vector3(),torso=new T.Vector3(),head=new T.Vector3(),ankle=new T.Vector3(),temp=new T.Vector3();
const cross=(o,a,b)=>(a.x-o.x)*(b.z-o.z)-(a.z-o.z)*(b.x-o.x);
function hull(points){
 const sorted=points.slice().sort((a,b)=>a.x-b.x||a.z-b.z),lo=[],hi=[];
 for(const p of sorted){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}
 for(const p of sorted.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}
 return [...lo.slice(0,-1),...hi.slice(0,-1)];
}
function outside(p,poly){
 if(poly.length<3)return NaN;
 if(poly.every((a,i)=>cross(a,poly[(i+1)%poly.length],p)>=-1e-8))return 0;
 let min=Infinity;
 for(const [i,a] of poly.entries()){
  const b=poly[(i+1)%poly.length],dx=b.x-a.x,dz=b.z-a.z,q=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
  min=Math.min(min,Math.hypot(p.x-a.x-q*dx,p.z-a.z-q*dz));
 }
 return min;
}
// Derive the support polygon from the loaded GLB's actual lowest sole vertices.
hero.group.updateWorldMatrix(true,true);
const soleHull=new Map();
for(const {s,ankle} of hero.rig.legs){
 const inv=ankle.matrixWorld.clone().invert(),points=[],v=new T.Vector3();let low=Infinity;
 ankle.traverse(n=>{if(!n.isMesh)return;const a=n.geometry.attributes.position;if(!a)return;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).applyMatrix4(inv);low=Math.min(low,v.y);points.push({x:v.x,y:v.y,z:v.z});}
 });
 const rim=hull(points.filter(v=>v.y<=low+.008));assert(rim.length>=3);soleHull.set(s,rim);
}
const rect=f=>soleHull.get(f.side).map(({x,z})=>{
 const c=Math.cos(f.yaw),s=Math.sin(f.yaw);return {x:f.x+x*c+z*s,z:f.z-x*s+z*c};
});
const results=[],phaseTotals={windup:{single:0,both:0,singleOut:0,bothOut:0,max:0},active:{single:0,both:0,singleOut:0,bothOut:0,max:0},recovery:{single:0,both:0,singleOut:0,bothOut:0,max:0}};
let maxAnkle=0,maxCorrection=0;
for(const move of Object.values(FORGE_MOVES).flat()){
 const row={action:move.action,single:0,singleOut:0,maxSingle:0,both:0,bothOut:0,maxBoth:0,bad:0};
 for(const heading of [.71,2.21]){
  const actor=createCombatant('player');gait.reset({x:0,z:0,heading});foot.reset();root.rotation.y=heading;pose.equip(move.id);startAttack(actor,move,heading);
  while(actor.attack){
   const f=advanceCombat(actor,1/60);
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({time:f.t,strideBalance:false});
   const y0=hero.rig.hips.position.y;sampleForgeStance(f,stance);
   const data=foot.sample(f,gait.data,heading,1/60);
   const original=[stance.x,stance.z],grounded=JSON.stringify(data.feet);
   if(!process.env.IRON_SUPPORT_BASELINE)applyForgeSupportBalance(stance,data,0,0,heading,f);
   maxCorrection=Math.max(maxCorrection,Math.hypot(stance.x-original[0],stance.z-original[1]));
   assert.equal(JSON.stringify(data.feet),grounded,'visual support changed planted contacts');
   if(f.phase==='active')assert.deepEqual([stance.x,stance.z],original,'support altered active mount origin');
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const turn=stance.turn??0;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
   let y=solve(data,heading,stance.crouch)??0;
   const p=f.phaseProgress,e=p*p*(3-2*p);y+=(hero.rig.hips.position.y-y0-y)*(f.phase==='windup'?e:f.phase==='active'?1:1-e);
   pose.draw({frame:f,time:f.t,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn});
   hero.rig.hips.getWorldPosition(hips);hero.rig.torso.getWorldPosition(torso);hero.rig.head.getWorldPosition(head);
   // Same class of core/torso/head skeleton proxy used to audit ordinary
   // gait. Not a simulated center of mass, force, weight or rigid body.
   const core={x:(hips.x*3+torso.x*2+head.x)/6,z:(hips.z*3+torso.z*2+head.z)/6};
   const planted=data.feet.filter(q=>q.y<.008),poly=hull(planted.flatMap(rect));
   if(planted.length){
    const distance=outside(core,poly),name=planted.length===1?'single':'both';const stats=phaseTotals[f.phase];
    row[name]++;row[name+'Out']+=distance;stats[name]++;stats[name+'Out']+=distance;
    row[name==='single'?'maxSingle':'maxBoth']=Math.max(row[name==='single'?'maxSingle':'maxBoth'],distance);
    stats.max=Math.max(stats.max,distance);if(distance>.04)row.bad++;
   }
   for(const leg of hero.rig.legs){
    const q=data.feet.find(v=>v.side===leg.s);leg.ankle.getWorldPosition(ankle);
    maxAnkle=Math.max(maxAnkle,ankle.distanceTo(temp.set(q.x,.163+q.y,q.z)));
   }
  }
 }
 results.push({...row,singleMean:row.singleOut/Math.max(1,row.single),bothMean:row.bothOut/Math.max(1,row.both)});
}
// Near the authored footwork-to-gait handoff movement weight fades the
// support correction to exact zero before the turnover changes profile.
const handoff={profile:'rivet-sweep',lead:1,move:.125,feet:[{side:-1,x:-.16,z:0,y:0},{side:1,x:.20,z:.15,y:.10}]};
const frame={move:FORGE_MOVES.rivet[0],phase:'windup',phaseProgress:.5};
const neutral={x:.04,z:.02};
assert.equal(applyForgeSupportBalance(neutral,handoff,0,0,0,frame),false);assert.deepEqual(neutral,{x:.04,z:.02});
assert.equal(applyForgeSupportBalance(neutral,{...handoff,move:0},0,0,0,frame,false),false);
console.log(JSON.stringify({maxAnkle,maxCorrection,phaseTotals,results},null,2));
assert(maxAnkle<.019);
assert(maxCorrection<.125);
if(!process.env.IRON_SUPPORT_BASELINE)assert(phaseTotals.windup.singleOut/phaseTotals.windup.single<.015);
if(!process.env.IRON_SUPPORT_BASELINE)assert(phaseTotals.recovery.singleOut/phaseTotals.recovery.single<.015);
