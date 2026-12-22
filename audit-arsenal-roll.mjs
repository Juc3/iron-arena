// Actual compact-stow presentation with exact per-component spatial probes.
// Overlap flags are candidates, not proof of continuous volume intersections.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadAuditRoster} from './qa-arsenal-roster-tier.mjs';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
const tier=process.argv[2]??'standard',filter=process.env.IRON_ARSENAL_IDS?.split(','),dense=process.env.IRON_DENSE_ROLL_QA==='1';
await hydrateAuditProps(T,filter);
const {result:source,heroTriangles}=await loadAuditRoster(tier);
const hero=makeFoundryHero(T,source.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail),mounts=hero.group.children.slice(-2),rails=[0,1].map(i=>hero.group.getObjectByName('phase-dock-latch-'+i)),axis=new T.Vector3(1,0,0),rows=[];
const sample=(item,actual,direction,variant,p,reduced=false)=>{
 const id=actual?item.id:item.family;pose.equip(item.family,id);
 const r=rollPose(ROLL.duration*p,DIRECTIONAL_ROLLS[direction][variant]);hero.pose({roll:r.u,time:.7});applyForgeDodgeRig(hero.rig,r);actor.position.y=r.lift+forgeDodgeLift(r);body.quaternion.setFromAxisAngle(axis,r.angle);
 pose.draw({rolling:true,rollArt:r,reduced,time:.7});actor.updateMatrixWorld(true);
 assert.equal(mounts[0].children[0].userData.armamentId,id);assert(mounts.every(m=>m.matrixWorld.elements.every(Number.isFinite)));
 const flags=new Set();checkSpatial(hero.group,false,item.family,{pace:0,step:{phase:'roll',phaseProgress:p},variant,weight:0,reaction:0,action:id,collect:flags});
 return {components:[...flags],visible:mounts[0].visible,scale:mounts[0].scale.x};
};
let cases=0,newComponentCount=0;
for(const item of NEW_ARSENAL.filter(x=>!filter||filter.includes(x.id))){
 const flags=[];let count=0,newComponents=0,oldFlagged=0,visible=0;
 for(const direction of dense?Object.keys(DIRECTIONAL_ROLLS):['forward','left','back'])for(const variant of dense?[0,1,2]:[1])for(const p of dense?[.05,.15,.25,.36,.48,.60,.72,.83,.94]:[.08,.22,.50,.77,.93]){
  const old=sample(item,false,direction,variant,p),now=sample(item,true,direction,variant,p);
  const oldBodies=new Set(old.components.map(x=>x.split(' enters ')[1]));const newlyDifferent=now.components.filter(x=>!oldBodies.has(x.split(' enters ')[1]));
  if(old.components.length)oldFlagged++;if(now.components.length)flags.push({direction,variant,p,old:old.components,new:now.components,newlyDifferent});newComponents+=newlyDifferent.length;visible+=now.visible?1:0;count++;
 }
 rows.push({id:item.id,count,visible,oldFlagged,flagged:flags.length,newComponents,flags});cases+=count;newComponentCount+=newComponents;
 console.error(item.id,flags.length,newComponents);
}
console.log(JSON.stringify({tier,heroTriangles,cases,newComponentCount,rows},null,2));
