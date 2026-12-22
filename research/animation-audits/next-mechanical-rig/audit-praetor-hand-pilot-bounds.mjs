import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
const path=process.argv[2]??'dist/roster/praetor-hand-pilot.glb',b=await readFile(path);
const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const meshes=[],v=new T.Vector3();g.scene.updateMatrixWorld(true);
g.scene.traverse(m=>{if(m.isSkinnedMesh){m.computeBoundingBox();m.computeBoundingSphere();meshes.push({m,restBox:m.boundingBox.clone(),restSphere:m.boundingSphere.clone(),union:new T.Box3(),maxOutside:0,boxOutside:0,sphereOutside:0,vertices:0,frames:0});}});
const mixer=new T.AnimationMixer(g.scene);for(const clip of g.animations){const a=mixer.clipAction(clip);a.setLoop(T.LoopOnce,0);a.play();}
const d=Math.max(...g.animations.map(x=>x.duration));
for(let frame=0;frame<=120;frame++){
 mixer.setTime(d*frame/120);g.scene.updateMatrixWorld(true);
 for(const r of meshes){for(let i=0;i<r.m.geometry.attributes.position.count;i++){
  r.m.getVertexPosition(i,v);r.union.expandByPoint(v);
  if(!r.restBox.containsPoint(v))r.boxOutside++;
  const outside=v.distanceTo(r.restSphere.center)-r.restSphere.radius;if(outside>1e-7){r.sphereOutside++;r.maxOutside=Math.max(r.maxOutside,outside);}
  r.vertices++;
 }r.frames++;}
}
const rows=meshes.map(r=>{const sphere=new T.Sphere();r.union.getBoundingSphere(sphere);return {mesh:r.m.name,frames:r.frames,vertices:r.vertices,bindBoxOutside:r.boxOutside,bindSphereOutside:r.sphereOutside,maxOutside:r.maxOutside,bindRadius:r.restSphere.radius,offlineUnionRadius:sphere.radius,offlineUnionBox:[r.union.min.toArray(),r.union.max.toArray()]};});
console.log(JSON.stringify({clipSamples:121,warning:'Derived union covers this proof clip only, not future gameplay hand ranges. Author approved joint envelopes for conservative culling.',rows},null,2));
