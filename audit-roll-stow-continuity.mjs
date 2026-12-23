import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
const source=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,source.praetor),actor=new T.Group(),body=new T.Group();body.position.y=1.04;hero.group.position.y=-1.04;actor.add(body);body.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),mounts=hero.group.children.slice(-2),joints=hero.rig.legs.flatMap(l=>[l.shoulder,l.elbow]);
const q=new T.Quaternion(),old=joints.map(()=>new T.Quaternion()),axis=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
const sleeves={R:hero.group.getObjectByName('combat-grip-R'),L:hero.group.getObjectByName('combat-grip-L')};
const axes={forward:0,left:Math.PI/2,right:-Math.PI/2,back:Math.PI};
const results=[];
for(const id of ['rivet','anvil','survey','weavers','aegis'])for(const direction of Object.keys(axes))for(const variant of [0,1,2])for(const hz of [30,60,120])for(const tempo of [1,1.15,1.25])for(const move of [0,.8]){
 let summary={id,direction,variant,hz,tempo,move};
 for(const after of [false,true]){
  pose.equip(id);let peak=0,seam=0,grip=0,steps=0,prior=false;
  const frames=[null];for(let t=tempo/hz;t<ROLL.duration;t+=tempo/hz)frames.push(rollPose(t,DIRECTIONAL_ROLLS[direction][variant]));frames.push(null);
  for(const [i,r] of frames.entries()){
   const t=i/hz;hero.pose({roll:r?.u??null,move:r?0:move,time:t,phase:t*6});
   if(r)applyForgeDodgeRig(hero.rig,r);
   actor.position.y=(r?.lift??0)+forgeDodgeLift(r);body.quaternion.copy(q.setFromAxisAngle(axis.set(Math.cos(axes[direction]),0,-Math.sin(axes[direction])),r?.angle??0));
   pose.draw({rolling:!!r,rollArt:after?r:null,move,time:t,carryPhase:t*6,carrySupport:.5,carryLoad:.5,carryPace:move,carryThreat:move>.1?.9:0,carryLateral:direction==='left'?-.6:direction==='right'?.6:0,carryForward:move,weight:move*.35});
   actor.updateMatrixWorld(true);
   if(prior){
    for(let j=0;j<joints.length;j++){const step=joints[j].quaternion.angleTo(old[j]);peak=Math.max(peak,step);if(i===1||i===frames.length-1)seam=Math.max(seam,step);}
   }
   for(let j=0;j<joints.length;j++)old[j].copy(joints[j].quaternion);prior=true;
   if(after&&r&&Math.min(r.u,1-r.u)<=.09&&id!=='aegis'&&id!=='anvil'&&id!=='survey'){
    const stations=id==='weavers'?[[sleeves.R,0,0],[sleeves.L,1,0]]:id==='anvil'?[[sleeves.R,0,0],[sleeves.L,0,-.23]]:id==='survey'?[[sleeves.R,0,0],[sleeves.L,0,.31]]:[[sleeves.R,0,0]];
    for(const [sleeve,index,station] of stations){a.set(0,station,0);mounts[index].localToWorld(a);sleeve.getWorldPosition(b);grip=Math.max(grip,a.distanceTo(b));steps++;}
   }
  }
  summary[after?'new':'old']={peak,seam,grip,steps};
 }
 results.push(summary);
}
console.log(JSON.stringify(results));
