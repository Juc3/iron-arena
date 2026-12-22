// Identical fixed-clock render repeats must not rewrite pooled instance
// matrices. Compare visible transforms after actual state/quality changes.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {AOE_SPELLS} from './dist/aoe-protocols.js';
import {aoeVisuals} from './dist/aoe-protocol-fx.js';
const scene=new T.Scene(),draw=aoeVisuals(T,scene),mesh=draw.root.children[0].children;let writes=0;
for(const m of mesh){const old=m.setMatrixAt.bind(m);m.setMatrixAt=(...args)=>{writes++;return old(...args);};}
const snapshot=()=>{scene.updateMatrixWorld(true);const out=[];draw.root.traverseVisible(o=>{if(!o.isMesh)return;out.push({id:o.uuid,world:o.matrixWorld.elements.slice(),opacity:o.material.opacity,color:o.material.color.getHex(),instances:o.isInstancedMesh?Array.from(o.instanceMatrix.array):null,instanceColor:o.instanceColor?Array.from(o.instanceColor.array):null});});return out;};
let states=0,repeats=0;
for(const id of Object.keys(AOE_SPELLS))for(const reduced of [false,true]){
 const a={id,x:0,z:0,age:0,duration:AOE_SPELLS[id].duration,phase:.2,palette:'glass-choir'},s={aoe:a};
 for(let k=0;k<=60;k++){
  a.age=a.duration*k/60;a.x=Math.sin(k*.1);a.phase=.2+k*.002;if(k===30)a.palette='null-canticle';
  draw(s,null,true,reduced);const first=snapshot(),n=writes;
  for(let repeat=0;repeat<4;repeat++){draw(s,null,true,reduced);assert.deepEqual(snapshot(),first);assert.equal(writes,n);repeats++;}
  states++;
 }
 draw(s,null,false,reduced);assert(!draw.root.visible);draw(s,null,true,!reduced);assert(draw.root.visible);
}
console.log({states,repeats,instanceWrites:writes,duplicateWrites:0});
