import {ROLL,createState} from './motion.js';
export const WAYPOINTS=Object.freeze({compass:Object.freeze({x:0,z:0,radius:3.1}),sight:Object.freeze({x:0,z:3.8,radius:1.05})});
export const HOLD_TICKS=24;
export const BEATS=Object.freeze([108,252,396]);
const RESPONSE=29;
export function spawnPractice(){return {...createState(),z:-7};}
export function makePractice(mode='circuit'){
 return {mode,stage:0,held:null,holdTicks:0,targets:new Set(),rollLock:null,ticks:0,beat:0,shown:-1,pending:false,hits:0};
}
const inside=(x,z,p)=>(x-p.x)**2+(z-p.z)**2<=p.radius**2;
export function practiceLockChange(p){
 p.held=null;p.holdTicks=0;p.rollLock=null;
}
export function stepPractice(p,{x,z,lock,started,finished}){
 if(p.mode==='free')return;
 if(p.mode==='timing'){
  if(p.beat===BEATS.length)return;
  p.ticks++;
  const pulse=BEATS[p.beat];
  if(started&&p.shown===p.beat&&p.ticks<=pulse+RESPONSE)p.pending=true;
  if(p.pending&&finished){p.hits++;p.beat++;p.pending=false;}
  else if(!p.pending&&p.ticks>pulse+RESPONSE)p.beat++;
  return;
 }
 if(p.stage===0&&inside(x,z,WAYPOINTS.compass))p.stage=1;
 if(p.stage===1&&inside(x,z,WAYPOINTS.sight))p.stage=2;
 if(p.stage===2){
  if(lock!==p.held){p.held=lock;p.holdTicks=0;}
  if(lock&&++p.holdTicks===HOLD_TICKS){p.targets.add(lock);if(p.targets.size===3)p.stage=3;}
 }
 if(p.stage===3){
  if(p.rollLock!==null&&p.rollLock!==lock)p.rollLock=null;
  if(started)p.rollLock=lock;
  if(finished&&p.rollLock!==null){p.stage=4;p.rollLock=null;}
 }
}
export function practiceHud(p){
 if(p.mode==='free')return ['FREE FLOOR','Explore, lock on, or roll at your own pace.','',false];
 if(p.mode==='timing'){
  if(p.beat===BEATS.length)return ['TIMING COMPLETE',p.hits+' of 3 on cue. Use Practice to try again.','',false];
  const n=BEATS[p.beat]-p.ticks;
  const go=!p.pending&&n<=0&&n>=-RESPONSE;
  return ['TIMING '+(p.beat+1)+' / 3',p.pending?'Roll accepted. Finish recovery.':go?'ROLL NOW':n<=36?'2 · Get ready':n<=72?'1 · Get ready':'Wait for the cue.',p.hits+' on cue',go];
 }
 switch(p.stage){
  case 0:return ['CIRCUIT 01 / 04','Follow the cool floor marks to the compass.','◇  ◇  ◇  ◇',false];
  case 1:return ['CIRCUIT 02 / 04','Continue straight to the double sight line.','◆  ◇  ◇  ◇',false];
  case 2:return ['CIRCUIT 03 / 04','Tap and hold lock on three different machines.',p.targets.size+' / 3 registered',false];
  case 3:return ['CIRCUIT 04 / 04','Finish a roll without leaving your lock.','◆  ◆  ◆  ◇',false];
  default:return ['SHIFT COMPLETE','Circuit clear. Keep practicing or return to the dock.','◆  ◆  ◆  ◆',false];
 }
}
export function rollPhaseLabel(s){
 const t=s.rollTime;
 return t===null?(s.stamina>=25?'Ready':'Low reserve'):t<(s.rollSpec?.activeStart??ROLL.activeStart)?'Coil':t<(s.rollSpec?.activeEnd??ROLL.activeEnd)?'Dodge':'Recover';
}
export function swipeDirection(dx,dy){return Math.abs(dx)>=56&&Math.abs(dx)>=Math.abs(dy)*1.8?Math.sign(dx):0;}
