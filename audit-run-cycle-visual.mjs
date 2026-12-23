// Actual fixed-step running poses using real mounted published GLB/packet assets.
// Sample all 15 equipment choices over a complete two-step forward cycle;
// compare component-level containment to an optional previous source checkout.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {createState,step} from './dist/motion.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import * as current from './dist/foot-gait.js';
const baseline=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2],'dist/foot-gait.js')).href):await import('./research/graphics-audit/run-review-baseline.js');
const reader=async url=>{const b=fs.readFileSync(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const chosen=process.env.IRON_ARMS?.split(',')??NEW_ARSENAL.map(x=>x.id);
await hydrateAuditProps(T,chosen);
const tier=process.env.IRON_RUN_TIER??'standard',tip=new T.Vector3(),target=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion();
// Quantitative visual gates complement, not replace, reviewing the complete
// side and isometric mesh contact sheets. Same 360 settled ticks per version.
async function visualMetrics(module,tier){
 const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,tier));const g=module.makeGait(),solve=module.buildFootIK(T,hero.rig),s=createState();s.x=s.z=s.heading=0;g.reset(s);
 const rows=[],pos=o=>o.getWorldPosition(new T.Vector3()),rad=a=>a*180/Math.PI,range=a=>Math.max(...a)-Math.min(...a);
 for(let i=0;i<600;i++){
  const x=s.x,z=s.z;step(s,{x:0,z:1},1/60,Infinity);g.step(s,1/60,s.x-x,s.z-z,false,false,Infinity);
  hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({phase:g.data.contactPhase,move:g.data.move,grounded:true,strideBalance:true});solve(g.data,s.heading,module.applyGroundedArt(hero.rig,g.data));hero.group.updateWorldMatrix(true,true);
  if(i<240)continue;
  const hip=pos(hero.rig.hips),torso=pos(hero.rig.torso),head=pos(hero.rig.head),r={landings:g.data.landings,hip:hip.y,lean:rad(Math.atan2(head.z-torso.z,head.y-torso.y)),legs:[]};
  for(const l of hero.rig.legs){const f=g.data.feet.find(x=>x.side===l.s),th=pos(l.thigh),kn=pos(l.knee),an=pos(l.ankle),sh=pos(l.shoulder),el=pos(l.elbow).sub(sh);r.legs.push({s:l.s,x:an.x-s.x,y:an.y-.163,arm:rad(Math.atan2(el.z,-el.y)),knee:rad(kn.clone().sub(th).angleTo(an.clone().sub(kn))),swing:f===g.data.active});}
  rows.push(r);
 }
 const legs=hero.rig.legs.map((l,j)=>{const a=rows.map(r=>r.legs[j]);return {side:l.s,lateralRange:range(a.map(x=>x.x)),heelLift:Math.max(...a.map(x=>x.y)),armRange:range(a.map(x=>x.arm)),stanceKnee:Math.max(...a.filter(x=>!x.swing).map(x=>x.knee)),swingKnee:Math.max(...a.filter(x=>x.swing).map(x=>x.knee))};});
 return {root:[s.x,s.z,s.heading,s.stamina],steps:rows.at(-1).landings-rows[0].landings,hipMin:Math.min(...rows.map(r=>r.hip)),hipMax:Math.max(...rows.map(r=>r.hip)),maxLean:Math.max(...rows.map(r=>Math.abs(r.lean))),flightRows:rows.filter(r=>r.legs.every(l=>l.y>.005)).length,legs};
}
const visual=[];
for(const t of ['standard','ultra']){
 const a=await visualMetrics(baseline,t),b=await visualMetrics(current,t);
 assert.deepEqual(a.root,b.root);assert.equal(a.steps,b.steps);assert.equal(b.flightRows,0,'grounded run contract');
 assert(b.hipMin>=a.hipMin+.04,'reach-induced pelvis dip not improved');assert(b.maxLean<6.25,'excessive forward silhouette lean');
 for(let j=0;j<2;j++){
  assert(b.legs[j].lateralRange<=a.legs[j].lateralRange*.5,'steady swing still orbits stance foot');
  assert(b.legs[j].heelLift>=a.legs[j].heelLift*1.4,'insufficient heel recovery');
  assert(b.legs[j].armRange>=a.legs[j].armRange*2,'arm counter-drive still cancels');
  assert(b.legs[j].stanceKnee<a.legs[j].stanceKnee-8,'stance remains over-compressed');
 }
 visual.push({tier:t,before:a,after:b});
}
const rows=[];let total=0,maximumGripError=0,minGripDot=1;
for(const item of NEW_ARSENAL.filter(x=>chosen.includes(x.id))){
 const candidates=[];
 for(const [label,module] of [...(baseline?[['before',baseline]]:[]),['after',current]]){
  const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,tier)),scene=new T.Scene();scene.add(hero.group);
  const grip=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail,item);grip.equip(item.family,item.id);
  const solve=module.buildFootIK(T,hero.rig),g=module.makeGait(),s=createState();s.x=s.z=s.heading=0;g.reset(s);
  const flags=[],samples=[];
  for(let i=0;i<240;i++){
   const ox=s.x,oz=s.z;step(s,{x:0,z:1,faceYaw:0},1/60,Infinity);g.step(s,1/60,s.x-ox,s.z-oz,false,false,Infinity);
   if(i<204||i>232||(i-204)%4)continue;
   hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:g.data.contactPhase,move:g.data.move,time:i/60,grounded:true,strideBalance:true});
   solve(g.data,s.heading,module.applyGroundedArt(hero.rig,g.data));
   grip.draw({time:i/60,move:g.data.move,carryPhase:g.data.contactPhase,carrySupport:g.data.support,carryLoad:g.data.load,carryLateral:g.data.lateral,carryForward:g.data.forward,carryPace:g.data.carryPace,carryThreat:g.data.carryThreat});
   scene.updateMatrixWorld(true);
   const [main,second]=hero.group.children.slice(-2),r=hero.rig.legs.find(a=>a.s===1),l=hero.rig.legs.find(a=>a.s===-1),right=r.elbow.getObjectByName('combat-grip-R'),left=l.elbow.getObjectByName('combat-grip-L');
   function check(w,owner,y=0,alongX=false){assert(w.visible);w.getWorldPosition(tip);owner.localToWorld(target.set(0,y,0));maximumGripError=Math.max(maximumGripError,tip.distanceTo(target));owner.getWorldQuaternion(q);w.getWorldQuaternion(q2);a.set(alongX?1:0,alongX?0:1,0).applyQuaternion(q);b.set(0,1,0).applyQuaternion(q2);minGripDot=Math.min(minGripDot,a.dot(b));}
   check(item.family==='aegis'?left:right,main,0,item.family==='aegis');if(item.family==='anvil'||item.family==='survey')check(left,main,item.family==='anvil'?-.23:.31);else if(item.family==='weavers')check(left,second);
   const collect=new Set();checkSpatial(hero.group,false,item.family,{collect,pace:1,step:{phase:'idle',phaseProgress:0},variant:0,weight:0,reaction:0,action:item.id+' full run'});
   if(collect.size)flags.push({tick:i,components:[...collect]});
   samples.push({tick:i,landings:g.data.landings});total++;
  }
  candidates.push({label,flags,samples});
 }
 const old=candidates.find(x=>x.label==='before'),now=candidates.find(x=>x.label==='after');
 const inherited=new Set(old?.flags.flatMap(x=>x.components)??[]),newComponents=old?[...new Set(now.flags.flatMap(x=>x.components).filter(x=>!inherited.has(x)))]:null;
 rows.push({id:item.id,cases:candidates.map(x=>({label:x.label,count:x.samples.length,flags:x.flags})),newComponents});
 console.error(item.id,'old/new flags',old?.flags.length??null,now.flags.length,'new components',newComponents);
}
assert(maximumGripError<.003);assert(minGripDot>.999);
assert(rows.every(row=>!row.newComponents?.length),'New component-level full-run containment flags: '+JSON.stringify(rows.filter(row=>row.newComponents?.length)));
console.log(JSON.stringify({total,tier,maximumGripError,minGripDot,visual,rows},null,2));
