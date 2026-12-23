// Output auditable CSV to stdout. All item variants are produced by game functions.
// The dummy always stays in range. This is a contact and reserve test, not a duel.
import assert from 'node:assert/strict';
import {ARSENAL,arsenalMoveFor,arsenalMove} from '../../dist/arsenal-registry.js';
import {startAttack,createCombatant,advanceCombat,resolveHit,ENEMY_MOVES} from '../../dist/combat-core.js';
import {HP} from '../../dist/combat-lab.js';
import {forgeChargedMoveFor,makeForgeCharge,beginForgeCharge,forgeChargeCue} from '../../dist/forge-charge.js';
import {forgeFollowupFor,forgeLinkWait,forgeLink} from '../../dist/forge-combos.js';
import {ALL_SPELLS} from '../../dist/aoe-protocols.js';
import {FORGE_DT as dt} from '../../dist/forge-physics.js';
import {createState,step} from '../../dist/motion.js';

const format=process.argv[2]??'weapons';
const out=columns=>console.log(columns.map(v=>{
  const s=String(v);
  return /[",\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
}).join(','));
const sec=t=>Number((dt*t).toFixed(3)),round=x=>Number(x.toFixed(4));
const items=ARSENAL.filter(x=>!x.spells);
const modes=['J','K','L','hold-L','J-link','K-link','L-link'];
const player={x:0,z:0},mark={x:0,z:1};
function route(item,mode){
  const family=item.family,slot='JKL'.indexOf(mode[0]);
  if(mode==='hold-L'){
    const q=makeForgeCharge();
    assert.ok(beginForgeCharge(q,1,family,0));
    let hold=0;
    while(!forgeChargeCue(q,hold*dt).ready){hold++;assert.ok(hold<120);}
    return {hold,first:arsenalMove(item.id,forgeChargedMoveFor(family))};
  }
  const first=arsenalMoveFor(item.id,slot);
  if(!mode.endsWith('link'))return {hold:0,first};
  const link=forgeFollowupFor(first.action);
  return {hold:0,first,slot:link.slot,next:arsenalMove(item.id,link.move)};
}
function attacks(item,mode,hp,repeat){
  const {hold,first,next,slot}=route(item,mode),hero=createCombatant('praetor'),target=createCombatant('dummy',hp);
  const body=createState();
  let busyTicks=0,t=0,left=hold,started=0,used=0,linked=false;
  const beats=[];
  for(;t<3600&&target.hp;t++){
    if(!hero.attack&&hero.cooldown<=1e-9){
      if(started&&!repeat)break;
      if(left>0)left--;
      else if(body.stamina>=first.cost){
        assert.ok(startAttack(hero,first,0));started++;used+=first.cost;
        body.stamina-=first.cost;left=hold;linked=false;
      }
    }
    if(next&&!linked&&hero.attack&&forgeLinkWait(hero,item.family,slot)===0&&body.stamina>=next.cost){
      assert.ok(forgeLink(hero,item.family,slot));
      assert.ok(startAttack(hero,next,0,{replace:hero.attack}));
      linked=true;body.stamina-=next.cost;used+=next.cost;
    }
    if(!hero.attack)step(body,{x:0,z:0},dt);else busyTicks++;
    const frame=advanceCombat(hero,dt);
    const hit=resolveHit(frame,player,target,mark);
    if(hit)beats.push([t+1,hit.damage]);
  }
  if(repeat)assert.equal(target.hp,0);
  else{
    assert.equal(started,1);
    assert.equal(beats.length,[first,next].filter(Boolean).reduce((a,m)=>a+(m.hitWindows?.length??1),0));
    assert.equal(used,first.cost+(next?.cost??0));
  }
  return {t,beats,used,started,busyTicks};
}
if(format==='weapons'){
  out(['item','family','route','opener','follow','payment','first_reach','hold_ticks','contact_ticks','hit_values','full_damage','damage_per_reserve','can_pay_and_keep_25','cycle_ticks','burst_dps','sustain_ceiling_dps',...Object.keys(HP).flatMap(id=>[id+'_activations',id+'_seconds'])]);
  for(const item of items)for(const mode of modes){
    const {first,next,slot,hold}=route(item,mode),r=attacks(item,mode,1e6,false);
    const d=r.beats.reduce((a,b)=>a+b[1],0);
    const busy=r.busyTicks*dt;
    // Continuous approximation. Reserve returns only outside melee. Cooldown/idle/hold can restore it.
    const ceiling=d/Math.max(dt*r.t,busy+r.used/29);
    out([item.id,item.family,mode,first.name,next?'JKL'[slot]+' '+next.name:'',r.used,first.range,hold,
      r.beats.map(b=>b[0]).join('|'),r.beats.map(b=>b[1]).join('|'),d,round(d/r.used),r.used<=75,
      r.t,round(d/(r.t*dt)),round(ceiling),
      ...Object.values(HP).flatMap(hp=>{const x=attacks(item,mode,hp,true);return [x.started,sec(x.t)];})]);
  }
}else if(format==='thresholds'){
  out(['item','action','enemy','base_hp','hits_per_action','damage_per_hit','actions','hp_headroom','next_hp_needing_extra_action','per_hit_needed_to_save_one','actions_if_hp_plus_25pct','actions_if_both_plus_25pct']);
  function emit(item,action,hit,count){
    for(const [id,h] of Object.entries(HP)){
      const total=hit*count,k=Math.ceil(h/total),rise=Math.round(h*1.25);
      out([item,action,id,h,count,hit,k,k*total-h,k*total+1,k>1?Math.ceil(h/((k-1)*count)):'',Math.ceil(rise/total),Math.ceil(rise/(count*Math.round(hit*1.25)))]);
    }
  }
  for(const item of items)for(const key of modes.slice(0,4)){
    const {first}=route(item,key);
    emit(item.id,key,first.damage,first.hitWindows?.length??1);
  }
  for(const [key,spell] of Object.entries(ALL_SPELLS))if(spell.damage)emit('cast',key,spell.damage,spell.maxHits??1);
}else if(format==='incoming'){
  out(['enemy','hp','attack','windup','active','recovery','cooldown','reach','min_reach','damage','lethal_hit','safe_hits','one_shell_lethal_hit','lethal_hit_plus_15pct','first_damage_to_kill_one_hit_sooner']);
  for(const [id,moves] of Object.entries(ENEMY_MOVES))for(const m of moves){
    const d=m.damage,k=Math.ceil(100/d);
    out([id,HP[id],m.id,m.windup,m.active,m.recovery,m.cooldown,m.range,m.minRange,d,k,k-1,
      1+Math.ceil((100-Math.ceil(d/2))/d),Math.ceil(100/Math.round(d*1.15)),Math.ceil(100/(k-1))]);
  }
}else throw Error('Expected weapons, thresholds or incoming');
