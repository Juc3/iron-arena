import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {spellVisuals} from './dist/spell-fx.js';
const scene=new T.Scene(),draw=spellVisuals(T,scene),r=scene.children[0],p={x:1,z:-2};
const s={bolt:{x:3,z:2,dx:1,dz:0},mark:{target:{target:{x:3,z:2,height:1.4}}},shell:2,pending:{id:'flux',left:.2}};
let meshes=0;r.traverse(x=>{if(x.isMesh)meshes++;});assert(meshes<=15);
for(const reduced of [true,false]) for(const time of [0,1,100]){
 draw(s,p,true,reduced,time);r.updateMatrixWorld();
 assert(r.visible);r.traverseVisible(x=>{assert(x.matrixWorld.elements.every(Number.isFinite));if(x.isMesh){x.geometry.computeBoundingSphere();assert(x.geometry.boundingSphere.radius<1);assert.equal(x.material.depthWrite,false);}});
 assert(Math.abs(r.children[0].rotation.y-Math.PI/2)<1e-8);
 assert(r.children[1].position.y>1.4);
 assert.equal(r.children[2].children[0].visible,!reduced);
}
draw(s,p,false);assert(!r.visible&&r.children.every(x=>!x.visible));
draw({shell:0},p,true);assert(!r.visible&&r.children.every(x=>!x.visible));
console.log('PASS: Spell VFX finite/pooled, attached, directional, reduced-motion and hidden after clear; '+meshes+' bounded local meshes.');
