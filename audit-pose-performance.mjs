import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=new URL('./dist/',import.meta.url);
const idx=process.argv.indexOf('--reference');
const reference=idx<0?null:pathToFileURL(resolve(process.argv[idx+1],'dist')+'/');
const phases=['windup','active','recovery'];
function sample(m,move,phase,p,extra={}){
 const out=new Float64Array(7);
 assert(m.samplePraetorMotion({move,phase,phaseProgress:p,...extra},out));
 return [...out];
}
const delta=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function halfTime(m,move,channels){
 const end=sample(m,move,'windup',1);
 const length=Math.hypot(...channels.map(i=>end[i]));
 if(length<.001)return null;
 let last=0;
 for(let n=1;n<=240;n++){
  const p=n/240,v=sample(m,move,'windup',p);
  const u=Math.hypot(...channels.map(i=>v[i]))/length;
  if(u>=.5)return (n-1+(.5-last)/(u-last))/240;
  last=u;
 }
 return 1;
}
async function examine(base,verify=false){
 const get=file=>import(new URL(file,base));
 const [T,m,s,moveTable,links,charges,roster,loader,runtime,footwork,gaitLib,combat,poseLib,armory,isoLib,tempo]=await Promise.all([
  'vendor/three.module.min.js','praetor-motion.js','forge-stance.js','forge-moves.js','forge-combos.js','forge-charge.js','roster-assets.js','vendor/addons/loaders/GLTFLoader.js','roster-runtime.js','forge-footwork.js','foot-gait.js','combat-core.js','combat-pose.js','combat-art.js','isometric.js','game-tempo.js'
 ].map(get));
 const moves=Object.values(moveTable.FORGE_MOVES).flat();
 const delays={},gateChecks=[];
 let maxBoundaryRate=0;
 for(const move of moves){
  const action=move.action;
  const times=[[0,1],[2],[3,4],[5,6]].map(channels=>halfTime(m,move,channels));
  delays[action]=times;
  if(verify){
   assert(times.every(Number.isFinite),action+' missing visible timing channel');
   assert(Math.abs(times[0]-times[2])>.025,action+' chest and head still move together');
   assert(Math.abs(times[1]-times[0])>.015,action+' no differentiated compression timing');
   // C1 around every phase boundary; no sudden body snap on a game-clock tick.
   const eps=1e-5;
   for(let j=0;j<phases.length-1;j++){
    const a=phases[j],b=phases[j+1],end=sample(m,move,a,1),start=sample(m,move,b,0);
    assert(delta(end,start)<1e-9,action+' phase join');
    maxBoundaryRate=Math.max(maxBoundaryRate,delta(end,sample(m,move,a,1-eps))/(eps*move[a]), delta(start,sample(m,move,b,eps))/(eps*move[b]));
   }
   const gate=links.forgeFollowupFor(action).finish;
   const opener={attack:{spec:move,confirmedHit:true}};
   const success=sample(m,move,'recovery',gate,{actor:opener});
   assert(success.every(x=>x===0),action+' body failed to return to guard before valid link');
   const unconfirmed=sample(m,move,'recovery',gate,{actor:{attack:{spec:move,confirmedHit:false}}});
   assert(unconfirmed.some(x=>Math.abs(x)>1e-6),action+' whiff bypassed regular recovery');
   const stance={};s.sampleForgeStance({move,phase:'recovery',phaseProgress:gate,actor:opener},stance);
   assert(Object.values(stance).every(x=>Math.abs(x)<1e-7),action+' stance did not return to guard at link');
   s.sampleForgeStance({move,phase:'windup',phaseProgress:.5},stance,false);
   assert((stance.turn??0)===0,action+' authored yaw leaked into reduced motion');
   gateChecks.push(action);
  }
 }
 if(verify)assert(maxBoundaryRate<.001,'discontinuous body phase velocity: '+maxBoundaryRate);
 const reader=async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const asset=await roster.readRosterAsset(new loader.GLTFLoader(),'praetor',reader,'standard');
 const hero=runtime.makeFoundryHero(T,asset),scene=new T.Scene(),root=new T.Group();
 scene.add(root);root.add(hero.group);
 const poses=poseLib.makeCombatPose(T,hero.rig,armory.createArmament,armory.poseArmamentDetail);
 const solve=gaitLib.buildFootIK(T,hero.rig),gait=gaitLib.makeGait(),foot=footwork.makeForgeFootwork();
 const joints=['hips','torso','head','shoulder_L','shoulder_R','elbow_L','elbow_R','knee_L','knee_R','ankle_L','ankle_R'].map(id=>hero.group.getObjectByName(id));
 assert(joints.every(Boolean));
 let maxAnkle=0,maxGrip=0,maxBodyHeight=0,frames=0,contacts=0;
 let tempoScenarios=0,maxWallTimingDrift=0;
 const all=[...moves,...moves.map(move=>links.forgeFollowupFor(move.action).move),...Object.keys(moveTable.FORGE_MOVES).map(id=>charges.forgeChargedMoveFor(id))];
 assert.equal(all.length,35);
 // Different wall rates admit different counts into the same fixed step. The
 // phase/pose digest, hit windows and authored clock must stay identical.
 if(verify){
  const fixed=1/60;
  function clockTrace(move,wallHz,rate){
   const actor=combat.createCombatant('player');assert(combat.startAttack(actor,move,0));
   let acc=0,wall=0;const trace=[];
   while(actor.attack){
    wall+=1/wallHz;acc+=tempo.gameTempoForMode('combat',rate)/wallHz;
    while(acc>=fixed&&actor.attack){
     acc-=fixed;const f=combat.advanceCombat(actor,fixed);
     const y={};s.sampleForgeStance(f,y);
     trace.push([f.t,f.canHit,f.strikeIndex,...sample(m,move,f.phase,f.phaseProgress),y.x,y.crouch,y.z,y.turn??0]);
    }
   }
   return {trace,wall};
  }
  for(const move of all){
   const normal=clockTrace(move,60,100);
   for(const rate of [100,115,125])for(const hz of [30,60,120]){
    const result=clockTrace(move,hz,rate);
    assert.deepEqual(result.trace,normal.trace,move.action+' presentation changed under fixed-step scaling');
    maxWallTimingDrift=Math.max(maxWallTimingDrift,Math.abs(result.wall-result.trace.length*fixed/(rate/100)));
    assert(Math.abs(result.wall-result.trace.length*fixed/(rate/100))<=1/hz+1e-8,move.action+' wall completion drift');
    tempoScenarios++;
   }
  }
 }

 const summaries=[],samples=[];
 const wp=new T.Vector3(),gp=new T.Vector3(),aw=new T.Vector3(),other=new T.Vector3();
 const screen=isoLib.isoFrame({x:0,z:0,aspect:390/844,target:{x:1,z:2},zoom:100});
 for(const [i,move] of all.entries()){
  const actor=combat.createCombatant('player'),heading=.71;
  gait.reset({x:0,z:0,heading});foot.reset();root.rotation.y=heading;
  assert(combat.startAttack(actor,move,heading));poses.equip(move.id);
  const row={action:move.action,name:move.name,duration:move.duration,frames:0,contactTicks:[],pelvisY:Infinity,pelvisHighest:-Infinity,anglesMax:0,bankMax:0,visualPelvisYawMax:0,byPhase:Object.fromEntries(phases.map(phase=>[phase,{minY:Infinity,pitch:0,bank:0}]))};
  const prevGait=JSON.stringify(gait.data),stance={};
  while(actor.attack){
   const frame=combat.advanceCombat(actor,1/60);
   if(!frame)break;
   if(frame.canHit)row.contactTicks.push([frame.t,frame.strikeIndex]);
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({time:frame.t,strideBalance:false});
   const priorY=hero.rig.hips.position.y;
   s.sampleForgeStance(frame,stance);
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const stanceTurn=stance.turn??0;hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
   const feet=foot.sample(frame,gait.data,heading,1/60);
   let stanceY=solve(feet,heading,stance.crouch)??0;
   const p=frame.phaseProgress,k=p*p*(3-2*p),e=frame.phase==='windup'?k:frame.phase==='active'?1:1-k;
   stanceY+=(hero.rig.hips.position.y-priorY-stanceY)*e;
   poses.draw({frame,time:frame.t,variant:i%3,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});
   for(const leg of hero.rig.legs){
    const f=feet.feet.find(x=>x.side===leg.s);
    leg.ankle.getWorldPosition(aw);
    const err=aw.distanceTo(other.set(f.x,.163+f.y,f.z));
    maxAnkle=Math.max(maxAnkle,err);
    if(verify)assert(err<.019,move.action+' foot missed contact: '+err);
   }
   const [mount,pair]=hero.group.children.slice(-2);
   const main=hero.rig.legs.find(o=>o.s===(move.id==='aegis'?-1:1));
   const lead=main.elbow.getObjectByName('combat-grip-'+(main.s<0?'L':'R'));
   const check=(wrist,owner,offset=0)=>{
    wrist.getWorldPosition(wp);owner.localToWorld(gp.set(0,offset,0));
    const d=wp.distanceTo(gp);maxGrip=Math.max(maxGrip,d);
    if(verify)assert(d<.003,move.action+' unseated grip: '+d);
   };
   check(lead,mount);
   if(['anvil','survey','weavers'].includes(move.id)){
    const support=hero.rig.legs.find(o=>o.s===-1).elbow.getObjectByName('combat-grip-L');
    check(support,move.id==='weavers'?pair:mount,move.id==='anvil'?-.23:move.id==='survey'?.31:0);
   }
   const points=joints.map(j=>j.getWorldPosition(new T.Vector3()));
   row.pelvisY=Math.min(row.pelvisY,points[0].y);row.pelvisHighest=Math.max(row.pelvisHighest,points[0].y);
   row.anglesMax=Math.max(row.anglesMax, Math.abs(hero.rig.torso.rotation.x));
   row.bankMax=Math.max(row.bankMax,Math.abs(hero.rig.torso.rotation.z));
   row.visualPelvisYawMax=Math.max(row.visualPelvisYawMax,Math.abs(stanceTurn));
   const q=row.byPhase[frame.phase];q.minY=Math.min(q.minY,points[0].y);
   q.pitch=Math.max(q.pitch,Math.abs(hero.rig.torso.rotation.x));q.bank=Math.max(q.bank,Math.abs(hero.rig.torso.rotation.z));
   maxBodyHeight=Math.max(maxBodyHeight,points[2].y);
   samples.push(points.map(j=>isoLib.isoScreen(screen,j)).map(p=>[p.x*195,p.y*422]));
   assert.equal(JSON.stringify(gait.data),prevGait,'visual body path modified movement');
   if(frame.canHit)contacts++;
   frames++;row.frames++;
  }
  summaries.push(row);
 }
 return {delays,maxBoundaryRate,gateChecks:gateChecks.length,maxAnkle,maxGrip,maxBodyHeight,frames,contacts,tempoScenarios,maxWallTimingDrift,summaries,samples};
}
const result=await examine(here,true);
let comparison=null;
if(reference){
 const old=await examine(reference);
 assert.equal(result.frames,old.frames);
 assert.equal(result.contacts,old.contacts);
 for(let i=0;i<result.summaries.length;i++){
  assert.deepEqual(result.summaries[i].contactTicks,old.summaries[i].contactTicks,'authored visuals changed hit timeline');
  assert.equal(result.summaries[i].duration,old.summaries[i].duration);
 }
 const offset=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let maxPixel=0,pixelSq=0,n=0;
 const jointNames=['hips','torso','head','shoulder_L','shoulder_R','elbow_L','elbow_R','knee_L','knee_R','ankle_L','ankle_R'];
 const peaks=jointNames.map(()=>0),squares=jointNames.map(()=>0);
 for(const [i,row] of result.samples.entries())for(let j=0;j<row.length;j++){
  const px=offset(row[j],old.samples[i][j]);
  maxPixel=Math.max(maxPixel,px);pixelSq+=px*px;n++;peaks[j]=Math.max(peaks[j],px);squares[j]+=px*px;
 }
 const oldLead=Object.values(old.delays).map(v=>Math.abs(v[0]-v[2]));
 const newLead=Object.values(result.delays).map(v=>Math.abs(v[0]-v[2]));
 comparison={oldMeanChestHeadLead:oldLead.reduce((a,b)=>a+b,0)/oldLead.length,newMeanChestHeadLead:newLead.reduce((a,b)=>a+b,0)/newLead.length,
  maxProjectedJointDeltaPx:maxPixel,rmsProjectedJointDeltaPx:Math.sqrt(pixelSq/n),
  oldAnkleErrorM:old.maxAnkle,oldGripErrorM:old.maxGrip,
  contactClocksIdentical:true,
  projectedJointDeltaPx:Object.fromEntries(jointNames.map((name,j)=>[name,{peak:peaks[j],rms:Math.sqrt(squares[j]/result.frames)}])),
  prepPelvisDropM:Math.max(...result.summaries.map((row,i)=>(old.summaries[i].byPhase.windup.minY-row.byPhase.windup.minY))),
  recoveryPelvisDropM:Math.max(...result.summaries.map((row,i)=>(old.summaries[i].byPhase.recovery.minY-row.byPhase.recovery.minY))),
  oldPeakVisualTorsoPitch:Math.max(...old.summaries.map(row=>row.anglesMax)),
  newPeakVisualTorsoPitch:Math.max(...result.summaries.map(row=>row.anglesMax)),
  oldPeakVisualTorsoBank:Math.max(...old.summaries.map(row=>row.bankMax)),
  newPeakVisualTorsoBank:Math.max(...result.summaries.map(row=>row.bankMax)),
  visualPelvisYawPeak:Math.max(...result.summaries.map(row=>row.visualPelvisYawMax))
 };
 assert(comparison.newMeanChestHeadLead>.05,'no meaningful staging separation achieved');
}
delete result.samples;
console.log(JSON.stringify({...result,comparison},null,2));
