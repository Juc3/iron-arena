import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {gameTempoForMode} from './dist/game-tempo.js';
import {makeForgeMotionTrace,TRACE_BUDGET,TRACE_STATIONS} from './dist/forge-motion-trace.js';

const world=new T.Scene(),trace=makeForgeMotionTrace(T,world);
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,asset),root=new T.Group();world.add(root);root.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),gait=makeGait(),foot=makeForgeFootwork(),solve=buildFootIK(T,hero.rig);

// Prove the endpoints are on rendered art rather than inferred weapon range.
let stationMax=0;
for(const [id,q] of Object.entries(TRACE_STATIONS)){
 const prop=createArmament(T,id);prop.updateMatrixWorld(true);
 for(const k of ['a','b']){
  const end=new T.Vector3(...q[k]),point=new T.Vector3();let nearest=Infinity;
  prop.traverse(n=>{if(n.isMesh){const pos=n.geometry.getAttribute('position');for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld);
   nearest=Math.min(nearest,point.distanceTo(end));
  }}});
  stationMax=Math.max(stationMax,nearest);assert(nearest<.00002,id+' station not on authored vertex '+nearest);
 }
}

let shown=0,sampled=0,times=0,peakDraws=0,peakTriangles=0,peakAlpha=0,maxEndpointError=0;
const results=[];
const temp=new T.Vector3(),wanted=new T.Vector3();
function renderPose(frame){
 hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({time:frame.t,strideBalance:false});
 const baseY=hero.rig.hips.position.y,stance={};
 sampleForgeStance(frame,stance);
 hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
 const turn=stance.turn??0;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
 let y=solve(foot.sample(frame,gait.data,0),0,stance.crouch)??0;
 const p=frame.phaseProgress,e=p*p*(3-2*p);
 y+=(hero.rig.hips.position.y-baseY-y)*(frame.phase==='windup'?e:frame.phase==='active'?1:1-e);
 pose.draw({frame,time:frame.t,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn});
}
for(const move of Object.values(FORGE_MOVES).flat())for(const rate of [100,115,125])for(const hz of [30,60]){
 trace.clear();trace.setCel(hz===30);gait.reset({x:0,z:0,heading:0});foot.reset();
 const actor=createCombatant('player');assert(startAttack(actor,move,0));pose.equip(move.id);
 let acc=0,frame=null,shownHere=0;
 while(actor.attack){
  acc+=gameTempoForMode('combat',rate)/hz;
  while(acc>=1/60&&actor.attack){acc-=1/60;frame=advanceCombat(actor,1/60);}
  if(!frame)continue;
  renderPose(frame);
  const begin=performance.now();
  trace.update(frame,{weapon:move.id,propAt:pose.traceProp});
  times+=performance.now()-begin;sampled++;
  const stats=trace.stats();peakDraws=Math.max(peakDraws,stats.draws);peakTriangles=Math.max(peakTriangles,stats.triangles);
  assert(stats.draws<=TRACE_BUDGET.maxDraws&&stats.triangles<=TRACE_BUDGET.maxTriangles);
  assert(stats.samples.every(n=>n<=TRACE_BUDGET.maxSamples));
  if(frame.phase!=='active')assert.equal(stats.draws,0,move.action+' stale inactive trace');
  if(stats.draws){
   shown++;shownHere++;
   for(const [lane,mesh] of trace.group.children.entries()){
    if(!mesh.visible)continue;
    assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.depthTest,true);assert.equal(mesh.material.forceSinglePass,true);
    const spec=TRACE_STATIONS[move.id],prop=pose.traceProp(lane),count=stats.samples[lane],positions=mesh.geometry.getAttribute('position'),colors=mesh.geometry.getAttribute('color');
    assert.equal(mesh.geometry.drawRange.count,(count-1)*6);
    for(let i=0;i<count*2;i++){
      const alpha=colors.getW(i);assert(Number.isFinite(alpha)&&alpha>=0&&alpha<=.2401);peakAlpha=Math.max(peakAlpha,alpha);
    }
    for(const [j,key] of ['a','b'].entries()){
     wanted.set(...spec[key]);prop.localToWorld(wanted);
     temp.fromBufferAttribute(positions,(count-1)*2+j);
     const err=wanted.distanceTo(temp);maxEndpointError=Math.max(maxEndpointError,err);
     // Stationary samples may intentionally preserve a history point by 12mm,
     // but never a predicted or displaced centerline.
     assert(err<.0121,move.action+' trace drift '+err);
    }
   }
  }
 }
 assert(shownHere>0,move.action+' trace never shows at '+rate+'% / '+hz+'Hz');
 results.push({action:move.action,rate,hz,visibleFrames:shownHere});
 assert.equal(trace.stats().draws,0);
}

// Reversible and lifecycle boundaries, including stale frame, interrupted
// double move, reduced motion, movement, and graphics/visibility policy.
const spec=FORGE_MOVES.rivet[0],prop=new T.Group();world.add(prop);
const base={weapon:'rivet',propAt:()=>prop},frame={phase:'active',move:spec,canHit:true};
const fill=()=>{
 trace.clear();
 for(let i=1;i<=5;i++){prop.position.x=i*.08;trace.update({...frame,t:.4+i/60,phaseProgress:.12+i*.12},base);}
 assert(trace.stats().draws===1);
};
for(const q of [{reduced:true},{enabled:false},{moving:.5},{rolling:true},{weapon:'anvil'},{propAt:()=>null},{x:2},{x:NaN}]){
 fill();trace.update({...frame,t:.49,phaseProgress:.8},{...base,...q});assert.equal(trace.stats().draws,0,JSON.stringify(q));
}
fill();trace.update({...frame,t:1,phaseProgress:.85},base);assert.equal(trace.stats().draws,0,'frame gap bridge');
fill();trace.update({...frame,t:.4,phaseProgress:.05},base);assert.equal(trace.stats().draws,0,'restarted attack stale path');
fill();trace.update({...frame,phase:'recovery',t:.5,phaseProgress:0},base);assert.equal(trace.stats().draws,0);
fill();trace.clear();assert.equal(trace.stats().draws,0);
console.log(JSON.stringify({families:5,moves:15,tempoRenderCases:results.length,sampledFrames:sampled,shownFrames:shown,stationMaxErrorM:stationMax,maxEndpointErrorM:maxEndpointError,peakAlpha,peakDraws,peakTriangles,meanCpuUpdateMs:times/sampled,results},null,2));
