// Exact production modules; deliberately hostile synthetic input lifecycle.
// Actual roll starts through fixed motion.step, not a fabricated body pose.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {createState,step,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
import {rollStowPhase} from './dist/forge-roll-stow.js';
import {createCombatant,startAttack,advanceCombat,cancelAttack} from './dist/combat-core.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {makeForgePresentationClock} from './dist/forge-presentation-clock.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmChestFull} from './qa-arm-chest-full.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
const fullBody=process.env.IRON_LIFECYCLE_BODY==='1',checkArm=fullBody?checkArmBodyFull:checkArmChestFull;
const tier=process.env.IRON_LIFECYCLE_TIER==='ultra'?'ultra':'standard',filter=process.env.IRON_LIFECYCLE_WEAPON??'',mode=process.env.IRON_LIFECYCLE_MODE??'moving';
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const h=makeFoundryHero(T,asset),actor=new T.Group(),body=new T.Group();body.position.y=1.04;h.group.position.y=-1.04;actor.add(body);body.add(h.group);
const pose=makeCombatPose(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),links=makeHeroLinkages(T,h),solve=buildFootIK(T,h.rig);
const rails=[0,1].map(i=>h.group.getObjectByName('phase-dock-latch-'+i)),sleeves={R:h.group.getObjectByName('combat-grip-R'),L:h.group.getObjectByName('combat-grip-L')};
assert(rails.every(Boolean)&&sleeves.R&&sleeves.L);
const v=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),axis=new T.Vector3(),matrix=new T.Matrix4(),inst=new T.Matrix4(),scale=new T.Vector3();
function floors(){
 let min=Infinity,minProp=Infinity,draws=0;
 h.group.traverseVisible(n=>{
  if(!n.isMesh)return;const prop=mounts.some(m=>{for(let a=n;a;a=a.parent)if(a===m)return true;return false;});
  const p=n.geometry.attributes.position;let y=Infinity;
  for(let i=0;i<(n.isInstancedMesh?n.count:1);i++){
   if(n.isInstancedMesh){n.getMatrixAt(i,inst);scale.setFromMatrixScale(inst);if(Math.min(scale.x,scale.y,scale.z)<.006)continue;matrix.copy(n.matrixWorld).multiply(inst);}else matrix.copy(n.matrixWorld);
   const e=matrix.elements;for(let j=0;j<p.count;j++)y=Math.min(y,e[1]*p.getX(j)+e[5]*p.getY(j)+e[9]*p.getZ(j)+e[13]);
  }
  min=Math.min(min,y);if(prop){draws++;minProp=Math.min(minProp,y);}
 });
 return {min,minProp,draws};
}
const directions=[['forward',0,1,0],['left',1,0,4],['right',-1,0,6],['back',0,-1,2]],records=[];
const gameplayTrace=createHash("sha256"),bodyTrace=createHash("sha256");
let total=0,maxAnchor=0,maxGrip=0,badProp=0,badArm=0,badFloor=0,minFloor=Infinity,minProp=Infinity,failures=[];
function addFail(kind,context,msg){if(kind==='prop')badProp++;if(kind==='arm')badArm++;if(kind==='floor')badFloor++;if(failures.length<15)failures.push({kind,context,msg});}
for(const id of ['rivet','anvil','survey','weavers','aegis'].filter(x=>!filter||x===filter))for(const [name,localX,localZ,shift] of directions.filter(d=>!process.env.IRON_LIFECYCLE_DIRECTION||d[0]===process.env.IRON_LIFECYCLE_DIRECTION))for(const variant of [0,1,2].filter(v=>process.env.IRON_LIFECYCLE_VARIANT===undefined||v===Number(process.env.IRON_LIFECYCLE_VARIANT)))for(const rate of (process.env.IRON_LIFECYCLE_EXTRA==='1'?[30,120]:[60])){
 const tempo=rate===30?1.25:rate===120?1.15:1,dt=1/rate,root=createState(),g=makeGait(),f=makeForgeFootwork(),combat=createCombatant('p'),clock=makeForgePresentationClock();
 root.x=root.z=0;root.rollPattern=variant<<shift;if(mode!=='cold')g.reset(root);pose.equip(id);
 const move=Object.values(FORGE_MOVES).flat().find(m=>m.id===id),stance={x:0,z:0,crouch:0,turn:0};
 let sim=0,accum=0,frame=null,previousRoll=false,rolled=false,ended=false,post=0,checked=0,heldFrames=0,firstRollFrame=false,lastRollBucket=-1,previousGeneration=g.data.generation,turnover=false,liftedBeforeRoll=false,priorSwivel=false,rollCarry=0;
 function render(r,authoritativeFrame,interpolate=false){
  const motion=clock(authoritativeFrame,accum,1/60,interpolate),heading=motion?.yaw??root.heading,moveSpeed=r?0:g.data.move;
  actor.position.set(root.x,(r?.lift??0)+forgeDodgeLift(r),root.z);actor.rotation.y=heading;
  if(r){const angle=Math.atan2(root.rollX,root.rollZ)-heading;body.quaternion.setFromAxisAngle(axis.set(Math.cos(angle),0,-Math.sin(angle)),r.angle);}
  else body.quaternion.identity();
  h.rig.hips.position.x=h.rig.hips.position.z=0;h.pose({phase:g.data.contactPhase,move:moveSpeed,roll:r?.u??null,time:sim,strideBalance:!motion});
  if(r){assert(h.rig.legs.every(l=>l.thigh.position.distanceTo(l.hipSocketRest)<1e-10),'stale lower articulation in roll');applyForgeDodgeRig(h.rig,r);}
  let sy=0,turn=0,foot=null;stance.x=stance.z=stance.crouch=stance.turn=0;
  if(!r){
   const crouch=!motion?applyGroundedArt(h.rig,g.data):0,y0=h.rig.hips.position.y,brace=sampleForgeStance(motion,stance,true);
   if(brace){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;turn=stance.turn*(1-.5*moveSpeed);h.rig.hips.rotation.y+=turn;h.rig.head.rotation.y-=turn*.78;}
   foot=f.sample(brace?authoritativeFrame:null,g.data,heading,dt);
   if(brace&&motion.phase!=='active'&&applyForgeSupportBalance(stance,foot,root.x,root.z,heading,motion)){h.rig.hips.position.x=stance.x;h.rig.hips.position.z=stance.z;}
   sy=solve(foot,heading,stance.crouch+crouch)??0;
   if(brace){const p=motion.phaseProgress,u=p*p*(3-2*p),e=motion.phase==='windup'?u:motion.phase==='active'?1:1-u;sy+=(h.rig.hips.position.y-y0-sy)*e;}
   if(foot.contact==='gait turnover')turnover=true;
   if(!rolled&&foot.profile&&foot.feet.some(p=>p.y>.015))liftedBeforeRoll=true;
   if(!rolled&&h.rig.legs.some(l=>l.thigh.position.distanceTo(l.hipSocketRest)>.035))priorSwivel=true;
   if(ended&&post<2){assert.equal(foot,g.data,'stale authored foot source after real roll epoch');for(const l of h.rig.legs){const target=g.data.feet.find(x=>x.side===l.s);const a=l.ankle.getWorldPosition(new T.Vector3());maxAnchor=Math.max(maxAnchor,a.distanceTo(new T.Vector3(target.x,.163+target.y,target.z)));}}
  }
  pose.draw({frame:motion,rolling:!!r,rollArt:process.env.IRON_NO_STOW==="1"?null:r,visible:true,time:sim,move:g.data.move,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:turn,carryPhase:g.data.contactPhase,carrySupport:g.data.support,carryLoad:g.data.load,carryLateral:g.data.lateral,carryForward:g.data.forward,carryPace:g.data.carryPace,carryThreat:g.data.carryThreat});links.update();actor.updateMatrixWorld(true);
  if(r)bodyTrace.update(JSON.stringify([h.rig.hips,h.rig.torso,h.rig.head,...h.rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee,a.ankle])].map(o=>o.matrixWorld.elements)));
  if(r&&process.env.IRON_LIFECYCLE_DOCK_ONLY==='1'&&['anvil','survey','aegis'].includes(id)){
   const phase=rollStowPhase(r);
   const expected=process.env.IRON_NO_STOW!=='1'&&phase.dock>.015;
   assert.equal(mounts[0].visible,expected,'heavy compact dock leaked visible entry/exit');
   assert(!mounts[1].visible,'unexpected second heavy dock');
   assert(!sleeves.R.visible&&!sleeves.L.visible,'heavy fallback reintroduced occupied held-arm sleeves');
   if(!expected)assert(rails.every(a=>!a.visible),'heavy hidden edge retains visible latch');
  }
  if(ended&&!r){assert(rails.every(x=>!x.visible),'stale dock rails after roll');assert(mounts.every(m=>m.scale.distanceTo(new T.Vector3(1,1,1))<1e-10),'retained stow scale');assert(mounts[0].visible,'first ready prop missing after roll');}
  return foot;
 }
 function inspect(r,tag,checkReady=false){
  const context=id+' '+name+'#'+variant+' '+rate+' '+tag,fl=floors();minFloor=Math.min(minFloor,fl.min);minProp=Math.min(minProp,fl.minProp);
  if(r&&fl.min<-.014)addFail('floor',context,'body '+fl.min);if(fl.minProp<-.006)addFail('floor',context,'prop '+fl.minProp);
  try{checkSpatial(h.group,false,id,{pace:g.data.move,step:null,variant:0,weight:0,reaction:0,action:context});}catch(e){addFail('prop',context,e.message);}
  if(checkReady||r)for(const side of [-1,1])try{checkArm(h.rig,side,context);}catch(e){addFail('arm',context,e.message);}
  const phase=r?rollStowPhase(r):null,held=!r||phase?.held&&(id!=='aegis'||phase.width===1);
  if(held){
   const jobs=id==='weavers'?[[1,mounts[0],0],[-1,mounts[1],0]]:ARMAMENT_ART[id].support?[[1,mounts[0],0],[-1,mounts[0],ARMAMENT_ART[id].support[1]]]:[[id==='aegis'?-1:1,mounts[0],0]];
   for(const [side,m,station] of jobs){const sleeve=side===1?sleeves.R:sleeves.L;if(!m.visible||!sleeve.visible)continue;const a=m.localToWorld(v.set(0,station,0)),b=sleeve.getWorldPosition(new T.Vector3());maxGrip=Math.max(maxGrip,a.distanceTo(b));}heldFrames++;
  }
  checked++;total++;
 }
 let attackStarted=false,queuedRoll=false;
 for(let i=0;i<Math.ceil(3.2*rate);i++){
  accum+=tempo*dt;let advanced=false;
  while(accum>=1/60-1e-9){
   accum-=1/60;sim+=1/60;advanced=true;
   const attackAt=mode==='moving'?.55:.20;
   if((mode==='cold'||mode==='runroll'&&sim>.55)&&!rolled)queuedRoll=true;
   if(mode!=='cold'&&mode!=='runroll'&&!attackStarted&&sim>attackAt){startAttack(combat,move,root.heading);attackStarted=true;}
   if(attackStarted&&!rolled&&combat.attack&&sim>attackAt+move.windup*.60){cancelAttack(combat);frame=null;queuedRoll=true;}
   const turn=(mode==='moving'||mode==='runroll')&&sim<.55?Math.sin(sim*7)*Math.PI*.72:root.heading;
   const yaw=queuedRoll||rolled?root.heading:turn;
   const rollYaw=yaw+Number(process.env.IRON_LIFECYCLE_OFFSET||0),c=Math.cos(rollYaw),ss=Math.sin(rollYaw),x=root.x,z=root.z;
   const input=queuedRoll?{x:localX*c+localZ*ss,z:localZ*c-localX*ss,roll:true,directionalRoll:true,rollReferenceYaw:yaw,faceYaw:yaw}
     :rolled&&root.rollTime===null?{x:.65*Math.cos(sim*4),z:.45*Math.sin(sim*4),faceYaw:Math.sin(sim*3)*Math.PI*.5}
     :root.rollTime!==null?{x:0,z:0,faceYaw:yaw}
     :attackStarted?{x:mode==='moving'?.12:0,z:mode==='moving'?.04:0,faceYaw:yaw}:{x:mode==='runroll'?.98:mode==='moving'&&sim<.35?.85:0,z:mode==='runroll'?.12:mode==='moving'&&sim<.35?.24:0,faceYaw:yaw};
   previousRoll=root.rollTime!==null;step(root,input,1/60,17);
   g.step(root,1/60,root.x-x,root.z-z,root.rollTime!==null,true);
   if(queuedRoll){rollCarry=g.data.move;assert(root.rollTime!==null&&root.rollDirection===name&&root.rollVariant===variant,'actual motion roll variant mismatch');queuedRoll=false;rolled=true;}
   if(previousRoll&&root.rollTime===null){ended=true;assert(g.data.generation>previousGeneration,'roll did not create renewed contacts');}
   if(combat.attack)frame=advanceCombat(combat,1/60);
   gameplayTrace.update(JSON.stringify([id,name,variant,rate,sim,root.x,root.z,root.heading,root.stamina,root.rollTime,root.rollDirection,root.rollVariant,root.rolls,root.iFrames,combat.hp,combat.attack?.t??null]));
  }
  const r=root.rollTime===null?null:rollPose(root.rollTime,root.rollSpec);render(r,frame,!advanced&&dt<.012);
  if(r){const bucket=Math.floor(r.u*20);if(bucket!==lastRollBucket||process.env.IRON_LIFECYCLE_ALL_FRAMES==='1'){lastRollBucket=bucket;if(process.env.IRON_LIFECYCLE_TRACE_ONLY!=='1')inspect(r,'u'+r.u.toFixed(3));firstRollFrame=true;}}
  else if(ended){if(process.env.IRON_LIFECYCLE_TRACE_ONLY!=='1'&&process.env.IRON_LIFECYCLE_ROLL_ONLY!=='1'&&(post<4||post%10===0))inspect(null,'post'+post,true);post++;if(post>Math.floor(rate*.35))break;}
 }
 assert(rolled&&ended&&firstRollFrame&&post>=4,'lifecycle did not complete a real roll and ready reset');
 if(mode==='lifted')assert(liftedBeforeRoll,'did not interrupt actual visible raised authored boot');
 records.push({id,name,variant,rate,checked,heldFrames,turnover,liftedBeforeRoll,priorSwivel,rollCarry});
}
console.log(JSON.stringify({tier,mode,armScope:fullBody?"torso+hips":"torso only",cases:records.length,liftedBeforeRoll:records.filter(r=>r.liftedBeforeRoll).length,priorSwivel:records.filter(r=>r.priorSwivel).length,maxCarryAtRoll:Math.max(...records.map(r=>r.rollCarry)),samples:total,gameplayDigest:gameplayTrace.digest("hex"),bodyDigest:bodyTrace.digest("hex"),maxAnchor,maxGrip,minFloor,minProp,badArm,badFloor,badProp,failures},null,2));
assert(maxAnchor<.03&&maxGrip<.003&&badArm+badFloor+badProp===0,'dynamic lifecycle failure');
