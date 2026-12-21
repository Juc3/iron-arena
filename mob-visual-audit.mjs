import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {makeCombatMobs,footprintRadius} from './dist/combat-mobs.js';
import {createArmament} from './dist/combat-art.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryMobs} from './dist/roster-runtime.js';
import {ENEMY_MOVES,inAttackFootprint} from './dist/combat-core.js';
const world=new T.Scene(),roster=await loadRoster(()=>{},async u=>{
 const data=await readFile(u);return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
});
const opponents=makeFoundryMobs(T,world,roster), visuals=makeCombatMobs(T,world,opponents,createArmament);
const stencil=world.getObjectByName('Combat cue: authored footprint');
const outline=stencil.children[1];
const halo=world.getObjectByName('Combat cue: high silhouette');
const fixtureMap={bellrook:'rook',lanternray:'ray'};
const camera=new T.PerspectiveCamera(55,1,.1,150);
camera.rotation.set(-.18,2.4,.1);
for(const target of opponents.targets){
  const id=fixtureMap[target.id]??target.id;
  const q0=target.group.quaternion.clone(),p0=target.group.position.clone();
  const original={};
  for(const key of ['head','body_mesh','ventral_sensor']){
    const node=target.group.getObjectByName(key);
    if(node)original[key]={node,q:node.quaternion.clone(),p:node.position.clone()};
  }
  visuals.setTarget(target);
  const prop=target.group.getObjectByName('Signature mechanism: '+id);
  assert.ok(prop?.visible);
  const trackedParts=['actuator','actuator-secondary'].map(n=>prop.getObjectByName(n)).filter(Boolean);
  const neutralParts=trackedParts.map(n=>[n.position.clone(),n.quaternion.clone()]);
  assert.ok(trackedParts.length>=1,'native mechanism includes a movable part');
  if(id==='loomstalker')assert.equal(trackedParts.length,2,'both independent jaws are mounted');
  const poses=[];
  for(const move of ENEMY_MOVES[id]){
    const frame={move, phase:'windup', phaseProgress:.72, yaw:1.09};
    visuals.draw({target,frame,camera,active:true,visible:true});
    assert.ok(stencil.visible && halo.visible);
    assert.ok(trackedParts.some((n,i)=>!n.position.equals(neutralParts[i][0])||!n.quaternion.equals(neutralParts[i][1])));
    if(id==='loomstalker')assert.ok(trackedParts[0].quaternion.y*trackedParts[1].quaternion.y<0,'jaws oppose around their hinge');
    assert.ok(Math.abs(stencil.rotation.y-frame.yaw)<1e-10);
    assert.equal(stencil.position.x,target.x);
    if(!move.minRange)assert.equal(stencil.children[0].geometry.drawRange.count,128*3,'zero-inner-radius stencil has no degenerate inner triangles');
    const moving=Object.values(original).filter(p=>!p.node.quaternion.equals(p.q)||!p.node.position.equals(p.p));
    assert.ok(moving.length,`${move.id} animates an actual authored GLB body or head node`);
    poses.push(moving.flatMap(p=>[...p.node.position.toArray(),...p.node.quaternion.toArray()]));
    const direction=new T.Matrix4().makeRotationY(frame.yaw);
    const pos=outline.geometry.getAttribute('position'),point=new T.Vector3();
    for(let i=0;i<outline.geometry.drawRange.count;i++){
      point.fromBufferAttribute(pos,i).multiplyScalar(.99999).applyMatrix4(direction);
      // Border points on exactly-angle rays may cross the edge at Float32
      // precision; generate the same radial formula with full precision below.
      assert.ok(Math.hypot(point.x,point.z)<=move.range+.0001);
    }
    for(let j=0;j<=96;j++){
      const theta=(j/96*2-1)*(move.angle-.000001),r=footprintRadius(move,theta);
      const inner=r-1e-5;
      assert.equal(inAttackFootprint(move,frame.yaw,{x:0,z:0},{x:Math.sin(frame.yaw+theta)*inner,z:Math.cos(frame.yaw+theta)*inner}),true);
      const outer=r+1e-5;
      assert.equal(inAttackFootprint(move,frame.yaw,{x:0,z:0},{x:Math.sin(frame.yaw+theta)*outer,z:Math.cos(frame.yaw+theta)*outer}),false);
    }
    visuals.draw({target,camera,frame:{...frame,phase:'active'},active:true});
    assert.ok(stencil.visible && halo.visible);
    assert.equal(halo.children.filter(n=>n.visible).length,4);
    visuals.draw({target,camera,frame:{...frame,phase:'recovery'},active:true});
    assert.ok(!stencil.visible&&!halo.visible);
    assert.ok(target.group.quaternion.equals(q0)&&target.group.position.equals(p0),'never repositions live root');
  }
  assert.notDeepEqual(poses[0],poses[1],`${id} authored tell motions differ`);
  visuals.draw({target,active:true,visible:false});
  assert.ok(!prop.visible && !stencil.visible && !halo.visible);
  assert.ok(trackedParts.every((n,i)=>n.position.equals(neutralParts[i][0])&&n.quaternion.equals(neutralParts[i][1])));
  for(const {node,q,p} of Object.values(original))assert.ok(node.quaternion.equals(q)&&node.position.equals(p));
  visuals.setTarget(null);
  assert.ok(!prop.visible);
}
assert.equal(world.children.filter(n=>n.name.startsWith('Combat cue')).length,2,'one bounded cue pair');
console.log('10/10 mob windup/impact/settle paths: actual roster GLBs, live silhouette variation, bounded display, no root relocation, and footprint parity');
