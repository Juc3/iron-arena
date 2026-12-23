import assert from 'node:assert/strict';
import {READY_SUPPORT_FIT,readySupportWeight,applyReadySupportFit} from './dist/weapon-ready.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
let samples=0,links=0;
for(const id of Object.keys(READY_SUPPORT_FIT)){
 const fit=READY_SUPPORT_FIT[id],base=FORGE_MOVES[id],specs=[...base,...base.map(m=>forgeFollowupFor(m.action).move),forgeChargedMoveFor(id)];
 const neutral=Array(7).fill(0);
 assert.equal(readySupportWeight(null,id),1);assert(applyReadySupportFit(neutral,id,null));assert.deepEqual(neutral,[...fit.goal,0]);
 for(const move of specs){
  let lastW=1,lastR=0;
  for(let i=0;i<=500;i++){
   const p=i/500,w={move,phase:'windup',phaseProgress:p},r={move,phase:'recovery',phaseProgress:p},a={move,phase:'active',phaseProgress:p};
   const ww=readySupportWeight(w,id),rr=readySupportWeight(r,id);
   assert(ww>=0&&ww<=1&&rr>=0&&rr<=1);assert(ww<=lastW+1e-12&&rr>=lastR-1e-12);lastW=ww;lastR=rr;
   const out=Array(7).fill(0);assert(!applyReadySupportFit(out,id,a));assert(out.every(v=>v===0));
   if(p>=fit.fade)assert.equal(ww,0);
   if(i===0){assert.equal(ww,1);assert.equal(rr,0);}
   if(i===500){assert.equal(ww,0);assert.equal(rr,1);}
   samples++;
  }
 }
 for(const move of base){
  const route=forgeFollowupFor(move.action),f={move,phase:'recovery',phaseProgress:route.finish,actor:{attack:{spec:move,confirmedHit:true}}};
  const out=Array(7).fill(0),next=Array(7).fill(0);applyReadySupportFit(out,id,f);applyReadySupportFit(next,id,{move:route.move,phase:'windup',phaseProgress:0});
  assert.deepEqual(out,next);assert.equal(readySupportWeight(f,id),1);
  const miss={...f,actor:{attack:{spec:move,confirmedHit:false}}},stale={...f,actor:{attack:{spec:route.move,confirmedHit:true}}};
  assert(readySupportWeight(miss,id)<1&&readySupportWeight(stale,id)<1);
  links++;
 }
}
assert.equal(readySupportWeight(null,'rivet'),0);assert.equal(readySupportWeight(null,'__proto__'),0);
console.log(JSON.stringify({samples,links,fit:READY_SUPPORT_FIT},null,2));
