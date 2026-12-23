// Pure local pose comparison, separate from actual mounted clearance.
import assert from 'node:assert/strict';
import {NEW_ARSENAL,arsenalMoves} from './dist/arsenal-registry.js';
import {sampleArsenalPose,ARSENAL_ACCENTS} from './dist/arsenal-motion.js';
import {sampleForgeAction} from './dist/forge-actions.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
const rows=[];let samples=0,activeIdentical=0,axes=0,endpointIdentical=0;
for(const item of NEW_ARSENAL.filter(i=>!i.spells)){
 const sig=arsenalMoves(item.id).find(m=>m.arsenalGesture);assert(sig,item.id+' missing original gesture');
 const base=FORGE_MOVES[item.family].find(m=>m.action===sig.action);let maxDistance=0,maxAngles=0,maxChange=0;
 for(const first of [false,true])for(const offhand of item.family==='weavers'?[false,true]:[false]){
  const a=new Float64Array(first?6:7),b=new Float64Array(a.length),p=new Float64Array(a.length);
  for(const phase of ['windup','active','recovery'])for(let i=0;i<=60;i++){
   const phaseProgress=i/60;
   assert(sampleArsenalPose({move:sig,phase,phaseProgress},a,first,offhand));assert(sampleForgeAction({move:base,phase,phaseProgress},b,first,offhand));assert(a.every(Number.isFinite));
   if(sig.arsenalGesture!=='oath-point'&&phase==='active'){assert.deepEqual(a,b);activeIdentical++;}
   if(sig.arsenalGesture!=='oath-point'&&(i===0||i===60)){assert.deepEqual(a,b);endpointIdentical++;}
   if(i){let d=0;for(let k=0;k<a.length;k++)d=Math.max(d,Math.abs(a[k]-p[k]));maxChange=Math.max(maxChange,d);}
   p.set(a);maxDistance=Math.max(maxDistance,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));maxAngles=Math.max(maxAngles,Math.hypot(a[3]-b[3],a[4]-b[4],a[5]-b[5]));samples++;axes+=a.length;
  }
 }
 assert(maxDistance>.025||maxAngles>.065,sig.arsenalGesture+' needs measurable accent');
 rows.push({id:item.id,gesture:sig.arsenalGesture,maxDistance,maxAngles,maxChange});
}
assert.equal(ARSENAL_ACCENTS.length,9);console.log(JSON.stringify({samples,activeIdentical,endpointIdentical,axes,rows}));
