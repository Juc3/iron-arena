// Effects are visual-only: audit the real Three r180 geometry, pooled resource
// identity and shader hook contracts, not a generic replacement renderer.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';
import {AOE_SPELLS,SPARK_RADIUS,WALTZ_RADIUS,haloRadius} from './dist/aoe-protocols.js';
import {aoeVisuals} from './dist/aoe-protocol-fx.js';
import {spellVisuals} from './dist/spell-fx.js';
import {makeCombatFX} from './dist/combat-fx.js';
import {elementalPalette,SHAPES,ELEMENTAL_PALETTES} from './dist/elemental-fx.js';

assert.equal(NEW_ARSENAL.length,15);
const aWorld=new T.Scene(),aDraw=aoeVisuals(T,aWorld);
const [moths,waltz,halo]=aDraw.root.children;
const [mothSupport,mothCluster]=moths.children;
const haloCluster=halo.children[1],haloRim=halo.children[2];
const paletteKinds=new Set(),sparkGeometries=new Map(),haloGeometries=new Map();
const matrix=new T.Matrix4();
let sampled=0,visibleMax=0,maxTriangles=0,shaderContracts=0,quietMax=0;
const artBounds={sparks:new Map(),halo:new Map()};
function auditVisible(root){
 let draws=0,triangles=0;root.traverseVisible(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite),o.name);
  if(!o.isMesh&&!o.isPoints)return;
  draws+=o.material.side===T.DoubleSide&&o.material.transparent&&!o.material.forceSinglePass?2:1;
  if(o.isMesh){const count=o.geometry.index?.count??o.geometry.attributes.position.count;triangles+=count/3*(o.isInstancedMesh?o.count:1);}
  assert.equal(o.material.depthWrite,false);
  assert.equal(o.material.depthTest,true);
 });
 return {draws,triangles};
}
function auditShader(o){
 const m=o.material,uni=m?.userData?.elemental;if(!uni)return;
 assert(o.geometry.attributes.uv,'analytic effect requires actual UVs');
 assert.equal(o.geometry.attributes.uv.count,o.geometry.attributes.position.count);
 assert(o.geometry.attributes.uv.array.every(Number.isFinite));
 const shader={uniforms:{},vertexShader:T.ShaderLib.basic.vertexShader,fragmentShader:T.ShaderLib.basic.fragmentShader};
 m.onBeforeCompile(shader,{});
 for(const [k,v] of Object.entries(uni))assert.equal(shader.uniforms[k],v);
 assert.match(shader.vertexShader,/vElementUv=uv/);assert.match(shader.fragmentShader,/eAlpha/);
 assert.match(m.customProgramCacheKey(),/iron-elemental-v1/);
 if(aWorld.getObjectById(o.id))assert.match(shader.fragmentShader,/aoeRadialFade/);
 shaderContracts++;
}
function bounds(geometry,radius){
 const arr=geometry.attributes.position.array;let radial=0,y=0;
 for(let i=0;i<arr.length;i+=3){radial=Math.max(radial,Math.hypot(arr[i],arr[i+2]));y=Math.max(y,arr[i+1]);}
 assert(radial<=radius,radial+' escaped supplied art radius '+radius);assert(y>.15,y+' lacks rising volume geometry');
 return {radial,y};
}
for(let round=0;round<2;round++)for(const item of NEW_ARSENAL){
 const p=elementalPalette(item.id);assert(p);paletteKinds.add(p.kind);
 for(const [id,spec] of Object.entries(AOE_SPELLS)){
  const state={aoe:{id,x:2,z:3,duration:spec.duration,phase:.37,age:0,palette:item.id}},
    saved=JSON.stringify(state);
  for(const reduced of [false,true])for(const ink of [false,true])for(const progress of [.05,.35,.65,.95]){
   state.aoe.age=spec.duration*progress;const pose=JSON.stringify(state);
   aDraw(state,{x:2,z:3},true,reduced,0,ink);aWorld.updateMatrixWorld(true);
   assert.equal(JSON.stringify(state),pose,'visual renderer altered combat state');
   const {draws,triangles}=auditVisible(aDraw.root);
   visibleMax=Math.max(visibleMax,draws);maxTriangles=Math.max(maxTriangles,triangles);
   if(reduced){quietMax=Math.max(quietMax,draws);assert(draws<=2);}
   else assert(draws<=5);
   if(id==='sparks'){
    const g=mothCluster.geometry,m=mothCluster.material.userData.elemental;
    assert.equal(m.elementTheme.value,p.kind);
    assert.equal(m.elementInk.value,ink?1:0);
    if(sparkGeometries.has(p.kind))assert.equal(g,sparkGeometries.get(p.kind));
    else sparkGeometries.set(p.kind,g);
    artBounds.sparks.set(p.kind,bounds(g,1.00));
    mothSupport.getMatrixAt(0,matrix);
    const scale=new T.Vector3().setFromMatrixScale(matrix);
    assert(Math.abs(scale.x-SPARK_RADIUS)<1e-6);
    assert.equal(mothCluster.visible,!reduced);
   }else if(id==='halo'){
    const g=haloCluster.geometry;
    if(haloGeometries.has(p.kind))assert.equal(g,haloGeometries.get(p.kind));
    else haloGeometries.set(p.kind,g);
    artBounds.halo.set(p.kind,bounds(g,1.15));
    assert.equal(halo.scale.x,haloRadius(state.aoe,state.aoe.age));
    assert(haloRim.visible);assert.equal(haloCluster.visible,!reduced);
   }else{
    assert.equal(waltz.children[4].visible,true);
    assert.equal(waltz.children[3].visible,!reduced);
    // Actual authoritative radius ring remains unchanged; no additional hit volume.
    waltz.children[4].geometry.computeBoundingSphere();
    assert(waltz.children[4].geometry.boundingSphere.radius<=WALTZ_RADIUS+.03);
   }
   sampled++;
  }
  assert.equal(JSON.parse(saved).aoe.id,id);aDraw(state,null,false);assert(!aDraw.root.visible);
 }
}
assert.equal(paletteKinds.size,6);
assert.equal(new Set(sparkGeometries.values()).size,6,'six prebuilt physical motifs, not recolored identical sprites');
assert.equal(new Set(haloGeometries.values()).size,6);
aDraw.root.traverse(o=>{if(o.isMesh)auditShader(o);});
const sWorld=new T.Scene(),sDraw=spellVisuals(T,sWorld),player={x:1,z:2};
const legacy=sWorld.getObjectByName('Foundry protocol effects');
const spellState={pending:{id:'flux',left:.1},bolt:{x:2,z:3,dx:1,dz:0},mark:{target:{target:{x:2,z:3,height:1.4}}},shell:1.2};
const resources=[];legacy.traverse(o=>{if(o.isMesh){resources.push(o);auditShader(o);}});
const identities=resources.map(o=>[o.geometry,o.material]);
for(const item of NEW_ARSENAL)for(const quiet of [false,true]){
 const state=JSON.stringify(spellState),p=elementalPalette(item.id);
 sDraw(spellState,player,true,quiet,.23,null,null,null,item.id,true);
 assert.equal(JSON.stringify(spellState),state);sWorld.updateMatrixWorld(true);
 const bolt=legacy.getObjectByName('Arc Lance'),shell=legacy.getObjectByName('Temper Shell');
 assert.equal(bolt.children[2].visible,!quiet);assert.equal(shell.children[0].visible,!quiet);
 assert.equal(shell.children[0].material.userData.elemental.elementTheme.value,p.kind);
 assert.equal(shell.children[0].material.userData.elemental.elementInk.value,1);
 assert.deepEqual(resources.map(o=>[o.geometry,o.material]),identities);
 const result=auditVisible(legacy);assert(result.draws<=14);
}
sDraw(spellState,player,false);assert(!legacy.visible);
const cWorld=new T.Scene(),contact=makeCombatFX(T,cWorld);
const camera=new T.OrthographicCamera();camera.rotation.set(.6,.4,0);
for(const item of NEW_ARSENAL){
 contact.clear();contact.emit(0,1,0,0,item.family,'foe',undefined,item.id);contact.draw(.024,{camera});
 const lane=cWorld.children[0],p=elementalPalette(item.id);
 assert.equal(lane.children[0].material.color.getHex(),p.bright);
 assert.equal(lane.children[1].material.userData.elemental.elementTheme.value,p.kind);
 assert(lane.children[2].geometry.drawRange.count<=12);
 assert(lane.children[2].geometry.attributes.position.array.every(Number.isFinite));
 auditShader(lane.children[1]);
 contact.draw(.018,{camera,reduced:true});assert.equal(lane.children[0].visible,false);assert.equal(lane.children[2].visible,false);
 const ring=lane.children[1],snapshot=[...ring.position,...ring.scale,...ring.quaternion,ring.material.opacity,ring.material.userData.elemental.elementPhase.value];
 contact.draw(.032,{camera,reduced:true});assert.deepEqual([...ring.position,...ring.scale,...ring.quaternion,ring.material.opacity,ring.material.userData.elemental.elementPhase.value],snapshot);
}
contact.clear();for(const [i,side] of ['foe','foe','player','player'].entries())contact.emit(i,1,0,0,'anvil',side);contact.draw(.02);
cWorld.updateMatrixWorld(true);assert.equal(auditVisible(cWorld).draws,12);
contact.clear();
console.log(JSON.stringify({sampled,paletteKinds:paletteKinds.size,sparkGeometryVariants:sparkGeometries.size,haloGeometryVariants:haloGeometries.size,visibleMax,quietMax,maxTriangles,shaderContracts,contactMaxDraws:12,contactParticlesPerLane:12,legacyMeshes:resources.length,sparkBounds:[...artBounds.sparks],haloBounds:[...artBounds.halo]}));
