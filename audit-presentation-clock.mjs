import assert from 'node:assert/strict';
import {makeForgePresentationClock} from './dist/forge-presentation-clock.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';
import {sampleForgeAction} from './dist/forge-actions.js';
import {samplePraetorMotion} from './dist/praetor-motion.js';
import {sampleForgeStance} from './dist/forge-stance.js';
const base=Object.values(FORGE_MOVES).flat(),all=[...base,...base.map(m=>forgeFollowupFor(m.action).move),...Object.keys(FORGE_MOVES).map(id=>forgeChargedMoveFor(id))],step=1/60;
function pose(f){const out=Array(7),body=Array(7),st={};sampleForgeAction(f,out);samplePraetorMotion(f,body);sampleForgeStance(f,st,true);return [...out,...body,st.x,st.z,st.crouch,st.turn??0];}
const norm=a=>Math.hypot(...a),diff=(a,b)=>a.map((x,i)=>x-b[i]),rows=[];
for(const m of all)for(const hz of [30,60,90,120])for(const rate of [1,1.15,1.25]){
 const actor=createCombatant('player'),sample=makeForgePresentationClock();assert(startAttack(actor,m,0));
 let accum=0,frame=null,prior=null,priorV=null;
 let exact=0,probes=0,zero=[0,0],jitter=[0,0],peak=[0,0],boundary=[0,0],lastKind='';
 while(actor.attack){
  accum+=rate/hz;let stepped=false;while(accum>=step&&actor.attack){accum-=step;frame=advanceCombat(actor,step);stepped=true;}
  if(!frame)continue;
  const source=JSON.stringify([frame.phase,frame.phaseProgress,frame.t,frame.canHit,frame.strikeIndex,actor.hp,actor.stamina]);
  const presented=sample(frame,accum,step,hz>=90&&!stepped),old=pose(frame),now=pose(presented);
  assert.equal(JSON.stringify([frame.phase,frame.phaseProgress,frame.t,frame.canHit,frame.strikeIndex,actor.hp,actor.stamina]),source);
  assert.equal(presented.phase,frame.phase);
  if(frame.phase==='active'||frame.canHit){assert.equal(presented,frame);assert.deepEqual(now,old);exact++;}
  if(prior){
   const v=[diff(old,prior[0]),diff(now,prior[1])];
   if(lastKind===frame.phase&&frame.phase!=='active'){
    probes++;
    for(let i=0;i<2;i++){const s=norm(v[i]);if(s<1e-9)zero[i]++;peak[i]=Math.max(peak[i],s);if(priorV)jitter[i]+=norm(diff(v[i],priorV[i]))**2;}
   }else if(lastKind!==frame.phase)for(let i=0;i<2;i++)boundary[i]=Math.max(boundary[i],norm(v[i]));
   priorV=v;
  }
  prior=[old,now];lastKind=frame.phase;
 }
 rows.push({action:m.action,hz,rate,exact,probes,zero,jitter,peak,boundary});
}
const sums=k=>[0,1].map(i=>rows.reduce((s,r)=>s+r[k][i],0));
const maxima=k=>[0,1].map(i=>Math.max(...rows.map(r=>r[k][i])));
console.log(JSON.stringify({scenarios:rows.length,exactActive:rows.reduce((s,r)=>s+r.exact,0),zero:sums('zero'),jitter:sums('jitter'),peak:maxima('peak'),boundary:maxima('boundary'),worsePeak:rows.filter(r=>r.peak[1]>r.peak[0]*1.05+1e-6).length,worseJitter:rows.filter(r=>r.jitter[1]>r.jitter[0]*1.05+1e-6).length,worseBoundary:rows.filter(r=>r.boundary[1]>r.boundary[0]*1.05+1e-6).length},null,2));
for(const hz of [30,60,90,120]){
 const subset=rows.filter(r=>r.hz===hz),sum=k=>[0,1].map(i=>subset.reduce((s,r)=>s+r[k][i],0)),mx=k=>[0,1].map(i=>Math.max(...subset.map(r=>r[k][i])));
 console.log(JSON.stringify({hz,zero:sum('zero'),jitter:sum('jitter'),peak:mx('peak'),boundary:mx('boundary'),worsePeak:subset.filter(r=>r.peak[1]>r.peak[0]*1.05+1e-6).length,worseJitter:subset.filter(r=>r.jitter[1]>r.jitter[0]*1.05+1e-6).length,worseBoundary:subset.filter(r=>r.boundary[1]>r.boundary[0]*1.05+1e-6).length}));
}

// Hard regression gates: low-refresh output unchanged; high-refresh duplicate
// vectors and derivative jitter reduced without large peak/seam regression.
for(const hz of [30,60,90,120]){const v=rows.filter(r=>r.hz===hz),sum=k=>[0,1].map(i=>v.reduce((a,r)=>a+r[k][i],0));if(hz<90){for(const r of v)for(const k of ['zero','jitter','peak','boundary'])assert.deepEqual(r[k], [r[k][0],r[k][0]]);}else{assert(sum('zero')[1]<=sum('zero')[0]*(hz===120?.25:.40));assert(sum('jitter')[1]<=sum('jitter')[0]*(hz===120?.5:.7));for(const r of v){assert(r.peak[1]<=r.peak[0]*1.05+1e-6);assert(r.boundary[1]<=r.boundary[0]*1.05+1e-6);}}}
const verifyClock=makeForgePresentationClock(),opener=base[0],actor=createCombatant('player');assert(startAttack(actor,opener,0));actor.attack.confirmedHit=true;const gate=forgeFollowupFor(opener.action).finish,pre={move:opener,actor,phase:'recovery',phaseProgress:gate-.002,t:opener.windup+opener.active+opener.recovery*(gate-.002),presentationVariant:2,canHit:false};const oldP=pre.phaseProgress,review=verifyClock(pre,.016);assert(review.phaseProgress<=gate&&pre.phaseProgress===oldP&&review.presentationVariant===2);assert.equal(verifyClock(pre,.016,1/60,false),pre);
