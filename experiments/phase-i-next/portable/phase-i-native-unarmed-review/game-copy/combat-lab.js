// Encounter decisions for the opt-in, single-machine Foundry test.
import {step} from './motion.js';
import {stepDrive,resetForgeBody} from './forge-physics.js';
import {ENEMY_MOVES, inAttackFootprint, selectEnemyMove} from './combat-core.js';

export const FIXED_COMBAT_IDS=Object.freeze(['rook','kilnback','loomstalker','trunnion','ray']);
export const MOB_IDS=Object.freeze({rook:'bellrook',kilnback:'kilnback',loomstalker:'loomstalker',trunnion:'trunnion',ray:'lanternray'});
export const HP=Object.freeze({rook:85,kilnback:140,loomstalker:78,trunnion:115,ray:90});
export const PAD=Object.freeze({x:0,z:-2.1});
export const REACTION_TICKS=24;
const TAU=Math.PI*2, DT=1/60;

export function spawnPoint(player,heading,radius){
 // Narrow candidates remain inside a 320px first-person phone view.
 for(const distance of [4.7,4.2,3.7,3.35])for(const turn of [0,.13,-.13]){
  const yaw=heading+turn,x=player.x+distance*Math.sin(yaw),z=player.z+distance*Math.cos(yaw);
  if(Math.hypot(x,z)<radius-1.52)return {x,z,reposition:false};
 }
 // Explicit spawning can safely return both participants to the staged dock.
 return {...PAD,reposition:true};
}
export function normalizedBearing(x,z,tx,tz){
 return Math.atan2(tx-x,tz-z);
}
const probes=Array.from({length:16},(_,i)=>[Math.sin(i*TAU/16)*.75,Math.cos(i*TAU/16)*.75]);
// Check a no-reserve, analog walk out before the machine commits. Hold the
// origin/yaw throughout the attack. This is a bounded gameplay safeguard, not
// a promise that every input, device latency, or choice dodges every move.
export function canWalkClear(move,facing,mob,player,boundary,resolveMotion=null){
 const hit=p=>inAttackFootprint(move,facing,mob,p);
 const draft={...player,rollTime:null,iFrames:false,stamina:24};
 const drift=Math.min(REACTION_TICKS,Math.floor(move.windup/DT));
 for(let i=0;i<drift;i++){const ox=draft.x,oz=draft.z;step(draft,{x:0,z:0},DT,boundary);resolveMotion?.(draft,ox,oz);}
 const ticks=Math.max(0,Math.floor(move.windup/DT)-drift);
 const through=Math.ceil(move.active/DT);
 for(const [x,z] of probes){
  const probe={...draft};let safe=true;
  for(let i=0;i<ticks+through;i++){
   const ox=probe.x,oz=probe.z;step(probe,{x,z},DT,boundary);resolveMotion?.(probe,ox,oz);
   // Against the overlapping chassis, a probe through the body isn't an
   // admissible escape route. Start separation includes a small margin.
   if(Math.hypot(probe.x-mob.x,probe.z-mob.z)<mob.radius-.015||(i>=ticks-1&&hit(probe))){safe=false;break;}
  }
  if(safe)return true;
 }
 return false;
}
export function chooseMove(id,distance,serial,allowFallback=false){
 const list=ENEMY_MOVES[id];if(!list)return [];
 const preferred=list[serial%list.length];
 if(!allowFallback)return distance>=preferred.minRange&&distance<=preferred.range?[preferred]:[];
 const first=selectEnemyMove(id,distance,serial);
 return first ? [first,...ENEMY_MOVES[id].filter(m=>m!==first&&distance>=m.minRange&&distance<=m.range)] : [];
}
export function steerMachine(encounter,player,dt,radius){
 const t=encounter.target,dx=player.x-t.x,dz=player.z-t.z,d=Math.hypot(dx,dz);
 if(d<.005){if(encounter.body)resetForgeBody(encounter.body);return;}
 const near=t.radius+.11;
 const ranges=ENEMY_MOVES[encounter.id];
 const move=ranges[encounter.serial%ranges.length];
 // Approach the edge of the upcoming footprint, not through the player.
 const desirable=Math.max(near+.05,move.minRange+.20,move.range*.88);
 const drift=d>desirable+.04?Math.min(d-desirable,dt*encounter.speed)
     :d<desirable-.12?Math.max(d-desirable,-dt*encounter.speed*.72):0;
 const x=t.x,z=t.z,body=encounter.body;
 if(body){
  const speed=drift/dt;
  stepDrive(body,dx/d*speed,dz/d*speed,dt);
  // Keep the controller inside its certified stopping lane. Side momentum
  // can turn smoothly, but never coast through a requested stop line.
  const nx=dx/d,nz=dz/d,radial=(body.vx*nx+body.vz*nz)*dt,
   gap=d-desirable,advance=Math.min(Math.max(radial,Math.min(0,gap)),Math.max(0,gap));
  const side=drift===0?0:Math.max(-dt*encounter.speed*.40,Math.min(dt*encounter.speed*.40,(body.vx*nz-body.vz*nx)*dt));
  t.x+=nx*advance+nz*side;t.z+=nz*advance-nx*side;
 }else{t.x+=dx/d*drift;t.z+=dz/d*drift;}
 const length=Math.hypot(t.x,t.z);
 if(length>radius){
  const factor=radius/length;t.x*=factor;t.z*=factor;
  if(body){const nx=t.x/radius,nz=t.z/radius,v=body.vx*nx+body.vz*nz;if(v>0){body.vx-=nx*v;body.vz-=nz*v;}}
 }
 encounter.travel+=Math.hypot(t.x-x,t.z-z);
}
