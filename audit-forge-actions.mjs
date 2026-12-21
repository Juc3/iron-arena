import assert from 'node:assert/strict';
import {FORGE_ACTION_POSES,getForgeActionPose,sampleForgeAction} from './dist/forge-actions.js';
import {FORGE_MOVES} from './dist/forge-moves.js';

const phases=['windup','active','recovery'];
const byFamily=new Map(),allStyles=new Set();
const pose=(move,phase,p,first=false,offhand=false)=>{
 const out=Array(first?6:7);
 const frame={move,phase,phaseProgress:p};
 assert.ok(sampleForgeAction(frame,out,first,offhand),move.action??move.id);
 assert.ok(out.every(Number.isFinite));
 return out;
};
const near=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let samples=0;
for(const [id,action] of Object.entries(FORGE_ACTION_POSES)){
 allStyles.add(action.shape);
 const move=FORGE_MOVES[action.family].find(s=>s.action===id||s.id===id);
 assert.ok(move,'unmatched pose '+id);
 assert.equal(getForgeActionPose({move}),action);
 const [begin,end]=move.hitWindows?.[0]??[move.contactFrom,move.contactTo];
 assert.ok(near(pose(move,'active',(begin+end)/2),action.contact)<1e-12,
  id+' must reach its authored contact landmark inside its real hit window');
 const signature=[];
 for(const first of [false,true])for(const offhand of (action.family==='weavers'?[false,true]:[false])){
  const at=(phase,p)=>pose(move,phase,p,first,offhand);
  const [load,activeStart,activeEnd,recover,rest]=[
   at('windup',1),at('active',0),at('active',1),at('recovery',0),at('recovery',1)
  ];
  assert.ok(near(load,activeStart)<1e-12,id+' windup→active discontinuity');
  assert.ok(near(activeEnd,recover)<1e-12,id+' active→recovery discontinuity');
  assert.ok(near(rest,at('windup',0))<1e-12,id+' did not return to shared guard');
  if(!first&&!offhand)signature.push(load,at('active',.59),at('active',.85),at('recovery',.38));
  let previous=null;
  for(const phase of phases)for(let n=0;n<=300;n++){
   const q=at(phase,n/300);
   if(previous)assert.ok(near(q,previous)<.17,id+' discontinuity within phase');
   previous=q;
   if(!first)assert.ok(q[2]>.15&&q[2]<.95,'mesh goal outside permitted reach page');
   else assert.ok(q[2]<-.80,'camera mount violates near depth');
   samples++;
  }
 }
 const previous=byFamily.get(action.family)??[];
 previous.push([id,signature]);
 byFamily.set(action.family,previous);
}
assert.equal(allStyles.size,15);
assert.equal(byFamily.size,5);
for(const [family,paths] of byFamily){
 assert.equal(paths.length,3);
 for(let i=0;i<paths.length;i++)for(let j=i+1;j<paths.length;j++){
  const [a,sa]=paths[i],[b,sb]=paths[j];
  assert.ok(near(sa.flat(),sb.flat())>.38, family+' shares nominal pose path across '+a+' '+b);
 }
}
const tw=FORGE_MOVES.weavers.find(s=>s.action==='weavers-double');
const [a,b]=tw.hitWindows.map(([lo,hi])=>(lo+hi)/2);
const leftFirst=pose(tw,'active',a,false,true),rightFirst=pose(tw,'active',a);
const leftSecond=pose(tw,'active',b,false,true),rightSecond=pose(tw,'active',b);
assert.ok(near(leftSecond,FORGE_ACTION_POSES['weavers-double'].offContact)<1e-12);
assert.ok(rightFirst[2]>leftFirst[2]+.20&&leftSecond[2]>rightSecond[2]+.13,
 'paired action must extend one hand on the first window and the other on the next');
assert.ok(!sampleForgeAction(null,[]));
assert.equal(getForgeActionPose({move:{id:'__proto__'}}),null);
console.log('Distinct forge actions: '+samples+' world/viewmodel curve samples, all 15 signatures distinct, guard and phase boundaries continuous, paired action hand order confirmed.');
