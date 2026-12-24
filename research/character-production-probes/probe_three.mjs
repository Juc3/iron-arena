import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from '../../dist/vendor/three.module.min.js';
import { GLTFLoader } from '../../dist/vendor/addons/loaders/GLTFLoader.js';
const raw=await fs.readFile(new URL('./mpfb-body-rig-probe.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const model=gltf.scene;
const skins=[];model.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)});
assert.equal(skins.length,1);
const mesh=skins[0],skel=mesh.skeleton, p=mesh.geometry.attributes.position, weights=mesh.geometry.attributes.skinWeight;
assert.equal(skel.bones.length,53);
let normErr=0,multi=0;
for(let i=0;i<p.count;i++){let a=[weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i)];normErr=Math.max(normErr,Math.abs(a.reduce((a,b)=>a+b,0)-1));multi+=a.filter(w=>w>0).length>1;}
assert(normErr<1e-6);
const tmp=new THREE.Vector3();
function snapshot(m){model.updateMatrixWorld(true);m.skeleton.update();return Array.from({length:m.geometry.attributes.position.count},(_,i)=>m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld));}
const before=snapshot(mesh);
const bone=skel.bones.find(b=>b.name==='lowerarm_l');
assert(bone);
const rest=bone.quaternion.clone();
let maxMove=0,allFinite=true;const samples=[];
for(let i=0;i<=24;i++){
 bone.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),i*Math.PI/36));
 const after=snapshot(mesh);
 let d=0;for(let j=0;j<after.length;j++){d=Math.max(d,after[j].distanceTo(before[j]));if(!after[j].toArray().every(Number.isFinite))allFinite=false}
 maxMove=Math.max(maxMove,d);samples.push(d);
}
bone.quaternion.copy(rest);
const afterReset=snapshot(mesh);
let resetErr=0;for(let j=0;j<afterReset.length;j++)resetErr=Math.max(resetErr,afterReset[j].distanceTo(before[j]));
assert(allFinite && maxMove>.1 && resetErr<1e-5);
const report={threeRevision:THREE.REVISION,meshCount:skins.length,bones:skel.bones.length,exportVertices:p.count,verticesMultiweight:multi,triangles:mesh.geometry.index.count/3,maxWeightSumError:normErr,samples:25,maxVertexMoveM:maxMove,resetErrorM:resetErr,allFinite,notes:'Node CPU glTF/skin sampling only, not visual acceptance or physical iPhone performance.'};
console.log(JSON.stringify(report,null,2));await fs.writeFile(new URL('./three-probe.json',import.meta.url),JSON.stringify(report,null,2));
