// Offline diagnostic: actual rigid GLB joint trajectories projected through the
// game's existing isometric camera. Body-only position/rotation proxies, not a
// rendered-silhouette, quality, collision, hit-timing or device-FPS gate.
// Usage: node audit-action-screen-motion.mjs <public-baseline> <candidate>
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const oldRoot=process.argv[2],newRoot=process.argv[3];if(!oldRoot||!newRoot)throw Error('Supply baseline and candidate checkout paths');
const dt=1/60,detail=process.env.IRON_MOTION_TIER??'standard',landmarks=[['windup',.25],['windup',.5],['windup',.85],['active',.25],['active',.55],['active',.85],['recovery',.25],['recovery',.5],['recovery',.85]];
const groups={core:['hips','chest','head'],arms:['shoulderL','elbowL','foreL','shoulderR','elbowR','foreR'],legs:['thighL','kneeL','ankleL','thighR','kneeR','ankleR']};
const avg=a=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),round=x=>Math.round(x*1e5)/1e5;
async function run(root){
 const mod=p=>import(pathToFileURL(resolve(root,'dist',p)).href);
 const T=await mod('vendor/three.module.min.js'),{GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js');
 const {readRosterAsset}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {makeCombatPose}=await mod('combat-pose.js'),{createArmament,poseArmamentDetail,ARMAMENT_ART}=await mod('combat-art.js');
 const {buildFootIK,makeGait}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js'),{sampleForgeStance}=await mod('forge-stance.js');
 const {makeHeroLinkages}=await mod('hero-linkages.js'),{FORGE_MOVES}=await mod('forge-moves.js'),{createCombatant,startAttack,advanceCombat}=await mod('combat-core.js');
 const {ISO_YAW,isoFrame,isoScreen}=await mod('isometric.js');let support;try{support=(await mod('forge-support-balance.js')).applyForgeSupportBalance;}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},detail);
 const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);const rig=hero.rig,pose=makeCombatPose(T,rig,createArmament,poseArmamentDetail),feetIK=buildFootIK(T,rig),links=makeHeroLinkages(T,hero);
 const mounts=hero.group.children.filter(o=>o.type==='Group'&&o.name==='');assert.equal(mounts.length,2,'expected two original unnamed prop-mount groups');const views=[];
 for(const zoom of [100,145])for(const [name,yaw] of [['iso',ISO_YAW],['orbit90',ISO_YAW+Math.PI/2]])views.push({key:zoom+'-'+name,zoom,name,frame:isoFrame({x:0,z:0,aspect:390/844,yaw,zoom})});
 const local=(node,x=0,y=0,z=0)=>node.localToWorld(new T.Vector3(x,y,z));
 const specs=Object.values(FORGE_MOVES).flat(),rows=[];
 for(const move of specs){
  pose.equip(move.id);const gait=makeGait(),fw=makeForgeFootwork(),state={x:0,z:0,heading:0},fighter=createCombatant('hero'),stance={x:0,z:0,crouch:0,turn:0};gait.reset(state);
  const samples=[];
  function draw(frame,i){
   rig.hips.position.x=rig.hips.position.z=0;hero.pose({move:0,phase:0,time:.61+i*dt,grounded:true,strideBalance:!frame});
   const y0=rig.hips.position.y,braced=sampleForgeStance(frame,stance,true),turn=braced?(stance.turn??0):0;
   if(braced){rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;rig.hips.rotation.y+=turn;rig.head.rotation.y-=turn*.78;}
   const desired=fw.sample(braced?frame:null,gait.data,0,dt);
   if(braced&&frame.phase!=='active'&&support?.(stance,desired,0,0,0,frame)){rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;}
   let y=feetIK(desired,0,stance.crouch)??0;if(braced){const p=frame.phaseProgress,u=p*p*(3-2*p),w=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;y+=(rig.hips.position.y-y0-y)*w;}
   pose.draw({frame,time:.61+i*dt,move:0,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn,carryPhase:0,carrySupport:0,carryLoad:0,authoredMotion:true});links.update();scene.updateMatrixWorld(true);
   // Actual joint centers; chest and forearm tip use fixed original local probe
   // offsets to make pivot rotations visible even when their origin is fixed.
   const points={hips:local(rig.hips),chest:local(rig.torso,0,.30,.09),head:local(rig.head,0,.12,.04)};
   for(const l of rig.legs){const s=l.s===1?'R':'L';points['shoulder'+s]=local(l.shoulder);points['elbow'+s]=local(l.elbow);points['fore'+s]=local(l.elbow,0,-.27,0);points['thigh'+s]=local(l.thigh);points['knee'+s]=local(l.knee);points['ankle'+s]=local(l.ankle);}
   points.prop=mounts[0].localToWorld(new T.Vector3().fromArray(ARMAMENT_ART[move.id].contact));if(move.id==='weavers')points.offprop=mounts[1].localToWorld(new T.Vector3().fromArray(ARMAMENT_ART[move.id].contact));
   const view={};for(const v of views){view[v.key]={};for(const [k,p] of Object.entries(points)){const q=isoScreen(v.frame,p);view[v.key][k]=[q.x*195,q.y*422];}}
   return {phase:frame?.phase??'idle',p:frame?.phaseProgress??0,view};
  }
  const ready=draw(null,0);startAttack(fighter,move,0);
  for(let i=1;i<Math.ceil(move.duration/dt)+4;i++){const f=advanceCombat(fighter,dt);if(!f)break;f.presentationVariant=0;samples.push(draw(f,i));}
  const matched=landmarks.map(([phase,p])=>samples.filter(s=>s.phase===phase).reduce((a,b)=>!a||Math.abs(b.p-p)<Math.abs(a.p-p)?b:a,null));assert(matched.every(Boolean));
  const summary={};for(const v of views){const base=ready.view[v.key],s=samples.map(r=>r.view[v.key]),max={};for(const [k,p] of Object.entries(base)){max[k]=Math.max(...s.map(f=>dist(p,f[k])));}
   const groupMotion={};for(const [g,keys] of Object.entries(groups)){groupMotion[g]={meanPeakExcursionPx:round(avg(keys.map(k=>max[k]))),maxExcursionPx:round(Math.max(...keys.map(k=>max[k]))),meanPathTravelPx:round(avg(keys.map(k=>[base,...s].slice(1).reduce((a,f,i)=>a+dist(f[k],[base,...s][i][k]),0))))};}
   summary[v.key]={regions:groupMotion,propPeakPx:round(max.prop),...(max.offprop!==undefined?{offPropPeakPx:round(max.offprop)}:{})};
  }
  rows.push({id:move.id,action:move.action,frames:samples.length,summary,landmarkPoints:matched.map(r=>r.view)});
 }
 const families={};for(const id of Object.keys(FORGE_MOVES)){const actions=rows.filter(r=>r.id===id);families[id]={};
  for(const v of views){const p=[];for(let a=0;a<actions.length;a++)for(let b=a+1;b<actions.length;b++){
   const x=actions[a].landmarkPoints,y=actions[b].landmarkPoints;const byRegion={};for(const [g,keys] of Object.entries(groups))byRegion[g]=round(Math.sqrt(avg(x.flatMap((f,i)=>keys.map(k=>dist(f[v.key][k],y[i][v.key][k])**2)))));
   p.push({a:actions[a].action,b:actions[b].action,...byRegion,wholeBody:round(Math.sqrt(avg(x.flatMap((f,i)=>Object.values(groups).flat().map(k=>dist(f[v.key][k],y[i][v.key][k])**2)))))});
  }families[id][v.key]={pairs:p,meanWholeBodyPairRmsPx:round(avg(p.map(q=>q.wholeBody))),meanCoreRmsPx:round(avg(p.map(q=>q.core))),meanArmsRmsPx:round(avg(p.map(q=>q.arms))),meanLegsRmsPx:round(avg(p.map(q=>q.legs)))};}
 }
 for(const r of rows)delete r.landmarkPoints;
 return {tier:detail,frames:rows.reduce((a,r)=>a+r.frames,0),actions:rows,families};
}
const baseline=await run(oldRoot),candidate=await run(newRoot);assert.equal(baseline.frames,candidate.frames);
console.log(JSON.stringify({detail,method:'actual fixed60 rig positions projected through isoFrame/isoScreen 390x844, no target framing; normalized phase landmarks, body-only pair RMS',baseline,candidate},null,2));
