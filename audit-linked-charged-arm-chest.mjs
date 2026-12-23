// Read-only baseline diagnostic, no active animation changes. Compare occupied
// elbow/sleeve vs nonadjacent chest and prop/grip on linked/charged actions.
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {buildFootIK,makeGait} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {checkArmChestFull} from './qa-arm-chest-full.mjs';
import {checkSpatial} from './qa-mesh-containment-grid.mjs';
const support=process.env.IRON_ARM_SUPPORT==='1'?(await import('./dist/forge-support-balance.js').catch(()=>({}))).applyForgeSupportBalance:null;
const tier=process.argv[2]||'standard';
const source=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const hero=makeFoundryHero(T,source.praetor),world=new T.Group();world.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2),links=makeHeroLinkages(T,hero),solve=buildFootIK(T,hero.rig),gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0};
const sleeves={L:hero.group.getObjectByName('combat-grip-L'),R:hero.group.getObjectByName('combat-grip-R')},a=new T.Vector3(),b=new T.Vector3();
const ids=['anvil','survey','weavers'],specs=[];
for(const id of ids){for(const m of FORGE_MOVES[id])specs.push({move:m,kind:'base'});for(const m of FORGE_MOVES[id])specs.push({move:forgeFollowupFor(m.action).move,kind:'link',source:m.action});specs.push({move:forgeChargedMoveFor(id),kind:'charge'});}
const rows=[];let start=performance.now();
for(const {move,kind,source} of specs){
 pose.equip(move.id);
 for(const phase of ['windup','active','recovery']){
  const points=phase==='active'?[move.contactFrom,(move.contactFrom+move.contactTo)*.5,move.contactTo]:[.15,.50,.85];
  for(const p of points)for(const variant of kind==='base'?[0]:[0,1,2])for(const pace of [0,.8]){
   const weight=Math.cos(p*6.6)*.8,reaction=phase==='recovery'?-.4:0,frame={move,phase,phaseProgress:p,presentationVariant:variant,yaw:0};
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:pace,phase:2.4,time:.61,grounded:true,strideBalance:false});
   gait.reset({x:0,z:0,heading:0});gait.data.move=pace;foot.reset();
   sampleForgeStance(frame,stance);hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
   const g=foot.sample(frame,gait.data,0),authored=hero.rig.hips.position.y;
   if(phase!=='active'&&support?.(stance,g,0,0,0,frame)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
   const crouch=solve(g,0,stance.crouch)??0;
   const ease=p*p*(3-2*p),blend=phase==='active'?1:phase==='windup'?ease:1-ease;
   const stanceY=crouch+(hero.rig.hips.position.y-authored-crouch)*blend,leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});
   links.update();world.updateMatrixWorld(true);
   const sideHits={};for(const side of [-1,1])try{checkArmChestFull(hero.rig,side,'');sideHits[side<0?'L':'R']=null;}catch(e){sideHits[side<0?'L':'R']=e.message.trim();}
   let propHit=null;try{checkSpatial(hero.group,false,move.id,{pace,step:frame,variant,weight,reaction,action:move.action});}catch(e){propHit=e.message;}
   let maxGrip=0;const stations=move.id==='weavers'?[[sleeves.R,0,0],[sleeves.L,1,0]]:move.id==='anvil'?[[sleeves.R,0,0],[sleeves.L,0,-.23]]:[[sleeves.R,0,0],[sleeves.L,0,.31]];
   for(const [sleeve,mount,station] of stations){a.set(0,station,0);mounts[mount].localToWorld(a);sleeve.getWorldPosition(b);maxGrip=Math.max(maxGrip,a.distanceTo(b));}
   rows.push({id:move.id,action:move.action,kind,source,phase,p,variant,pace,sideHits,propHit,maxGrip});
  }
 }
 console.error('done',kind,move.action);
}
const base=new Map(rows.filter(r=>r.kind==='base').map(r=>[[r.action,r.phase,r.p,r.pace].join('|'),r]));
const summaries={};
for(const r of rows){
 const k=[r.id,r.kind,r.action].join('|'),s=summaries[k]??=( {id:r.id,kind:r.kind,action:r.action,source:r.source,samples:0,armL:0,armR:0,anyArm:0,prop:0,maxGrip:0,novelL:0,novelR:0,phase:{windup:{n:0,arm:0,prop:0},active:{n:0,arm:0,prop:0},recovery:{n:0,arm:0,prop:0}},examples:[]});
 s.samples++;if(r.sideHits.L)s.armL++;if(r.sideHits.R)s.armR++;const any=!!(r.sideHits.L||r.sideHits.R);if(any)s.anyArm++;if(r.propHit)s.prop++;s.maxGrip=Math.max(s.maxGrip,r.maxGrip);
 const pp=s.phase[r.phase];pp.n++;if(any)pp.arm++;if(r.propHit)pp.prop++;
 if(r.kind!=='base'){
  const old=base.get([r.action,r.phase,r.p,r.pace].join('|'));
  if(old){if(r.sideHits.L&&!old.sideHits.L)s.novelL++;if(r.sideHits.R&&!old.sideHits.R)s.novelR++;}
 }
 if((any||r.propHit)&&s.examples.length<4)s.examples.push(r);
}
console.log(JSON.stringify({tier,samples:rows.length,runtimeMs:performance.now()-start,summaries:Object.values(summaries),rows},null,2));
