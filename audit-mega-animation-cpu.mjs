// Optional CPU-only animation budget comparison with actual Three.js and loaded
// Praetor GLB. No renderer, GPU, phone or end-to-end FPS claim. Alternates two
// checkouts in one process after warmup, same fixed pose/movement schedule.
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const before=process.argv[2];if(!before)throw Error('Supply baseline checkout');
const after=process.argv[3]??fileURLToPath(new URL('.',import.meta.url));
const detail=process.env.IRON_BENCH_TIER==='ultra'?'ultra':'standard';
const includeRoll=process.env.IRON_BENCH_ROLL==='1';
const dt=1/60,rounds=Number(process.env.IRON_BENCH_ROUNDS??7),repeats=Number(process.env.IRON_BENCH_REPEATS??2);
const optional=async fn=>{try{return await fn();}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;}};
async function make(root){
 const mod=p=>import(pathToFileURL(resolve(root,'dist',p)).href);
 const T=await mod('vendor/three.module.min.js'),{GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js');
 const {readRosterAsset}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {createArmament,poseArmamentDetail}=await mod('combat-art.js'),{makeCombatPose}=await mod('combat-pose.js');
 const {makeGait,buildFootIK,applyGroundedArt}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js');
 const {sampleForgeStance}=await mod('forge-stance.js'),{makeHeroLinkages}=await mod('hero-linkages.js');
 const {createState,step,rollPose,ROLL}=await mod('motion.js'),{applyForgeDodgeRig,forgeDodgeLift}=await mod('forge-dodge-rig.js');
 const {FORGE_MOVES}=await mod('forge-moves.js'),{createCombatant,startAttack,advanceCombat}=await mod('combat-core.js');
 const {applyForgeSupportBalance}=await optional(()=>mod('forge-support-balance.js'));
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},detail);
 const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),legs=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero);
 const gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0,turn:0};
 const specs=Object.values(FORGE_MOVES).flat(),actor=new T.Group(),body=new T.Group(),axis=new T.Vector3();actor.add(body);body.position.y=1.04;let rootState={x:0,z:0,heading:0};
 let sequenceCount=0,digest=0;
 function reset(){rootState={x:0,z:0,heading:0};gait.reset(rootState);foot.reset();}
 function draw(frame,i,walking){
  const dx=walking?.024*Math.sin(i*.025):0,dz=walking?.035*Math.cos(i*.017):0;
  rootState.x+=dx;rootState.z+=dz;rootState.heading=walking?Math.sin(i*.012)*1.5:0;
  gait.step(rootState,dt,dx,dz,false,walking&&i%240<120);
  hero.group.position.set(rootState.x,0,rootState.z);hero.group.rotation.y=rootState.heading;
  const pace=gait.data.move,phase=gait.data.contactPhase??gait.data.stride;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({move:pace,phase,time:i*dt,grounded:true,strideBalance:!frame});
  const baseY=hero.rig.hips.position.y,braced=sampleForgeStance(frame,stance,true),turn=braced?(stance.turn??0):0;
  if(braced){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;}
  const feet=foot.sample(braced?frame:null,gait.data,rootState.heading,dt);
  if(braced&&frame.phase!=='active'&&applyForgeSupportBalance?.(stance,feet,rootState.x,rootState.z,rootState.heading,frame)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
  const crouch=braced?stance.crouch:applyGroundedArt(hero.rig,gait.data);
  let y=legs(feet,rootState.heading,crouch)??0;
  if(braced){const p=frame.phaseProgress,u=p*p*(3-2*p),w=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;y+=(hero.rig.hips.position.y-baseY-y)*w;}
  pose.draw({frame,time:i*dt,move:pace,stanceX:braced?stance.x:0,stanceY:y,stanceZ:braced?stance.z:0,stanceTurn:turn,carryPhase:phase,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carryThreat:gait.data.carryThreat});
  links.update();scene.updateMatrixWorld(true);
  sequenceCount++;digest+=hero.rig.hips.matrixWorld.elements[13]+hero.rig.torso.quaternion.w;
 }
 function renderRoll(state,i){
  const r=rollPose(state.rollTime??ROLL.duration,state.rollSpec),angle=Math.atan2(state.rollX,state.rollZ)-state.heading;
  actor.position.set(state.x,r.lift+forgeDodgeLift(r),state.z);actor.rotation.y=state.heading;body.quaternion.setFromAxisAngle(axis.set(Math.cos(angle),0,-Math.sin(angle)),r.angle);
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:0,move:0,roll:r.u,time:i*dt,strideBalance:true});applyForgeDodgeRig(hero.rig,r);
  pose.draw({rolling:true,rollArt:r,visible:true,time:i*dt,move:0});links.update();scene.updateMatrixWorld(true);
  sequenceCount++;digest+=hero.rig.hips.matrixWorld.elements[13]+hero.rig.torso.quaternion.w;
 }
 function run(n){
  sequenceCount=0;digest=0;let gaitMs=0,strikeMs=0,rollMs=0,gaitCpuMs=0,strikeCpuMs=0,rollCpuMs=0,gaitPoses=0,strikePoses=0,rollPoses=0;
  const cpuMs=t=>{const x=process.cpuUsage(t);return (x.user+x.system)/1000;};
  for(let r=0;r<n;r++){
   for(const id of Object.keys(FORGE_MOVES)){
    pose.equip(id);reset();const t=performance.now(),ct=process.cpuUsage();for(let i=0;i<180;i++)draw(null,i,true);gaitCpuMs+=cpuMs(ct);gaitMs+=performance.now()-t;gaitPoses+=180;
   }
   for(const move of specs){
    pose.equip(move.id);reset();const fighter=createCombatant('hero');startAttack(fighter,move,0);const count=Math.ceil(move.duration/dt)+15;
    const t=performance.now(),ct=process.cpuUsage();for(let i=0;i<count;i++){const f=advanceCombat(fighter,dt);draw(f,i,false);}strikeCpuMs+=cpuMs(ct);strikeMs+=performance.now()-t;strikePoses+=count;
   }
   if(includeRoll){
    scene.add(actor);body.add(hero.group);hero.group.position.set(0,-1.04,0);hero.group.quaternion.identity();
    for(const id of Object.keys(FORGE_MOVES)){pose.equip(id);for(const [x,z,shift] of [[0,1,0],[0,-1,2],[1,0,4],[-1,0,6]])for(const variant of [0,1,2]){
     const state=createState();state.x=state.z=0;state.rollPattern=variant<<shift;
     const t=performance.now(),ct=process.cpuUsage();let i=0;do{step(state,{x:i===0?x:0,z:i===0?z:0,roll:i===0,directionalRoll:true,rollReferenceYaw:0,faceYaw:0},dt);if(state.rollTime!==null)renderRoll(state,i);i++;}while(state.rollTime!==null);
     rollCpuMs+=cpuMs(ct);rollMs+=performance.now()-t;rollPoses+=i-1;
    }}
    scene.add(hero.group);scene.remove(actor);hero.group.position.set(0,0,0);pose.draw({visible:false});
   }
  }
  assert(Number.isFinite(digest));return {gaitMs,strikeMs,rollMs,gaitCpuMs,strikeCpuMs,rollCpuMs,gaitPoses,strikePoses,rollPoses,sequenceCount,digest,gaitMsPerPose:gaitMs/gaitPoses,strikeMsPerPose:strikeMs/strikePoses,totalMsPerPose:(gaitMs+strikeMs+rollMs)/sequenceCount,gaitCpuMsPerPose:gaitCpuMs/gaitPoses,strikeCpuMsPerPose:strikeCpuMs/strikePoses,totalCpuMsPerPose:(gaitCpuMs+strikeCpuMs+rollCpuMs)/sequenceCount,...(includeRoll?{rollMsPerPose:rollMs/rollPoses,rollCpuMsPerPose:rollCpuMs/rollPoses}:{})};
 }
 return {run,revision:T.REVISION};
}
const a=await make(before),b=await make(after);assert.equal(a.revision,b.revision);
a.run(2);b.run(2);const rows=[];
for(let i=0;i<rounds;i++){
 let old,current;if(i%2){current=b.run(repeats);old=a.run(repeats);}else{old=a.run(repeats);current=b.run(repeats);}
 assert.equal(old.sequenceCount,current.sequenceCount);rows.push({old,current});
}
const med=x=>{const a=x.slice().sort((a,b)=>a-b);return a[Math.floor(a.length/2)];};
const summary={};for(const k of ['gaitMsPerPose','strikeMsPerPose','totalMsPerPose','gaitCpuMsPerPose','strikeCpuMsPerPose','totalCpuMsPerPose',...(includeRoll?['rollMsPerPose','rollCpuMsPerPose']:[])])summary[k]={old:med(rows.map(x=>x.old[k])),current:med(rows.map(x=>x.current[k])),delta:med(rows.map(x=>x.current[k]-x.old[k]))};
console.log(JSON.stringify({detail,revision:a.revision,rounds,repeats,includeRoll,summary,rows,scope:'actual CPU hero rig/linkage updates; no renderer, AI, input DOM or GPU'},null,2));
