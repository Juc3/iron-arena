import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {IMPACT_STYLES,makeCombatFX} from './dist/combat-fx.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';
import {elementalPalette} from './dist/elemental-fx.js';
const world=new T.Scene(),fx=makeCombatFX(T,world),camera=new T.OrthographicCamera(-6,6,10,-10,.1,80);
camera.position.set(8,12,9);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
const lanes=world.children,resources=lanes.map(l=>l.children.map(c=>[c.geometry,c.material]));
let checked=0,maxPoints=0;
for(const [type,equip] of [...Object.keys(IMPACT_STYLES).map(t=>[t,null]),...NEW_ARSENAL.map(e=>[e.family,e.id])])for(const side of ['foe','player'])for(const reduced of [false,true])for(const ink of [false,true]){
 fx.clear();fx.emit(1,1.2,-.6,.8,type,side,undefined,equip);
 const lane=lanes[side==='foe'?0:2],smoke=lane.children[2],u=smoke.material.uniforms,geo=smoke.geometry;
 fx.draw(.016,{camera,reduced,ink,pixelScale:3});
 assert(lane.children[1].visible);
 assert.equal(smoke.visible,!reduced&&type!=='dodged');
 if(smoke.visible){
  const roles=Array.from(geo.attributes.pointRole.array);
  assert.deepEqual(roles,[2,2,2,2,2,2,1,1,1,1,1,0]);
  assert.equal(geo.drawRange.count,12);
  assert.equal(u.ink.value,ink?1:0);
  if(equip&&side==='foe'){assert.equal(u.theme.value,elementalPalette(equip).kind);assert.equal(u.dark.value.getHex(),elementalPalette(equip).dark);}
  const a=geo.attributes.position.array;
  assert(a.every(Number.isFinite));assert(Math.abs(a[33]-1)<1e-6&&Math.abs(a[34]-1.24)<1e-6&&Math.abs(a[35]+.6)<1e-6,'core stays centered');
  maxPoints=Math.max(maxPoints,geo.drawRange.count);
  const before=Array.from(a.slice(0,33));
  fx.draw(.05,{camera,reduced,ink,pixelScale:3});
  assert.notDeepEqual(Array.from(a.slice(0,33)),before,'billows and embers disperse');
  assert(a.every(Number.isFinite));
 }else if(reduced){
  const ring=lane.children[1],first=[...ring.position,...ring.scale,...ring.quaternion,ring.material.opacity];
  fx.draw(.05,{camera,reduced,ink,pixelScale:3});
  assert.deepEqual([...ring.position,...ring.scale,...ring.quaternion,ring.material.opacity],first);
 }
 for(let n=0;n<8;n++)fx.draw(.065,{camera,reduced,ink});
 assert(lane.children.every(o=>!o.visible));checked++;
}
assert.deepEqual(lanes.map(l=>l.children.map(c=>[c.geometry,c.material])),resources);
console.log(JSON.stringify({checked,pooledLanes:lanes.length,pointsPerLane:maxPoints,maxPointBudget:maxPoints*lanes.length,visualOnly:true}));
