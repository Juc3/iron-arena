import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const roster=await loadRoster(()=>{},async u=>{
 const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
});
const hero=makeFoundryHero(T,roster.praetor);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,390/844,.1,122);
scene.add(hero.group,camera);camera.add(pose.viewmodel);
const worldMain=hero.group.children.at(-2),worldPair=hero.group.children.at(-1);
const arm=(side)=>hero.rig.legs.find(a=>a.s===side);
const hand=(side)=>arm(side).elbow.getObjectByName(side===1?'combat-grip-R':'combat-grip-L');
const p=new T.Vector3(),q=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3(),cuff=new T.Vector3(),
 foreSocket=new T.Vector3(0,-.335,.042),angleA=new T.Quaternion(),angleB=new T.Quaternion();
const sleeves={anvil:-.23,survey:.31};
let samples=0,maxGap=0,minAxis=1,maxStep=0,minCuff=Infinity,maxCuff=0,minJoint=Infinity,maxJoint=0;
function checkContact(glove,prop,station,alongX){
 const expected=prop.localToWorld(p.set(0,station,0));
 const actual=glove.getWorldPosition(q);
 const distance=expected.distanceTo(actual);
 maxGap=Math.max(maxGap,distance);assert(distance<.003,'glove must remain seated on its prop station');
 const tool=prop.getWorldQuaternion(angleA),pose=glove.getWorldQuaternion(angleB);
 const axis=p.set(alongX?1:0,alongX?0:1,0).applyQuaternion(tool);
 const normal=q.set(0,1,0).applyQuaternion(pose);
 const alignment=axis.dot(normal);
 minAxis=Math.min(minAxis,alignment);assert(alignment>.999,'glove follows grip axis');
 samples++;
 return tool.invert().multiply(pose).clone();
}
for(const id of Object.keys(WEAPONS)){
 const move=WEAPONS[id],lead=id==='aegis'?-1:1;
 pose.equip(id);
 const paths=[];
 for(let variant=0;variant<3;variant++){
  const fighter=createCombatant('grip-'+variant);assert(startAttack(fighter,move,0));
  const tracks=[],prior=new Map();
  for(let i=0,ticks=Math.ceil(move.duration*60)+2;i<ticks;i++){
   const frame=advanceCombat(fighter,1/60),t=i/60;
   const weight=Math.sin(t*7.1),reaction=(variant===1?-.95:.95)*Math.exp(-Math.abs(t-move.windup-.03)*12);
   hero.group.position.set(.25,.1,-.6);hero.group.rotation.y=i*.035;
   hero.pose({move:.74,phase:i*.18,time:t});
   const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
   hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   pose.draw({frame,variant,time:t,move:.74,weight,reaction,leanX,leanZ,staged:false});
   scene.updateMatrixWorld(true);
   const add=(side,owner,station,alongX=false)=>{
    const rig=arm(side),glove=hand(side),relative=checkContact(glove,owner,station,alongX);
    rig.elbow.localToWorld(cuff.copy(foreSocket));
    const gap=cuff.distanceTo(glove.getWorldPosition(p));
    minCuff=Math.min(minCuff,gap);maxCuff=Math.max(maxCuff,gap);
    rig.shoulder.getWorldPosition(upper);rig.elbow.getWorldPosition(lower);
    const elbow=T.MathUtils.radToDeg(upper.sub(lower).angleTo(cuff.sub(lower)));
    minJoint=Math.min(minJoint,elbow);maxJoint=Math.max(maxJoint,elbow);
    assert(gap>.075&&gap<.149,'cuff must approach the glove without occupying the sleeve');
    assert(elbow>32&&elbow<174,'hand solver must respect its articulated reach');
    if(prior.has(side))maxStep=Math.max(maxStep,prior.get(side).angleTo(relative)*180/Math.PI);
    prior.set(side,relative);
   };
   add(lead,worldMain,0,id==='aegis');
   if(id==='weavers')add(-1,worldPair,0);
   else if(sleeves[id]!==undefined)add(-1,worldMain,sleeves[id]);
   tracks.push([...worldMain.position,...worldMain.quaternion].map(x=>x.toFixed(4)).join(','));
   pose.draw({frame,first:true,variant,time:t,move:.74,weight,reaction});
   scene.updateMatrixWorld(true);
   for(const side of id==='weavers'||sleeves[id]!==undefined?[lead,-1]:[lead]){
    const glove=pose.viewmodel.getObjectByName(side===1?'view-grip-R':'view-grip-L');
    assert(glove?.visible,'view hand attached');
    const prop=glove.parent.children.find(o=>o.userData.armamentId===id);
    assert(prop,'a matching rigid prop shares the view glove mount');
    checkContact(glove,prop,side!==lead&&sleeves[id]!==undefined?sleeves[id]:0,id==='aegis');
   }
  }
  paths.push(tracks.join('|'));
 }
 assert.equal(new Set(paths).size,3,id+' authored variations should be visibly different even under identical input');
 hero.pose({move:0,time:0});
 const frame={move,phase:'active',phaseProgress:.23};
 pose.draw({frame,staged:true});const neutral=worldMain.quaternion.clone();
 hero.pose({move:0,time:0});pose.draw({frame,staged:true,preview:true,variant:1});
 assert(neutral.angleTo(worldMain.quaternion)>.07,id+' Armory preview animates without a live combat actor');
}
assert(maxStep<25,'relative palm twist step '+maxStep+'° should remain below 25°');
console.log('Forge grips: '+samples+' real world/view-model contacts, max slip '+maxGap.toFixed(6)+' m, axis dot ≥ '+minAxis.toFixed(6)+', largest relative palm step '+maxStep.toFixed(1)+'°, cuff offset '+minCuff.toFixed(3)+'–'+maxCuff.toFixed(3)+' m, elbows '+minJoint.toFixed(1)+'–'+maxJoint.toFixed(1)+'°, all 15 paths distinct.');
