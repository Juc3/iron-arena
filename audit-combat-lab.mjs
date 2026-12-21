import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {createState} from './dist/motion.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryMobs} from './dist/roster-runtime.js';
import {ENEMY_MOVES,inAttackFootprint} from './dist/combat-core.js';
import {FIXED_COMBAT_IDS,MOB_IDS,canWalkClear,spawnPoint,steerMachine,chooseMove} from './dist/combat-lab.js';

const {makeInputBuffer,bufferTick,clearBuffer,combatInputGates,combatRollCue}=await import('./dist/combat-input.js');
const b=makeInputBuffer();
assert.equal(bufferTick(b,{attack:true,swing:.24}),null);assert.equal(b.action,null);
assert.equal(bufferTick(b,{roll:true,rolling:.08}),null);assert.equal(b.action,null);
assert.equal(bufferTick(b,{attack:true,swing:.09}),null);assert.equal(b.action,'attack');
assert.equal(bufferTick(b,{roll:true,swing:.072}),null);assert.equal(b.action,'roll');
assert.equal(bufferTick(b,{attack:true,swing:.051}),null);assert.equal(b.action,'roll');
assert.equal(bufferTick(b,{}),'roll');assert.equal(bufferTick(b,{}),null);
assert.equal(bufferTick(b,{attack:true,rolling:.095}),null);
for(let i=0;i<9;i++)assert.equal(bufferTick(b,{rolling:.08}),null);
assert.equal(bufferTick(b,{}),null);
assert.equal(bufferTick(b,{attack:true,swing:.08}),null);
clearBuffer(b);assert.equal(bufferTick(b,{}),null);
for(const dt of [1/30,1/60,1/120]){
 assert.equal(bufferTick(b,{roll:true,swing:.19,rollSwing:.095,dt}),null);
 assert.equal(b.action,'roll');assert.equal(bufferTick(b,{swing:.095,rollSwing:0,dt}),'roll');
 assert.equal(bufferTick(b,{attack:true,slot:2,swing:.11,rollSwing:0,dt}),null);
 assert.equal(bufferTick(b,{swing:.04,rollSwing:0,dt}),null);
 assert.equal(bufferTick(b,{dt}),'attack');assert.equal(b.consumedSlot,2);
 assert.equal(bufferTick(b,{roll:true,swing:.19,dt}),null);assert.equal(b.action,null,'Rail defaults to same lockout');
 assert.equal(bufferTick(b,{roll:true,swing:.19,rollSwing:.095,dt}),null);clearBuffer(b);
 assert.equal(bufferTick(b,{swing:.095,rollSwing:0,dt}),null,'cancelled dodge must never replay');
}
const makePhase=(remaining,cooldown=.14)=>({hp:100,cooldown,attack:{spec:{duration:1,cooldown},elapsed:1-remaining}});
assert.equal(combatRollCue('Ready',makePhase(.25),false,b),'Committed');
assert.equal(combatRollCue('Ready',makePhase(.09),false,b),'Can queue');
assert.equal(combatRollCue('Ready',makePhase(.09),true,b),'Committed');
assert.equal(combatRollCue('Dodge',makePhase(.25),false,b),'Dodge');
assert.equal(combatRollCue('Low reserve',makePhase(.09),false,b),'Low reserve');
assert.equal(combatRollCue('Ready',{hp:0},false,b),'Down');
b.action='roll';assert.equal(combatRollCue('Ready',makePhase(.09),false,b),'Queued');clearBuffer(b);
const recovered={hp:100,cooldown:.14,attack:null};
assert.deepEqual(combatInputGates(recovered,false),{attack:.14,roll:0});
assert.equal(combatRollCue('Ready',recovered,false,b),'Ready');
assert.equal(combatRollCue('Ready',recovered,true,b),'Committed');
console.log('Input buffer: late single action only, prioritizes dodge, expires and clears, no chained rolls.');

const files=await loadRoster(()=>{},async url=>{
 const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
});
const roster=makeFoundryMobs(T,new T.Scene(),files),radius=17.37;
const norm=(b)=>Math.atan2(Math.sin(b),Math.cos(b));
let direct=0,fallback=0;
for(const r of [0,8,12,14,16,17.37]){
 for(let i=0;i<72;i++){
  const heading=i*Math.PI/36,x=0,z=r;
  const p=spawnPoint({x,z},heading,radius);
  assert(Math.hypot(p.x,p.z)<radius-1.349);
  if(p.reposition){fallback++;assert.deepEqual([p.x,p.z],[0,-2.1]);}
  else{
   direct++;assert(Math.abs(norm(Math.atan2(p.x-x,p.z-z)-heading))<=.131);
   assert(Math.hypot(p.x-x,p.z-z)>=3.34);
  }
 }
}
assert(direct>fallback&&fallback>0);
let safe=0,blocked=0;
for(const id of FIXED_COMBAT_IDS){
 const cage=roster.targets.find(t=>t.id===MOB_IDS[id]);
 const collider=id==='rook'?1.38:cage.radius;
 for(const move of ENEMY_MOVES[id]){
  let candidates=0,candidatePassed=0;
  for(const r of [0,8,13,15.5])for(let i=0;i<48;i++){
   const yaw=i*Math.PI/24,d=Math.max(collider+.16,move.minRange+.20,move.range*.88),mob={x:r,z:0,radius:collider};
   const player={...createState(),x:r+Math.sin(yaw)*d,z:Math.cos(yaw)*d,stamina:24};
   if(Math.hypot(player.x,player.z)>=radius)continue;
   if(!inAttackFootprint(move,yaw,mob,player))continue;
   candidates++;
   const pass=canWalkClear(move,yaw,mob,player,radius);
   if(r<=13)assert(pass,'No admission clearance at normal start: '+move.id+' '+i);
   if(pass){candidatePassed++;safe++;}else blocked++;
  }
  assert(candidates>135&&candidatePassed>130);
 }
 const target={x:0,z:0,radius:collider},encounter={id,target,speed:.96,travel:0,serial:0};
 for(let f=0;f<400;f++)steerMachine(encounter,{x:0,z:11},1/60,radius-1);
 assert(target.z>0&&Math.hypot(target.x,target.z)<radius);
 const short=ENEMY_MOVES[id].findIndex(m=>m.range===Math.min(...ENEMY_MOVES[id].map(o=>o.range)));
 const far=Math.min(...ENEMY_MOVES[id].map(m=>m.range))+.07;
 assert.equal(chooseMove(id,far,short).length,0);assert(chooseMove(id,far,short,true).length>0);
 const close=(ENEMY_MOVES[id][short].range+ENEMY_MOVES[id][short].minRange)/2;
 assert.equal(chooseMove(id,close,short)[0].id,ENEMY_MOVES[id][short].id);

}
let gaitCases=0;
for(const r of roster.rigs.filter(r=>r.chains.length)){
 const t=r.t;
 t.x=0;t.z=0;
 const last=[],stable=r.chains.map(()=>0),hop=r.chains.map(()=>0),lengths=[];
 const f=new T.Vector3();
 for(let i=0;i<150;i++){
  t.z=i<100?i*.012:1.2;
  roster.presentCombat(t,0,t.z,0,80,null,i/60,1/60);
  for(let k=0;k<r.chains.length;k++){
   const chain=r.chains[k];
   chain.foot.getWorldPosition(f);
   assert(Number.isFinite(f.x)&&Number.isFinite(f.z)&&Number.isFinite(f.y));
   if(i>7&&i<100&&last[k]&&last[k].distanceTo(f)<.009)stable[k]++;
   hop[k]=Math.max(hop[k],f.y-chain.rest.y);
   if(i===149)lengths.push(f.y-chain.rest.y);
   (last[k]??=new T.Vector3()).copy(f);
  }
 }
 assert(stable.every(n=>n>=20),t.id+' shoes did not plant: '+stable);
 assert(hop.every(y=>y>=.027&&y<.19),t.id+' step lift missing: '+hop);
 assert(lengths.every(y=>Math.abs(y)<.045),t.id+' should settle on rest height: '+lengths);
 gaitCases+=stable.length;
 roster.presentCombat(null,0,0,0,0,null);
}
roster.update(0);
assert.equal(roster.targets.find(t=>t.id==='bellrook').z,13.6);
console.log('Combat lab: '+direct+' visible direct spawns, '+fallback+' staged dock fallbacks; '+safe+' safe-route admissions, '+blocked+' boundary fixtures correctly deferred; '+gaitCases+' planted enemy foot chains.');
