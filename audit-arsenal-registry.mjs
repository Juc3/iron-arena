import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {ARSENAL,NEW_ARSENAL,DEFAULT_EQUIPMENT,normalizeEquipmentChoice,arsenalEntry,arsenalFamily,arsenalIsNew,arsenalIsFocus,arsenalFocusSlots,arsenalMove,arsenalMoveFor,arsenalMoves,arsenalBase} from './dist/arsenal-registry.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat,resolveHit,inAttackFootprint} from './dist/combat-core.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {forgeFollowupFor} from './dist/forge-combos.js';
import {forgeChargedMoveFor} from './dist/forge-charge.js';
import {ALL_SPELLS} from './dist/aoe-protocols.js';
assert.equal(ARSENAL.length,15);assert.equal(NEW_ARSENAL.length,15);assert.equal(new Set(ARSENAL.map(x=>x.id)).size,15);assert.equal(ARSENAL,NEW_ARSENAL);
assert.equal(arsenalEntry('__proto__'),null);assert.equal(arsenalFamily('not-a-prop'),'not-a-prop');
for(const id of Object.keys(WEAPONS)){
 assert(!arsenalIsNew(id));assert(!arsenalIsFocus(id));assert.equal(arsenalEntry(id),null);assert.equal(arsenalFamily(normalizeEquipmentChoice(id)),id);assert.equal(arsenalBase(id),WEAPONS[id]);
 for(let n=0;n<3;n++)assert.equal(arsenalMoveFor(id,n),FORGE_MOVES[id][n]);
 assert.equal(arsenalMove(id,forgeChargedMoveFor(id)),forgeChargedMoveFor(id));
}
const clock=move=>{
 const p=createCombatant('p'),t=createCombatant('foe',500);assert(startAttack(p,move,0));const hits=[];let samples=0,paid=0;
 while(p.attack){let f=advanceCombat(p,1/60);samples++;if(f.canHit){hits.push(samples);const hit=resolveHit(f,{x:0,z:0},t,{x:0,z:1});if(hit)paid+=hit.damage;}}
 return {hits,samples,paid};
};
let compared=0,focuses=0;const rows=[];const without=(m,gesture)=>Object.fromEntries(Object.entries(m).filter(([k])=>!['cost','damage','name','arsenalGesture',...(gesture?['short','pose','angle','width']:[])].includes(k)));
for(const id of [null,undefined,42,{},'__proto__','not-a-prop','constructor',''])assert.equal(normalizeEquipmentChoice(id),DEFAULT_EQUIPMENT);
for(const item of NEW_ARSENAL){
 assert.equal(normalizeEquipmentChoice(item.id),item.id);
 assert(arsenalIsNew(item.id));assert(WEAPONS[item.family]);const recordSpec=arsenalBase(item.id);assert(recordSpec&&recordSpec.id===item.family&&Number.isFinite(recordSpec.damage)&&Number.isFinite(recordSpec.cost));assert(recordSpec.range===WEAPONS[item.family].range);assert(ALL_SPELLS[item.affinity]);assert(existsSync(new URL('./dist/'+item.concept.slice(2),import.meta.url)));assert(item.story&&item.parts.length===3);
 if(item.spells){focuses++;assert.equal(arsenalFocusSlots(item.id).length,3);assert(new Set(item.spells).size===3);for(const s of item.spells)assert(ALL_SPELLS[s]);continue;}
 const baseMoves=FORGE_MOVES[item.family],variants=arsenalMoves(item.id);assert.equal(variants.length,3);let cost=0,damage=0,bCost=0,bDamage=0;
 for(const [i,base] of baseMoves.entries())for(const move of [base,forgeFollowupFor(base.action)?.move,i===2?forgeChargedMoveFor(item.family):null].filter(Boolean)){
  const v=arsenalMove(item.id,move);const gesture=item.id==='oathglass-rapier'&&move.action==='rivet-sweep';assert.deepEqual(without(v,gesture),without(move,gesture),'invariant '+item.id+' '+move.action);if(gesture){assert.equal(v.arsenalGesture,'oath-point');assert(inAttackFootprint(v,0,{x:0,z:0},{x:0,z:1}));assert(!inAttackFootprint(v,0,{x:0,z:0},{x:.75,z:1}));assert(inAttackFootprint(move,0,{x:0,z:0},{x:.75,z:1}));}assert.equal(arsenalMove(item.id,move),v);assert.equal(v.cost,Math.round(move.cost*item.cost));assert.equal(v.damage,Math.round(move.damage*item.damage));
  const a=clock(move),b=clock(v);assert.deepEqual(b.hits,a.hits);assert.equal(b.samples,a.samples);assert.equal(b.paid,a.paid?Math.round(move.damage*item.damage)*(a.paid/move.damage):0);
  if(move===base){cost+=v.cost;damage+=v.damage;bCost+=base.cost;bDamage+=base.damage;}
  compared++;
 }
 assert((cost>bCost&&damage>=bDamage)||(cost<bCost&&damage<=bDamage),item.id+' needs a real budget tradeoff');rows.push({id:item.id,family:item.family,cost,damage,bCost,bDamage,affinity:item.affinity});
}
assert.equal(focuses,5);console.log(JSON.stringify({equipment:15,focuses,melee:10,authorityComparisons:compared,rows}));
