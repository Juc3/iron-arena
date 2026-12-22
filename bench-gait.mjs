import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import{readRosterAsset}from'./dist/roster-assets.js';
import{makeFoundryHero}from'./dist/roster-runtime.js';
import{makeGait,buildFootIK,applyGroundedArt}from'./dist/foot-gait.js';
import{createState,step}from'./dist/motion.js';
import{readFile}from'node:fs/promises';
const a=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},'standard');
const hero=makeFoundryHero(T,a),solve=buildFootIK(T,hero.rig);
let matrixCalls=0;const original=T.Object3D.prototype.updateWorldMatrix;T.Object3D.prototype.updateWorldMatrix=function(...a){matrixCalls++;return original.apply(this,a)};
const paths=[i=>({x:0,z:1}),i=>({x:Math.sign(Math.cos(i/40)),z:0,faceYaw:Math.sin(i/70)*Math.PI*.8}),i=>({x:0,z:0,faceYaw:Math.PI*(Math.floor(i/15)%2)})];
function run(n){const root=createState(),g=makeGait();root.x=root.z=0;g.reset(root);let spend=0,startCalls=matrixCalls;
 for(let i=0;i<n;i++){
 const x=root.x,z=root.z;step(root,paths[Math.floor(i/200)%paths.length](i),1/60,17);g.step(root,1/60,root.x-x,root.z-z);
 const t=performance.now();hero.group.position.set(root.x,0,root.z);hero.group.rotation.y=root.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:g.data.contactPhase??g.data.stride,move:g.data.move});solve(g.data,root.heading,applyGroundedArt(hero.rig,g.data));hero.group.updateWorldMatrix(true,true);spend+=performance.now()-t;
 }
 return {msPerPose:spend/n,matrixCallsPerPose:(matrixCalls-startCalls)/n};
}
run(600);const out=[];for(let i=0;i<7;i++)out.push(run(1800));out.sort((a,b)=>a.msPerPose-b.msPerPose);console.log(JSON.stringify({samples:7*1800,median:out[3],measurements:out}));
