import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {IMPACT_STYLES,makeCombatFX} from './dist/combat-fx.js';
import {spellVisuals} from './dist/spell-fx.js';
import {aoeVisuals} from './dist/aoe-protocol-fx.js';
import {AOE_SPELLS} from './dist/aoe-protocols.js';
import {SPELLS} from './dist/combat-spells.js';
import {NEW_ARSENAL} from './dist/arsenal-registry.js';

const camera = new T.OrthographicCamera(-6,6,13,-13,.1,80);
camera.position.set(12,16,13);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
const transforms=new T.Matrix4();
function resources(scene) {
  const records=[];
  scene.traverse(o=>{if(o.geometry&&o.material)records.push({
    node:o.uuid, geometry:o.geometry.uuid,
    materials:(Array.isArray(o.material)?o.material:[o.material]).map(m=>m.uuid),
    arrays:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,v])=>[k,v.array.length]))
  })});
  return records;
}
function frame(scene) {
  scene.updateMatrixWorld(true);
  let calls=0,vertices=0,points=0,instances=0,drawables=0;
  scene.traverseVisible(o=>{
    assert(o.matrixWorld.elements.every(Number.isFinite), o.name+' world transform must be finite');
    if(!o.material||!o.geometry)return;
    drawables++;
    const n=o.isInstancedMesh?o.count:1;
    assert(Number.isSafeInteger(n)&&n>=0, o.name+' valid instance count');
    let count=o.geometry.index?.count??o.geometry.attributes.position.count;
    if(Number.isFinite(o.geometry.drawRange.count))count=Math.min(count,o.geometry.drawRange.count);
    assert(count>=0, o.name+' valid draw range');
    for(const [k,v] of Object.entries(o.geometry.attributes))assert(v.array.every(Number.isFinite), o.name+' nonfinite buffer '+k);
    if(o.isInstancedMesh){
      assert(o.count<=o.instanceMatrix.count,o.name+' overflow');
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,transforms);assert(transforms.elements.every(Number.isFinite),o.name+' instance transform '+i);}
      instances+=o.count;
    }
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m.userData.elemental){assert(o.geometry.attributes.uv?.count===o.geometry.attributes.position.count,o.name+' complete UVs for elemental mask');for(const [name,v] of Object.entries(m.userData.elemental)){const data=typeof v.value==='number'?[v.value]:v.value.toArray();assert(data.every(Number.isFinite),o.name+' invalid elemental uniform '+name);}}
      assert(Number.isFinite(m.opacity)&&m.opacity>=0&&m.opacity<=1, o.name+' opacity');
      assert(m.depthTest===true,o.name+' should obey scene occlusion');
      if(m.transparent)assert(m.depthWrite===false,o.name+' transparent depth write');
      const passes=m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass?2:1;
      calls+=passes;vertices+=count*n*passes;if(o.isPoints)points+=count*n;
    }
  });
  return {calls,vertices,points,instances,drawables};
}
function maxima(a,b){for(const k of Object.keys(b))a[k]=Math.max(a[k]??0,b[k]);return a;}
const scene=new T.Scene(),fx=makeCombatFX(T,scene),spell=spellVisuals(T,scene),area=aoeVisuals(T,scene);
const nodes=records=>records.map(({node,materials})=>({node,materials}));
const initial=resources(scene),geometryPools=new Map(initial.map(r=>[r.node,new Set([r.geometry])]));
// All element silhouettes are authored once. Warm each fixed theme, then
// require that later draws reference only these known resource identities.
for(const [id,spec] of Object.entries(AOE_SPELLS))for(const item of NEW_ARSENAL){
 area({aoe:{id,x:0,z:0,age:.2,duration:spec.duration,phase:0,palette:item.id}},null,true);
 for(const r of resources(scene)){assert(geometryPools.has(r.node));geometryPools.get(r.node).add(r.geometry);}
}
area({aoe:null},null,false);
let frames=0,peak={},quiet={},cleared=0;
const sample=(reduced=false)=>{const row=frame(scene);
 for(const r of resources(scene))assert(geometryPools.get(r.node)?.has(r.geometry),'frame allocated an unexpected geometry');
maxima(peak,row);if(reduced)maxima(quiet,row);frames++;return row;};
const variants=['rivet','anvil','survey','weavers','aegis',...NEW_ARSENAL.map(x=>x.id),...Object.keys(IMPACT_STYLES),'__proto__','missing'];
const p={x:2,z:-3};
function reset(){fx.clear();spell({shell:0},p,false);area({aoe:null},p,false);const row=sample();assert.equal(row.drawables,0);cleared++;}
for(const hz of [30,60,120])for(const reduced of [false,true])for(const ink of [false,true]){
 for(const side of ['foe','player'])for(const id of variants){
  reset();fx.setCel(ink);
  const e=NEW_ARSENAL.find(x=>x.id===id);fx.emit(1,1.1,-.6,-.7,e?.family??id,side,undefined,e?.id??null);
  fx.draw(1/hz,{camera,reduced,ink});
  assert(sample(reduced).drawables>0,'an emitted contact needs a visible effect');
  for(let i=0;i<Math.ceil(.8*hz);i++){
   fx.draw(1/hz,{camera,reduced,ink});
   sample(reduced);
  }
  assert.equal(sample(reduced).drawables,0,'contact must expire by .8 seconds');
 }
 for(const id of Object.keys(AOE_SPELLS)){
  const spec=AOE_SPELLS[id];
  for(const item of NEW_ARSENAL){
   const a={id,x:16,z:.2,palette:item.id,phase:.43,age:0,duration:spec.duration,hits:0,nextHit:0};
   const s={aoe:a};for(let i=0;i<=Math.ceil(spec.duration*hz);i++){
    a.age=Math.min(spec.duration,i/hz);const before=JSON.stringify(s);
    area(s,p,true,reduced,a.age,ink);
    assert.equal(JSON.stringify(s),before,'VFX must not mutate area gameplay');
    sample(reduced);
   }
   area(s,p,false,reduced);assert.equal(sample(reduced).drawables,0);
  }
 }
 for(const [id,spec] of Object.entries(SPELLS)){
  for(let i=0;i<40;i++){
   const q=i/39,s={bolt:{x:3,z:1,dx:.8,dz:.6},mark:{target:{target:{x:3,z:1,height:1.4,yaw:.7}}},shell:2,pending:{id,left:spec.windup*(1-q)}};
   const before=JSON.stringify(s);
   spell(s,p,true,reduced,q,new T.Vector3(2,1.2,-3),camera,null,NEW_ARSENAL[i%NEW_ARSENAL.length].id,ink);
   assert.equal(JSON.stringify(s),before,'VFX must not mutate spells');
   sample(reduced);
  }
  spell({shell:0},p,false);assert.equal(sample(reduced).drawables,0);
 }
}
reset();
for(let i=0;i<64;i++){
 fx.emit(i%3,1,i%4,0,i%2?'anvil':'rivet',i%4<2?'foe':'player');
 fx.draw(.001,{camera});
}
const burst=sample();reset();
assert.deepEqual(nodes(resources(scene)),nodes(initial),'no per-frame retained node or material allocations');
console.log(JSON.stringify({frames,cleared,peak,quiet,burst,poolNodes:initial.length,cachedGeometrySlots:[...geometryPools.values()].reduce((n,s)=>n+s.size,0)},null,2));
