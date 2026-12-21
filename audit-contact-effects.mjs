import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {IMPACT_STYLES,makeCombatFX} from './dist/combat-fx.js';
import {ENEMY_MOVES} from './dist/combat-core.js';
const world=new T.Scene(),fx=makeCombatFX(T,world),camera=new T.PerspectiveCamera();
camera.rotation.set(.55,.7,0);
const lanes=world.children,part=(i,j)=>lanes[i].children[j];
const count=()=>lanes.flatMap(l=>l.children).filter(n=>n.visible).length;
function same(a,b){assert(a.every((v,i)=>Math.abs(v-b[i])<1e-7));}
const ids=Object.values(ENEMY_MOVES).flat().map(m=>m.id);
assert.equal(ids.length,10);
for(const id of ids)assert(Object.hasOwn(IMPACT_STYLES,id),id);
for(const kind of [...ids,'rivet','anvil','survey','weavers','aegis','dodged']){
 fx.clear();fx.emit(0,1,0,0,kind,'player');fx.draw(.016,{camera});
 assert.equal(part(2,1).visible,true);
 assert.equal(part(2,0).visible,kind!=='dodged');
 assert.equal(part(2,1).material.color.getHex(),kind==='dodged'?0xa5d5eb:0xf38a78);
 const mat=new T.Matrix4();
 if(kind!=='dodged'){
  assert.equal(part(2,0).material.color.getHex(),IMPACT_STYLES[kind].color);
  part(2,0).getMatrixAt(0,mat);const previous=mat.toArray();
  fx.draw(.05,{camera});part(2,0).getMatrixAt(0,mat);
  assert.notDeepEqual(previous,mat.toArray());assert(mat.toArray().every(Number.isFinite));
 }
}
fx.clear();
fx.emit(1,1,1,0,'weavers','foe','weavers-double');
fx.draw(.05,{camera});
fx.emit(2,1,2,0,'weavers','foe','weavers-double');
fx.emit(3,1,3,0,'ray-fold','player');
fx.emit(4,1,4,0,'kilnback-vent','player');
fx.draw(.06,{camera});
assert(count()>=8&&count()<=12,'each pooled contact shows no more than three draws');
assert.equal(new Set(lanes.map(l=>l.children[1].position.x)).size,4);
for(let i=0;i<8;i++)fx.draw(.065,{camera});
assert.equal(count(),0);
fx.emit(1,1,2,1,'anvil','foe');fx.draw(.02,{reduced:true,camera});
const ring=part(0,1);
assert.equal(count(),1);
const matrix=ring.position.toArray().concat(ring.scale.toArray(),ring.quaternion.toArray(),ring.material.opacity);
fx.draw(.07,{reduced:true,camera});
same(matrix,ring.position.toArray().concat(ring.scale.toArray(),ring.quaternion.toArray(),ring.material.opacity));
fx.draw(.01,{visible:false});assert.equal(count(),0);
fx.clear();fx.emit(Infinity,1,1,0,'rivet','foe');fx.draw(.01);assert.equal(count(),0);
fx.emit(0,1,0,0,'__proto__','foe');fx.draw(NaN);assert.equal(count(),3,'unknown tag uses a safe finite default');
fx.clear();assert.equal(count(),0);
fx.setCel(true);fx.emit(0,1,0,0,'anvil','foe');fx.draw(.018);
assert.equal(part(0,2).material.uniforms.ink.value,1);assert(count()<=3);
fx.setCel(false);fx.draw(.018);assert.equal(part(0,2).material.uniforms.ink.value,0);
fx.clear();
assert.equal(world.children.length,4,'no new nodes after any contact');
console.log('PASS contact effects: all 10 enemy moves, 5 weapons, paired strike coexistence, pooled draw ceiling, local stationary Reduce Motion, hide and clear.');
