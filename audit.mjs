import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const choices = process.argv[2]
  ? [pathToFileURL(path.resolve(process.argv[2]))]
  : [new URL('./dist/motion.js', import.meta.url), new URL('./motion.js', import.meta.url)];
let source;
for (const candidate of choices) {
  if (await access(candidate).then(() => true, () => false)) { source = candidate; break; }
}
if (!source) {
  console.error('Motion implementation not found. Usage: node audit.mjs [path/to/motion.js]');
  process.exit(2);
}
const { createState, step, rollPose, ROLL } = await import(source);
const DT = 1 / 60;
const FIELDS = ['x', 'z', 'vx', 'vz', 'heading', 'phase', 'rolls'];
const neutral = { x: 0, z: 0, roll: false };
const movement = (x, z, roll = false) => ({x, z, roll});
function advance(state, input = neutral, frames = 1, radius = 100, dt = DT) {
  assert.ok(state && typeof state === 'object');
  for (let i = 0; i < frames; i++) {
    const next = step(state, input, dt, radius);
    if (next && typeof next === 'object' && 'x' in next && 'z' in next) state = next;
    for (const key of FIELDS) assert.ok(Number.isFinite(state[key]), `Nonfinite ${key}`);
    assert.ok(state.rollTime === null || Number.isFinite(state.rollTime), 'Nonfinite roll timer');
  }
  return state;
}
function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function near(value, expected, tolerance, label) {
  assert.ok(Math.abs(value - expected) <= tolerance,
     `${label}: wanted ${expected} ± ${tolerance}, got ${value}`);
}
const check = [];
function test(name, fn) { check.push({name, fn}); }

test('idle stays planted; fresh state has no roll', () => {
  const start = createState();
  const origin = {x: start.x, z: start.z};
  assert.equal(start.rollTime, null);
  assert.equal(start.rolls, 0);
  const end = advance(start, neutral, 180);
  near(distance(end, origin), 0, 1e-8, 'Idle travel');
  near(Math.hypot(end.vx, end.vz), 0, 1e-8, 'Idle speed');
});

test('motion respects world axes and settles after release', () => {
  for (const [x, z] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    let s = createState();
    const start = {x:s.x,z:s.z};
    s = advance(s, movement(x,z), 60);
    const dx=s.x-start.x, dz=s.z-start.z;
    assert.ok(dx*x + dz*z > 0.2, `No travel in input direction ${x},${z}`);
    near(dx*z - dz*x, 0, 1e-5, 'Perpendicular travel');
    s = advance(s, neutral, 120);
    near(Math.hypot(s.vx,s.vz), 0, 0.02, 'Released speed');
  }
});

test('diagonal does not gain speed and analog inputs retain direction', () => {
  const start = createState();
  const startPos = {x:start.x,z:start.z};
  const axis = advance(createState(), movement(1,0),60);
  const diagonal = advance(createState(), movement(1,1),60);
  near(distance(axis,startPos), distance(diagonal,startPos), 0.05, 'Diagonal travel');
  near(diagonal.x-start.x, diagonal.z-start.z, 0.05, 'Diagonal components');
  const analog = advance(createState(), movement(0.2,-0.5),60);
  assert.ok(analog.x>start.x && analog.z<start.z, 'Analog signs lost');
});

test('identical 60 Hz commands replay exactly', () => {
  const run = () => {
    let s=createState();
    for (let i=0;i<240;i++) {
      s=advance(s,movement(Math.cos(i/29),Math.sin(i/43),[25,27,149].includes(i)));
    }
    return FIELDS.concat('rollTime').map(k=>s[k]);
  };
  assert.deepEqual(run(),run());
});

test('roll enters, travels, locks out rapid taps and rearms', () => {
  let state=advance(createState(),movement(0,1),12);
  const before={x:state.x,z:state.z};
  state=advance(state,movement(0,1,true));
  assert.equal(state.rolls,1);
  assert.notEqual(state.rollTime,null);
  let frames=1;
  while(state.rollTime!==null && frames<121){
    const retap=frames===2 || frames===4;
    state=advance(state,movement(0,0,retap));
    assert.equal(state.rolls,1,'Rapid retap created or queued a roll');
    frames++;
  }
  near(frames*DT,ROLL?.duration ?? 0.68,3*DT,'Roll duration');
  assert.equal(state.rollTime,null,'Roll never recovered');
  assert.ok(state.z-before.z>0.3,'Roll did not travel in the chosen direction');
  near(state.x,before.x,0.06,'Roll drift');
  state=advance(state,neutral,90);
  assert.equal(state.rolls,1,'Suppressed tap replayed after recovery');
  state=advance(state,movement(-1,0,true));
  assert.equal(state.rolls,2,'Fresh tap after recovery did not trigger');
});

test('roll travel has a committed direction, acceleration and recovery', () => {
  let s=createState();
  const start={x:s.x,z:s.z};
  s=advance(s,movement(0,1,true));
  const history=[distance(s,start)];
  while(s.rollTime!==null && history.length<100){
    // Opposite steering during the roll must not change its committed direction.
    s=advance(s,movement(0,-1));
    history.push(distance(s,start));
  }
  const i=t=>Math.min(history.length-1,Math.round(t/DT)-1);
  const early=history[i(.08)];
  const middle=history[i(.47)];
  const end=history.at(-1);
  assert.ok(s.z>start.z,'Opposite steering redirected the roll');
  assert.ok(middle-early>1.5,'Active travel is too short');
  assert.ok(end>2.4 && end<4.2,`Roll travel should be about 3m, got ${end.toFixed(2)}m`);
  assert.ok(end-middle<.8,'Recovery drift is too large');
});

test('movement and rolls cannot cross the arena radius', () => {
  let state=createState();
  const radius=Math.max(8, Math.hypot(state.x,state.z)+1);
  for(let i=0;i<420;i++){
    state=advance(state,movement(1,.35,i===200||i===300),1,radius);
    assert.ok(Math.hypot(state.x,state.z)<=radius+1e-5,'Movement passed the radius');
  }
  assert.ok(Math.hypot(state.x,state.z)>radius-2.5,'Boundary check never approached the wall');
});

test('roll pose is deterministic and finite, and moves through distinct poses', () => {
  const duration=ROLL?.duration ?? .68;
  const values=Array.from({length:11},(_,i)=>rollPose(duration*i/10));
  const scalars=(v)=>typeof v==='number'?[v]:v&&typeof v==='object'?Object.values(v).flatMap(scalars):[];
  for (const [i,v] of values.entries()) {
    const numbers=scalars(v);
    assert.ok(numbers.length>0 && numbers.every(Number.isFinite),`Invalid pose at ${i/10}`);
    assert.deepEqual(v,rollPose(duration*i/10),`Pose not deterministic at ${i/10}`);
  }
  assert.ok(new Set(values.map(x=>JSON.stringify(x))).size>3,'Roll pose is almost constant');
});

test('zero-input roll and near-wall retap stay finite', () => {
  let s=createState();
  const radius=Math.max(8,Math.hypot(s.x,s.z)+1);
  s=advance(s,movement(0,0,true),1,radius);
  for(let i=0;i<120;i++) s=advance(s,movement(-0.8,0.6,i===3),1,radius);
  assert.equal(s.rollTime,null);
  assert.ok(Math.hypot(s.x,s.z)<=radius+1e-5);
});

let failures=0;
for (const {name,fn} of check) {
  try { fn(); console.log(`PASS  ${name}`); }
  catch(error){ failures++; console.error(`FAIL  ${name}\n      ${error.message}`); }
}
console.log(`${check.length-failures}/${check.length} movement checks passed`);
if (!process.argv[2]) {
  const {runAudit}=await import('./dist/audit-core.js');
  const report=runAudit();
  for (const c of report.checks) {
    console[c.pass?'log':'error'](`${c.pass?'PASS':'FAIL'}  Browser audit: ${c.name} — ${c.detail}`);
  }
  console.log(`${report.passed}/${report.total} browser audit checks passed`);
  if(!report.pass) failures++;
}
process.exitCode=failures?1:0;
