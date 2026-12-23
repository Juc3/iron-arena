import assert from 'node:assert/strict';
import {makeGait} from './dist/foot-gait.js';
import {makeForgeFootwork,FORGE_FOOTWORK} from './dist/forge-footwork.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
const list=Object.values(FORGE_MOVES).flat();
const frame=(move,t)=>({move,t,yaw:0,phase:t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',
 phaseProgress:t<move.windup?t/move.windup:t<move.windup+move.active?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery});
let n=0,sum=0,sq=0,max=0,worst,maxJump=0,maxLift=0,groundedSlides=0,directionReversals=0;
for(const move of list)for(const rate of [30,60,120])for(const phase of ['windup','recovery'])for(const p of [.18,.28,.38,.48,.58,.68,.78,.88]){
 const dt=1/rate,t=(phase==='windup'?move.windup*p:move.windup+move.active+move.recovery*p);
 const tick=Math.floor(t/dt);const root={x:0,z:0,heading:0},g=makeGait(),f=makeForgeFootwork();g.reset(root);
 let prevY=0,y=0,prevPose,lead;
 for(let i=0;i<=tick;i++){
  const out=f.sample(frame(move,i*dt),g.data,0,dt);lead=out.feet.findIndex(x=>x.side===FORGE_FOOTWORK[move.action].side);
  prevY=y;y=out.feet[lead].y;prevPose=out.feet.map(x=>({...x}));
 }
 if(y<.018||tick<1)continue;
 const inV=(y-prevY)/dt;
 let out=f.sample(null,g.data,0,dt),after=out.feet[lead];
 const outV=(after.y-y)/dt,change=Math.abs(outV-inV);if(Math.abs(inV)>.1&&Math.sign(outV)!==Math.sign(inV))directionReversals++;n++;sum+=change;sq+=change*change;
 if(change>max){max=change;worst={action:move.action,rate,phase,p,inV,outV};}
 maxJump=Math.max(maxJump,Math.hypot(after.x-prevPose[lead].x,after.y-y,after.z-prevPose[lead].z));
 for(let i=0;i<Math.ceil(.32/dt);i++){
  maxLift=Math.max(maxLift,out.feet[lead].y);
  const support=out.feet[1-lead],reference=g.data.feet[1-lead];if(Math.hypot(support.x-reference.x,support.y-reference.y,support.z-reference.z)>1e-8)groundedSlides++;
  assert(out.feet.every(a=>a.y>=-1e-12),'foot below floor');
  out=f.sample(null,g.data,0,dt);
 }
 assert.equal(out,g.data);
}
console.log(JSON.stringify({n,meanVelocityJump:sum/n,rmsVelocityJump:Math.sqrt(sq/n),maxVelocityJump:max,maxJump,maxLift,groundedSlides,directionReversals,worst},null,2));

assert(sum/n<.4,"vertical handoff still has abrupt derivative discontinuity");assert(groundedSlides===0);
