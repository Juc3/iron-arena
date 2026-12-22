import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament} from './dist/combat-art.js';
import {readFile} from 'node:fs/promises';
import {intersectVolume as original} from './qa-mesh-containment-exact.mjs';
import {intersectVolume as grid} from './qa-mesh-containment-grid.mjs';
const source=await loadRoster(()=>{},async p=>{const b=await readFile(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
const hero=makeFoundryHero(T,source.praetor),geos=new Set();
hero.rig.torso.traverse(n=>{if(n.isMesh)geos.add(n.geometry);});
for(const id of ['rivet','anvil','survey','weavers','aegis'])createArmament(T,id).traverse(n=>{if(n.isMesh)geos.add(n.geometry);});
let seed=187234;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const v=new T.Vector3(),p0=new T.Vector3(),p1=new T.Vector3();let count=0,diffs=0,inside=0,first='',oldMs=0,newMs=0;
for(const geo of geos){
 if(!geo.boundingBox)geo.computeBoundingBox();const box=geo.boundingBox,p=geo.getAttribute('position');
 const points=[];
 for(let i=0;i<96;i++)points.push(new T.Vector3(box.min.x+rand()*(box.max.x-box.min.x),box.min.y+rand()*(box.max.y-box.min.y),box.min.z+rand()*(box.max.z-box.min.z)));
 for(let i=0;i<64;i++){v.fromBufferAttribute(p,Math.floor(rand()*p.count));v.add(p0.set((rand()-.5)*.015,(rand()-.5)*.015,(rand()-.5)*.015));points.push(v.clone());}
 const answers=[];let t=performance.now();for(const p of points)answers.push(original(geo,p));oldMs+=performance.now()-t;
 t=performance.now();for(const [i,p] of points.entries()){const got=grid(geo,p);if(got!==answers[i]){diffs++;first||=JSON.stringify(p.toArray());}if(got)inside++;count++;}newMs+=performance.now()-t;
}
console.log(JSON.stringify({geometries:geos.size,points:count,inside,diffs,first,oldMs,newMs,speedup:oldMs/newMs}));
if(diffs)process.exitCode=1;
