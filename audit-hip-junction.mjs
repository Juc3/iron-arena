// Thin clearance around the lower carriage is examined against real GLB surfaces,
// rather than treating a conservative bounding volume as solid. Diagnostic only.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {buildFootIK,makeGait,applyGroundedArt} from './dist/foot-gait.js';
import {createState,step} from './dist/motion.js';
import {readFile} from 'node:fs/promises';
const a=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},'standard');
const hero=makeFoundryHero(T,a),solve=buildFootIK(T,hero.rig),v=new T.Vector3();
function samples(node,cutoff,below){
 const result=[];for(const obj of node.children)if(obj.isMesh){obj.updateMatrix();const p=obj.geometry.attributes.position;for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(obj.matrix);if(below?v.y<cutoff:v.y>cutoff)result.push(v.clone());}}return result;
}
const upper=samples(hero.rig.hips,-.02,true),legs=hero.rig.legs.map(l=>({leg:l,pts:samples(l.thigh,-.15,false)})),g=makeGait(),state=createState();
state.x=state.z=0;g.reset(state);const temp=new T.Vector3(),inv=new T.Matrix4(),m=new T.Matrix4();
let maxGap=0,sum=0,sampleCount=0,worst;const results=[];
const scenarios={
 rapid:i=>({x:0,z:0,faceYaw:Math.PI*(Math.floor(i/15)%2)}),
 reversal:i=>({x:0,z:Math.sign(Math.cos(i*7/60))}),
 circle:i=>({x:Math.cos(i*3/60),z:Math.sin(i*3/60)}),
 lockStrafe:i=>({x:Math.sign(Math.cos(i*4/60)),z:0,faceYaw:Math.sin(i*2/60)*Math.PI*.65}),
 tap:i=>({x:i%28<14?1:0,z:0})
};
for(const [scenario,input] of Object.entries(scenarios)){
state.x=state.z=0;g.reset(state);
for(let i=0;i<240;i++){
 const x=state.x,z=state.z;step(state,input(i),1/60,17);g.step(state,1/60,state.x-x,state.z-z);
 hero.group.position.set(state.x,0,state.z);hero.group.rotation.y=state.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({phase:g.data.contactPhase,move:g.data.move});solve(g.data,state.heading,applyGroundedArt(hero.rig,g.data));if(i%3!==0)continue;
 hero.group.updateWorldMatrix(true,true);inv.copy(hero.rig.hips.matrixWorld).invert();
 const frame=[];
 for(const {leg,pts} of legs){
  m.copy(inv).multiply(leg.thigh.matrixWorld);let gap=Infinity;
  for(const p of pts){temp.copy(p).applyMatrix4(m);for(const a of upper){const d=temp.distanceToSquared(a);if(d<gap)gap=d;}}
  gap=Math.sqrt(gap);sum+=gap;sampleCount++;frame.push(gap);if(gap>maxGap){maxGap=gap;worst={scenario,frame:i,side:leg.s,socket:leg.thigh.position.toArray()};}
 }
 results.push({i,frame});
}}
console.log(JSON.stringify({upperSamples:upper.length,lowerSamples:legs.map(l=>l.pts.length),sampleCount,meanGap:sum/sampleCount,maxGap,worst},null,2));

assert(maxGap<.012 && sum/sampleCount<.006,"swivel exposed an excessive apparent hip/thigh junction gap");
