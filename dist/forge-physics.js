// Small planar and presentation-only solver for Iron Arena's existing fixed tick.
// Mass is a relative game unit, not kilograms. Constraints do not change damage,
// attack windows, dodge timing, or the authoritative authored grip transforms.
const TAU = 2 * Math.PI;
export const FORGE_DT = 1 / 60;
const MAX_DT = 1 / 15;
const EPS = 1e-8;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(value, hi));
const finite = value => Number.isFinite(value) ? value : 0;
const dtWithin = dt => clamp(finite(dt), 0, MAX_DT);
const chassis = (mass, drive, damping, springHz, maxLean) =>
  Object.freeze({mass, drive, damping, springHz, maxLean});
const armament = (mass, inertia, springHz, maxDeflection) =>
  Object.freeze({mass, inertia, springHz, maxDeflection});

export const CHASSIS_PHYSICS = Object.freeze({
  praetor:     chassis(1.00, 10.0, 15.0, 5.8, .095),
  rook:        chassis(1.76, 12.0, 19.0, 4.7, .070),
  kilnback:    chassis(2.44, 13.5, 25.0, 4.0, .063),
  loomstalker: chassis(0.69,  9.5, 12.0, 7.2, .112),
  trunnion:    chassis(1.96, 13.3, 22.5, 4.6, .072),
  ray:         chassis(.86, 10.1, 13.0, 6.2, .083),
});

export const ARMAMENT_PHYSICS = Object.freeze({
  rivet:   armament(.20, .31,  7.8, .083),
  anvil:   armament(.60, .94,  4.9, .160),
  survey:  armament(.28, .66,  6.3, .092),
  weavers: armament(.15, .24,  8.9, .065), // Both props together.
  aegis:   armament(.43, .53,  5.9, .110),
});
const own = (items, id, fallback) => Object.hasOwn(items, id) ? items[id] : fallback;
export const chassisPhysics = id => own(CHASSIS_PHYSICS, id, CHASSIS_PHYSICS.praetor);
export const armamentPhysics = id => own(ARMAMENT_PHYSICS, id, ARMAMENT_PHYSICS.rivet);

export function createForgeBody(id = 'praetor') {
  return {profile: chassisPhysics(id), vx: 0, vz: 0, ax: 0, az: 0};
}
export function resetForgeBody(body, vx = 0, vz = 0) {
  body.vx = finite(vx); body.vz = finite(vz);
  body.ax = body.az = 0;
  return body;
}

// Exact first-order target response on each axis; common blend gives rotation
// symmetry and preserved analog/diagonal input. The controller supplies the
// desired velocity; the body supplies its force/mass response.
export function stepDrive(body, targetVx, targetVz, dt, load = 0, moving = undefined) {
  dt = dtWithin(dt);
  if (!dt) return body;
  const p = body.profile ?? CHASSIS_PHYSICS.praetor;
  const tx = clamp(finite(targetVx), -16, 16);
  const tz = clamp(finite(targetVz), -16, 16);
  const m = p.mass + clamp(finite(load), 0, 1);
  const active = moving ?? (tx * tx + tz * tz > 1e-6);
  const blend = -Math.expm1(-dt * (active ? p.drive : p.damping) / m);
  const x = finite(body.vx), z = finite(body.vz);
  const dvx = (tx - x) * blend, dvz = (tz - z) * blend;
  body.vx = x + dvx; body.vz = z + dvz;
  body.ax = dvx / dt; body.az = dvz / dt;
  return body;
}
export function createForgeSpring(value = 0) { return {value: finite(value), velocity: 0}; }

// Exact critically damped step for a constant goal on the interval. Capping
// both goal and displacement keeps landed reactions and attached props bounded.
export function stepDampedSpring(state, target, dt, hz = 6, limit = 1) {
  dt = dtWithin(dt);
  limit = Math.abs(finite(limit));
  const q = clamp(finite(target), -limit, limit);
  const omega = TAU * clamp(finite(hz), .1, 20);
  const start = clamp(finite(state.value), -limit, limit);
  const x = start - q, v = clamp(finite(state.velocity), -omega * limit * 4, omega * limit * 4);
  const c = v + omega * x, e = Math.exp(-omega * dt);
  const value = q + (x + c * dt) * e, velocity = (v - omega * c * dt) * e;
  state.value = clamp(value, -limit, limit);
  state.velocity = (value >= limit && velocity > 0) || (value <= -limit && velocity < 0) ? 0 : velocity;
  return state.value;
}

export function createChassisWeight() {
  return {side: createForgeSpring(), forward: createForgeSpring(), impact: createForgeSpring()};
}
export function resetChassisWeight(weight) {
  weight.side.value = weight.side.velocity = 0;
  weight.forward.value = weight.forward.velocity = 0;
  weight.impact.value = weight.impact.velocity = 0;
  return weight;
}
// Copies no scene state. Spring channels are local roll, pitch and compression;
// only feed these into presentation, never into a hit, roll, or target query.
export function stepChassisWeight(weight, body, yaw, dt, enabled = true) {
  const p = body.profile ?? CHASSIS_PHYSICS.praetor, a = finite(yaw);
  const sin = Math.sin(a), cos = Math.cos(a);
  const ax = enabled ? finite(body.ax) : 0, az = enabled ? finite(body.az) : 0;
  // Headroom leaves room for authored torso poses on top of the lean.
  stepDampedSpring(weight.side, (ax * cos - az * sin) * -.0039, dt, p.springHz, p.maxLean);
  stepDampedSpring(weight.forward, (ax * sin + az * cos) * .0047, dt, p.springHz, p.maxLean);
  stepDampedSpring(weight.impact, 0, dt, p.springHz, .038);
  return weight;
}
export function impulseChassisWeight(weight, id, intensity = 1) {
  const m = chassisPhysics(id).mass;
  weight.impact.velocity = clamp(finite(weight.impact.velocity) - clamp(finite(intensity), 0, 1) * .85 / m, -1.3, 0);
}

const inverseMass = mass => mass === Infinity ? 0 : 1 / clamp(Number.isFinite(mass) ? mass : 1, .08, 100);
function circleTravel(x, z, dx, dz, radius) {
  if (radius === Infinity) return Infinity;
  if (!(radius > 0) || x * x + z * z > radius * radius + EPS) return 0;
  const dot = x * dx + z * dz;
  return Math.max(0, -dot + Math.sqrt(Math.max(0, dot * dot + radius * radius - x * x - z * z)));
}

// Correct existing overlap along the same axis used to measure it. Boundary
// limits spill the correction to the other movable body, not past the arena.
// Final return is the amount resolved; callers can keep old swept/roll checks.
export function separateBodies(a, b, minDistance, opts = {}) {
  const ax = a.x, az = a.z, bx = b.x, bz = b.z;
  if (!Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) ||
      !Number.isFinite(bz) || !Number.isFinite(minDistance) || minDistance <= 0) return 0;
  const {
    massA = 1, massB = 1, boundaryA = Infinity, boundaryB = Infinity,
    maxCorrection = Infinity, fallbackX = 0, fallbackZ = -1,
  } = opts;
  const dx = ax - bx, dz = az - bz, dist = Math.hypot(dx, dz);
  const depth = Math.min(minDistance - dist, Math.max(0, maxCorrection));
  const wa = inverseMass(massA), wb = inverseMass(massB), sum = wa + wb;
  if (!(depth > EPS) || !sum) return 0;
  const fx = finite(fallbackX), fz = finite(fallbackZ), fd = Math.hypot(fx, fz);
  const nx = dist > EPS ? dx / dist : fd > EPS ? fx / fd : 0;
  const nz = dist > EPS ? dz / dist : fd > EPS ? fz / fd : -1;
  const ca = wa > 0 ? circleTravel(ax, az, nx, nz, boundaryA) : 0;
  const cb = wb > 0 ? circleTravel(bx, bz, -nx, -nz, boundaryB) : 0;
  let da = Math.min(ca, depth * wa / sum);
  let db = Math.min(cb, depth - depth * wa / sum);
  da = Math.min(ca, depth - db);
  db = Math.min(cb, depth - da);
  if (da > 0) { a.x += nx * da; a.z += nz * da; }
  if (db > 0) { b.x -= nx * db; b.z -= nz * db; }

  // Zero restitution: stop the closing part of velocity only; tangential
  // movement remains free. Locked/scripted targets may have no velocity fields.
  const va = wa > 0 && Number.isFinite(a.vx) && Number.isFinite(a.vz);
  const vb = wb > 0 && Number.isFinite(b.vx) && Number.isFinite(b.vz);
  const rel = ((va ? a.vx : 0) - (vb ? b.vx : 0)) * nx +
    ((va ? a.vz : 0) - (vb ? b.vz : 0)) * nz;
  if (rel < 0 && (va || vb)) {
    const j = -rel / ((va ? wa : 0) + (vb ? wb : 0));
    if (va) { a.vx += nx * j * wa; a.vz += nz * j * wa; }
    if (vb) { b.vx -= nx * j * wb; b.vz -= nz * j * wb; }
  }
  return da + db;
}
