import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeArenaLights,NIGHT_LIGHTS} from './dist/arena-lights.js';
import {createNightFx,NIGHT_FIXTURE_LIMIT} from './dist/night-fx.js';
import {SKY_PRESETS} from './dist/sky-presets.js';

const scene=new T.Scene(), arena=new T.Group();scene.add(arena);
const fixtures=makeArenaLights(T,arena,scene),fx=createNightFx(fixtures.emitters);
assert.deepEqual(fixtures.stats(),{fixtures:8,localSpots:4,extraShadowPasses:0});
assert.equal(fixtures.fixtures.children.length,3);
const standards=fixtures.fixtures.children.find(o=>o.name==='Grounded arc-lamp standards, feet and brackets');
assert(standards?.isInstancedMesh&&standards.count===40);
const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
const sample=i=>{standards.getMatrixAt(i,m);m.decompose(p,q,s);return {x:p.x,y:p.y,z:p.z,sx:s.x,sy:s.y,sz:s.z}};
for(let i=0;i<8;i++){
 const arm=sample(i),post=sample(i+8),foot=sample(i+16),collar=sample(i+24),top=sample(i+32);
 assert(Math.hypot(foot.x,foot.z)-Math.hypot(foot.sx,foot.sz)/2>18);
 assert(foot.y-foot.sy/2<=.001&&foot.y+foot.sy/2>.1);
 assert(post.y-post.sy/2<=.001&&post.y+post.sy/2>=arm.y-arm.sy/2);
 assert(Math.hypot(arm.x-post.x,arm.z-post.z)<(arm.sz+post.sz)/2);
 assert(collar.y-collar.sy/2<foot.y+foot.sy/2);
 assert(top.y+top.sy/2>arm.y-arm.sy/2);
}
assert.equal(NIGHT_LIGHTS.length,8);
for(const {position,ground} of fixtures.emitters){
 assert.ok(Math.hypot(position.x,position.z)>18&&position.y>3);
 assert.ok(Math.hypot(ground.x,ground.z)<18&&ground.y>0);
}
const spots=scene.children.filter(o=>o.isSpotLight);
fixtures.setLevel(1);assert.ok(spots.every(x=>x.intensity>=70&&!x.castShadow));
fixtures.setLevel(NaN);assert.ok(spots.every(x=>x.intensity===1.2));
fx.update(1,1);assert.equal(fx.root.visible,true);
assert.equal(fx.root.children.length,3);
assert.ok(fx.root.children.every(o=>o.isInstancedMesh&&o.count===8&&o.material.depthTest&&!o.material.depthWrite&&o.material.forceSinglePass));
fx.update(2,0);assert.equal(fx.root.visible,false);
const capped=createNightFx(Array.from({length:20},()=>fixtures.emitters[0]));
assert.ok(capped.root.children.every(o=>o.count===NIGHT_FIXTURE_LIMIT));
const midnight=SKY_PRESETS.find(x=>x.id==='foundry-midnight'),night=SKY_PRESETS.find(x=>x.id==='moonlit-night');
assert.ok(midnight.sunIntensity<night.sunIntensity*.5&&midnight.arenaLights>night.arenaLights);
console.log('PASS eight gallery fixtures and bounded mobile light FX; four unshadowed local lights, three depth-tested FX draws, darker Midnight.');
