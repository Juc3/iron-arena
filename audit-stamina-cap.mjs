import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAX_STAMINA,createState,step} from './dist/motion.js';
import {spawnPractice} from './dist/practice.js';
import {makeSpellState,redeemFlux,SPELLS} from './dist/combat-spells.js';
import {ALL_SPELLS,makeAllSpellState,requestAllSpell,stepAllSpell} from './dist/aoe-protocols.js';
import {createCombatant,WEAPONS} from './dist/combat-core.js';
import {ARSENAL,arsenalMoves} from './dist/arsenal-registry.js';
const dt=1/60,idle={x:0,z:0};
assert.equal(MAX_STAMINA,200);
assert.equal(createState().stamina,200);
assert.equal(spawnPractice().stamina,200);
assert.equal(createCombatant('hero').hp,100);
const state=createState();
state.stamina=100;for(let n=0;n<60;n++)step(state,idle,dt);assert(Math.abs(state.stamina-129)<1e-9);
state.stamina=198;for(let n=0;n<60;n++)step(state,idle,dt);assert.equal(state.stamina,200);
step(state,{...idle,roll:true},dt);assert.equal(state.stamina,175);
for(let n=0;n<40;n++)if(state.rollTime!==null)step(state,idle,dt);
assert.equal(state.stamina,175,'no regeneration during committed roll');
for(const value of [0,24,24.999,25,200]){const s=createState();s.stamina=value;step(s,{...idle,roll:true},dt);assert.equal(s.rolls,value>=25?1:0);}
const enemy={target:{x:0,z:3},actor:{hp:100},collider:{radius:.5}};
for(const [value,refund] of [[100,8],[175,8],[198,2],[199.5,.5],[200,0]]){
 const spell=makeSpellState(),player={stamina:value};spell.mark={target:enemy,left:1};
 assert.equal(redeemFlux(spell,enemy,player,30),refund);assert.equal(player.stamina,value+refund);
 assert.equal(redeemFlux(spell,enemy,player,30),0,'cannot repeat redeemed mark');
}
for(const [id,spec] of Object.entries(ALL_SPELLS)){
 const p={x:0,z:0,heading:0,stamina:200},s=makeAllSpellState();
 assert.equal(requestAllSpell(s,id,p,enemy,enemy.target,false),null);
 const result=[];for(let i=0;i<Math.ceil(spec.windup/dt)+2;i++){const event=stepAllSpell(s,p,enemy,dt,enemy.target);if(event)result.push(event);}
 assert(result.some(r=>r.kind==='cast'));assert.equal(p.stamina,200-spec.cost);
}
assert.deepEqual(Object.values(WEAPONS).map(x=>x.cost),[15,30,20,12,19]);
assert.deepEqual(Object.values(SPELLS).map(x=>x.cost),[31,13,23]);
assert.equal(ARSENAL.length,15);assert(ARSENAL.filter(x=>!x.spells).every(a=>arsenalMoves(a.id).every(m=>m.cost>0)));
const html=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('./dist/arena.css',import.meta.url),'utf8');
assert.match(html,/id="stamina"[^>]*aria-valuemax="200"[^>]*aria-valuenow="200"/);assert.match(html,/<output id="reserveValue">200<\/output>/);
assert.match(css,/#stamina \.track:after\{[^}]*left:12\.5%/);
console.log('PASS 200-point reserve: fresh/practice capacity; HP stays 100; regeneration remains 29/s; roll still costs 25; Flux refund clamps without negative deduction; six protocols retain actual costs; 12.5% dodge notch.');
