// Exact label comparison on previous game snapshots, including known cases
// that intentionally failed before later animation fixes.
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {checkSpatial as exact} from './qa-mesh-containment-exact.mjs';
import {checkSpatial as broad} from './qa-mesh-containment.mjs';
const [checkpoint,readyBaseline]=process.argv.slice(2);
async function setup(root,tier='standard'){
 const mod=f=>import(pathToFileURL(path.join(root,'dist',f)).href),T=await mod('vendor/three.module.min.js');
 const {GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js'),{readRosterAsset}=await mod('roster-assets.js');
 const {makeFoundryHero}=await mod('roster-runtime.js'),{createArmament,poseArmamentDetail}=await mod('combat-art.js');
 const {makeCombatPose}=await mod('combat-pose.js'),{makeHeroLinkages}=await mod('hero-linkages.js');
 const {makeGait,buildFootIK,applyGroundedArt}=await mod('foot-gait.js'),{sampleForgeStance}=await mod('forge-stance.js'),{makeForgeFootwork}=await mod('forge-footwork.js');
 const {FORGE_MOVES}=await mod('forge-moves.js'),{forgeFollowupFor}=await mod('forge-combos.js'),{forgeChargedMoveFor}=await mod('forge-charge.js');
 const read=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
 const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',read,tier)),world=new T.Group();world.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),links=makeHeroLinkages(T,hero),solve=buildFootIK(T,hero.rig),gait=makeGait(),foot=makeForgeFootwork();
 return {hero,pose,links,solve,gait,foot,applyGroundedArt,sampleForgeStance,FORGE_MOVES,forgeFollowupFor,forgeChargedMoveFor};
}
let count=0,fails=0;const labels=[];
function compare(hero,id,context){
 const run=fn=>{try{fn(hero.group,false,id,context);return 'pass';}catch(e){return e.message;}};
 const a=run(exact),b=run(broad);assert.equal(a,b,'broad phase changed a historical verdict');
 count++;if(a!=='pass'){fails++;labels.push(a);}
}
const env=await setup(checkpoint),{hero,pose,links,solve,gait,foot,sampleForgeStance,FORGE_MOVES,forgeFollowupFor,forgeChargedMoveFor}=env;
for(const id of ['aegis','rivet']){
 pose.equip(id);const action=id==='aegis'?FORGE_MOVES[id][2]:FORGE_MOVES[id][1];
 for(const move of [action,forgeFollowupFor(action.action).move,forgeChargedMoveFor(id)])for(const p of [.55,.75,.78,.80,.85,.90,.95])for(const pace of [0,.8,1]){
  const phase=id==='aegis'?'windup':'active',weight=id==='aegis'?Math.cos(p*6.6)*.8:0,reaction=0,variant=id==='aegis'?2:0;
  const frame={move,phase,phaseProgress:p,presentationVariant:variant,yaw:0},stance={x:0,z:0,crouch:0};
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:pace,phase:2.4,time:.61,grounded:true,strideBalance:false});
  gait.reset({x:0,z:0,heading:0});gait.data.move=pace;foot.reset();sampleForgeStance(frame,stance);
  hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
  const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
  const g=foot.sample(frame,gait.data,0),authored=hero.rig.hips.position.y,crouch=solve(g,0,stance.crouch)??0;
  const blend=phase==='active'?1:p*p*(3-2*p),stanceY=crouch+(hero.rig.hips.position.y-authored-crouch)*blend;
  const leanX=weight*.052,leanZ=0;hero.rig.torso.rotation.x+=leanX;
  pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});links.update();
  compare(hero,id,{pace,step:{phase,phaseProgress:p},variant,weight,reaction,action:move.action+' ('+move.name+')'});
 }
}
const old=await setup(readyBaseline);old.pose.equip('anvil');
const s={x:0,z:0,heading:0};old.gait.reset(s);
for(let i=0;i<=110;i++){
 const dt=1/60,dz=-2.2*dt;s.z+=dz;old.gait.step(s,dt,0,dz,false);
 if(i<94)continue;
 const g=old.gait.data,h=old.hero;
 h.group.position.set(s.x,0,s.z);h.group.rotation.y=s.heading;h.rig.hips.position.x=h.rig.hips.position.z=0;
 h.pose({phase:g.stride,move:g.move,time:.61+i*dt,grounded:true,strideBalance:true});
 const crouch=old.applyGroundedArt(h.rig,g),stanceY=old.solve(g,s.heading,crouch)??0;
 old.pose.draw({time:.61+i*dt,move:g.move,stanceY,carryPhase:g.stride,carrySupport:g.support,carryLoad:g.load});old.links.update();
 compare(h,'anvil',{pace:g.move,step:{phase:'backpedal',phaseProgress:i/169},variant:0,weight:0,reaction:0,action:'historical ready anvil'});
}
console.log(JSON.stringify({count,fails,labels},null,2));
