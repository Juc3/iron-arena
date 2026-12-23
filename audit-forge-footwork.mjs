import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {FORGE_FOOTWORK,makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeComicHero} from './dist/comic-hero.js';

const near=(a,b,error=1e-8)=>assert(Math.abs(a-b)<=error,`${a} != ${b}`);
const specimen=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const hero=makeFoundryHero(T,specimen.praetor),solve=buildFootIK(T,hero.rig);
const panels=makeComicHero(T,hero);panels.set(true);
const ankle=new T.Vector3(), sole=new T.Vector3(), stance={x:0,z:0,crouch:0};
const soleY=hero.rig.legs.map(leg=>{
 let y=Infinity;
 for(const mesh of leg.ankle.children)if(mesh.isMesh){
  mesh.geometry.computeBoundingBox();mesh.updateMatrix();
  y=Math.min(y,mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix).min.y);
 }
 return y;
});
let minSole=Infinity,minComic=Infinity;

const profiles=new Set();
let n=0,maxSlip=0,activeFrames=0,maxReachError=0;
for(const move of Object.values(FORGE_MOVES).flat()){
 const yaw=.71,root={x:1.2,z:-2.1,heading:yaw},gait=makeGait(),service=makeForgeFootwork();
 const input=createCombatant('player'),p=FORGE_FOOTWORK[move.action];
 assert(p,move.action+' needs a foot motive');
 gait.reset(root);
 const baseText=JSON.stringify(gait.data);
 const seed=gait.data.feet.find(f=>f.side===p.side),opposite=gait.data.feet.find(f=>f.side!==p.side);
 const ground={x:seed.x,z:seed.z,yaw:seed.yaw};
 startAttack(input,move,yaw);
 const values=[];let lift=0,recoverLift=0,plant=null,returnEnd=null;
 while(input.attack){
  const frame=advanceCombat(input,1/60);
  const out=service.sample(frame,gait.data,yaw+.23*Math.sin(frame.t*8));
  assert.notEqual(out,gait.data);
  assert.equal(out.profile,move.action);
  assert.equal(JSON.stringify(gait.data),baseText,'snapshots must not change real locomotion');
  const f=out.feet.find(x=>x.side===p.side),other=out.feet.find(x=>x.side!==p.side);
  assert.notEqual(f,seed);
  near(other.x,opposite.x);near(other.y,opposite.y);near(other.z,opposite.z);near(other.yaw,opposite.yaw);
  if(frame.phase==='windup')lift=Math.max(lift,f.y);
  if(frame.phase==='recovery')recoverLift=Math.max(recoverLift,f.y);
  if(frame.phase==='active'){
   if(!plant)plant={x:f.x,z:f.z,yaw:f.yaw};
   assert.equal(f.y,0);assert.equal(out.contact,'lead');activeFrames++;
   maxSlip=Math.max(maxSlip,Math.hypot(f.x-plant.x,f.z-plant.z));
   near(f.x,plant.x);near(f.z,plant.z);near(f.yaw,plant.yaw);
  }
  hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=yaw;hero.pose({});
  sampleForgeStance(frame,stance);
  hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=stance.turn??0;
  solve(out,yaw,stance.crouch);
  for(let i=0;i<hero.rig.legs.length;i++){
   const leg=hero.rig.legs[i];
   const target=out.feet.find(x=>x.side===leg.s);
   leg.ankle.getWorldPosition(ankle);
   leg.ankle.localToWorld(sole.set(0,soleY[i],0));minSole=Math.min(minSole,sole.y);
   maxReachError=Math.max(maxReachError,ankle.distanceTo(new T.Vector3(target.x,.163+target.y,target.z)));
  }
  hero.group.updateWorldMatrix(true,true);
  for(const part of panels.groups){
   const vertices=part.geometry.getAttribute('position'),m=part.matrixWorld.elements;
   for(let j=0;j<vertices.count;j++)minComic=Math.min(minComic,m[1]*vertices.getX(j)+m[5]*vertices.getY(j)+m[9]*vertices.getZ(j)+m[13]);
  }
  returnEnd={x:f.x,z:f.z,yaw:f.yaw};
  values.push([f.x,f.y,f.z].map(n=>n.toFixed(3)).join(','));
  n++;
 }
 assert(lift>.065,move.action+' needs evident preparation lift');
 assert(recoverLift>.05,move.action+' needs evident return lift');
 assert(plant);
 near(plant.x-ground.x,Math.sin(yaw)*p.forward+Math.cos(yaw)*p.out*p.side);
 near(plant.z-ground.z,Math.cos(yaw)*p.forward-Math.sin(yaw)*p.out*p.side);
 near(returnEnd.x,ground.x);near(returnEnd.z,ground.z);near(returnEnd.yaw,ground.yaw);
 profiles.add(values.join('|'));
 assert.equal(service.sample(null,gait.data,yaw),gait.data);
}
assert.equal(profiles.size,15);
assert(maxReachError<.019,'mechanical limbs must reach planted destinations, max '+maxReachError);
assert(minComic>.012,'comic panels must stay above the floor '+minComic);
assert(minSole>-.004,'armored sole penetrates floor '+minSole);
const gait=makeGait();gait.reset({x:0,z:0,heading:0});const motion=makeForgeFootwork();
const move=FORGE_MOVES.rivet[0],frame={move,t:0,phase:'windup'};
gait.data.move=.68;assert.equal(motion.sample(frame,gait.data,0),gait.data);
gait.data.move=.02;assert.equal(motion.sample({...frame,t:.08},gait.data,0),gait.data,'movement delegated through whole attack');
gait.data.active=gait.data.feet[0];motion.reset();assert.equal(motion.sample(frame,gait.data,0),gait.data);
motion.reset();assert.equal(motion.sample({move:{...move,action:undefined},t:0,phase:'windup'},gait.data,0),gait.data,'legacy Rail retains its existing planted motion');
console.log(`Forge footwork: 15 distinct moves, ${n} real foot IK poses, ${activeFrames} exact planted strike frames, max target drift ${maxSlip.toFixed(6)} m; max ankle error ${maxReachError.toFixed(6)} m. Running gait preserved. Comic panels ≥${minComic.toFixed(3)} m above floor.`);


// Beginning to strafe halfway through a braced attack must release the
// presentation step into the already-running gait, not snap when recovery ends.
for(const move of Object.values(FORGE_MOVES).flat()){
 const root={x:0,z:0,heading:0},g=makeGait(),stepFlow=makeForgeFootwork();
 g.reset(root);let last,worst=0,handed=false;
 for(let i=0;i<=Math.ceil(move.duration*60)+16;i++){
  const t=i/60,phase=t<move.windup?'windup':t<move.windup+move.active?'active':'recovery';
  if(i>6){const dx=(phase==='recovery'?.64:.34)/60;root.x+=dx;g.step(root,1/60,dx,0);}
  const frame=t>=move.duration?null:{move,phase,t,yaw:0};
  const feet=stepFlow.sample(frame,g.data,0);
  if(feet.contact==='gait turnover')handed=true;
  if(last)worst=Math.max(worst,...feet.feet.map((f,k)=>Math.hypot(last[k].x-f.x,last[k].y-f.y,last[k].z-f.z)));
  last=feet.feet.map(f=>({...f}));
 }
 assert(handed&&worst<.115,move.action+' foot snaps to moving gait: '+worst);
}
console.log('Footwork handoff: all 15 planted attacks return smoothly into strafe input restarted mid-move.');
