// Denser actual transformed Standard/Ultra grip/cuff/prop probes for the
// selected elbow-pole fixes. The known old Rivet Cleave .55 frame is included.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {buildFootIK,makeGait} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
const selected=['rivet-sweep','rivet-cleave','weavers-cross','weavers-double'];
const specs=Object.values(FORGE_MOVES).flat().filter(m=>selected.includes(m.action));
const deep=process.env.IRON_POLE_MESH_STRESS==='1';
const tiers=['standard','ultra'],summary=[];
const read=async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const point=new T.Vector3(),grip=new T.Vector3();
for(const tier of tiers){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',read,tier),hero=makeFoundryHero(T,asset),world=new T.Group();world.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),links=makeHeroLinkages(T,hero),
  solve=buildFootIK(T,hero.rig),gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0};
 let checked=0,maxGrip=0;
 const failures=[];
 for(const move of specs){
  if(process.env.IRON_VARIANT_FILTER&&!process.env.IRON_VARIANT_FILTER.includes(move.action))continue;
  pose.equip(move.id);
  const phase='active',n=0;
  for(const p of (deep?[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95]:[.15,.25,.35,.45,.55,.65,.75]))for(const pace of [0,.8])for(const load of [0,1]){
   const weight=Math.cos(p*6.6)*load,reaction=-.8*load;
   const frame={move,phase,phaseProgress:p,presentationVariant:n,yaw:0};
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:pace,phase:2.4,time:.61,grounded:true,strideBalance:false});
   gait.reset({x:0,z:0,heading:0});gait.data.move=pace;foot.reset();
   sampleForgeStance(frame,stance);
   hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
   const g=foot.sample(frame,gait.data,0),authored=hero.rig.hips.position.y,crouch=solve(g,0,stance.crouch)??0;
   const blend=1;
   const stanceY=crouch+(hero.rig.hips.position.y-authored-crouch)*blend;
   const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});
   links.update();
   world.updateMatrixWorld(true);
   try{checkSpatial(hero.group,false,move.id,{pace,step:frame,variant:n,weight,reaction,action:move.action+(move.charged?' charged':move.combo?' linked':'')});}
   catch(e){failures.push({tier,action:move.action,name:move.name,phase,p,n,error:e.message});}
   const [main,secondary]=hero.group.children.filter(v=>v.children?.some(a=>a.userData?.armamentId)).slice(-2);
   // Mount nodes in the actual hero always retain the same final slots;
   // use their indices if linkage batches are appended later.
   for(const arm of hero.rig.legs){
    const hand=arm.elbow.getObjectByName(arm.s>0?'combat-grip-R':'combat-grip-L');
    if(!hand?.visible)continue;
    const isPair=move.id==='weavers'&&arm.s<0;
    const station=(arm.s<0?(move.id==='survey'?.31:move.id==='anvil'?-.23:0):0);
    const prop=isPair?secondary:main;
    assert(prop,'missing prop mount');
    hand.getWorldPosition(point);prop.localToWorld(grip.set(0,station,0));
    maxGrip=Math.max(maxGrip,point.distanceTo(grip));assert(point.distanceTo(grip)<.003);
   }
   checked++;
  }
 }
 summary.push({tier,checked,maxGrip,failures});
}
console.log(JSON.stringify(summary,null,2));
assert(summary.every(s=>s.failures.length===0),'dense active transformed mesh interference; inspect exact fixture');
