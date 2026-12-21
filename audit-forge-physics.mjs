import assert from 'node:assert/strict';
import {FIXED_COMBAT_IDS, steerMachine} from './dist/combat-lab.js';
import {ENEMY_MOVES} from './dist/combat-core.js';
import {
  CHASSIS_PHYSICS, ARMAMENT_PHYSICS, FORGE_DT, chassisPhysics, armamentPhysics,
  createForgeBody, resetForgeBody, stepDrive, createForgeSpring, stepDampedSpring,
  createChassisWeight, resetChassisWeight, stepChassisWeight, impulseChassisWeight, separateBodies,
} from './dist/forge-physics.js';

const D = FORGE_DT;
let passed = 0;
function audit(name, check) { check(); console.log('PASS:', name); passed++; }
function almost(a, b, eps = 1e-10) {
  assert(Math.abs(a - b) <= eps, `expected ${a} to match ${b} within ${eps}`);
}

audit('six immutable chassis, five immutable class-specific armaments; literal unknown IDs fallback safely', () => {
  assert.equal(Object.keys(CHASSIS_PHYSICS).length, 6);
  assert.equal(Object.keys(ARMAMENT_PHYSICS).length, 5);
  for (const p of [...Object.values(CHASSIS_PHYSICS), ...Object.values(ARMAMENT_PHYSICS)]) assert(Object.isFrozen(p));
  assert.equal(chassisPhysics('constructor'), CHASSIS_PHYSICS.praetor);
  assert.equal(armamentPhysics('__proto__'), ARMAMENT_PHYSICS.rivet);
  assert(ARMAMENT_PHYSICS.anvil.inertia > ARMAMENT_PHYSICS.aegis.inertia);
  assert(ARMAMENT_PHYSICS.survey.inertia > ARMAMENT_PHYSICS.survey.mass);
  assert(ARMAMENT_PHYSICS.weavers.springHz > ARMAMENT_PHYSICS.anvil.springHz);
});

audit('baseline has old 60 Hz drive/brake response; diagonal parity at matching input speed', () => {
  const x = createForgeBody(), diag = createForgeBody();
  for (let n = 0; n < 30; n++) {
    const old = x.vx;
    stepDrive(x, 2.85, 0, D);
    stepDrive(diag, 2.85 / Math.SQRT2, 2.85 / Math.SQRT2, D);
    almost(x.vx, old + (2.85 - old) * (1 - Math.exp(-10 * D)));
    almost(x.vx, Math.hypot(diag.vx, diag.vz));
  }
  const old = x.vx;
  stepDrive(x, 0, 0, D, 0, false);
  almost(x.vx, old * Math.exp(-15 * D));
});

audit('heavier chassis/load accelerate slower but settle at the same requested steady speed', () => {
  const loom = createForgeBody('loomstalker'), kiln = createForgeBody('kilnback');
  const empty = createForgeBody(), heavy = createForgeBody(), light = createForgeBody();
  for (let i = 0; i < 5; i++) {
    stepDrive(loom, 2, 0, D); stepDrive(kiln, 2, 0, D);
    stepDrive(empty, 2, 0, D);
    stepDrive(heavy, 2, 0, D, ARMAMENT_PHYSICS.anvil.mass);
    stepDrive(light, 2, 0, D, ARMAMENT_PHYSICS.weavers.mass);
  }
  assert(loom.vx > kiln.vx);
  assert(empty.vx > light.vx && light.vx > heavy.vx);
  for (let i = 0; i < 300; i++) {
    stepDrive(loom, 2, 0, D); stepDrive(kiln, 2, 0, D);
    stepDrive(heavy, 2, 0, D, ARMAMENT_PHYSICS.anvil.mass);
  }
  almost(loom.vx, 2); almost(kiln.vx, 2); almost(heavy.vx, 2);
  resetForgeBody(heavy, 1.25, -.5);
  assert.deepEqual([heavy.vx, heavy.vz, heavy.ax, heavy.az], [1.25, -.5, 0, 0]);
});

audit('spring has no overshoot for a stationary start and is time subdivision-invariant with a constant goal', () => {
  const a = createForgeSpring(), b = createForgeSpring();
  let last = 0;
  for (let i = 0; i < 60; i++) {
    stepDampedSpring(a, .08, D, 4.1, .12);
    stepDampedSpring(b, .08, D / 2, 4.1, .12);
    stepDampedSpring(b, .08, D / 2, 4.1, .12);
    assert(a.value >= last - 1e-12 && a.value <= .08 + 1e-12);
    almost(a.value, b.value); almost(a.velocity, b.velocity);
    last = a.value;
  }
  almost(a.value, .08);
});

audit('spring fences corrupted goals, stalled frame gap, displacement, and outward speed at hard limits', () => {
  const s = {value: .2, velocity: Infinity};
  assert.equal(stepDampedSpring(s, NaN, 0, 8, .1), .1);
  s.value = .1; s.velocity = 2;
  stepDampedSpring(s, 50, D, 8, .1);
  assert.equal(s.value, .1); assert.equal(s.velocity, 0);
  const a = createForgeSpring(.04), b = createForgeSpring(.04);
  stepDampedSpring(a, 0, 100000, 7, .1);
  stepDampedSpring(b, 0, 1 / 15, 7, .1);
  assert.deepEqual(a, b);
});

audit('impacts compress light models more, settle, and reset with no stale pose', () => {
  const light = createChassisWeight(), heavy = createChassisWeight();
  const l = createForgeBody('loomstalker'), h = createForgeBody('kilnback');
  impulseChassisWeight(light, 'loomstalker'); impulseChassisWeight(heavy, 'kilnback');
  stepChassisWeight(light, l, 0, D); stepChassisWeight(heavy, h, 0, D);
  assert(light.impact.value < heavy.impact.value && heavy.impact.value < 0);
  stepDrive(l, 2, 0, D); stepChassisWeight(light, l, 0, D);
  assert(light.side.value < 0);
  for (let i = 0; i < 80; i++) stepChassisWeight(light, l, 0, D, false);
  almost(light.impact.value, 0); almost(light.side.value, 0);
  resetChassisWeight(light);
  assert.deepEqual(light, createChassisWeight());
});

audit('split correction preserves center of mass; normal velocity becomes inelastic without damping tangent', () => {
  const a = {x: 0, z: 0, vx: 2, vz: 3}, b = {x: .5, z: 0, vx: -2, vz: 4};
  almost(separateBodies(a, b, 1, {massA: 1, massB: 3}), .5);
  almost(a.x, -.375); almost(b.x, .625);
  almost(a.x * 1 + b.x * 3, 1.5);
  almost(a.vx, -1); almost(b.vx, -1);
  assert.equal(a.vz, 3); assert.equal(b.vz, 4);
});

audit('static scripted targets, stadium walls and exact coincidence resolve deterministically', () => {
  const a = {x: -.5, z: 0, vx: 1, vz: 3}, b = {x: 0, z: 0, vx: -2, vz: 4};
  separateBodies(a, b, 1, {massB: Infinity});
  assert.deepEqual(a, {x: -1, z: 0, vx: 0, vz: 3});
  assert.deepEqual(b, {x: 0, z: 0, vx: -2, vz: 4});
  a.x = -4; b.x = -3.7;
  separateBodies(a, b, 1, {boundaryA: 4, boundaryB: 4});
  almost(a.x, -4); almost(b.x, -3);
  a.x = b.x = a.z = b.z = 0;
  separateBodies(a, b, .8, {fallbackX: 1, fallbackZ: 0, maxCorrection: .25});
  almost(a.x, .125); almost(b.x, -.125); assert.equal(a.z, 0); assert.equal(b.z, 0);
});

audit('1,536 deterministic, bounded contact + drive scenarios; no sticky penetration in unconstrained arena', () => {
  function run(seed) {
    const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const record = [];
    for (let i = 0; i < 1536; i++) {
      const th = next() * 2 * Math.PI, r = next() * 3.8, d = next() * .95;
      const cx = Math.cos(th) * r, cz = Math.sin(th) * r, sign = i % 2 ? 1 : -1;
      const m1 = .1 + next() * 5, m2 = .1 + next() * 5;
      const angle = th + sign * next() * Math.PI;
      const a = {x: cx, z: cz, vx: next() - .5, vz: next() - .5};
      const b = {x: cx + Math.cos(angle) * d, z: cz + Math.sin(angle) * d, vx: next() - .5, vz: next() - .5};
      const orig = Math.hypot(a.x - b.x, a.z - b.z);
      separateBodies(a, b, 1, {massA: m1, massB: m2, boundaryA: 5, boundaryB: 5});
      almost(Math.hypot(a.x - b.x, a.z - b.z), 1);
      assert(Math.hypot(a.x, a.z) <= 5 + 1e-9 && Math.hypot(b.x, b.z) <= 5 + 1e-9);
      const lhs = (a.vx - b.vx) * (a.x - b.x) + (a.vz - b.vz) * (a.z - b.z);
      assert(lhs >= -1e-9, `closing normal velocity at ${orig}`);
      const body = createForgeBody(i % 2 ? 'ray' : 'praetor');
      stepDrive(body, a.vx, b.vz, D);
      record.push(a.x, b.z, body.ax, body.az);
    }
    return record;
  }
  assert.deepEqual(run(20261221), run(20261221));
});

audit('five actual combat approach controllers ease in without crossing the authored stopping lane', () => {
  const firstStep = {};
  for (const id of FIXED_COMBAT_IDS) {
    const target = {x: 0, z: 5, radius: .8};
    const e = {id, serial: 0, body: createForgeBody(id), target, speed: 1.8, travel: 0};
    const move = ENEMY_MOVES[id][0], goal = Math.max(target.radius + .16, move.minRange + .20, move.range * .88);
    for (let i = 0; i < 340; i++) {
      steerMachine(e, {x: 0, z: 0}, D, 12);
      assert(target.z >= goal - 1e-8);
      assert.equal(target.x, 0);
      if (i === 0) firstStep[id] = 5 - target.z;
    }
    assert(target.z <= goal + .05);
    assert(e.travel > 1);
  }
  assert(firstStep.loomstalker > firstStep.kilnback * 2);
});

console.log(`Forge physics: ${passed} checks passed.`);
