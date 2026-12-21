import { createState, step, rollPose, ROLL } from './motion.js';

const dt=1/60;
const zero={x:0,z:0,roll:false};
const press=(x,z)=>({x,z,roll:true});
const ticks=(s,input,n=1,r=100)=>{for(let i=0;i<n;i++)step(s,input,dt,r);return s};
const planar=(s,o)=>Math.hypot(s.x-o.x,s.z-o.z);
const near=(x,y,t)=>Number.isFinite(x)&&Math.abs(x-y)<=t;
const finite=s=>['x','z','vx','vz','heading','phase','stamina'].every(k=>Number.isFinite(s[k]));
const result=(name,pass,detail)=>({name,pass:Boolean(pass),detail});
const num=x=>Number(x).toFixed(2);

/** Runs only synthetic inputs in isolated motion-state copies, never touching play. */
export function runAudit(){
 const initial=createState(),checks=[];
 const idle=ticks(createState(),zero,120);
 checks.push(result('Idle stability',finite(idle)&&near(planar(idle,initial),0,1e-9),
  '120 idle physics ticks'));
 const axis=ticks(createState(),{x:1,z:0},90);
 const diagonal=ticks(createState(),{x:1,z:1},90);
 const ratio=planar(diagonal,initial)/planar(axis,initial);
 const released=ticks({...axis},zero,90);
 checks.push(result('Normalized movement',near(ratio,1,.005)&&near(Math.hypot(released.vx,released.vz),0,.02),
  `Diagonal/straight ratio ${num(ratio)}; settles on release`));

 const roller=createState();
 step(roller,press(0,1),dt,100);
 let n=1,telemetry=true,invulnerableCount=0,maxTuck=0,midDistance=0;
 while(roller.rollTime!==null&&n<100){
  const time=roller.rollTime;
  const expected=time>=ROLL.iframeStart&&time<ROLL.iframeEnd;
  telemetry=telemetry&&roller.iFrames===expected;
  invulnerableCount+=Number(roller.iFrames);
  maxTuck=Math.max(maxTuck,rollPose(time).tuck);
  if(time>=ROLL.activeEnd&&midDistance===0)midDistance=planar(roller,initial);
  step(roller,n===2||n===5?press(1,0):{x:0,z:-1},dt,100);
  n++;
 }
 const travel=planar(roller,initial),end=rollPose(ROLL.duration);
 checks.push(result('Dodge travel and recovery',near(n*dt,ROLL.duration,2*dt)&&near(travel,ROLL.distance,.025)&&
  near(roller.x,initial.x,1e-7)&&roller.z>initial.z&&roller.rollTime===null&&near(midDistance,travel,.1),
  `${num(travel)} m over ${num(n*dt)} s; opposite steer did not interrupt`));
 checks.push(result('Roll pose and timing',telemetry&&invulnerableCount>0&&maxTuck>.8&&near(end.tuck,0,1e-8)&&near(end.angle,Math.PI*2,1e-8),
  `${invulnerableCount} fixed ticks in the future combat timing window`));
 const oldRolls=roller.rolls,oldStamina=roller.stamina;
 step(roller,press(1,0),dt,100);
 checks.push(result('Input lockout and rearm',oldRolls===1&&roller.rolls===2&&near(oldStamina-roller.stamina,25,1e-8),
  'Rapid retaps ignored; a fresh press after recovery works'));
 const empty=createState();empty.stamina=0;
 step(empty,press(1,0),dt,100);
 checks.push(result('Stamina gate',empty.rolls===0&&empty.rollTime===null,'Low stamina cannot start a roll'));

 const radius=Math.max(8,Math.hypot(initial.x,initial.z)+1);
 const wall=createState();
 let bounded=true;
 for(let i=0;i<380;i++){
  step(wall,{x:1,z:1,roll:i===70||i===175||i===290},dt,radius);
  bounded=bounded&&finite(wall)&&Math.hypot(wall.x,wall.z)<=radius+1e-7;
 }
 checks.push(result('Arena boundary',bounded&&Math.hypot(wall.x,wall.z)>radius-.1,
  'Walking and repeated rolls remain inside the ring'));
 return {pass:checks.every(check=>check.pass),passed:checks.filter(check=>check.pass).length,total:checks.length,checks};
}
