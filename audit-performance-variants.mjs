import assert from 'node:assert/strict';
import {makePerformanceSelector,PERFORMANCE_VARIANTS,applyPerformanceGrip,applyPerformanceCounterarm} from './dist/forge-performance-variants.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {sampleForgeAction} from './dist/forge-actions.js';
import {startAttack,advanceCombat,createCombatant} from './dist/combat-core.js';
const all=Object.values(FORGE_MOVES).flat(),specs=[...all,...all.map(m=>forgeFollowupFor(m.action).move),...Object.keys(FORGE_MOVES).map(id=>forgeChargedMoveFor(id))];
const selector=makePerformanceSelector();
for(const a of all){
 assert.deepEqual([selector.take(a.action),selector.take(a.action),selector.take(a.action),selector.take(a.action)],[0,1,2,0]);
}
assert.equal(selector.take(undefined),0);
selector.reset();assert.equal(selector.take(all[0].action),0);
assert.equal(PERFORMANCE_VARIANTS,3);
const base=new Float64Array(7),variant=new Float64Array(7),counter=new Float64Array(4);
let checks=0,max=0,minPreparation=Infinity;
for(const move of specs){
 assert(move?.action);
 const gate=forgeFollowupFor(move.action)?.finish??1;
 for(const side of move.id==='weavers'?[false,true]:[false]){
  for(const phase of ['windup','active','recovery'])for(const n of [0,1,2])for(let step=0;step<=48;step++){
   const p=step/48,frame={move,phase,phaseProgress:p,presentationVariant:n};
   sampleForgeAction(frame,base,false,side);variant.set(base);
   applyPerformanceGrip(variant,frame,false,side);
   const delta=Math.hypot(...variant.map((v,i)=>v-base[i]));max=Math.max(max,delta);
   assert(delta<.08,'bounded presentation variant');
   if(!n||phase==='active'||step===0||step===48)assert.deepEqual([...variant],[...base],move.action+' contact/end anchor changed');
   if(n&&phase==='windup'&&step===24)minPreparation=Math.min(minPreparation,delta);
   counter.fill(0);applyPerformanceCounterarm(counter,frame);
   if(phase==='active'||!n||step===0||step===48)assert(counter.every(v=>v===0));
   if(phase==='recovery'&&n&&!move.combo){
    const a={attack:{spec:move,confirmedHit:true}},eligible={...frame,phaseProgress:gate,actor:a};
    variant.fill(0);applyPerformanceGrip(variant,eligible);assert(variant.every(v=>v===0));
   }
   checks++;
  }
 }
}
assert(minPreparation>.01,'every weapon must vary visibly in preparation');
for(const m of all){
 const actor=createCombatant('hero');assert(startAttack(actor,m,0));
 const chosen=selector.take(m.action);
 const frames=[];
 while(actor.attack){const f=advanceCombat(actor,1/60);f.presentationVariant=chosen;if(f.canHit)frames.push(f.t);}
 const a=createCombatant('hero');assert(startAttack(a,m,0));
 const reference=[];while(a.attack){const f=advanceCombat(a,1/60);if(f.canHit)reference.push(f.t);}
 assert.deepEqual(frames,reference,'presentation changed fixed hit ticks');
}
console.log({checks,variants:specs.length*3,maxCombinedOffset:max,minPreparation,acceptedActionSequences:all.length});
