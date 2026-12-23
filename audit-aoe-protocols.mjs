import assert from 'node:assert/strict';
import {SPELLS,makeSpellState,requestSpell,stepSpell} from './dist/combat-spells.js';
import {AOE_SPELLS,ALL_SPELLS,allSpellId,makeAllSpellState,requestAllSpell,stepAllSpell,visualSpellPending,legacyVisualState,cancelAoe,sparkAt,haloRadius,haloWidth,waltzAngle,AOE_BOUND,AOE_SPARKS,WALTZ_RADIUS,WALTZ_HALF_ARC} from './dist/aoe-protocols.js';
const dt=1/60;
const hero=()=>({x:0,z:0,heading:0,stamina:100});
const machine=(x,z,hp=100)=>({target:{x,z},actor:{hp},collider:{radius:.55}});
const run=(s,p,m,n,locked=null,step=dt)=>{let out=[];for(let k=0;k<n;k++){const e=stepAllSpell(s,p,m,step,locked);if(e)out.push({tick:k,...e});}return out;};
for(const id of Object.keys(SPELLS)){
 const a=makeSpellState(),b=makeAllSpellState(),p=hero(),q=hero(),m=machine(0,3);
 assert.equal(requestSpell(a,id,p,m,m.target,false),requestAllSpell(b,id,q,m,m.target,false));
 for(let k=0;k<600;k++){
  if(k===35)m.target.z=4;if(k===65)m.target.z=3;
  assert.deepEqual(stepAllSpell(b,q,m,dt,m.target),stepSpell(a,p,m,dt,m.target));
  for(const key of Object.keys(a))assert.deepEqual(b[key],a[key],id+' legacy field '+key);
  assert.deepEqual(q,p);
 }
}
assert.equal(Object.keys(ALL_SPELLS).length,6);assert.equal(allSpellId('__proto__'),'arc');
let cases=0,damageMax={},hitTotals={};
for(const [id,spec] of Object.entries(AOE_SPELLS)){
 const p=hero(),m=machine(0,.9),s=makeAllSpellState();
 assert.match(requestAllSpell(s,id,p,m,null,true),/Wait/);p.stamina=spec.cost-1;assert.match(requestAllSpell(s,id,p,m,null,false),/reserve/);p.stamina=100;
 assert.equal(requestAllSpell(s,id,p,m,null,false),null);assert.match(requestAllSpell(s,id,p,m,null,false),/Wait/);
 const v=visualSpellPending(s.pending),legacy=legacyVisualState(s);assert.equal(v.id,spec.gesture);assert.equal(v.left,SPELLS[spec.gesture].windup);assert.equal(legacy.pending,v);
 s.pending.left*=.5;assert(Math.abs(visualSpellPending(s.pending).left/SPELLS[spec.gesture].windup-.5)<1e-12);
 cancelAoe(s);assert.equal(p.stamina,100);assert.equal(s.pending,null);assert.deepEqual(run(s,p,m,120),[]);
 assert.equal(requestAllSpell(s,id,p,m,null,false),null);
 const n=Math.ceil((spec.windup-1e-9)/dt),wind=run(s,p,m,n-1);assert.deepEqual(wind,[]);assert.equal(p.stamina,100);assert.equal(s.aoe,null);
 assert.deepEqual(stepAllSpell(s,p,m,dt),{kind:'cast',id});assert.equal(p.stamina,100-spec.cost);assert.equal(s.aoe.age,0);
 assert.match(requestAllSpell(s,'arc',p,m,m.target,false),/recharging/);
 const h=run(s,p,m,180).filter(e=>e.kind==='hit');assert(h.length>=1&&h.length<=spec.maxHits,id+' near target contact');assert(h.every(e=>e.id===id&&e.damage===spec.damage));assert(!s.aoe);damageMax[id]=h.length*spec.damage;
 for(const d of [.9,2,3,4.5,8])for(const angle of [0,.42,1.7,Math.PI,4.8])for(const freq of [30,60,120]){
  const f=()=>{const st=makeAllSpellState(),player=hero(),mob=machine(Math.sin(angle)*d,Math.cos(angle)*d);assert.equal(requestAllSpell(st,id,player,mob,null,false),null);const events=run(st,player,mob,Math.ceil((spec.cooldown+spec.windup+1)*freq),null,1/freq);return {st,player,events};};
  const x=f(),y=f();assert.deepEqual(x.events,y.events);const hits=x.events.filter(e=>e.kind==='hit');assert(hits.length<=spec.maxHits);assert(hits.every(e=>e.damage===spec.damage));if(d===8)assert.equal(hits.length,0);assert.equal(x.player.stamina,100-spec.cost);assert.equal(x.st.aoe,null);assert.equal(x.st.pending,null);assert.equal(x.st.cooldown,0);hitTotals[id]=(hitTotals[id]??0)+hits.length;damageMax[id]=Math.max(damageMax[id],hits.length*spec.damage);cases++;
 }
 for(const scenario of ['replaced','dead','cancelled','empty-then-live']){
  const st=makeAllSpellState(),pl=hero(),mob=machine(0,.9);const old=scenario==='empty-then-live'?null:mob;
  assert.equal(requestAllSpell(st,id,pl,old,null,false),null);run(st,pl,old,n);
  assert(st.aoe);if(scenario==='dead')mob.actor.hp=0;if(scenario==='cancelled')cancelAoe(st);
  const next=scenario==='replaced'?machine(0,.9):mob;assert.deepEqual(run(st,pl,next,180),[]);assert(!st.aoe);
 }
 const empty=makeAllSpellState(),ep=hero();assert.equal(requestAllSpell(empty,id,ep,null,null,false),null);run(empty,ep,null,n);assert(empty.aoe);assert.deepEqual(run(empty,ep,null,180),[]);assert(!empty.aoe);
}
// Boundary reflections exercise the second distinct same-cast contact cap.
const boundaryPlayer={x:15.8,z:0,heading:0,stamina:100},boundaryMachine=machine(15.8,1.2),boundaryState=makeAllSpellState();
assert.equal(requestAllSpell(boundaryState,'sparks',boundaryPlayer,boundaryMachine,null,false),null);
const boundaryHits=run(boundaryState,boundaryPlayer,boundaryMachine,240).filter(e=>e.kind==='hit');
assert.deepEqual(boundaryHits.map(e=>e.tick),[29,73]);assert.equal(boundaryHits.reduce((n,e)=>n+e.damage,0),24);damageMax.sparks=Math.max(damageMax.sparks,24);
let sparkSamples=0,maxSparkDist=0,maxSparkJump=0;
for(const [x,z] of [[0,0],[16.8,0],[11,12]])for(const phase of [0,1.3,2.4,4.6]){
 const a={x,z,phase,duration:1.8};
 for(let i=0;i<AOE_SPARKS;i++)for(let k=0;k<=108;k++){
  const pos=sparkAt(a,i,k/60,{}),prev=sparkAt(a,i,Math.max(0,k-1)/60,{});assert(Number.isFinite(pos.x+pos.z));const d=Math.hypot(pos.x,pos.z);maxSparkDist=Math.max(maxSparkDist,d);assert(d<=AOE_BOUND+1e-8);maxSparkJump=Math.max(maxSparkJump,Math.hypot(pos.x-prev.x,pos.z-prev.z));sparkSamples++;
 }
}
assert(maxSparkJump<.22);const a={phase:.4,duration:1.5};assert(Math.abs(waltzAngle(a,1.5)-waltzAngle(a,0)-Math.PI*4)<1e-9);assert(WALTZ_RADIUS>2);assert(WALTZ_HALF_ARC<Math.PI);const h={duration:1.05};assert(haloRadius(h,h.duration)>4&&haloWidth(haloRadius(h,h.duration))>0);
console.log(JSON.stringify({legacyProtocols:3,newProtocols:3,cases,damageMax,hitTotals,boundarySparkTicks:boundaryHits.map(x=>x.tick),sparkSamples,maxSparkDist,maxSparkJump}));
