// Actual Three.js roster + new original props; no browser/GPU claim.
// Compare exact grip stations and sampled prop/body containment against the
// prior family's model at identical pose landmarks. A parity probe flags
// candidate mesh-volume intersections; it is not continuous collision proof.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadAuditRoster} from './qa-arsenal-roster-tier.mjs';
import {hydrateAuditProps} from './qa-arsenal-packets.mjs';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL,arsenalMoves} from './dist/arsenal-registry.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {ALL_SPELLS,visualSpellPending} from './dist/aoe-protocols.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
const tier=process.argv[2]??'standard',filter=process.env.IRON_ARSENAL_IDS?.split(',');
await hydrateAuditProps(T,filter);
const {result:roster,heroTriangles}=await loadAuditRoster(tier);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,390/844,.1,122);
scene.add(hero.group,camera);const pose=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail);camera.add(pose.viewmodel);
const gait=makeGait(),feet=buildFootIK(T,hero.rig),footwork=makeForgeFootwork(),cast=makeForgeCastArt();
const tmp=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3();
const gripCheck=(family)=>{
 const [main,secondary]=hero.group.children.slice(-2),r=hero.rig.legs.find(a=>a.s===1),l=hero.rig.legs.find(a=>a.s===-1),right=r.elbow.getObjectByName('combat-grip-R'),left=l.elbow.getObjectByName('combat-grip-L');let err=0,minDot=1,stations=0;
 const check=(w,owner,y=0,alongX=false)=>{assert(w.visible);w.getWorldPosition(tmp);owner.localToWorld(p.set(0,y,0));err=Math.max(err,tmp.distanceTo(p));owner.getWorldQuaternion(q);w.getWorldQuaternion(q2);a.set(alongX?1:0,alongX?0:1,0).applyQuaternion(q);b.set(0,1,0).applyQuaternion(q2);minDot=Math.min(minDot,a.dot(b));stations++;};
 check(family==='aegis'?left:right,main,0,family==='aegis');if(family==='anvil'||family==='survey')check(left,main,family==='anvil'?-.23:.31);else if(family==='weavers')check(left,secondary);
 assert(err<.003,`${family} actual grip station error ${err}`);assert(minDot>.999,`${family} cuff axis mismatch ${minDot}`);return {err,minDot,stations};
};
const run=(family,id,sample)=>{
 const {frame,pace,time,phaseProgress,castId}=sample;pose.equip(family,id);const walkState={x:0,z:0,heading:.17};gait.reset(walkState);footwork.reset();cast.reset();
 if(pace>0&&process.env.IRON_REAL_GAIT_QA==='1'){for(let k=0;k<45;k++){const dx=pace*.036*Math.sin(k*.27),dz=pace*.055;walkState.x+=dx;walkState.z+=dz;gait.step(walkState,1/60,dx,dz,false);}}
 hero.group.position.set(walkState.x,0,walkState.z);hero.group.rotation.y=.17;
 hero.pose({phase:process.env.IRON_REAL_GAIT_QA==='1'?gait.data.stride:2.4,move:process.env.IRON_REAL_GAIT_QA==='1'?gait.data.move:pace,time,strideBalance:!frame});
 const stance={x:0,z:0,crouch:0,turn:0};let stanceY=0,stanceTurn=0,leanX=0,leanZ=0;
 if(frame&&sampleForgeStance(frame,stance)){
  hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;stanceTurn=stance.turn*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
  const before=hero.rig.hips.position.y,ground=footwork.sample(frame,gait.data,.17,1/60),delta=feet?.(ground,.17,stance.crouch)??0;
  const u=phaseProgress*phaseProgress*(3-2*phaseProgress),blend=frame.phase==='windup'?u:frame.phase==='recovery'?1-u:1;
  stanceY=delta+(hero.rig.hips.position.y-before-delta)*blend;
 }
 let castArt=null;
 if(castId){const spec=ALL_SPELLS[castId];castArt=cast.sample(visualSpellPending({id:castId,left:spec.windup*(1-phaseProgress)}));const c=castArt.channels;leanX=c[0];leanZ=c[2];hero.rig.torso.rotation.y+=c[1];hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;}
 pose.draw({frame,move:pace,time,stanceX:stance.x,stanceZ:stance.z,stanceY,stanceTurn,leanX,leanZ,castArt,variant:sample.variant??0});scene.updateMatrixWorld(true);
 const grips=gripCheck(family);let collision=null,components=null;
 if(process.env.IRON_SKIP_MESH_QA!=='1'){try{const collect=process.env.IRON_COMPONENT_QA==='1'?new Set():null;checkSpatial(hero.group,false,family,{collect,pace,step:{phase:frame?.phase??'idle',phaseProgress},variant:sample.variant??0,weight:0,reaction:0,action:id+' '+(frame?.move?.action??castId??'ready')});if(collect?.size){components=[...collect];collision=components.join('; ');}}catch(e){collision=e.message;}}
 const prop=pose.traceProp();assert(prop&&prop.userData.armamentId===id,`wrong mounted asset ${id}`);return {collision,components,...grips};
};
let count=0,grips=0,maxError=0,minDot=1,geometryRows=[];const rows=[];
for(const item of NEW_ARSENAL.filter(x=>!filter||filter.includes(x.id))){
 const props=[createArsenalProp(T,item.id),...(item.family==='weavers'?[createArsenalProp(T,item.id,{mirror:true})]:[])];let triangles=0,meshes=0,depth=0;
 for(const prop of props){const box=new T.Box3().setFromObject(prop);const sz=box.getSize(new T.Vector3());depth=Math.max(depth,sz.z);assert(sz.x>0&&sz.y>0&&sz.z>.025);prop.traverse(o=>{if(!o.isMesh)return;meshes++;const a=o.geometry.getAttribute('position');assert(a.array.every(Number.isFinite));triangles+=(o.geometry.index?.count??a.count)/3;});}
 assert(triangles>400);assert(meshes<=30); geometryRows.push({id:item.id,triangles,meshes,depth});
 const samples=[{frame:null,pace:0,time:.4,phaseProgress:0},{frame:null,pace:.8,time:.8,phaseProgress:0}];
 if(item.spells){for(const castId of item.spells)for(const phaseProgress of [.28,.67,.87])samples.push({frame:null,pace:0,time:.55,phaseProgress,castId});}
 else for(const move of arsenalMoves(item.id).filter(m=>process.env.IRON_SIGNATURE_ONLY!=='1'||m.arsenalGesture))for(const phase of ['windup','active','recovery'])for(const phaseProgress of (process.env.IRON_DENSE_MOUNT_QA==='1'?[.05,.15,.35,.55,.75,.95]:[.25,.65,.9]))for(const variant of (process.env.IRON_VARIANT_MOUNT_QA==='1'?[0,1,2]:[0]))for(const pace of (process.env.IRON_REAL_GAIT_QA==='1'?[0,.45]:[0]))samples.push({frame:{move,phase,phaseProgress,presentationVariant:variant},pace,time:.52,phaseProgress,variant});
 const failures=[],oldFailures=[];
 for(const sample of samples){
  const old=run(item.family,item.family,{...sample,frame:sample.frame&&{...sample.frame,move:FORGE_MOVES[item.family].find(m=>m.action===sample.frame.move.action)}}),actual=run(item.family,item.id,sample);
  maxError=Math.max(maxError,actual.err);minDot=Math.min(minDot,actual.minDot);grips+=actual.stations;count++;
  if(old.collision)oldFailures.push(old.collision);if(actual.collision){const oldBodies=new Set((old.components??[]).map(x=>x.split(' enters ')[1]));failures.push({message:actual.collision,inheritedPossible:!!old.collision,components:actual.components,oldComponents:old.components,newBodies:actual.components?.filter(x=>!oldBodies.has(x.split(' enters ')[1]))??null});}
 }
 rows.push({id:item.id,family:item.family,samples:samples.length,oldFailures:oldFailures.length,flags:failures.length,newOnly:failures.filter(x=>!x.inheritedPossible).length,flagsDetail:failures});
 console.error(item.id,rows.at(-1).flags,rows.at(-1).newOnly);
}
const result={tier,heroTriangles,count,grips,maxError,minDot,geometryRows,rows};console.log(JSON.stringify(result,null,2));
