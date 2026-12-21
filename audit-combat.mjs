import assert from 'node:assert/strict';
import {
  WEAPONS, ENEMY_MOVES, createCombatant, resetCombatant, startAttack, cancelAttack,
  advanceCombat, selectEnemyMove, resolveHit, inAttackFootprint,
} from './dist/combat-core.js';

let tests = 0;
function check(name, visit) {
  visit();
  ++tests;
  console.log('PASS', name);
}
const origin = {x: 0, z: 0};
const ahead = {x: 0, z: 1.5};
const all = [...Object.values(WEAPONS), ...Object.values(ENEMY_MOVES).flat()];

check('five player families, five machines, and no duplicate move IDs', () => {
  assert.equal(Object.keys(WEAPONS).length, 5);
  assert.equal(Object.keys(ENEMY_MOVES).length, 5);
  assert.equal(new Set(all.map(m => m.id)).size, 15);
  for (const m of all) {
    assert.ok(Object.isFrozen(m));
    assert.ok(m.windup > 0 && m.active > 0 && m.recovery > 0 && m.cooldown > 0);
    assert.ok(m.range > m.minRange && m.damage > 0);
  }
});

for (const m of all) {
  check(m.id + ': timing and one-contact semantics at 30/60/120 Hz', () => {
    for (const fps of [30, 60, 120]) {
      const actor = createCombatant('actor'), target = createCombatant('target');
      const point = {x: 0, z: (m.minRange + m.range) / 2};
      let phaseBits = 0, hits = 0, firstContact = Infinity;
      assert.ok(startAttack(actor, m, 0));
      assert.equal(startAttack(actor, m, 0), false);
      while (actor.attack) {
        const frame = advanceCombat(actor, 1 / fps);
        phaseBits |= {windup: 1, active: 2, recovery: 4}[frame.phase];
        assert.ok(frame.phaseProgress >= 0 && frame.phaseProgress <= 1);
        const hit = resolveHit(frame, origin, target, point);
        if (hit) { ++hits; firstContact = frame.t; }
        assert.equal(resolveHit(frame, origin, target, point), null);
      }
      assert.equal(phaseBits, 7);
      assert.equal(hits, 1);
      assert.equal(target.hp, 100 - m.damage);
      const contactStarts = m.windup + m.active * m.contactFrom;
      assert.ok(firstContact >= contactStarts - 1e-9 && firstContact - contactStarts <= 1 / fps + 1e-9);
      assert.equal(startAttack(actor, m, 0), false);
      advanceCombat(actor, m.cooldown);
      assert.equal(startAttack(actor, m, 0), true);
    }
  });
}

check('invulnerability consumes only that target’s contact and report carries zero damage', () => {
  const actor = createCombatant('actor'), a = createCombatant('a'), b = createCombatant('b');
  assert.ok(startAttack(actor, WEAPONS.rivet, 0));
  let frame = advanceCombat(actor, WEAPONS.rivet.windup + WEAPONS.rivet.active * .55);
  assert.deepEqual(resolveHit(frame, origin, a, ahead, {invulnerable: true}),
    {move: 'rivet', damage: 0, dodged: true, defeated: false});
  assert.equal(resolveHit(frame, origin, b, ahead).damage, 25);
  frame = advanceCombat(actor, .02);
  assert.equal(resolveHit(frame, origin, a, ahead), null);
  assert.equal(a.hp, 100);
});

check('early pose does not hit; contact window permits late entry and closes before recovery', () => {
  const actor = createCombatant('actor'), target = createCombatant('target'), m = WEAPONS.rivet;
  startAttack(actor, m, 0);
  assert.equal(advanceCombat(actor, m.windup - .01).canHit, false);
  assert.equal(advanceCombat(actor, .01 + m.active * .3).canHit, false);
  assert.equal(resolveHit(advanceCombat(actor, m.active * .25), origin, target, {x: 0, z: 9}), null);
  assert.ok(resolveHit(advanceCombat(actor, m.active * .1), origin, target, ahead));
  assert.equal(advanceCombat(actor, m.active * .15).phase, 'active');
  assert.equal(advanceCombat(actor, m.active * .05).canHit, false);
  assert.equal(advanceCombat(actor, m.active * .2).phase, 'recovery');
});

check('coarse step preserves an active-window sample but stale frames cannot damage', () => {
  const actor = createCombatant('actor'), a = createCombatant('a'), b = createCombatant('b'), m = WEAPONS.rivet;
  startAttack(actor, m, 0);
  const coarse = advanceCombat(actor, m.duration + 1);
  assert.ok(coarse.canHit && coarse.phase === 'recovery');
  assert.equal(resolveHit(coarse, origin, a, ahead).damage, 25);
  assert.equal(actor.cooldown, 0);
  assert.equal(startAttack(actor, m, 0), true);
  assert.equal(resolveHit(coarse, origin, b, ahead), null);
});

check('defeat interrupts attack; reset restores full capacity and rejects stale samples', () => {
  const attacker = createCombatant('attacker'), target = createCombatant('target', 5);
  startAttack(attacker, WEAPONS.rivet, 0);
  startAttack(target, ENEMY_MOVES.rook[0], Math.PI);
  const event = resolveHit(advanceCombat(attacker, .35), origin, target, ahead);
  assert.deepEqual(event, {move: 'rivet', damage: 5, dodged: false, defeated: true});
  assert.equal(target.hp, 0);
  assert.equal(target.attack, null);
  assert.equal(startAttack(target, WEAPONS.rivet, 0), false);
  resetCombatant(target);
  assert.ok(startAttack(target, WEAPONS.rivet, 0));
  const frame = advanceCombat(target, .35);
  resetCombatant(target);
  assert.equal(target.hp, 5);
  assert.equal(resolveHit(frame, ahead, attacker, origin), null);
});

check('locked +X headings and narrow side-step lanes use x/z world coordinates', () => {
  const rail = ENEMY_MOVES.trunnion[0];
  assert.ok(inAttackFootprint(rail, Math.PI / 2, origin, {x: 2.7, z: .53}));
  assert.equal(inAttackFootprint(rail, Math.PI / 2, origin, {x: 2.7, z: .55}), false);
  assert.equal(inAttackFootprint(rail, Math.PI / 2, origin, {x: -1, z: 0}), false);
  assert.equal(inAttackFootprint(rail, 0, origin, {x: 0, z: 4.15}), false);
  assert.ok(inAttackFootprint(rail, 0, origin, {x: 0, z: 4.14}));
});

check('radial blast wraps, prism sweep admits a close dead zone', () => {
  const slam = ENEMY_MOVES.kilnback[0], ray = ENEMY_MOVES.ray[0];
  assert.ok(inAttackFootprint(slam, 0, origin, {x: 0, z: -2}));
  assert.equal(inAttackFootprint(slam, 0, origin, {x: 0, z: -2.25}), false);
  assert.equal(inAttackFootprint(ray, 0, origin, {x: 0, z: 1.40}), false);
  assert.ok(inAttackFootprint(ray, 0, origin, {x: 0, z: 1.56}));
});

check('each enemy has two reachable base moves and deterministic selection', () => {
  for (const [id, [a, b]] of Object.entries(ENEMY_MOVES)) {
    const overlap = (Math.max(a.minRange, b.minRange) + Math.min(a.range, b.range)) / 2;
    assert.equal(selectEnemyMove(id, overlap, 0), a);
    assert.equal(selectEnemyMove(id, overlap, 1), b);
    assert.equal(selectEnemyMove(id, overlap, 1), selectEnemyMove(id, overlap, 101));
    assert.equal(selectEnemyMove(id, Math.max(a.range, b.range) + 0.01, 0), null);
  }
  assert.equal(selectEnemyMove('unknown', 1), null);
  assert.equal(selectEnemyMove('constructor', 1), null);
  assert.equal(selectEnemyMove('rook', -1), null);
});

check('caller can cancel and cannot retrigger during cooldown', () => {
  const actor = createCombatant('actor');
  startAttack(actor, WEAPONS.anvil, 0);
  assert.equal(cancelAttack(actor), true);
  assert.equal(cancelAttack(actor), false);
  assert.equal(startAttack(actor, WEAPONS.anvil, 0), false);
  advanceCombat(actor, .2);
  assert.equal(startAttack(actor, WEAPONS.anvil, 0), true);
  assert.throws(() => advanceCombat(actor, -1), RangeError);
  assert.throws(() => createCombatant('bad', 0), RangeError);
});

console.log(tests + ' combat-core checks passed.');
