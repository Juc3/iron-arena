import assert from 'node:assert/strict';
import {forgeMoveFor,FORGE_MOVES} from './dist/forge-moves.js';
import {makeForgeCharge,clearForgeCharge,beginForgeCharge,forgeChargeCue,releaseForgeCharge,forgeChargedMoveFor} from './dist/forge-charge.js';
import {startAttack,advanceCombat,resolveHit,createCombatant} from './dist/combat-core.js';
import {makeInputBuffer,bufferTick,clearBuffer} from './dist/combat-input.js';
import {forgeLink} from './dist/forge-combos.js';

for(const id of Object.keys(FORGE_MOVES)){
 const q=makeForgeCharge(),base=forgeMoveFor(id,2),charge=forgeChargedMoveFor(id);
 assert.equal(forgeChargedMoveFor(id,1),null);
 assert.equal(charge.action,base.action);assert.equal(charge.active,base.active);
 assert.equal(charge.hitWindows,base.hitWindows);assert.equal(charge.range,base.range);
 assert.ok(charge.damage>base.damage&&charge.cost>base.cost&&charge.duration>base.duration);
 assert.ok(beginForgeCharge(q,1,id,3));
 assert.equal(beginForgeCharge(q,2,id,3.03),false);
 assert.equal(releaseForgeCharge(q,2,id,3.09),null);
 assert.deepEqual(releaseForgeCharge(q,1,id,3.1),{charged:false});
 assert.equal(releaseForgeCharge(q,1,id,3.12),null);
 assert.ok(beginForgeCharge(q,1,id,5));
 assert.ok(forgeChargeCue(q,5.2).progress<1);
 assert.deepEqual(forgeChargeCue(q,6),{progress:1,ready:true});
 assert.deepEqual(releaseForgeCharge(q,1,id,60),{charged:true},'hold saturates, never multiplies');
 assert.ok(beginForgeCharge(q,1,id,61));
 clearForgeCharge(q);
 assert.equal(releaseForgeCharge(q,1,id,63),null);
 assert.ok(beginForgeCharge(q,1,id,65));
 assert.equal(releaseForgeCharge(q,1,'wrong-weapon',66),null);

 const hero=createCombatant('hero'),foe=createCombatant('foe',500);
 startAttack(hero,charge,0);
 const hits=[];
 for(let i=0;i<120&&hero.attack;i++){
  const f=advanceCombat(hero,1/60);
  const h=resolveHit(f,{x:0,z:0},foe,{x:0,z:1});
  if(h)hits.push(h.damage);
  assert.equal(forgeLink(hero,id,0),null);
 }
 assert.deepEqual(hits,Array(base.hitWindows?.length??1).fill(charge.damage),'no extra contacts');
}
console.log('Charge: 5 distinct committed variants, tap/hold/no-repeat/cancel/foreign-pointer/weapon-change cases pass, no additional contact windows or charge chains.');

const input=makeInputBuffer(),gate=(slot,charged)=>charged?.07:0;
assert.equal(bufferTick(input,{attack:true,slot:2,charged:true,attackSwingForSlot:gate}),null);
assert.equal(input.charged,true);
assert.equal(bufferTick(input,{attackSwingForSlot:()=>0}),'attack');
assert.equal(input.consumedSlot,2);
assert.equal(input.consumedCharged,true);
assert.equal(bufferTick(input,{attack:true,slot:2,attackSwingForSlot:gate}),'attack');
assert.equal(input.consumedCharged,false);
bufferTick(input,{attack:true,slot:2,charged:true,attackSwingForSlot:gate});
assert.equal(bufferTick(input,{roll:true,rollSwing:0,attackSwingForSlot:gate}),'roll');
assert.equal(bufferTick(input),null,'roll canceled pending charge');
bufferTick(input,{attack:true,slot:2,charged:true,attackSwingForSlot:gate});
clearBuffer(input);
assert.equal(bufferTick(input),null,'input loss canceled pending charge');
