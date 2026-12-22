// Test-only identity audit: no deferred stow mesh/material/geometry allocation
// after normal ready has warmed the existing occupied cuff path.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const ids=['rivet','anvil','survey','weavers','aegis'],axis=new T.Vector3(1,0,0);
function identities(hero,pose){
 const objects=new Set(),geometries=new Set(),materials=new Set();
 for(const root of [hero.group,pose.viewmodel])root.traverse(n=>{objects.add(n);if(n.isMesh){geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);}});
 return {objects,geometries,materials};
}
function diff(a,b){return Object.fromEntries(Object.keys(a).map(k=>[k,[...b[k]].filter(x=>!a[k].has(x)).length]));}
for(const tier of ['standard','ultra']){
 const src=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 function fresh(id){
  const hero=makeFoundryHero(T,src.praetor.clone(true)),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
  const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);pose.equip(id);
  function draw(r){hero.pose({roll:r?.u??null,time:.7});if(r)applyForgeDodgeRig(hero.rig,r);actor.position.y=(r?.lift??0)+forgeDodgeLift(r);body.quaternion.setFromAxisAngle(axis,r?.angle??0);pose.draw({rolling:!!r,rollArt:r,time:.7});actor.updateMatrixWorld(true);}
  return {hero,pose,draw};
 }
 const rows=[];
 for(const id of ids){
  let f=fresh(id),before=identities(f.hero,f.pose);f.draw(null);const warm=identities(f.hero,f.pose),normalWarm=diff(before,warm);
  for(const u of [0,.025,.05,.075,.09,.12,.18,.26,.5,.74,.82,.88,.91,.925,.95,.975,1]){
   f.draw(rollPose(ROLL.duration*u,DIRECTIONAL_ROLLS.forward[2]));
   const added=diff(warm,identities(f.hero,f.pose));assert.deepEqual(added,{objects:0,geometries:0,materials:0},tier+' '+id+' new allocation during warmed roll');
  }
  // If external fixture bypasses the ordinary first frame, the existing cuff
  // trim may still be lazy. Compare it with the exact normal-first path.
  f=fresh(id);before=identities(f.hero,f.pose);f.draw(rollPose(ROLL.duration*.025,DIRECTIONAL_ROLLS.forward[1]));const directHeld=diff(before,identities(f.hero,f.pose));
  assert.deepEqual(directHeld,id==='anvil'||id==='survey'||id==='aegis'?{objects:0,geometries:0,materials:0}:normalWarm,tier+' '+id+' direct held roll allocations differ from expected path');
  f=fresh(id);before=identities(f.hero,f.pose);f.draw(rollPose(ROLL.duration*.5,DIRECTIONAL_ROLLS.forward[1]));const directStow=diff(before,identities(f.hero,f.pose));
  assert.deepEqual(directStow,{objects:0,geometries:0,materials:0},tier+' '+id+' direct stow allocation');
  rows.push({id,normalWarm,directHeld,directStow,warmedRollFrames:17});
 }
 console.log(JSON.stringify({tier,rows}));
}
