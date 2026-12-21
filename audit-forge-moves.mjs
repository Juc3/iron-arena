import assert from 'node:assert/strict';
import {WEAPONS,createCombatant,startAttack,advanceCombat,resolveHit,inAttackFootprint} from './dist/combat-core.js';
import {FORGE_MOVES,forgeMoveFor} from './dist/forge-moves.js';
import {makeInputBuffer,bufferTick} from './dist/combat-input.js';
import {makeDodgeTrace,traceDodge,describeDodgeTrace} from './dist/dodge-trace.js';
const all=Object.values(FORGE_MOVES).flat();
assert.equal(all.length,15);assert.equal(new Set(all.map(m=>m.action)).size,15);
for(const [weapon,triplet] of Object.entries(FORGE_MOVES)){
 assert.equal(triplet.length,3);
 assert.strictEqual(forgeMoveFor(weapon,0),triplet[0]);assert.strictEqual(forgeMoveFor(weapon,99),triplet[0]);
 assert.deepEqual(Object.fromEntries(Object.entries(triplet[0]).filter(([k])=>!['name','action','short'].includes(k))),Object.fromEntries(Object.entries(WEAPONS[weapon]).filter(([k])=>k!=='name')));
 assert.equal(new Set(triplet.map(m=>JSON.stringify([m.windup,m.active,m.recovery,m.range,m.width,m.angle,m.cost]))).size,3);
}
let fightSamples=0;
for(const move of all)for(const fps of [30,60,120]){
 const a=createCombatant('hero',100),b=createCombatant('machine',200);
 assert(startAttack(a,move,0));
 const impacts=[];
 for(let i=0;i<=Math.ceil(move.duration*fps);i++){
  const f=advanceCombat(a,1/fps);
  const hit=resolveHit(f,{x:0,z:0},b,{x:0,z:1.05});
  if(hit)impacts.push([f.strikeIndex,hit.damage]);
 }
 assert.deepEqual(impacts,move.hitWindows?[[0,12],[1,12]]:[[0,move.damage]],move.action+' '+fps);
 assert(!inAttackFootprint(move,0,{x:0,z:0},{x:0,z:move.range+.1}));
 assert(!inAttackFootprint(move,0,{x:0,z:0},{x:0,z:-1}));
 fightSamples++;
}
const doubled=FORGE_MOVES.weavers[2];
for(const [protectedBeat,expected] of [[0,[[0,0],[1,12]]],[1,[[0,12],[1,0]]]]){
 const a=createCombatant('hero'),b=createCombatant('machine');startAttack(a,doubled,0);
 const impacts=[];
 for(let i=0;i<64;i++){
  const f=advanceCombat(a,1/60);
  const hit=resolveHit(f,{x:0,z:0},b,{x:0,z:1.04},{invulnerable:f?.strikeIndex===protectedBeat});
  if(hit)impacts.push([f.strikeIndex,hit.damage]);
 }
 assert.deepEqual(impacts,expected);
}
const input=makeInputBuffer();
assert.equal(bufferTick(input,{attack:true,slot:2,swing:.08}),null);
assert.equal(bufferTick(input,{attack:true,slot:1,swing:.06}),null);
assert.equal(bufferTick(input,{}),'attack');assert.equal(input.consumedSlot,2);
assert.equal(bufferTick(input,{attack:true,slot:1}),'attack');assert.equal(input.consumedSlot,1);
assert.equal(bufferTick(input,{attack:true,slot:2,swing:.08}),null);
assert.equal(bufferTick(input,{roll:true,swing:.05}),null);
assert.equal(bufferTick(input,{}),'roll');assert.equal(input.consumedSlot,0);
const trace=makeDodgeTrace();
traceDodge(trace,'input',20);traceDodge(trace,'cancel',21);assert.match(describeDodgeTrace(trace),/canceled/);
traceDodge(trace,'input',25);traceDodge(trace,'gap',330,0);traceDodge(trace,'commit',335);
traceDodge(trace,'submitted',353);traceDodge(trace,'lost',360);traceDodge(trace,'hidden',364);traceDodge(trace,'restored',800);
traceDodge(trace,'finish',920);traceDodge(trace,'gap',2500,920);
assert.equal(trace.maxGap,305);assert.match(describeDodgeTrace(trace),/Submitted 328 ms/);assert.match(describeDodgeTrace(trace),/graphics restored/);
console.log('Forge moves: 45 gameplay runs, all 15 distinct specs, two independent contact windows, buffered alternate with dodge priority, full first-dodge stall trace.');
