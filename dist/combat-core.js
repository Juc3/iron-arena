// Iron Arena 0.0.2 fictional combat. Pure fixed-step rules, no rendering imports.
const EPS = 1e-9;
const PI = Math.PI;
const clamp01 = n => Math.max(0, Math.min(1, n));

function move(id, name, pose, windup, active, recovery, range, angle, damage, cost, cooldown, minRange = 0, width = 0, contactFrom = 0, contactTo = 1) {
  return Object.freeze({id, name, pose, windup, active, recovery, range, minRange,
    angle: angle * PI / 180, damage, cost, cooldown, width, contactFrom, contactTo, duration: windup + active + recovery});
}

export const WEAPONS = Object.freeze({
  rivet:   move('rivet',   'Rivet Edge',   'sweep',   .25, .16, .29, 2.13,  60, 25, 15, .04, 0, 0, .48, .79),
  anvil:   move('anvil',   'Anvil Driver', 'slam',    .60, .14, .52, 2.28,  47, 45, 30, .08, 0, 0, .58, .82),
  survey:  move('survey',  'Survey Pike',  'thrust',  .38, .15, .35, 3.24,  31, 29, 20, .05, 0, .60, .52, .82),
  weavers: move('weavers', 'Twin Weavers', 'paired',  .18, .21, .24, 1.66,  66, 20, 12, .06, 0, 0, .43, .77),
  aegis:   move('aegis',   'Aegis Plate',  'brace',   .34, .16, .33, 1.83,  54, 30, 19, .06, 0, 0, .53, .80),
});

export const ENEMY_MOVES = Object.freeze({
  rook: Object.freeze([
    move('rook-nod', 'Bell Clapper', 'nod', .99, .11, .46, 2.12, 37, 16, 0, .86),
    move('rook-sweep', 'Bell Skirt', 'sweep', 1.06, .18, .52, 2.40, 70, 13, 0, 1.08),
  ]),
  kilnback: Object.freeze([
    move('kilnback-stamp', 'Slag Stamp', 'slam', 1.28, .15, .66, 2.20, 180, 21, 0, 1.24),
    move('kilnback-vent', 'Kiln Fan', 'vent', 1.18, .23, .64, 3.55, 51, 15, 0, 1.17),
  ]),
  loomstalker: Object.freeze([
    move('loomstalker-snip', 'Shuttle Shear', 'paired', .92, .18, .47, 1.78, 59, 14, 0, .96),
    move('loomstalker-thread', 'Spindle Line', 'thrust', 1.02, .14, .50, 2.92, 28, 16, 0, 1.02, 0, .48),
  ]),
  trunnion: Object.freeze([
    move('trunnion-rail', 'Guide Rail', 'rail', 1.16, .22, .59, 4.14, 32, 20, 0, 1.26, 0, .54),
    move('trunnion-spade', 'Track Spade', 'brace', 1.06, .16, .65, 1.90, 61, 17, 0, 1.20),
  ]),
  ray: Object.freeze([
    move('ray-sweep', 'Prism Sweep', 'vent', 1.26, .27, .58, 4.40, 67, 16, 0, 1.20, 1.55),
    move('ray-fold', 'Lens Fold', 'fold', 1.00, .15, .40, 1.75, 64, 12, 0, 1.14),
  ]),
});

export function createCombatant(id, hp = 100) {
  if (!(Number.isFinite(hp) && hp > 0)) throw new RangeError('Expected a positive finite hit-point capacity');
  return {id, hp, maxHp: hp, attack: null, cooldown: 0, generation: 0};
}

export function startAttack(actor, spec, yaw, {replace = null} = {}) {
  if (actor.hp <= 0 || (actor.attack && actor.attack !== replace) || actor.cooldown > EPS || !Number.isFinite(yaw) ||
      !spec || !Number.isFinite(spec.duration) || spec.duration <= 0) return false;
  actor.generation++;
  actor.attack = {spec, yaw, elapsed: 0, confirmedHit: false, observed: new Set(), contacts:spec.hitWindows?.map(()=>new Set())};
  return true;
}

export function resetCombatant(actor) {
  actor.hp = actor.maxHp;
  actor.attack = null;
  actor.cooldown = 0;
  actor.generation++;
  return actor;
}

export function cancelAttack(actor) {
  if (!actor.attack) return false;
  actor.cooldown = Math.max(actor.cooldown, actor.attack.spec.cooldown);
  actor.attack = null;
  actor.generation++;
  return true;
}

export function advanceCombat(actor, dt) {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Expected a finite nonnegative timestep');
  const attack = actor.attack;
  if (!attack) {
    actor.generation++;
    actor.cooldown = Math.max(0, actor.cooldown - dt);
    return null;
  }
  const spec = attack.spec, from = attack.elapsed, t = Math.min(spec.duration, from + dt);
  attack.elapsed = t;
  const endActive = spec.windup + spec.active;
  // The crossed window still gets one simulation sample even if dt overshoots it.
  // World/collision sampling must therefore run at the arena's fixed simulation rate.
  let observed=attack.observed, strikeIndex=0;
  let touchedActive=false;
  if(spec.hitWindows){
    // The live fixed tick is shorter than the gap between the two beats.
    // Each beat may contact each foe once; the first cannot consume the second.
    strikeIndex=spec.hitWindows.findIndex(([lo,hi])=>t+EPS>=spec.windup+spec.active*lo&&from<spec.windup+spec.active*hi-EPS);
    if(strikeIndex>=0){touchedActive=true;observed=attack.contacts[strikeIndex];}
  }else{
    const contactStart=spec.windup+spec.active*(spec.contactFrom??0);
    const contactEnd=spec.windup+spec.active*(spec.contactTo??1);
    touchedActive=t+EPS>=contactStart&&from<contactEnd-EPS;
  }
  const phase = t < spec.windup - EPS ? 'windup' : t < endActive - EPS ? 'active' : 'recovery';
  const phaseProgress = phase === 'windup' ? t / spec.windup : phase === 'active'
    ? (t - spec.windup) / spec.active : (t - endActive) / spec.recovery;
  if (t >= spec.duration - EPS) {
    actor.attack = null;
    actor.cooldown = Math.max(0, spec.cooldown - (from + dt - t));
  }
  const generation = ++actor.generation;
  return {move: spec, phase, t, progress: clamp01(t / spec.duration), phaseProgress: clamp01(phaseProgress),
    yaw: attack.yaw, canHit: touchedActive, strikeIndex, actor, generation, observed};
}

export function selectEnemyMove(enemyId, distance, serial = 0) {
  const list = Object.hasOwn(ENEMY_MOVES, enemyId) ? ENEMY_MOVES[enemyId] : null;
  if (!list || !Number.isFinite(distance) || distance < 0) return null;
  // No randomness, clock, or frame-rate dependency. Alternate available actions in overlap.
  const order = Number.isFinite(serial) ? Math.abs(Math.trunc(serial)) % list.length : 0;
  for (let i = 0; i < list.length; i++) {
    const spec = list[(order + i) % list.length];
    if (distance <= spec.range && distance >= spec.minRange) return spec;
  }
  return null;
}

export function inAttackFootprint(move, yaw, attackerPosition, targetPosition) {
  const dx = targetPosition.x - attackerPosition.x, dz = targetPosition.z - attackerPosition.z;
  const d2 = dx * dx + dz * dz;
  if (!Number.isFinite(d2) || !Number.isFinite(yaw) ||
      d2 > move.range * move.range + EPS || d2 < move.minRange * move.minRange - EPS) return false;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const forward = dx * sin + dz * cos;
  if (move.width && Math.abs(dx * cos - dz * sin) > move.width + EPS) return false;
  return d2 < EPS || forward + EPS >= Math.sqrt(d2) * Math.cos(move.angle);
}

export function resolveHit(frame, attackerPosition, target, targetPosition, {invulnerable = false} = {}) {
  if (!frame?.canHit || frame.generation !== frame.actor.generation || frame.actor.hp <= 0 || frame.actor === target ||
      target.hp <= 0 || frame.observed.has(target) || !inAttackFootprint(frame.move, frame.yaw, attackerPosition, targetPosition)) return null;
  // An in-footprint dodge consumes this target's contact. I-frames ending a tick later
  // do not convert the very same swing into damage, but moving into a later live window can.
  frame.observed.add(target);
  const damage = invulnerable ? 0 : Math.min(target.hp, frame.move.damage);
  target.hp -= damage;
  if (damage > 0 && frame.actor.attack?.spec === frame.move) frame.actor.attack.confirmedHit = true;
  if (target.hp === 0) cancelAttack(target);
  return {move: frame.move.id, damage, dodged: Boolean(invulnerable), defeated: target.hp === 0};
}
