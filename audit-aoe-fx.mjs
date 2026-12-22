import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {AOE_SPELLS,AOE_SPARKS,sparkAt,waltzAngle,haloRadius} from './dist/aoe-protocols.js';
import {aoeVisuals} from './dist/aoe-protocol-fx.js';
const world=new T.Scene(),draw=aoeVisuals(T,world),root=draw.root;
const [moths,waltz,halo]=root.children;
const all=[];root.traverse(o=>{if(o.isMesh){all.push(o);assert.equal(o.material.depthWrite,false);assert.equal(o.material.depthTest,true);assert(o.geometry.getAttribute('position').array.every(Number.isFinite));}});assert.equal(all.length,13);
const ids=all.map(o=>[o.uuid,o.geometry.uuid,o.material.uuid]),mat=new T.Matrix4(),pos=new T.Vector3();
let frames=0,visibleMax=0,reducedMax=0,sparkTransforms=0,matrixWrites=0;for(const o of moths.children){const set=o.setMatrixAt.bind(o);o.setMatrixAt=(...v)=>{matrixWrites++;return set(...v);};}
for(const [id,spec] of Object.entries(AOE_SPELLS))for(const reduced of [false,true])for(const [x,z] of [[0,0],[12,-7]])for(let s=0;s<=60;s++){
 const age=spec.duration*s/60,a={id,x,z,age,duration:spec.duration,phase:.42,hits:0,nextHit:0},state={aoe:a};const before=JSON.stringify(state);
 const writesBefore=matrixWrites;draw(state,{x,z},true,reduced,age);assert.equal(matrixWrites-writesBefore,id==='sparks'?AOE_SPARKS*(reduced?2:4):0);world.updateMatrixWorld(true);assert.equal(JSON.stringify(state),before);assert(root.visible);assert.equal(root.children.filter(o=>o.visible).length,1);
 const visible=[];root.traverseVisible(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));if(o.isMesh){assert(Number.isFinite(o.material.opacity));assert(o.material.opacity>=0&&o.material.opacity<=1);visible.push(o);}});
 visibleMax=Math.max(visibleMax,visible.length);if(reduced)reducedMax=Math.max(reducedMax,visible.length);assert(visible.length<=5);
 if(id==='sparks'){
  assert(moths.visible);assert.equal(moths.children[1].visible,!reduced);assert.equal(moths.children[3].visible,!reduced);
  for(let i=0;i<AOE_SPARKS;i++){
   moths.children[0].getMatrixAt(i,mat);assert(mat.elements.every(Number.isFinite));pos.setFromMatrixPosition(mat);const a1=sparkAt(a,i,age,{});assert(Math.hypot(pos.x-a1.x,pos.z-a1.z)<1e-6);
   for(const o of moths.children){o.getMatrixAt(i,mat);assert(mat.elements.every(Number.isFinite));sparkTransforms++;}
  }
 }else if(id==='waltz'){
  assert(waltz.visible);assert.equal(waltz.children[4].visible,true);assert.equal(waltz.children[3].visible,!reduced);assert(Math.abs(waltz.rotation.y-(reduced?0:waltzAngle(a,age)))<1e-12);assert.equal(waltz.position.x,x);assert.equal(waltz.position.z,z);
 }else{
  assert(halo.visible);assert.equal(halo.children[3].visible,!reduced);assert.equal(halo.children[1].visible,!reduced);assert.equal(halo.scale.x,haloRadius(a,age));assert.equal(halo.scale.y,1);assert.equal(halo.scale.z,haloRadius(a,age));
 }
 frames++;
}
assert.deepEqual(all.map(o=>[o.uuid,o.geometry.uuid,o.material.uuid]),ids,'frame updates cannot allocate replacement resources');draw({aoe:null},null,true);assert(!root.visible&&root.children.every(o=>!o.visible));draw({aoe:{id:'halo'}},null,false);assert(!root.visible);
console.log(JSON.stringify({frames,totalMeshes:all.length,visibleMax,reducedMax,sparkTransforms,matrixWrites,unchangedResourceIdentities:true}));
