import assert from 'node:assert/strict';
import {makeForgeCharge,beginForgeCharge,forgeChargeCue,releaseForgeCharge,clearForgeCharge} from './dist/forge-charge.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {makeForgeChargeArt,FORGE_CHARGE_ART,applyForgeChargeGrip} from './dist/forge-charge-art.js';
const dt=1/60,ids=Object.keys(FORGE_CHARGE_ART);
let steps=0,worstRelease=0,minReady=Infinity,maxStep=0;
for(const id of ids){
 const spec=forgeChargedMoveFor(id),state=makeForgeCharge(),art=makeForgeChargeArt(),started=2;
 assert(beginForgeCharge(state,17,id,started));
 let prev=Array(17).fill(0),t=0;
 for(let i=0;i<120;i++){
  t+=dt;const cue=forgeChargeCue(state,started+t),before=JSON.stringify(state),copy=JSON.stringify(cue);
  const out=art.sample(cue,id,{dt});assert.equal(JSON.stringify(state),before);assert.equal(JSON.stringify(cue),copy);
  assert(out.channels.every(Number.isFinite));
  const delta=Math.hypot(...out.channels.map((v,k)=>v-prev[k]));maxStep=Math.max(maxStep,delta);
  prev=Array.from(out.channels);steps++;
 }
 assert(forgeChargeCue(state,started+t).ready);
 minReady=Math.min(minReady,Math.hypot(...prev));
 assert(Math.hypot(...prev)>.15,id+' ready visual too weak');
 // Cancel must not take or queue an action, and its first pose stays continuous.
 clearForgeCharge(state);const first=art.sample(null,id,{dt}),delta=Math.hypot(...first.channels.map((v,k)=>v-prev[k]));worstRelease=Math.max(worstRelease,delta);
 assert(delta<.028);
 for(let i=0;i<12;i++)art.sample(null,id,{dt});
 assert(!art.sample(null,id,{dt}).active);
 for(const qualified of [false,true]){
  assert(beginForgeCharge(state,17,id,started));
  const holdTime=qualified?1:.09;
  for(let k=1;k<=Math.ceil(holdTime/dt);k++)art.sample(forgeChargeCue(state,started+Math.min(holdTime,k*dt)),id,{dt});
  const intent=releaseForgeCharge(state,17,id,started+holdTime);assert.equal(intent.charged,qualified);
  for(let k=0;k<48;k++){
   const p=Math.min(1,k*dt/spec.windup),frame={phase:'windup',phaseProgress:p,move:spec};
   const out=art.sample(null,id,{dt,frame}),target=[0,0,0,0,0,0,0];
   applyForgeChargeGrip(target,id,out);
   assert(target.every(Number.isFinite));
   if(p>=.43)assert(!out.active&&target.every(v=>v===0),'must extinguish before authored load/contact');
  }
  const active=art.sample(null,id,{dt,frame:{phase:'active',phaseProgress:.1,move:spec}});
  assert(!active.active&&active.channels.every(v=>v===0));
 }
 // Held qualification during a busy action must not override it.
 beginForgeCharge(state,17,id,started);
 assert(!art.sample(forgeChargeCue(state,started+1),id,{dt,frame:{phase:'active',phaseProgress:.1,move:spec}}).active);
 const resumed=art.sample(forgeChargeCue(state,started+1),id,{dt});
 assert(resumed.active&&Math.hypot(...resumed.channels)<.35,'busy completion should ramp, not jump');
 for(const opts of [{enabled:false},{reduced:true}]){
  const off=art.sample(forgeChargeCue(state,started+1),id,{dt,...opts});assert(!off.active&&off.channels.every(v=>v===0));
 }
 const q=forgeChargeCue(state,started+1),run=art.sample(q,id,{dt});
 const before=Array.from(run.channels);assert.deepEqual([...art.sample(q,id,{dt:.06,paused:true}).channels],before);
 clearForgeCharge(state);
}
console.log(JSON.stringify({steps,worstRelease,minReady,maxStep},null,2));
