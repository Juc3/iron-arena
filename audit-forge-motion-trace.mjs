import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament} from './dist/combat-art.js';
import {createArsenalProp,primeArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
import {NEW_ARSENAL,arsenalMoves} from './dist/arsenal-registry.js';
import {elementalPalette} from './dist/elemental-fx.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {gameTempoForMode} from './dist/game-tempo.js';
import {makeForgeMotionTrace,TRACE_BUDGET,TRACE_STATIONS,RELIC_TRACE_STATIONS} from './dist/forge-motion-trace.js';

const world=new T.Scene(),trace=makeForgeMotionTrace(T,world);
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,asset),root=new T.Group();world.add(root);root.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArsenalProp,poseArsenalDetail),gait=makeGait(),foot=makeForgeFootwork(),solve=buildFootIK(T,hero.rig);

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

// Actual textured relic nodes (including animated and mirrored props).
let relicStationMax=0;
const relics=NEW_ARSENAL.filter(item=>!item.spells);
assert.equal(Object.keys(RELIC_TRACE_STATIONS).length,relics.length);
for(const item of relics){
 await primeArsenalProp(T,item.id);
 const prop=createArsenalProp(T,item.id),q=RELIC_TRACE_STATIONS[item.id],node=prop.getObjectByName(q.node);
 assert(node?.isMesh,item.id+' no station node');
 for(const k of ['a','b']){
  const end=new T.Vector3(...q[k]),pos=node.geometry.getAttribute('position'),point=new T.Vector3();let nearest=Infinity;
  for(let i=0;i<pos.count;i++)nearest=Math.min(nearest,point.fromBufferAttribute(pos,i).distanceTo(end));
  relicStationMax=Math.max(relicStationMax,nearest);assert(nearest<.00002,item.id+' relic station not on authored vertex '+nearest);
 }
 assert(elementalPalette(item.id,null),item.id+' missing elemental color');
}
const columns=TRACE_BUDGET.columns,segmentIndices=(columns-1)*6;
const examples=[
 ...Object.values(FORGE_MOVES).flat().map(move=>({move,equipment:move.id})),
 ...relics.flatMap(item=>arsenalMoves(item.id).map(move=>({move,equipment:item.id})))
];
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
for(const {move,equipment} of examples)for(const rate of [100,115,125])for(const hz of [30,60]){
 trace.clear();trace.setCel(hz===30);gait.reset({x:0,z:0,heading:0});foot.reset();
 const actor=createCombatant('player');assert(startAttack(actor,move,0));pose.equip(move.id,equipment);
 let acc=0,frame=null,shownHere=0;
 while(actor.attack){
  acc+=gameTempoForMode('combat',rate)/hz;
  while(acc>=1/60&&actor.attack){acc-=1/60;frame=advanceCombat(actor,1/60);}
  if(!frame)continue;
  renderPose(frame);
  const begin=performance.now();
  trace.update(frame,{weapon:move.id,equipment,propAt:pose.traceProp});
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
    const spec=RELIC_TRACE_STATIONS[equipment]??TRACE_STATIONS[move.id],prop=pose.traceProp(lane),node=spec.node?prop.getObjectByName(spec.node):prop,count=stats.samples[lane],positions=mesh.geometry.getAttribute('position'),colors=mesh.geometry.getAttribute('color');
    assert.equal(mesh.geometry.drawRange.count,(count-1)*segmentIndices);
    // Every palette has the same bounded fade; no contact-dependent event
    // is emitted. The luminous crest is part of the same indexed ribbon.
    const palette=elementalPalette(equipment,null);
    if(palette){
     const c=new T.Color(palette.white),crest=(count-1)*columns+3;
     assert(Math.abs(colors.getX(crest)-c.r)<1e-6&&Math.abs(colors.getY(crest)-c.g)<1e-6&&Math.abs(colors.getZ(crest)-c.b)<1e-6);
     const first=new T.Vector3().fromBufferAttribute(positions,0).distanceTo(new T.Vector3().fromBufferAttribute(positions,columns-1));
     const last=new T.Vector3().fromBufferAttribute(positions,(count-1)*columns).distanceTo(new T.Vector3().fromBufferAttribute(positions,count*columns-1));
     assert(first<=last+.00001,'older wake widens');
    }
    for(let i=0;i<count*columns;i++){
      const alpha=colors.getW(i);assert(Number.isFinite(alpha)&&alpha>=0&&alpha<=TRACE_BUDGET.maxAlpha+.0001);peakAlpha=Math.max(peakAlpha,alpha);
    }
    for(const [j,key] of ['a','b'].entries()){
     wanted.set(...spec[key]);node.localToWorld(wanted);
     temp.fromBufferAttribute(positions,(count-1)*columns+j*(columns-1));
     const err=wanted.distanceTo(temp);maxEndpointError=Math.max(maxEndpointError,err);
     // Stationary samples may intentionally preserve a history point by 12mm,
     // but never a predicted or displaced centerline.
     assert(err<.0121,move.action+' trace drift '+err);
    }
   }
  }
 }
 assert(shownHere>0,move.action+' trace never shows at '+rate+'% / '+hz+'Hz');
 results.push({equipment,action:move.action,rate,hz,visibleFrames:shownHere});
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
// A focus must not borrow the legacy melee trail; neither may a mismatched
// rendered model. Color comes from equipment, not hit outcomes.
for(const item of NEW_ARSENAL.filter(x=>x.spells)){
 fill();trace.update({...frame,t:.49,phaseProgress:.8},{...base,weapon:item.family,equipment:item.id});assert.equal(trace.stats().draws,0,item.id);
}
fill();trace.update({...frame,t:.49,phaseProgress:.8},{...base,equipment:'sunken-crown'});assert.equal(trace.stats().draws,0);
trace.clear();
for(let i=1;i<=5;i++){prop.position.x=i*.08;trace.update({...frame,canHit:false,t:.4+i/60,phaseProgress:.12+i*.12},base);}
assert(trace.stats().draws===1,'active presentation does not depend on contact');
assert(trace.group.children[0].geometry.getAttribute('color').getW(3)>0);
trace.clear();
console.log(JSON.stringify({families:5,starterMotionMoves:15,relicMoves:30,relics:relics.length,relicStationMaxErrorM:relicStationMax,tempoRenderCases:results.length,sampledFrames:sampled,shownFrames:shown,stationMaxErrorM:stationMax,maxEndpointErrorM:maxEndpointError,peakAlpha,peakDraws,peakTriangles,meanCpuUpdateMs:times/sampled,results},null,2));
