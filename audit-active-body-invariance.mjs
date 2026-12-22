import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const here=new URL('./dist/',import.meta.url);
const idx=process.argv.indexOf('--reference');
if(idx<0)throw Error('Pass --reference <prior build directory>');
const reference=pathToFileURL(resolve(process.argv[idx+1],'dist')+'/');
const detail=process.env.IRON_ROSTER_DETAIL||'standard';
async function examine(base){
 const get=file=>import(new URL(file,base));
 const [T,roster,GLTF,runtime,gaitLib,footLib,stanceLib,poseLib,armory,core,movesLib,links,charges,iso]=await Promise.all([
 'vendor/three.module.min.js','roster-assets.js','vendor/addons/loaders/GLTFLoader.js','roster-runtime.js','foot-gait.js','forge-footwork.js','forge-stance.js','combat-pose.js','combat-art.js','combat-core.js','forge-moves.js','forge-combos.js','forge-charge.js','isometric.js'
 ].map(get));
 const rosterHero=await roster.readRosterAsset(new GLTF.GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},detail);
 const hero=runtime.makeFoundryHero(T,rosterHero),world=new T.Scene(),root=new T.Group();
 world.add(root);root.add(hero.group);
 const pose=poseLib.makeCombatPose(T,hero.rig,armory.createArmament,armory.poseArmamentDetail);
 const gait=gaitLib.makeGait(),footwork=footLib.makeForgeFootwork(),solve=gaitLib.buildFootIK(T,hero.rig),stance={};
 const baseMoves=Object.values(movesLib.FORGE_MOVES).flat(),moves=[...baseMoves,...baseMoves.map(m=>links.forgeFollowupFor(m.action).move),...Object.keys(movesLib.FORGE_MOVES).map(id=>charges.forgeChargedMoveFor(id))];
 const screen=iso.isoFrame({x:0,z:0,aspect:390/844,target:{x:0,z:2},zoom:145});
 const records=[],jointNames=['hips','torso','head','shoulder_L','shoulder_R','elbow_L','elbow_R','knee_L','knee_R','ankle_L','ankle_R'];
 const joints=jointNames.map(id=>hero.group.getObjectByName(id)),vec=new T.Vector3(),temp=new T.Vector3(),quat=new T.Quaternion();
 let maxGrip=0,maxAnkle=0,activeCpu=0,activeCpuSamples=0;
 for(const spec of moves.filter(m=>!process.env.IRON_ACTIONS||process.env.IRON_ACTIONS.split(',').includes(m.action)))for(const variant of [0,1,2])for(const pace of [0,.8])for(const load of [0,1]){
  const heading=.71;
  gait.reset({x:0,z:0,heading});gait.data.move=pace;footwork.reset();root.rotation.y=heading;pose.equip(spec.id);
  const actor=core.createCombatant('player');assert(core.startAttack(actor,spec,heading));
  while(actor.attack){
   const frame=core.advanceCombat(actor,1/60);frame.presentationVariant=variant;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({phase:2.4,move:pace,time:frame.t,strideBalance:false});
   const y0=hero.rig.hips.position.y;
   stanceLib.sampleForgeStance(frame,stance);
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const turn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
   const contact=footwork.sample(frame,gait.data,heading,1/60);
   let y=solve(contact,heading,stance.crouch)??0;
   const p=frame.phaseProgress,e=p*p*(3-2*p);
   y+=(hero.rig.hips.position.y-y0-y)*(frame.phase==='windup'?e:frame.phase==='active'?1:1-e);
   const weight=load*Math.cos(p*6.6),reaction=load*(frame.phase==='active'?-.8:frame.phase==='recovery'?-.4:0),
    leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   const cpuStart=performance.now();
   pose.draw({frame,move:pace,time:frame.t,variant,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn});
   const spent=performance.now()-cpuStart;
   if(frame.phase!=='active')continue;
   activeCpu+=spent;activeCpuSamples++;
   const [lead,pair]=hero.group.children.slice(-2);
   const props=[lead,...(spec.id==='weavers'?[pair]:[])];
   const read=m=>[...m.getWorldPosition(vec).toArray(),...m.getWorldQuaternion(quat).toArray()];
   const mounts=props.map(read),projected=joints.map(j=>{
    j.getWorldPosition(vec);const p=iso.isoScreen(screen,vec);return [p.x*195,p.y*422];
   });
   const checkGrip=(side,mount,offset=0)=>{
    const leg=hero.rig.legs.find(l=>l.s===side),palm=leg.elbow.getObjectByName('combat-grip-'+(side<0?'L':'R'));
    palm.getWorldPosition(vec);mount.localToWorld(temp.set(0,offset,0));maxGrip=Math.max(maxGrip,vec.distanceTo(temp));
   };
   checkGrip(spec.id==='aegis'?-1:1,lead);
   if(spec.id==='survey'||spec.id==='anvil')checkGrip(-1,lead,spec.id==='survey'?.31:-.23);
   else if(spec.id==='weavers')checkGrip(-1,pair);
   for(const leg of hero.rig.legs){
    const f=contact.feet.find(f=>f.side===leg.s);leg.ankle.getWorldPosition(vec);
    maxAnkle=Math.max(maxAnkle,vec.distanceTo(temp.set(f.x,.163+f.y,f.z)));
   }
   records.push({action:spec.action,name:spec.name,variant,pace,load,t:frame.t,p:frame.phaseProgress,canHit:frame.canHit,strikeIndex:frame.strikeIndex,mounts,projected,gain:pose.activeGainAudit?.()??0});
  }
 }
 return {records,maxGrip,maxAnkle,jointNames,activeCpuMs:activeCpu/activeCpuSamples};
}
const [old,now]=await Promise.all([examine(reference),examine(here)]);
assert.equal(old.records.length,now.records.length);
let maxMountDelta=0,maxMountAngle=0,maxHitMountDelta=0,worst={},hitWorst={},pixelSq=0,nPixels=0,peakPixel=0,hitTicks=0,maxExtraStep=0,stepWorst={},prevOffset=null,prevRecord=null;
const byAction={};
for(const [i,next] of now.records.entries()){
 const prev=old.records[i];
 for(const key of ['action','name','variant','pace','load','t','p','canHit','strikeIndex'])assert.equal(next[key],prev[key],key+' simulation mismatch');
 const d=byAction[next.action]??={maxMountDelta:0,maxHitMountDelta:0,maxMountAngle:0,peakPixel:0};
 for(const [j,m] of next.mounts.entries()){
  const q=prev.mounts[j],delta=Math.hypot(...m.slice(0,3).map((x,k)=>x-q[k]));
  const dot=Math.abs(m.slice(3).reduce((v,x,k)=>v+x*q[k+3],0)),angle=2*Math.acos(Math.min(1,dot));
  if(delta>maxMountDelta){maxMountDelta=delta;worst={action:next.action,p:next.p,pace:next.pace,load:next.load,variant:next.variant,delta};}
  maxMountAngle=Math.max(maxMountAngle,angle);d.maxMountDelta=Math.max(d.maxMountDelta,delta);d.maxMountAngle=Math.max(d.maxMountAngle,angle);
  if(next.canHit){
   if(delta>maxHitMountDelta){maxHitMountDelta=delta;hitWorst={action:next.action,p:next.p,pace:next.pace,load:next.load,variant:next.variant,delta};}
   d.maxHitMountDelta=Math.max(d.maxHitMountDelta,delta);
  }
 }
 if(next.canHit)hitTicks++;
 const offsets=[];
 for(const [j,p] of next.projected.entries()){
  const q=prev.projected[j],dx=p[0]-q[0],dy=p[1]-q[1],px=Math.hypot(dx,dy);offsets.push([dx,dy]);peakPixel=Math.max(peakPixel,px);d.peakPixel=Math.max(d.peakPixel,px);pixelSq+=px*px;nPixels++;
 }
 if(prevRecord&&next.action===prevRecord.action&&next.name===prevRecord.name&&next.variant===prevRecord.variant&&next.pace===prevRecord.pace&&next.load===prevRecord.load&&Math.abs(next.t-prevRecord.t-1/60)<1e-7){
  for(let j=0;j<offsets.length;j++){
   const d=Math.hypot(offsets[j][0]-prevOffset[j][0],offsets[j][1]-prevOffset[j][1]);
   if(d>maxExtraStep){maxExtraStep=d;stepWorst={action:next.action,p:next.p,pace:next.pace,load:next.load,variant:next.variant,joint:now.jointNames[j],gain:next.gain,previousGain:prevRecord.gain,offset:offsets[j],previousOffset:prevOffset[j]};}
  }
 }
 prevOffset=offsets;prevRecord=next;
}
const summary={detail,activeSamples:now.records.length,hitTicks,maxMountDelta,maxHitMountDelta,maxMountAngle,worst,hitWorst,maxGrip:now.maxGrip,maxAnkle:now.maxAnkle,oldActivePoseCpuMs:old.activeCpuMs,newActivePoseCpuMs:now.activeCpuMs,maxExtraProjectedStepPx:maxExtraStep,stepWorst,peakProjectedJointDeltaPx:peakPixel,rmsProjectedJointDeltaPx:Math.sqrt(pixelSq/nPixels),byAction};
console.log(JSON.stringify(summary,null,2));
assert(now.maxGrip<.003&&now.maxAnkle<.019);
assert(maxMountAngle<.00001,'actual mount quaternion changed');
assert(maxMountDelta<.002,'actual mount position drift beyond 2mm');
assert(maxExtraStep<3.5,'body-only active gain introduced a visible step: '+maxExtraStep);
