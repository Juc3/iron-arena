import assert from 'node:assert/strict';
import {makeGait} from './dist/foot-gait.js';
import {createState,step} from './dist/motion.js';
const paths={'walk':()=>({x:0,z:.4}),'run':()=>({x:0,z:1}),'back':()=>({x:0,z:-1,faceYaw:0}),'strafe':()=>({x:1,z:0,faceYaw:0}),'turn':i=>({x:Math.cos(i/24),z:Math.sin(i/24)}),'reversal':i=>({x:0,z:Math.sign(Math.cos(i/60*7))}),'rapid lock':i=>({x:0,z:0,faceYaw:Math.PI*(Math.floor(i/15)%2)}),'tap':i=>({x:i%28<14?1:0,z:0})};
for(const [name,input] of Object.entries(paths)){
 const s=createState(),g=makeGait();s.x=s.z=0;g.reset(s);let before=0,bad=0,count=0,phaseMean=0,lands=0,same=0,lastSide=0,old=0,activeSeconds=0,maxDelta=0,maxDistanceDelta=0;
 for(let i=0;i<1800;i++){
 const x=s.x,z=s.z,p=g.data.contactPhase,dp=g.data.stride;step(s,input(i),1/60,1e6);g.step(s,1/60,s.x-x,s.z-z);
 maxDelta=Math.max(maxDelta,Math.abs(g.data.contactPhase-p));maxDistanceDelta=Math.max(maxDistanceDelta,g.data.stride-dp);
 const a=g.data.active;if(g.data.landings!==old){old=g.data.landings;lands++;const planted=-g.data.next;if(planted===lastSide)same++;lastSide=planted;}
 if(a){activeSeconds+=1/60;const expected=a.side>0?-1:1;if(a.poseU>.2&&a.poseU<.8){before+=Math.sign(Math.sin(g.data.stride))!==expected;bad+=Math.sign(Math.sin(g.data.contactPhase))!==expected;count++;phaseMean+=Math.abs(Math.sin(g.data.contactPhase));}}
 }
 console.log(JSON.stringify({name,landingsPerSecond:lands/30,repeatedSide:same,before,after:bad,count,phaseMagnitude:phaseMean/count,maxDelta,maxDistanceDelta}));
 assert(maxDelta<.367);
 assert(bad<count*.21,name+' phase alignment');
}
