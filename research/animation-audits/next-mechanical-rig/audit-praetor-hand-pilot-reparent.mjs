import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {ROOT_PARTS} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {readFile} from 'node:fs/promises';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig} from './dist/forge-dodge-rig.js';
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
   const pts=[],uvs=[],indices=[];
   for(let j=0;j<3;j++){const k=idx?idx.getX(i+j):i+j;indices.push(k);m.getVertexPosition(k,v).applyMatrix4(m.matrixWorld);pts.push(v.toArray());uvs.push([attrs.uv?.getX(k),attrs.uv?.getY(k)]);}
   const center=[0,1,2].map(k=>(pts[0][k]+pts[1][k]+pts[2][k])/3);
   out.push({b,mat,pts,uvs,center,indices,mesh:m});
  }
 });return {out,meshes,skins,vertices};
}
const base=await load(baselinePath),pilot=await load(pilotPath),a=triangles(base),b=triangles(pilot);
assert.equal(a.out.length,b.out.length,'surface triangle count exact');
const cell=2e-5,key=(x,y,z,b,m)=>[b,m,x,y,z].join('|'),map=new Map();
for(const t of a.out){const c=t.center.map(x=>Math.floor(x/cell)),k=key(...c,t.b,t.mat);if(!map.has(k))map.set(k,[]);map.get(k).push(t);}
let maxVertex=0,maxUV=0,unmatched=0;const handPairs=[];const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
function dist(x,y){return Math.hypot(...x.map((v,i)=>v-y[i]));}
for(const t of b.out){
 const c=t.center.map(x=>Math.floor(x/cell));let hit=null;
 for(let dx=-1;dx<=1&&!hit;dx++)for(let dy=-1;dy<=1&&!hit;dy++)for(let dz=-1;dz<=1&&!hit;dz++){
  for(const q of map.get(key(c[0]+dx,c[1]+dy,c[2]+dz,t.b,t.mat))??[]){
   if(q.used)continue;
   for(const order of perms){
    const e=Math.max(...order.map((i,j)=>dist(t.pts[j],q.pts[i])));
    const uv=Math.max(...order.map((i,j)=>dist(t.uvs[j],q.uvs[i])));
    if(e<2e-6&&uv<2e-6){hit={q,e,uv,order};break;}
   }
   if(hit)break;
  }
 }
 if(hit){hit.q.used=true;maxVertex=Math.max(maxVertex,hit.e);maxUV=Math.max(maxUV,hit.uv);if(/hand_|wrist_|finger_|thumb_/.test(t.mesh.name))handPairs.push({a:hit.q,b:t,order:hit.order});}else{unmatched++;if(unmatched<=3)console.error('first unmatched',t.b,t.mat,t.center,t.pts);}
}
assert.equal(unmatched,0,'every triangle world position/UV/material/legacy bucket matches frozen original rest asset');

// Reparent into frozen runtime's 13-pivot construction, no combat-pose layer.
// Note: genuine integration needs a replacement for baked cuff/grip art.
const oldHero=makeFoundryHero(T,base.scene),newHero=makeFoundryHero(T,pilot.scene),poseCases=[];
for(const move of [0,.4,1])for(const phase of [0,Math.PI/2,Math.PI,1.5*Math.PI])poseCases.push({kind:'gait',move,phase});
for(const dir of Object.keys(DIRECTIONAL_ROLLS))for(const variant of [0,1,2])for(const u of [.025,.5,.975])poseCases.push({kind:'roll',dir,variant,u});
let maxWorld=0,samples=0;
const p0=new T.Vector3(),p1=new T.Vector3();
for(const item of poseCases){
 for(const h of [oldHero,newHero]){
  if(item.kind==='gait')h.pose({phase:item.phase,move:item.move,time:1});
  else {const r=rollPose(ROLL.duration*item.u,DIRECTIONAL_ROLLS[item.dir][item.variant]);h.pose({roll:r.u});applyForgeDodgeRig(h.rig,r);}
  h.group.updateMatrixWorld(true);
 }
 for(const x of handPairs)for(let j=0;j<3;j++){
  x.a.mesh.getVertexPosition(x.a.indices[x.order[j]],p0).applyMatrix4(x.a.mesh.matrixWorld);
  x.b.mesh.getVertexPosition(x.b.indices[j],p1).applyMatrix4(x.b.mesh.matrixWorld);
  maxWorld=Math.max(maxWorld,p0.distanceTo(p1));samples++;
 }
}
assert(maxWorld<2e-6,'neutral separated hands preserve existing articulated body poses');
let uniformFaces=0,weightedFaces=0;
for(const x of handPairs)if(x.b.mesh.isSkinnedMesh){
 weightedFaces++;const a=x.b.mesh.geometry.attributes.skinIndex;const w=x.b.mesh.geometry.attributes.skinWeight;
 const joints=x.b.indices.map(i=>{const js=[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)],ws=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];return js[ws.indexOf(Math.max(...ws))];});
 if(joints.every(j=>j===joints[0]))uniformFaces++;
}
assert.equal(uniformFaces,weightedFaces,'every rigid hand triangle belongs wholly to one joint');
console.log(JSON.stringify({pilot:pilotPath,poseCases:poseCases.length,handFaces:handPairs.length,cornerWorldSamples:samples,maxRestHandWorldErrorAfterReparent:maxWorld,weightedFaces,uniformFaces,bodyCompatibility:'neutral hand only, no existing grip/cuff runtime integration'},null,2));
