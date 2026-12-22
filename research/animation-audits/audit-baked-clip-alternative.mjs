/* Research-only comparison of native Three.js r180 AnimationMixer with
   sampled local rig transforms. No game source changes; no third-party data.
   node audit-baked-clip-alternative.mjs /absolute/checkout */
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const cwd=process.argv[2];if(!cwd)throw Error('Supply checkout path');
const mod=file=>import(pathToFileURL(path.join(cwd,'dist',file)).href);
const T=await mod('vendor/three.module.min.js'),{loadRoster}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
const {makeCombatPose}=await mod('combat-pose.js'),{createArmament,ARMAMENT_ART,poseArmamentDetail}=await mod('combat-art.js');
const {FORGE_MOVES}=await mod('forge-moves.js'),{makeGait,buildFootIK}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js'),{sampleForgeStance}=await mod('forge-stance.js');
const assets=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,assets.praetor),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig);
const [mount,offMount]=hero.group.children.slice(-2);mount.name='ResearchMount';offMount.name='ResearchOffMount';
const arms=hero.rig.legs.map(a=>a.elbow.getObjectByName('combat-grip-'+(a.s>0?'R':'L')));
const nodes=[hero.rig.hips,hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee,a.ankle]),...arms,mount,offMount];
const point=()=>new T.Vector3(),root={x:0,z:0,heading:0},st={x:0,z:0,crouch:0};
const out=[],dt=1/120;
for(const move of Object.values(FORGE_MOVES).flat()){
 pose.equip(move.id);
 let gait=makeGait(),fw=makeForgeFootwork();gait.reset(root);
 const duration=move.duration,spec=ARMAMENT_ART[move.id];
 function stage(t){
  const p=t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',u=p==='windup'?t/move.windup:p==='active'?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery;
  return {move,t,phase:p,phaseProgress:Math.min(1,Math.max(0,u)),yaw:0};
 }
 function sample(t,d){
  const f=stage(t);hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:0,move:0,time:t+.4,grounded:true,strideBalance:false});
  const init=hero.rig.hips.position.y;sampleForgeStance(f,st,true);hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;
  const feet=fw.sample(f,gait.data,0,d),p=f.phaseProgress,u=p*p*(3-2*p),env=f.phase==='windup'?u:f.phase==='active'?1:1-u;
  let y=solve(feet,0,st.crouch)??0;y+=(hero.rig.hips.position.y-init-y)*env;
  pose.draw({frame:f,time:t+.4,move:0,stanceX:st.x,stanceY:y,stanceZ:st.z,authoredMotion:true,carryPhase:0,carrySupport:0,carryLoad:0});
  scene.updateMatrixWorld(true);
  return {local:nodes.map(n=>[n.position.toArray(),n.quaternion.toArray()]),world:nodes.map(n=>n.getWorldPosition(point()).toArray()),tip:mount.localToWorld(point().fromArray(spec.contact)).toArray(),feet:feet.feet.map(f=>({...f}))};
 }
 const ref=[];let t=0;
 ref.push({t,...sample(0,0)});
 while(t+dt<duration-1e-8){t+=dt;ref.push({t,...sample(t,dt)});}
 ref.push({t:duration,...sample(duration,duration-t)});
 for(const hz of [15,30,60]){
  const stride=120/hz,keys=ref.filter((r,i)=>i%stride===0||i===ref.length-1),times=keys.map(k=>k.t);
  const tracks=[];
  for(let i=0;i<nodes.length;i++){
   const n=nodes[i];tracks.push(new T.VectorKeyframeTrack(n.uuid+'.position',times,keys.flatMap(k=>k.local[i][0])));
   tracks.push(new T.QuaternionKeyframeTrack(n.uuid+'.quaternion',times,keys.flatMap(k=>k.local[i][1])));
  }
  const clip=new T.AnimationClip(move.action,duration,tracks);
  const rawBytes=tracks.reduce((s,tr)=>s+tr.times.byteLength+tr.values.byteLength,0);
  const mixer=new T.AnimationMixer(hero.group),a=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
  a.clampWhenFinished=true;a.reset().play();
  let maxTipError=0,maxJointError=0,maxAnchorError=0,maxGripError=0,maxKeyGripError=0,maxKeyJointError=0;
  for(const sample of ref){
   mixer.setTime(sample.t);scene.updateMatrixWorld(true);
   maxTipError=Math.max(maxTipError,mount.localToWorld(point().fromArray(spec.contact)).distanceTo(point().fromArray(sample.tip)));
   const atKey=times.some(v=>Math.abs(v-sample.t)<1e-8);
   for(let i=0;i<nodes.length;i++){const e=nodes[i].getWorldPosition(point()).distanceTo(point().fromArray(sample.world[i]));maxJointError=Math.max(maxJointError,e);if(atKey)maxKeyJointError=Math.max(maxKeyJointError,e);}
   for(const leg of hero.rig.legs){const f=sample.feet.find(x=>x.side===leg.s);if(f.y<.001)maxAnchorError=Math.max(maxAnchorError,leg.ankle.getWorldPosition(point()).distanceTo(point().set(f.x,.163,f.z)));}
   const checks=move.id==='weavers'?[[arms[1],mount,0],[arms[0],offMount,0]]:spec.support?[[arms[1],mount,0],[arms[0],mount,spec.support[1]]]:[[move.id==='aegis'?arms[0]:arms[1],mount,0]];
   for(const [hand,holder,station] of checks){const e=hand.getWorldPosition(point()).distanceTo(holder.localToWorld(point().set(0,station,0)));maxGripError=Math.max(maxGripError,e);if(atKey)maxKeyGripError=Math.max(maxKeyGripError,e);}
  }
  mixer.stopAllAction();mixer.uncacheRoot(hero.group);
  out.push({action:move.action,hz,keys:keys.length,tracks:tracks.length,rawBytes,maxTipError,maxJointError,maxAnchorError,maxGripError,maxKeyGripError,maxKeyJointError});
 }
}
console.log(JSON.stringify({revision:T.REVISION,out},null,2));
