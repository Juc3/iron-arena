import {advanceCombat,createCombatant,startAttack,WEAPONS,ENEMY_MOVES} from '../../dist/combat-core.js';
import assert from 'node:assert/strict';

// Deterministic source fixture, not a browser frame rate benchmark or proof of contact.
const moves=[...Object.values(WEAPONS),...Object.values(ENEMY_MOVES).flat()];
const table=moves.map(spec=>{
 const actor=createCombatant('sample');
 assert(startAttack(actor,spec,0));
 const hittable=[];
 for(let tick=1;tick<=Math.ceil(spec.duration*60)+2;tick++){
  if(advanceCombat(actor,1/60)?.canHit)hittable.push(tick);
 }
 assert(hittable.length>0);
 const missed=[4,3,2,1].map(n=>
  Array.from({length:n},(_,phase)=>hittable.some(t=>t%n===phase)).filter(hit=>!hit).length);
 return {move:spec.name,contactTicks:hittable.length,missedAt15Hz:missed[0],missedAt20Hz:missed[1],missedAt30Hz:missed[2],missedAt60Hz:missed[3]};
});
console.table(table);
const rook=createCombatant('rook',85);
for(let i=0;i<45;i++)advanceCombat(rook,1/60);
const idle=rook.generation;
assert(startAttack(rook,ENEMY_MOVES.rook[0],0));
for(let i=0;i<30;i++)advanceCombat(rook,1/60);
console.log({sameRook:rook.id,unchangedHP:rook.hp,generationAtSpawn:0,generationAfterIdle:idle,generationMidWindup:rook.generation});
