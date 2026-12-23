// Research only. Run from any directory with Node 22+.
// node duels.mjs 8 0 live > /tmp/live.csv
// Arguments: number of paired seeds, offset, comma-separated scenarios (default all).
// Add 'cast' as a fourth argument to isolate the four offensive Cast choices on all five foci.
// 'close' and 'kite' instead use Glass Choir to change only the movement rule.
// 'wall' and 'runway' use the kite rule with different available retreat distances.
// 'line' repeats wall with no lateral offset.
// No rendering, file writes, input buffers or changes to imported data.
import assert from 'node:assert/strict';
import {ARSENAL, arsenalMoveFor} from '../../dist/arsenal-registry.js';
import {HP, MOB_IDS, chooseMove, canWalkClear, steerMachine} from '../../dist/combat-lab.js';
import {MACHINES} from '../../dist/roster-runtime.js';
import {startAttack, advanceCombat, createCombatant, resolveHit} from '../../dist/combat-core.js';
import {ALL_SPELLS, makeAllSpellState, requestAllSpell, stepAllSpell} from '../../dist/aoe-protocols.js';
import {step, createState} from '../../dist/motion.js';
import {clearTargetOverlap} from '../../dist/lock.js';
import {createForgeBody, resetForgeBody, FORGE_DT as dt, separateBodies, armamentPhysics} from '../../dist/forge-physics.js';

// Stress inputs, not shipped upgrades. Enemy HP, enemy damage, hero damage, hero HP.
// All factors apply once to the integer R4 value, per damage event.
const scenarios = {
  live:[1,1,1,1], bulk:[1.25,1,1,1], danger:[1,1.15,1,1],
  matched:[1.25,1.15,1.25,1.15], tempered:[1.18,1.08,1.12,1.06],
  focus:[1,1,1,1] // experimental +25% per damage event only on cast-only gear
};
const speeds={rook:.97,kilnback:.54,loomstalker:1.23,trunnion:.74,ray:.91};
const limit=18-.63, maxTicks=60*90;
const scale=(value,factor)=>Math.max(1,Math.round(value*factor));
const [nArg='2',startArg='0',which=Object.keys(scenarios).join(',')]=process.argv.slice(2);
const n=Number(nArg), offset=Number(startArg);
assert.ok(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(offset)&&offset>=0);
const policies=['press','react'];
const mode=process.argv[5]??'slots';
assert.ok(['slots','cast','close','kite','wall','runway','line'].includes(mode));
const retreat=['kite','wall','runway','line'].includes(mode);
const castProbe=mode!=='slots';
const builds=castProbe?ARSENAL.filter(x=>x.spells&&(mode==='cast'||x.id==='glass-choir')).flatMap(item=>
  ['arc','halo','sparks','waltz'].map(spell=>({item,spell,skill:spell})))
  : ARSENAL.flatMap(item=>
  item.spells ? item.spells.filter(s=>!['flux','shell'].includes(s)).map(spell=>({item,spell,skill:spell}))
  : [0,1,2].map(slot=>({item,move:arsenalMoveFor(item.id,slot),skill:'JKL'[slot]})));
// Seed-indexed perturbations shared by every policy and every equipment choice.
function noise(seed,i){
  let x=((seed+1)^Math.imul(i+1,0x9e3779b9))>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d); x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
}
function duel({item,move,spell},id,seed,policy,scenario) {
  const [eh,ed,damage,ph]=scenarios[scenario];
  const pd=scenario==='focus'&&spell?1.25:damage;
  const spec=move&&{...move, damage:scale(move.damage,pd)};
  const radius=MACHINES.find(x=>x.id===MOB_IDS[id]).radius;
  const m={id,speed:speeds[id],target:{x:0,z:3.35+1.35*noise(seed,0),radius},
    actor:createCombatant(id,scale(HP[id],eh)),collider:{radius:id==='rook'?Math.max(1.38,radius):radius},
    body:createForgeBody(id),serial:id==='kilnback'?1:0,age:0,check:0,seek:0,travel:0};
  const hero=createCombatant('praetor',scale(100,ph)),s=createState(),protocol=makeAllSpellState();
  s.x=mode==='line'?0:(noise(seed,1)-.5)*1.6;
  s.z=(mode==='wall'||mode==='line')?-16:mode==='runway'?8:0;
  m.target.z+=s.z;
  const load=armamentPhysics(item.family).mass, bound=limit-m.collider.radius-.12;
  let enemyAttempts=0,enemyHits=0,starts=0,hits=0,damageTaken=0,spent=0,blocked=0;
  const earliest=Math.floor(noise(seed,2)*18);
  let reaction=Infinity,dir=1,prev=null;
  let t=0;
  while(t<maxTicks&&hero.hp&&m.actor.hp) {
    t++;
    const dx=m.target.x-s.x,dz=m.target.z-s.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    const swing=m.actor.attack;
    const evade=policy==='react'&&swing&&swing.elapsed>=reaction&&
      swing.elapsed<swing.spec.windup+swing.spec.active;
    const reach=spec?spec.range-.035:({arc:6.9,halo:4.05,sparks:3.7,waltz:2.35})[spell];
    let roll=false;
    if(evade&&s.rollTime===null&&!hero.attack&&s.stamina>=25){
      roll=true;protocol.pending=null;spent+=25;
    }
    if(!evade&&!hero.attack&&s.rollTime===null&&!protocol.pending&&t>=earliest&&d<=reach){
      if(spec&&s.stamina>=spec.cost&&startAttack(hero,spec,yaw)){
        s.stamina-=spec.cost;spent+=spec.cost;starts++;
      }else if(spell&&protocol.cooldown<=0){
        requestAllSpell(protocol,spell,s,m,m.target,false,{equipment:item.id});
      }
    }
    const active=hero.attack,oldX=s.x,oldZ=s.z,wasRolling=s.rollTime!==null,before=s.stamina;
    const freedom=active?(prev?.phase==='recovery'?.38:.12)*(1-load*.21):protocol.pending?.36:1;
    // Approach, then hold. Reactive pilots roll to the side when able.
    const stop=mode==='close'?2.23:reach-.12;
    const approach=d>stop?1:(retreat&&d<stop-.45?-1:0);
    const axis=evade?yaw+dir*Math.PI/2:yaw;
    const speed=freedom*(evade?1:approach);
    step(s,{x:speed*Math.sin(axis),z:speed*Math.cos(axis),roll,directionalRoll:true,rollReferenceYaw:yaw,faceYaw:yaw},dt,limit);
    if(active)s.stamina=before;
    prev=advanceCombat(hero,dt);
    const effect=stepAllSpell(protocol,s,m,dt,m.target);
    if(effect?.kind==='cast'){starts++;spent+=ALL_SPELLS[spell].cost;}
    if(effect?.kind==='hit'){
      hits++;m.actor.hp=Math.max(0,m.actor.hp-scale(effect.damage,pd));
      if(!m.actor.hp)break;
    }
    m.age+=dt;
    if(!m.actor.attack)steerMachine(m,s,dt,bound);
    if(!m.actor.attack&&!hero.attack&&!prev?.canHit&&!wasRolling&&s.rollTime===null&&!s.iFrames){
      m.body.x=m.target.x;m.body.z=m.target.z;
      if(separateBodies(s,m.body,m.collider.radius,{massA:1+load,massB:m.body.profile.mass,
        boundaryA:limit,boundaryB:bound,maxCorrection:.085,
        fallbackX:Math.sin(yaw+Math.PI),fallbackZ:Math.cos(yaw+Math.PI)})>0){
        m.target.x=m.body.x;m.target.z=m.body.z;
      }
    }
    m.collider.x=m.target.x;m.collider.z=m.target.z;
    clearTargetOverlap(s,oldX,oldZ,m.collider);
    const abs=Math.hypot(s.x,s.z);
    if(abs>limit){s.x*=limit/abs;s.z*=limit/abs;}
    if(!m.actor.attack){
      m.check-=dt;
      if(m.actor.cooldown<=dt)m.seek+=dt;
      if(m.age>1.1&&m.check<=0&&m.actor.cooldown<.001&&!s.iFrames){
        const a=s.x-m.target.x,b=s.z-m.target.z,facing=Math.atan2(a,b);m.check=.24;
        for(const candidate of chooseMove(id,Math.hypot(a,b),m.serial,m.seek>4)){
          if(!canWalkClear(candidate,facing,m.collider,s,limit)){blocked++;continue;}
          if(startAttack(m.actor,{...candidate,damage:scale(candidate.damage,ed)},facing)){
            resetForgeBody(m.body);m.serial++;m.seek=0;enemyAttempts++;
            // Synthetic 0.10–0.32 seconds of lead before the hit, some missed reads.
            reaction=noise(seed,enemyAttempts*3+1)<.20?Infinity:
              candidate.windup-(.10+.22*noise(seed,enemyAttempts*3+2));
            dir=noise(seed,enemyAttempts*3+3)>.5?1:-1;
            break;
          }
        }
      }
    }
    const attack=advanceCombat(m.actor,dt);
    const hit=resolveHit(prev,s,m.actor,m.target);
    if(hit){hits++;if(hit.defeated)break;}
    const received=resolveHit(attack,m.target,hero,s,{invulnerable:s.iFrames});
    if(received?.damage){enemyHits++;damageTaken+=received.damage;protocol.pending=null;}
  }
  assert.equal(damageTaken,hero.maxHp-hero.hp);
  assert.ok(Number.isFinite(s.stamina)&&s.stamina>=0&&s.stamina<=100&&hero.hp>=0&&m.actor.hp>=0);
  return [!m.actor.hp?'win':!hero.hp?'loss':'timeout',t,damageTaken,starts,hits,s.rolls,spent,enemyAttempts,enemyHits,blocked];
}
console.log('scenario,policy,item,action,enemy,seed,result,ticks,taken,commits,hits,rolls,spent,foeStarts,foeHits,deferred');
for(const key of which.split(',')){
  assert.ok(Object.hasOwn(scenarios,key));
  for(const build of builds)for(const id of Object.keys(HP))for(const p of policies){
    for(let i=offset;i<offset+n;i++){
      console.log([key,p,build.item.id,build.skill,id,i,...duel(build,id,i,p,key)].join(','));
    }
  }
}
