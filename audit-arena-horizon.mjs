// Geometry and projection audit; no assumption of a phone GPU.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';
import {HORIZON_RADIUS, HORIZON_SECTORS, horizonHeight, makeArenaHorizon} from './dist/arena-horizon.js';
import {ISO_ELEVATION, ISO_NEAR, isoFrame, isoScreen} from './dist/isometric.js';

const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){}};
const initialDoc=global.document;
global.document={createElement(){return {getContext(){return ctx;}};}};
let arena;
const scene=new T.Scene();
try{arena=makeArena(T,scene);}finally{global.document=initialDoc;}
const oldConfig=structuredClone(arena.audit);
const {group,audit}=makeArenaHorizon(T,arena.group);
assert.deepEqual(arena.audit,oldConfig,'original play geometry and audit are unchanged');
assert.equal(arena.radius,18);
assert.equal(audit.runtimeUpdates,0);assert.equal(audit.collisions,0);assert.equal(audit.shadows,0);
assert(audit.batches<=5 && audit.triangles<10500 && audit.instances<450);
assert(audit.areas.apron>45 && audit.areas.district>100 && audit.areas.silhouette>30);
assert(group.children.every(o=>o.isMesh&&!o.castShadow&&!o.receiveShadow));
assert.equal(group.children.filter(o=>o.isInstancedMesh).length,4);
// Inspect actual instanced masonry supports with a separating-axis test.
const boxBatch=group.children.find(o=>o.isInstancedMesh&&o.name.endsWith('box batch'));
const props=[],trans=new T.Matrix4(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
for(let i=0;i<boxBatch.count;i++){
  boxBatch.getMatrixAt(i,trans);trans.decompose(pos,rot,scale);
  props.push({p:pos.clone(),s:scale.clone(),rot:rot.clone()});
}
const almost=(a,b)=>Math.abs(a-b)<1e-4;
function projectOntoProfile(o,yaw){
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const vertical=new T.Vector3(0,1,0);
  const u=new T.Vector3(1,0,0).applyQuaternion(o.rot);
  return {x:o.p.dot(right),y:o.p.y,z:o.p.dot(forward),w:o.s.x,h:o.s.y,d:o.s.z,
    angle:Math.atan2(u.dot(vertical),u.dot(right))};
}
function profileOverlap(a,b,yaw){
  const aa=projectOntoProfile(a,yaw),bb=projectOntoProfile(b,yaw);
  const depth=(aa.d+bb.d)*.5-Math.abs(aa.z-bb.z);
  const reach=(o,x,y)=>{
    const c=Math.cos(o.angle),s=Math.sin(o.angle);
    return (Math.abs(x*c+y*s)*o.w+Math.abs(y*c-x*s)*o.h)*.5;
  };
  let margin=depth;
  for(const angle of [aa.angle,aa.angle+Math.PI/2,bb.angle,bb.angle+Math.PI/2]){
    const x=Math.cos(angle),y=Math.sin(angle);
    margin=Math.min(margin,reach(aa,x,y)+reach(bb,x,y)-Math.abs((aa.x-bb.x)*x+(aa.y-bb.y)*y));
  }
  return margin;
}
function findBox(a,x,z,w,h){
  const X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a);
  const b=props.find(o=>almost(o.p.x,X)&&almost(o.p.z,Z)&&almost(o.s.x,w)&&almost(o.s.y,h));
  assert(b,'Exterior support component missing');return b;
}
let minArchSeat=Infinity, archSeats=0;
for(const a of [0,Math.PI])for(const side of [-1,1]){
  let before=findBox(a,side*1.93,36.2,.87,2.6);
  for(let j=0;j<(side===-1?3:2);j++){
    const part=findBox(a,side*1.93*Math.cos((j+.15)*Math.PI/9),36.2,.56,.61);
    minArchSeat=Math.min(minArchSeat,profileOverlap(before,part,a));archSeats++;before=part;
  }
}
assert.equal(archSeats,10);
assert(minArchSeat>.02,'fallen arch voussoirs are joined, including local terrain variation');
let minGantrySeat=Infinity;
const lintels=props.filter(b=>almost(b.s.x,5.05)&&almost(b.s.y,.29));
assert.equal(lintels.length,4);
for(const beam of lintels){
  const axis=new T.Vector3(1,0,0).applyQuaternion(beam.rot),yaw=Math.atan2(-axis.z,axis.x);
  const near=(w,h)=>props.filter(b=>almost(b.s.x,w)&&almost(b.s.y,h)&&Math.hypot(b.p.x-beam.p.x,b.p.z-beam.p.z)<3);
  const posts=near(.29,6.05),braces=near(.20,2.13),ties=near(.09,1.77),weights=near(.43,.46);
  assert.deepEqual([posts.length,braces.length,ties.length,weights.length],[2,2,1,1]);
  for(const b of [...posts,...braces,...ties])minGantrySeat=Math.min(minGantrySeat,profileOverlap(beam,b,yaw));
  for(const b of braces)minGantrySeat=Math.min(minGantrySeat,Math.max(...posts.map(p=>profileOverlap(b,p,yaw))));
  minGantrySeat=Math.min(minGantrySeat,profileOverlap(ties[0],weights[0],yaw));
}
assert(minGantrySeat>.01,'hoist parts all seat or hang from their intended support');
console.log(`Exterior fit: ${archSeats} arch seats ≥${(minArchSeat*100).toFixed(1)} cm, ${lintels.length} gantries ≥${(minGantrySeat*100).toFixed(1)} cm.`);
const floor=group.children[0];
assert(floor.geometry.userData.arenaSurface==='floor');
const disk=arena.group.children.find(o=>o.geometry?.type==='CircleGeometry'&&o.geometry.parameters.radius===26&&o.geometry.userData.arenaSurface==='floor');
assert(disk,'actual new basalt court not found');
const uvScale=4,uvOffset=0;
assert(floor.material.map===disk.material.map,'the court color texture itself crosses the rim');
assert(floor.material.color.equals(disk.material.color),'preserve court basalt tint');
assert.equal(floor.material.normalMap,disk.material.normalMap,'same floor normal map at the seam');
assert.equal(floor.material.roughnessMap,disk.material.roughnessMap,'same roughness map at the seam');
assert(horizonHeight(26,0)<-.013&&horizonHeight(26,0)>-.08,'underlap fills rather than z-fights court');
scene.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(0,11,0),new T.Vector3(0,-1,0));
let hits=0,minHeight=0,maxHeight=-1,compared=0;
for(let n=0;n<64;n++){
  const a=n*Math.PI/32+.031;
  for(const r of [3,17.37,25.94,26,26.06,33,70,140,220,480]){
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    ray.ray.origin.set(x,11,z);
    const hit=ray.intersectObject(floor,false)[0];
    assert(hit,'continuous upward terrain missing at '+[r,a].join(', '));
    assert(hit.point.y<2.3);assert(hit.point.y>-3);
    if(r<=26.06){assert(hit.point.y<-.013);assert(hit.point.y>-.09);
      if(r<26){const tileRay=ray.intersectObject(disk,false)[0];assert(tileRay,'court overlapping shared atlas must exist');assert(Math.abs(tileRay.uv.x-hit.uv.x)<1e-6&&Math.abs(tileRay.uv.y-hit.uv.y)<1e-6,'same physical tile sample at court/underlap');assert(tileRay.point.y-hit.point.y>.001&&tileRay.point.y-hit.point.y<.08,'floor overlay has safe depth');}}
    minHeight=Math.min(minHeight,hit.point.y);maxHeight=Math.max(maxHeight,hit.point.y);hits++;
    if(r<=26.06){
      assert(Math.abs(hit.uv.x-(uvOffset+x/uvScale))<1e-6);
      assert(Math.abs(hit.uv.y-(uvOffset-z/uvScale))<1e-6);
      compared++;
    }
  }
}
assert(maxHeight-minHeight>1,'terrain is shaped rather than a flat black backdrop');
// For an orthographic view the same screen line reaches identical ground
// points after moving the eye along its view axis to adjust clip distances.
// Probe sides and corners at every reachable edge, with/without a distant
// paired target; also cover atypically narrow/wide smartphone framings.
const rise=Math.sin(ISO_ELEVATION), run=Math.cos(ISO_ELEVATION);
const apothem=HORIZON_RADIUS*Math.cos(Math.PI/HORIZON_SECTORS);
let probes=0, maxGround=0,minNearMargin=Infinity,minFarMargin=Infinity;
const aspects=[.23,.34,.394,.462,.55,.8,1,1.333,1.777,2.17,2.8,3.6,4.5];
for(let orient=0;orient<48;orient++){
  const yaw=orient*Math.PI/24, sy=Math.sin(yaw),cy=Math.cos(yaw);
  for(const aspect of aspects){
    for(let place=0;place<8;place++){
      const a=place*Math.PI/4, x=Math.sin(a)*17.37, z=Math.cos(a)*17.37;
      for(const target of [null,{x:0,z:0},{x:x+cy*15.999,z:z-sy*15.999}]){
        for(const holdCenter of [false,true]){
          const view=isoFrame({x,z,aspect,target,yaw,holdCenter});
          for(const u of [-1,0,1])for(const v of [-1,0,1]){
            const f=(view.halfHeight*v+(view.aim[1]-horizonHeight(0,0))*run)/rise;
            const side=view.halfWidth*u;
            const X=view.aim[0]+f*sy-side*cy;
            const Z=view.aim[2]+f*cy+side*sy;
            const distance=Math.hypot(X,Z);
            const wy=horizonHeight(X,Z), adjust=(horizonHeight(0,0)-wy)*run/rise;
            const p=isoScreen(view,{x:X+adjust*sy,y:wy,z:Z+adjust*cy});
            assert(p.depth>=ISO_NEAR && p.depth<=view.far, 'camera clips a reachable ground corner');
            minNearMargin=Math.min(minNearMargin,p.depth-ISO_NEAR);
            minFarMargin=Math.min(minFarMargin,view.far-p.depth);
            assert(distance<apothem-30,'reachable ray would expose the scenic mesh edge');
            maxGround=Math.max(distance,maxGround);probes++;
          }
        }
      }
    }
  }
}
// An armory orbit's reachable camera center is within 24 m of the arena
// origin. Its original far distance is 122 m; even looking horizontally from
// the very edge, every ground intersection before that plane still fits.
assert(24+122/Math.cos(46*Math.PI/360)<apothem);
console.log(`Arena horizon: ${audit.batches} static batches, ${audit.instances} props, ${audit.triangles} triangles, no new collisions/shadows; ${hits} real terrain raycasts, ${compared} exact court atlas UV probes, ${probes} isometric corner probes (max ground ${maxGround.toFixed(2)} m, available ${apothem.toFixed(2)} m; near/far margins ${minNearMargin.toFixed(2)}/${minFarMargin.toFixed(2)} m).`);
