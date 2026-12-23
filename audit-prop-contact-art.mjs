import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {ARMAMENT_ART,createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {forgeContactTwist} from './dist/forge-actions.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {FORGE_MOVES} from './dist/forge-moves.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene();
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
scene.add(hero.group);
const pt=x=>new T.Vector3(...x);
const center={rivet:[0,.68,0],anvil:[0,.817,0],survey:[0,1.25,0],weavers:[.2,.47,0],aegis:[0,.05,.18]};
const axis={
 'rivet-sweep':[-1,0,0], 'rivet-cleave':[-1,0,0], 'rivet-return':[1,0,0],
 'anvil-drop':[0,0,1], 'anvil-ram':[0,0,1], 'anvil-upper':[0,0,-1],
 'survey-thrust':[0,1,0], 'survey-rake':[0,0,1], 'survey-jab':[0,1,0],
 'weavers-cross':[-1,0,0], 'weavers-shear':[-1,0,0], 'weavers-double':[-1,0,0],
 'aegis-shove':[0,0,1], 'aegis-swipe':[1,0,0], 'aegis-drop':[0,-1,0]
};
// Mirrored prop scales X itself; local normal is on the same sculpted edge.
const offAx={'weavers-cross':[-1,0,0],'weavers-shear':[-1,0,0],'weavers-double':[-1,0,0]};
const side=(id,off)=>off||id==='aegis'?-1:1;
function sample(move,p,off=false){
 hero.pose({move:0,time:.30});
 pose.draw({frame:{move,phase:'active',phaseProgress:p},time:.30});
 scene.updateMatrixWorld(true);
 const mount=hero.group.children.at(off?-1:-2),prop=mount.children[0];
 const dir=pt((off?offAx[move.action]:axis[move.action])).transformDirection(prop.matrixWorld);
 const part=hero.rig.legs.find(a=>a.s===side(move.id,off));
 const palm=part.elbow.getObjectByName('combat-grip-'+(part.s===1?'R':'L')).getWorldPosition(pt([0,0,0]));
 const grip=mount.localToWorld(pt([0,0,0]));assert.ok(palm.distanceTo(grip)<.003);
 if(move.id==='anvil'||move.id==='survey'){
   const l=hero.rig.legs.find(j=>j.s===-1),hand=l.elbow.getObjectByName('combat-grip-L').getWorldPosition(pt([0,0,0]));
   assert.ok(hand.distanceTo(mount.localToWorld(pt(ARMAMENT_ART[move.id].support)))<.003,move.action+" support gap "+hand.distanceTo(mount.localToWorld(pt(ARMAMENT_ART[move.id].support))));
 }
 return {dir,center:prop.localToWorld(pt(center[move.id]))};
}
const results=[];
const moves=Object.values(FORGE_MOVES).flat();
const links=moves.map(move=>forgeFollowupFor(move.action).move);
const charges=Object.keys(FORGE_MOVES).map(weapon=>forgeChargedMoveFor(weapon));
for(const move of [...moves,...links,...charges])for(const off of move.id==='weavers'?[false,true]:[false]){
 const [a,b]=move.hitWindows?.[off?1:0]??[move.contactFrom,move.contactTo],p=(a+b)/2;
 pose.equip(move.id);
 const before=sample(move,p-.12,off),impact=sample(move,p,off);
 const delta=impact.center.sub(before.center);
 assert.ok(delta.length()>.001,move.action+' must have incoming motion');
 const centerDot=delta.normalize().dot(impact.dir);
 assert.ok(centerDot>(move.id==='anvil'?.90:.60),move.action+' '+(off?'off hand':'lead')+' working face/edge is not leading: '+centerDot);
 const twist=(phase,p)=>forgeContactTwist({move,phase,phaseProgress:p},off);
 assert.ok(twist('windup',0)===0);assert.ok(twist('recovery',1)===0);
 assert.equal(twist('windup',1),twist('active',0));assert.equal(twist('active',1),twist('recovery',0));
 results.push([move.action,off,centerDot,move.combo]);
}

const hammer=createArmament(T,'anvil');hammer.updateMatrixWorld(true);
for(const [name,sign] of [['detail-die-left',-1],['detail-die-right',1]]){
 const die=hammer.getObjectByName(name);
 let points=0;
 die.traverse(m=>{
  if(!m.isMesh)return;
  const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal');
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
   const normal=new T.Vector3().fromBufferAttribute(n,i).transformDirection(m.matrixWorld);
   if(v.z*sign>.34&&normal.z*sign>.99)points++;
  }
 });
 assert.ok(points>8,name+' needs a real flat outward contact face');
}
assert.equal(results.length,42);
const lo=Math.min(...results.map(x=>x[2]));
const face=results.filter(x=>x[0].startsWith('anvil')&&!x[3]).map(x=>x[2]);
console.log('Prop contacts: '+results.length+' actual held poses across 15 moves, 15 links and five charges, lead/off-hand and two-hand grips. Signed working-surface alignment ≥ '+lo.toFixed(3)+'; three Anvil flat dies '+face.map(x=>x.toFixed(3)).join(' / ')+'.');
