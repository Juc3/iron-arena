import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const tiers=['standard','ultra'],axes={forward:0,left:Math.PI/2,right:-Math.PI/2,back:Math.PI};
for(const tier of tiers){
 const src=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,src.praetor),actor=new T.Group(),body=new T.Group(),mount=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
 body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
 const nodes=[hero.rig.hips,hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(l=>[l.shoulder,l.elbow,l.thigh,l.knee,l.ankle])],axis=new T.Vector3();
 const state=()=>nodes.map(n=>n.matrixWorld.toArray([]));
 let count=0,max=0;
 for(const id of ['anvil','survey','aegis']){mount.equip(id);
 for(const d of Object.keys(axes))for(const v of [0,1,2])for(const u of [0,.025,.09,.1225490196078431,.18,.26,.5,.74,.857843137254902,.91,.925,.975,1]){
  const r=rollPose(ROLL.duration*u,DIRECTIONAL_ROLLS[d][v]);
  function draw(rollArt){
   hero.pose({roll:r.u,phase:Math.PI,time:u,move:0});applyForgeDodgeRig(hero.rig,r);
   actor.position.y=r.lift+forgeDodgeLift(r);body.quaternion.setFromAxisAngle(axis.set(Math.cos(axes[d]),0,-Math.sin(axes[d])),r.angle);
   mount.draw({rolling:true,rollArt,move:.9735,carryPace:.9735,carrySupport:.6,carryThreat:1,carryLoad:.9,carryLateral:-.8,carryForward:.8,time:u});
   actor.updateMatrixWorld(true);return state();
  }
  const old=draw(null),selected=draw(r);
  for(let i=0;i<old.length;i++)for(let j=0;j<16;j++)max=Math.max(max,Math.abs(old[i][j]-selected[i][j]));
  assert.deepEqual(old,selected,id+' '+d+' '+v+' '+u+' unchanged original empty-roll body matrices');count++;
 }}
 console.log(JSON.stringify({tier,count,maxMatrixDelta:max,comparedArticulationNodes:nodes.length}));
}
