import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const ids=['rivet','anvil','survey','weavers','aegis'],unit=new T.Vector3(1,1,1),axis=new T.Vector3(1,0,0);
for(const tier of ['standard','ultra']){
 const source=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,source.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2),rails=[0,1].map(i=>hero.group.getObjectByName('phase-dock-latch-'+i));
 const setup=(r,time=.7)=>{hero.pose({roll:r?.u??null,time});if(r)applyForgeDodgeRig(hero.rig,r);actor.position.y=(r?.lift??0)+forgeDodgeLift(r);body.quaternion.setFromAxisAngle(axis,r?.angle??0);};
 const matrices=()=>{actor.updateMatrixWorld(true);return [...mounts,...rails].flatMap(o=>[o.visible,...o.matrixWorld.elements]);};
 let checks=0;
 for(let i=0;i<ids.length;i++){
  const id=ids[i],next=ids[(i+1)%ids.length];pose.equip(id);
  // First visual draw may already arrive mid-roll; no prior ready frame.
  const r=rollPose(ROLL.duration*.54,DIRECTIONAL_ROLLS.forward[1]);setup(r);pose.draw({rolling:true,rollArt:r,reduced:true});
  assert(mounts[0].visible&&mounts[0].children[0].userData.armamentId===id);
  assert.equal(mounts[1].visible,id==='weavers');assert(rails[0].visible);
  const initial=matrices();assert(initial.every(x=>typeof x==='boolean'||Number.isFinite(x)));
  setup(r);pose.draw({rolling:true,rollArt:r,reduced:true});assert.deepEqual(matrices(),initial,'same phase after pause/re-render is deterministic');
  // Mid-roll equipment replacement discards old prop roots and mounts new one.
  const old=mounts[0].children[0];pose.equip(next);assert.equal(old.parent,null);
  setup(r);pose.draw({rolling:true,rollArt:r,reduced:true});
  assert(mounts[0].visible&&mounts[0].children[0].userData.armamentId===next);assert.equal(mounts[1].visible,next==='weavers');
  // Cancellation/defeat/hidden actor cannot leave a compact mount or latch.
  pose.draw({rolling:false,visible:false});assert(mounts.every(m=>!m.visible&&m.scale.distanceTo(unit)===0));assert(rails.every(x=>!x.visible));
  setup(null);pose.draw({rolling:false,reduced:true});assert(mounts[0].visible&&mounts[0].scale.distanceTo(unit)===0);assert(rails.every(x=>!x.visible));
  for(const opts of [{rolling:true},{rolling:true,rollArt:{u:NaN}},{rolling:true,rollArt:r,first:true},{rolling:true,rollArt:r,staged:true}]){
   setup(r);pose.draw(opts);assert(mounts.every(x=>!x.visible));assert(rails.every(x=>!x.visible));
  }
  checks+=10;
 }
 console.log(tier,checks,'cold/midroll equip/reset/archive/hidden/determinism checks');
}
