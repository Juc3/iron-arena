import assert from 'node:assert/strict';
import {makeGait} from './dist/foot-gait.js';
import {makeForgeFootwork,FORGE_FOOTWORK} from './dist/forge-footwork.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
const list=Object.values(FORGE_MOVES).flat();
const frame=(move,t)=>({move,t,yaw:0,phase:t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',
 phaseProgress:t<move.windup?t/move.windup:t<move.windup+move.active?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery});
let n=0,sum=0,sq=0,max=0,reversals=0,maxJump=0,worst;
for(const move of list)for(const rate of [30,60,120])for(const tempo of [1,1.15,1.25])for(const phase of ['windup','recovery'])for(const p of [.25,.45,.65,.85]){
 const dt=1/rate,stop=phase==='windup'?move.windup*p:move.windup+move.active+move.recovery*p;
 const root={x:0,z:0,heading:0},g=makeGait(),f=makeForgeFootwork();g.reset(root);
 let sim=0,accum=0,lead,oldY=0,y=0,priorPose,oldT=0,clock=0,inV=0;
 let o=f.sample(frame(move,0),g.data,0,0);
 for(let i=1;sim<stop;i++){
  accum+=dt*tempo;while(accum>=1/60-1e-9){accum-=1/60;sim+=1/60;}
  o=f.sample(frame(move,sim),g.data,0,dt);lead=o.feet.findIndex(x=>x.side===FORGE_FOOTWORK[move.action].side);clock+=dt;
  y=o.feet[lead].y;if(sim>oldT){inV=(y-oldY)/clock;oldY=y;oldT=sim;clock=0;}
  priorPose=o.feet.map(f=>({...f}));
 }
 if(y<.018)continue;
 const out=f.sample(null,g.data,0,dt),f1=out.feet[lead],outV=(f1.y-y)/dt,d=Math.abs(outV-inV);
 n++;sum+=d;sq+=d*d;if(Math.abs(inV)>.1&&Math.sign(outV)!==Math.sign(inV))reversals++;
 if(d>max){max=d;worst={action:move.action,rate,tempo,phase,p,inV,outV};}
 maxJump=Math.max(maxJump,Math.hypot(f1.x-priorPose[lead].x,f1.y-y,f1.z-priorPose[lead].z));assert(f1.y>=0);
}
console.log(JSON.stringify({n,meanVelocityJump:sum/n,rms:Math.sqrt(sq/n),max,reversals,maxJump,worst},null,2));
assert(sum/n<.45 && reversals<20,'render-clock handoff discontinuity');
assert(maxJump<.065,'initial handoff displacement too large');
