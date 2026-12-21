import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {WARNING_EDGE,makeCombatMobs,footprintRadius} from './dist/combat-mobs.js';
import {createArmament} from './dist/combat-art.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryMobs} from './dist/roster-runtime.js';
import {ENEMY_MOVES} from './dist/combat-core.js';

const world=new T.Scene(),roster=await loadRoster(()=>{},async url=>{
  const bytes=await readFile(url);return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
});
const opponents=makeFoundryMobs(T,world,roster);
const mobs=makeCombatMobs(T,world,opponents,createArmament);
const stencil=world.getObjectByName('Combat cue: authored footprint');
const [fill,edge]=stencil.children;
assert.equal(stencil.children.length,2,'replaces old border draw rather than layering new draws');
const m=edge.material;
assert(m.isShaderMaterial&&m.forceSinglePass&&m.depthTest&&!m.depthWrite);
assert.match(m.vertexShader,/edgeWidths\.z\*2\.\/edgeViewport/);
assert.match(m.fragmentShader,/mix\(vec3\(\.007,\.010,\.019\),edgeColor,core\)/);
const ids={bellrook:'rook',lanternray:'ray'};
const v=(angle,r)=>[Math.sin(angle)*r,0,Math.cos(angle)*r];
const equal=(attr,index,vec)=>assert.ok(vec.every((n,j)=>Math.abs(attr.array[index*3+j]-n)<.000002));
const widths=[[320,568],[390,844],[430,932],[844,390]];
let segments=0,projections=0;
for(const target of opponents.targets)for(const move of ENEMY_MOVES[ids[target.id]??target.id]){
  const phase='windup', yaw=.72, results=[];
  for(const reduced of [false,true])for(const phaseProgress of [.05,.5,.98]){
    mobs.draw({target,frame:{move,phase,phaseProgress,yaw},reduced});
    results.push(m.uniforms.edgeOpacity.value);
  }
  assert.deepEqual(results.slice(0,3),results.slice(3,6),'reduced motion changes no edge phase semantics');
  assert.ok(results[0]<results[1]&&results[1]<results[2]);
  const expected=[];
  for(let i=0;i<128;i++){
    const lo=-move.angle+i*2*move.angle/128,hi=-move.angle+(i+1)*2*move.angle/128;
    const l=footprintRadius(move,lo),h=footprintRadius(move,hi), min=move.minRange??0;
    if(l<min||h<min)continue;
    expected.push([v(lo,l),v(hi,h)]);
    if(min>0)expected.push([v(lo,min),v(hi,min)]);
    if(move.angle<Math.PI-1e-6&&i===0)expected.push([v(lo,l),v(lo,min)]);
    if(move.angle<Math.PI-1e-6&&i===127)expected.push([v(hi,h),v(hi,min)]);
  }
  const geo=edge.geometry,p=geo.attributes.position,o=geo.attributes.edgeOther,c=geo.attributes.edgeCorner;
  assert.equal(geo.drawRange.count,expected.length*6);
  assert.ok(geo.drawRange.count<=(128*2+2)*6);
  for(let i=0;i<expected.length;i++){
    let j=i*6;const [a,b]=expected[i];
    for(const [point,other,side,orient] of [[a,b,-1,1],[a,b,1,1],[b,a,1,-1],[a,b,-1,1],[b,a,1,-1],[b,a,-1,-1]]){
      equal(p,j,point);equal(o,j,other);
      assert.equal(c.getX(j),side);assert.equal(c.getY(j),orient);j++;
    }
  }
  segments+=expected.length;
  for(const [w,h] of widths){
    edge.onBeforeRender({getViewport: rect=>rect.set(0,0,w,h),getPixelRatio:()=>3});
    assert.deepEqual(m.uniforms.edgeViewport.value.toArray(),[w,h]);
    for(const camera of [new T.OrthographicCamera(-6,6,6*h/w,-6*h/w,.1,150),new T.PerspectiveCamera(55,w/h,.1,150)]){
      camera.position.set(target.x+7,10,target.z-8);camera.lookAt(target.x,0,target.z);camera.updateMatrixWorld(true);
      world.updateMatrixWorld(true);
      for(const [a,b] of expected){
        const p=new T.Vector3(...a).applyMatrix4(stencil.matrixWorld).project(camera);
        const q=new T.Vector3(...b).applyMatrix4(stencil.matrixWorld).project(camera);
        const dx=(q.x-p.x)*w,dy=(q.y-p.y)*h,len=Math.hypot(dx,dy);
        if(len<.001)continue;
        const ox=-dy/len*WARNING_EDGE.outer*2/w,oy=dx/len*WARNING_EDGE.outer*2/h;
        assert.ok(Math.abs(Math.hypot(ox*w,oy*h)-WARNING_EDGE.outer*2)<1e-9);
        projections++;
      }
    }
  }
  assert(fill.visible&&stencil.visible);
  mobs.draw({target,frame:{move,phase:'active',phaseProgress:.35,yaw}});
  assert.equal(m.uniforms.edgeOpacity.value,1);
  mobs.draw({target,frame:{move,phase:'recovery',phaseProgress:.35,yaw}});
  assert.equal(stencil.visible,false);
}
console.log(`Warning edge: 10 exact footprints, ${segments} native segments, ${projections} CSS-projection checks; same two draws, bounded six-pixel contrasting contour, no warning in recovery.`);
