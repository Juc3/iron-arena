import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from '../../dist/vendor/three.module.min.js';
import { GLTFLoader } from '../../dist/vendor/addons/loaders/GLTFLoader.js';
const raw=await fs.readFile(new URL('./modular-body-probe.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const model=gltf.scene;
const body=model.getObjectByName('BaseBody'), cloth=model.getObjectByName('SoftSleeve'), gearA=model.getObjectByName('RigidGearA'), gearB=model.getObjectByName('RigidGearB');
assert(body?.isSkinnedMesh&&cloth?.isSkinnedMesh&&gearA?.isMesh&&gearB?.isMesh);
assert.equal(body.skeleton,cloth.skeleton);
const skel=body.skeleton;
assert(gearA.parent.isBone && gearB.parent.isBone && gearA.parent===gearB.parent);
let base=[],patch=[];
const sample=(o,i)=>o.isSkinnedMesh?o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(o.matrixWorld):new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);
function update(){model.updateMatrixWorld(true);skel.update();}
update();
for(let i=0;i<body.geometry.attributes.position.count;i++)base.push(sample(body,i));
for(let i=0;i<cloth.geometry.attributes.position.count;i++)patch.push(sample(cloth,i));
// Establish nearest rest correspondence only; adjacent anatomy points may not be actual source index.
let correspondence=patch.map(p=>{let best=-1,d=Infinity;for(let i=0;i<base.length;i++){const dist=p.distanceToSquared(base[i]);if(dist<d){d=dist;best=i;}}return best;});
const bone=skel.bones.find(b=>b.name==='lowerarm_l'),rest=bone.quaternion.clone();
const len=(g)=>sample(g,0).distanceTo(sample(g,5));
const aLen=len(gearA),bLen=len(gearB);
let maxScaleDrift=0, maxBodySwapDelta=0,minGap=Infinity,maxGap=0,invalid=0,drawsWithBoth=0;
for(let i=0;i<=24;i++){
 bone.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),i*Math.PI/36));
 update();
 gearA.visible=true;gearB.visible=false;
 let a=sample(body,10000);
 for(let k=0;k<patch.length;k++){
  let d=sample(cloth,k).distanceTo(sample(body,correspondence[k]));
  if(!Number.isFinite(d))invalid++;
  minGap=Math.min(minGap,d);maxGap=Math.max(maxGap,d);
 }
 maxScaleDrift=Math.max(maxScaleDrift,Math.abs(len(gearA)-aLen),Math.abs(len(gearB)-bLen));
 gearA.visible=false;gearB.visible=true;
 update();
 maxBodySwapDelta=Math.max(maxBodySwapDelta,a.distanceTo(sample(body,10000)));
 drawsWithBoth+=gearA.visible&&gearB.visible?1:0;
}
assert(maxScaleDrift<1e-6 && maxBodySwapDelta===0 && invalid===0 && drawsWithBoth===0);
const report={threeRevision:THREE.REVISION,actualSkinCount:2,sameSkeleton:body.skeleton===cloth.skeleton,rigidBoneAttachments:2,bones:skel.bones.length,poses:25,baseVertices:base.length,clothVertices:patch.length,maxRigidLengthErrorM:maxScaleDrift,maxBodySwapDeltaM:maxBodySwapDelta,restCorrespondenceGapMinM:minGap,restCorrespondenceGapMaxM:maxGap,invalid,notes:'Vertex distance from nearest rest correspondence across 25 synthetic elbow poses; not a signed penetration or triangle collision guarantee. Diagnostic patch and tokens, not final armor art. CPU loader/skin proof only.'};
console.log(JSON.stringify(report,null,2));await fs.writeFile(new URL('./modular-three.json',import.meta.url),JSON.stringify(report,null,2));
