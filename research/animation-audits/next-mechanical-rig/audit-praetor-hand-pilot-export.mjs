import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {ROOT_PARTS} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {readFile} from 'node:fs/promises';
const baselinePath='./dist/roster/praetor.glb',folder='dist/roster/';
const pilotPath=process.argv[2]??folder+'praetor-hand-pilot.glb';
async function load(p){const b=await readFile(p);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
const roots=new Set(ROOT_PARTS),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
function bucket(m){for(let a=m;a;a=a.parent)if(roots.has(a.name))return a.name;throw Error('mesh without original root part '+m.name);}
function triangles(gltf){
 gltf.scene.updateMatrixWorld(true);
 const out=[];let meshes=0,skins=0,vertices=0;
 gltf.scene.traverse(m=>{if(!m.isMesh)return;meshes++;if(m.isSkinnedMesh)skins++;const b=bucket(m),mat=m.material.name,geo=m.geometry,attrs=geo.attributes,idx=geo.index;
  vertices+=attrs.position.count;nm.getNormalMatrix(m.matrixWorld);
  for(let i=0,n=idx?.count??attrs.position.count;i<n;i+=3){
   const pts=[],uvs=[];
   for(let j=0;j<3;j++){const k=idx?idx.getX(i+j):i+j;m.getVertexPosition(k,v).applyMatrix4(m.matrixWorld);pts.push(v.toArray());uvs.push([attrs.uv?.getX(k),attrs.uv?.getY(k)]);}
   const center=[0,1,2].map(k=>(pts[0][k]+pts[1][k]+pts[2][k])/3);
   out.push({b,mat,pts,uvs,center});
  }
 });return {out,meshes,skins,vertices};
}
const base=await load(baselinePath),pilot=await load(pilotPath),a=triangles(base),b=triangles(pilot);
assert.equal(a.out.length,b.out.length,'surface triangle count exact');
const cell=2e-5,key=(x,y,z,b,m)=>[b,m,x,y,z].join('|'),map=new Map();
for(const t of a.out){const c=t.center.map(x=>Math.floor(x/cell)),k=key(...c,t.b,t.mat);if(!map.has(k))map.set(k,[]);map.get(k).push(t);}
let maxVertex=0,maxUV=0,unmatched=0;const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
function dist(x,y){return Math.hypot(...x.map((v,i)=>v-y[i]));}
for(const t of b.out){
 const c=t.center.map(x=>Math.floor(x/cell));let hit=null;
 for(let dx=-1;dx<=1&&!hit;dx++)for(let dy=-1;dy<=1&&!hit;dy++)for(let dz=-1;dz<=1&&!hit;dz++){
  for(const q of map.get(key(c[0]+dx,c[1]+dy,c[2]+dz,t.b,t.mat))??[]){
   if(q.used)continue;
   for(const order of perms){
    const e=Math.max(...order.map((i,j)=>dist(t.pts[j],q.pts[i])));
    const uv=Math.max(...order.map((i,j)=>dist(t.uvs[j],q.uvs[i])));
    if(e<2e-6&&uv<2e-6){hit={q,e,uv};break;}
   }
   if(hit)break;
  }
 }
 if(hit){hit.q.used=true;maxVertex=Math.max(maxVertex,hit.e);maxUV=Math.max(maxUV,hit.uv);}else{unmatched++;if(unmatched<=3)console.error('first unmatched',t.b,t.mat,t.center,t.pts);}
}
assert.equal(unmatched,0,'every triangle world position/UV/material/legacy bucket matches frozen original rest asset');
// Actual loader weights (if skin alternative) and animation evaluation.
const skinInfo=[],animatedBones=[];pilot.scene.traverse(m=>{
 if(!m.isSkinnedMesh)return;
 assert(m.geometry.attributes.skinIndex&&m.geometry.attributes.skinWeight);
 const w=m.geometry.attributes.skinWeight;
 let maxOther=0,minLead=1;
 for(let i=0;i<w.count;i++){const values=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)].sort((a,b)=>b-a);minLead=Math.min(minLead,values[0]);maxOther=Math.max(maxOther,values[1]);}
 assert(minLead>.99999&&maxOther<1e-6);
 skinInfo.push({name:m.name,bones:m.skeleton.bones.length,vertices:w.count,minLead,maxOther});
 animatedBones.push(...m.skeleton.bones);
});
const animation=pilot.animations.map(x=>({name:x.name,tracks:x.tracks.length,duration:x.duration}));
const before=new Map();pilot.scene.traverse(m=>{if(m.isMesh){const point=m.getVertexPosition(0,new T.Vector3()).applyMatrix4(m.matrixWorld);before.set(m,point);}});
const mixer=new T.AnimationMixer(pilot.scene);
for(const clip of pilot.animations)mixer.clipAction(clip).play();
mixer.setTime(29/60);pilot.scene.updateMatrixWorld(true);
let moved=0,unchanged=0,maxMotion=0,unwanted=0;
for(const [m,p] of before){const delta=m.getVertexPosition(0,new T.Vector3()).applyMatrix4(m.matrixWorld).distanceTo(p);if(delta>1e-5){moved++;maxMotion=Math.max(maxMotion,delta);if(!/hand_|wrist_|finger_|thumb_/.test(m.name))unwanted++;}else unchanged++;}
assert(moved>0,'real Three.js AnimationMixer plays pilot hand channels');assert.equal(unwanted,0,'nonhand mesh position unchanged');
console.log(JSON.stringify({baseline:{triangles:a.out.length,meshes:a.meshes,vertices:a.vertices,skins:a.skins},pilot:{path:pilotPath,triangles:b.out.length,meshes:b.meshes,vertices:b.vertices,skins:b.skins},restTriangleUnmatched:unmatched,maxRestWorldVertexError:maxVertex,maxRestUVError:maxUV,skinInfo,animation,movedMeshSamples:moved,unchangedMeshSamples:unchanged,maxMotion,unwanted},null,2));
