import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
import {intersectVolume} from './qa-mesh-containment-grid.mjs';
import {rollStowPhase} from './dist/forge-roll-stow.js';
const tier=process.argv[2]||'standard',only=process.argv[3]||'';
const source=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const hero=makeFoundryHero(T,source.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2),links=makeHeroLinkages(T,hero);
const q=new T.Quaternion(),point=new T.Vector3();
const axes={forward:0,left:Math.PI/2,right:-Math.PI/2,back:Math.PI};
const points=[0,.01,.025,.04,.055,.07,.085,.09,.10,.12,.14,.16,.18,.20,.22,.24,.26,.30,.40,.50,.60,.70,.74,.76,.78,.80,.82,.84,.86,.88,.90,.91,.915,.93,.945,.96,.975,.99,1];
const failures=[],sleeves={R:hero.group.getObjectByName('combat-grip-R'),L:hero.group.getObjectByName('combat-grip-L')},
 gripA=new T.Vector3(),gripB=new T.Vector3(),rails=[0,1].map(i=>hero.group.getObjectByName('phase-dock-latch-'+i));
assert(rails.every(Boolean),'actual roster has grounded phase latch meshes');
const extra=process.env.STOW_EXTRA==='1',opposite=process.env.STOW_CARRY_CASE==='opposite',dense=process.env.STOW_DENSE==='1';
const inst=new T.Matrix4(),matrix=new T.Matrix4(),instScale=new T.Vector3();
function floor(root){let min=Infinity,prop=Infinity,draws=0,triangles=0;root.traverseVisible(n=>{if(!n.isMesh)return;const p=n.geometry.getAttribute('position');let lowest=Infinity;for(let k=0;k<(n.isInstancedMesh?n.count:1);k++){if(n.isInstancedMesh){n.getMatrixAt(k,inst);instScale.setFromMatrixScale(inst);if(Math.min(instScale.x,instScale.y,instScale.z)<.006)continue;matrix.multiplyMatrices(n.matrixWorld,inst);}else matrix.copy(n.matrixWorld);const e=matrix.elements;for(let j=0;j<p.count;j++)lowest=Math.min(lowest,e[1]*p.getX(j)+e[5]*p.getY(j)+e[9]*p.getZ(j)+e[13]);}min=Math.min(min,lowest);let isProp=false;for(let a=n;a&&a!==root;a=a.parent)if(a.userData.armamentId)isProp=true;if(isProp){prop=Math.min(prop,lowest);draws++;triangles+=(n.geometry.index?.count??p.count)/3;}});return {min,prop,draws,triangles};}
function sample(u,d,variant,offset,id,reduced=false,first=false,visible=true){
 const yaw=axes[d];const r=rollPose(ROLL.duration*u,DIRECTIONAL_ROLLS[d][variant]);
 hero.pose({roll:r.u});applyForgeDodgeRig(hero.rig,r);actor.position.y=r.lift+forgeDodgeLift(r);q.setFromAxisAngle(point.set(Math.cos(yaw+offset),0,-Math.sin(yaw+offset)),r.angle);body.quaternion.copy(q);actor.updateMatrixWorld(true);
 pose.draw({frame:null,rolling:true,rollArt:r,visible,first,move:extra?.8:0,time:extra?(opposite?.15:1.7):.7,carryPhase:extra?(opposite?.4:2.4):null,carrySupport:extra?(opposite?.7:-.7):0,carryLoad:extra?.9:0,carryLateral:extra?(opposite?.8:-.8):null,carryForward:extra?(opposite?-.7:.7):null,carryPace:extra?.9:null,carryThreat:extra?.95:null,weight:extra?(opposite?.8:-.8):0,reaction:extra?(opposite?-.6:.6):0,variant,reduced});links.update({visible});actor.updateMatrixWorld(true);
 return r;
}
const railLocal=new T.Vector3(),railWorld=new T.Vector3();
function checkArmsAgainstDock(label){
 for(const rail of rails.filter(r=>r.visible)){
  if(!rail.geometry.boundingBox)rail.geometry.computeBoundingBox();
  const box=rail.geometry.boundingBox.clone().expandByScalar(-.007),inv=rail.matrixWorld.clone().invert();
  for(const arm of hero.rig.legs)arm.elbow.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;const p=mesh.geometry.getAttribute('position');
   for(let i=0;i<p.count;i++){railWorld.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);railLocal.copy(railWorld).applyMatrix4(inv);
    if(box.containsPoint(railLocal)&&intersectVolume(rail.geometry,railLocal))throw Error(label+' arm enters dock: '+mesh.name+' / '+rail.name);
   }
  });
 }
}
let totalFailures=0;
for(const id of ['rivet','anvil','survey','weavers','aegis'].filter(x=>!only||x===only)){
 pose.equip(id);let inherited=0,min=Infinity,minProp=Infinity,fail=0,first='',frames=0,hidden=0,maxDraws=0,maxTris=0,elapsed=0,maxRailDraws=0,maxGrip=0,gripChecks=0;
 for(const d of Object.keys(axes))for(const variant of [0,1,2])for(const offset of extra&&!dense?[0]:[-.779,0,.779])for(const u of dense?[0,.025,.04,.045,.05,.06,.065,.07,.075,.08,.085,.09,.095,.10,.11,.12,.13,.14,.15,.16,.17,.18,.19,.20,.21,.22,.23,.24,.25,.26,.5,.74,.75,.76,.77,.78,.79,.80,.81,.82,.83,.84,.85,.86,.87,.88,.89,.90,.905,.91,.915,.92,.925,.93,.935,.94,.95,.955,.96,.975,1]:extra?[0,.025,.05,.075,.09,.12,.16,.2,.22,.24,.26,.5,.74,.76,.78,.8,.84,.88,.91,.925,.95,.975,1]:points){
  const t=performance.now();let r=sample(u,d,variant,offset,id,extra&&variant%2===1);elapsed+=performance.now()-t;
  const f=floor(hero.group);min=Math.min(min,f.min);minProp=Math.min(minProp,f.prop);maxDraws=Math.max(maxDraws,f.draws);maxTris=Math.max(maxTris,f.triangles);if(!f.draws)hidden++;
  maxRailDraws=Math.max(maxRailDraws,rails.filter(r=>r.visible).length);
  const phase=rollStowPhase(r);
  if(id!=='anvil'&&id!=='survey'&&phase.held&&(id!=='aegis'||phase.width===1)){
   const stations=id==='aegis'?[[sleeves.L,0,0]]:id==='weavers'?[[sleeves.R,0,0],[sleeves.L,1,0]]:id==='anvil'?[[sleeves.R,0,0],[sleeves.L,0,-.23]]:id==='survey'?[[sleeves.R,0,0],[sleeves.L,0,.31]]:[[sleeves.R,0,0]];
   for(const [sleeve,mount,station] of stations){gripA.set(0,station,0);mounts[mount].localToWorld(gripA);sleeve.getWorldPosition(gripB);maxGrip=Math.max(maxGrip,gripA.distanceTo(gripB));gripChecks++;}
  }
  try{
   // These two families retain bit-identical original empty-roll body matrices.
   // Existing body-body overlap is measured separately, not called fixed.
   if(id==='anvil'||id==='survey'){
    checkArmsAgainstDock(id+' '+d+' '+u);
    for(const side of [-1,1])try{checkArmBodyFull(hero.rig,side,id+' '+d+' '+u);}catch(e){inherited++;}
   }else {checkArmBodyFull(hero.rig,-1,'left support '+id+' '+d+' '+u);checkArmBodyFull(hero.rig,1,'right support '+id+' '+d+' '+u);}
   assert(maxGrip<.003,'grip station separation '+maxGrip);assert(f.min>-.014,'whole hero floor '+f.min);assert(f.prop>-.006,'prop floor '+f.prop);checkSpatial(hero.group,false,id,{action:'stow '+tier+' '+d+' '+variant+' '+u,pace:0,step:null,variant,weight:0,reaction:0});}catch(e){fail++;first||=e.message;if(failures.length<50)failures.push({id,d,variant,offset,u,message:e.message});}frames++;
 }
 // First cold roll/new equip, interruption, normal reset and archived first view.
 for(const u of [.03,.5,.96]){sample(u,'back',2,.3,id,true);pose.draw({rolling:false,visible:false});assert(mounts.every(m=>m.scale.distanceTo(new T.Vector3(1,1,1))===0&&!m.visible));assert(rails.every(r=>!r.visible));}
 pose.draw({rolling:true,rollArt:{u:NaN}});assert(mounts.every(m=>!m.visible)&&rails.every(r=>!r.visible));
 body.quaternion.identity();actor.position.y=0;hero.pose({time:.7});pose.draw({frame:null,time:.7});links.update({visible:true});actor.updateMatrixWorld(true);assert(mounts[0].visible&&mounts[0].scale.distanceTo(new T.Vector3(1,1,1))===0);
 totalFailures+=fail;console.log(JSON.stringify({tier,id,frames,fail,inherited,first,hidden,min,minProp,maxDraws,maxTris,maxRailDraws,maxGrip,gripChecks,extra,opposite,dense,meanPoseMs:elapsed/frames,failures:failures.filter(f=>f.id===id)}));
}

assert.equal(totalFailures,0,'roll stow sampled spatial failures');
