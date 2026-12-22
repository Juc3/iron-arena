import assert from 'node:assert/strict';
import {createCombatant,startAttack,advanceCombat,resolveHit,resetCombatant} from './dist/combat-core.js';
import {FORGE_MOVES,forgeMoveFor} from './dist/forge-moves.js';
import {forgeLink,forgeLinkWait,forgeFollowupFor} from './dist/forge-combos.js';
import {makeInputBuffer,bufferTick} from './dist/combat-input.js';

const dt=1/60,a={x:0,z:0},b={x:0,z:1};
let routes=0;
for(const [weapon,moves] of Object.entries(FORGE_MOVES))for(const opener of moves){
 const next=forgeFollowupFor(opener.action),actor=createCombatant('hero'),foe=createCombatant('foe',500);
 const base=forgeMoveFor(weapon,next.slot);
 assert.notEqual(next.move.action,opener.action);
 assert.equal(next.move.action,base.action);
 assert.equal(next.move.active,base.active);
 assert.equal(next.move.damage,base.damage);
 assert.ok(next.move.cost>base.cost);
 assert.ok(next.move.duration===next.move.windup+next.move.active+next.move.recovery);
 for(const kind of ['miss','dodge','hit']){
  resetCombatant(actor);resetCombatant(foe);
  assert.ok(startAttack(actor,opener,0));
  let f;
  do{f=advanceCombat(actor,dt);}while(!f.canHit);
  if(kind!=='miss')resolveHit(f,a,foe,b,{invulnerable:kind==='dodge'});
  if(kind!=='hit'){assert.equal(forgeLinkWait(actor,weapon,next.slot),Infinity);continue;}
  assert.equal(forgeLink(actor,weapon,next.slot),next);
  assert.equal(forgeLinkWait(actor,weapon,(next.slot+1)%3),Infinity);
  assert.equal(forgeLinkWait(actor,weapon==='rivet'?'aegis':'rivet',next.slot),Infinity);
  assert.ok(forgeLinkWait(actor,weapon,next.slot)>0);
  const waitFor=slot=>Math.min(10,forgeLinkWait(actor,weapon,slot));
  const buffer=makeInputBuffer();
  assert.equal(bufferTick(buffer,{attack:true,slot:next.slot,attackSwingForSlot:waitFor,dt}),null);
  assert.equal(buffer.action,null,'early spam cannot start a link');
  while(forgeLinkWait(actor,weapon,next.slot)>.085)advanceCombat(actor,dt);
  assert.equal(bufferTick(buffer,{attack:true,slot:next.slot,attackSwingForSlot:waitFor,dt}),null);
  assert.equal(buffer.action,'attack');
  let decision;
  for(let i=0;i<12&&!decision;i++){
   advanceCombat(actor,dt);
   decision=bufferTick(buffer,{attackSwingForSlot:waitFor,dt});
  }
  assert.equal(decision,'attack');assert.equal(buffer.consumedSlot,next.slot);
  assert.ok(actor.attack,'combo activates during recovery, not after the ordinary gate');
  assert.ok(startAttack(actor,next.move,0,{replace:actor.attack}));
  assert.equal(actor.attack.spec,next.move);
  do{f=advanceCombat(actor,dt);}while(!f.canHit);
  assert.ok(resolveHit(f,a,foe,b)?.damage>0);
  assert.equal(forgeLinkWait(actor,weapon,forgeFollowupFor(next.move.action).slot),Infinity,'finishers cannot chain endlessly');
  routes++;
 }
}
assert.equal(routes,15);
console.log('Forge links: 15 routes preserve move footprint and damage; no early spam, miss, dodge, wrong-button, cross-weapon or recursive link. Late buffer and active replacement pass at 60 Hz.');
