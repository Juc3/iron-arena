import assert from 'node:assert/strict';
import {advanceCombat,createCombatant,inAttackFootprint,resolveHit,startAttack,WEAPONS} from './dist/combat-core.js';
import {RAIL_DRILL as drill,createRailDrill,railDrillText,stepRailDrill} from './dist/rail-drill.js';
import {createState,step} from './dist/motion.js';

const dt=1/60, near=(a,b)=>Math.abs(a-b)<1e-7;
const machinePos={x:0,z:drill.gap};
const weapon=WEAPONS[drill.weapon];

function run(kind){
  const hero=createCombatant('hero'), machine=createCombatant(drill.enemy);
  const state=createRailDrill();
  const trace={starts:0,live:0,hit:0,firstActive:Infinity,startedAt:Infinity};
  const heroPos={...createState(),x:0,z:0};
  for(let tick=0;tick<300;tick++){
    const upcoming=machine.attack?.elapsed;
    const t=upcoming??0;
    if(kind==='back-only')heroPos.z=-2;
    if(kind==='left'||kind==='right'||kind==='late'||kind==='wide-miss'||kind==='early')
      heroPos.x=(kind==='left'?-1:1)*(kind==='wide-miss'?1.65:.68);
    if(kind==='switch')heroPos.x=t<drill.move.windup+drill.move.active/2?-.68:.68;
    if(kind.startsWith('walk-'))step(heroPos,{
      x:t>.48&&t<.77?(kind==='walk-left'?-1:1):0,z:0
    },dt);
    if(kind==='heal-check'&&t>drill.move.windup+.06)heroPos.x=.68;
    const frame=advanceCombat(machine,dt);
    const active=frame?.canHit??false;
    const recovering=frame?.phase==='recovery'&&frame.t<drill.move.duration-1e-8;
    if(active){trace.live++;trace.firstActive=Math.min(trace.firstActive,state.elapsed);}
    const threat=active&&inAttackFootprint(drill.move,frame.yaw,machinePos,heroPos)
      ?kind==='roll'?'dodged':'would-hit':null;
    const wantsPike=kind==='early'?t>=.25:kind==='late'?t>=1.68:t>=drill.move.windup+drill.move.active-1e-8;
    if(wantsPike&&!trace.startedPike&&kind!=='no-input'){
      trace.startedPike=startAttack(hero,weapon,Math.atan2(-heroPos.x,machinePos.z-heroPos.z));
    }
    const hitFrame=advanceCombat(hero,dt);
    const hit=!!resolveHit(hitFrame,heroPos,machine,machinePos,{invulnerable:true});
    if(hit)trace.hit++;
    stepRailDrill(state,{dt,offset:heroPos.x,active,threat,hit,recovering});
    if(state.attack){
      trace.starts++;trace.startedAt=state.elapsed;
      assert(startAttack(machine,drill.move,Math.PI));
    }
    if(state.phase==='done')break;
  }
  assert.equal(trace.starts,1);
  assert.equal(hero.hp,hero.maxHp);
  assert.equal(machine.hp,machine.maxHp);
  assert(near(trace.startedAt,drill.cue));
  assert(trace.live>2);
  assert(Number.isFinite(trace.firstActive));
  assert.equal(typeof railDrillText(state),'string');
  return {state,trace};
}

assert.equal(drill.gap,3);
for(const side of ['left','right','walk-left','walk-right']){
  const {trace,state}=run(side);
  assert.equal(state.result,'pass');assert.equal(trace.hit,1);
  assert.deepEqual(run(side),{trace,state});
}
assert.equal(run('no-input').state.result,'would-hit');
assert.equal(run('heal-check').state.result,'would-hit');
assert.equal(run('roll').state.result,'timing-dodge');
assert.equal(run('back-only').state.result,'not-a-sidestep');
assert.equal(run('switch').state.result,'not-a-sidestep');
assert.equal(run('early').state.result,'no-return-hit');
assert.equal(run('late').state.result,'no-return-hit');
assert.equal(run('wide-miss').state.result,'no-return-hit');

const rejected=createRailDrill();
for(let i=0;i<250;i++)stepRailDrill(rejected,{dt});
assert.equal(rejected.result,'interrupted');
assert.equal(rejected.attack,false);
assert.equal(createRailDrill().phase,'ready');
assert.throws(()=>stepRailDrill(createRailDrill(),{dt:NaN}),RangeError);
console.log('Rail drill audit passed: fixed cue, clean 3m returns both sides, hazard outcomes, early/late/missed hits, retry.');
