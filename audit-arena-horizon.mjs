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
const floor=group.children[0];
assert(floor.geometry.userData.arenaSurface==='floor');
const disk=arena.group.children.find(o=>o.geometry?.type==='CircleGeometry'&&o.geometry.parameters.radius===1);
assert(floor.material.map===disk.material.map,'the exact existing ash texture crosses the old rim');
assert(floor.material.color.equals(disk.material.color),'preserve original ash tint');
assert(horizonHeight(26,0)<-.013&&horizonHeight(26,0)>-.08,'underlap fills rather than z-fights old floor');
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
    if(r<=26.06){assert(hit.point.y<-.013);assert(hit.point.y>-.09);}
    minHeight=Math.min(minHeight,hit.point.y);maxHeight=Math.max(maxHeight,hit.point.y);hits++;
    if(r<=26.06){
      assert(Math.abs(hit.uv.x-(.5+x/52))<3e-7);
      assert(Math.abs(hit.uv.y-(.5-z/52))<3e-7);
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
console.log(`Arena horizon: ${audit.batches} static batches, ${audit.instances} props, ${audit.triangles} triangles, no new collisions/shadows; ${hits} real terrain raycasts, ${compared} exact ash UV probes, ${probes} isometric corner probes (max ground ${maxGround.toFixed(2)} m, available ${apothem.toFixed(2)} m; near/far margins ${minNearMargin.toFixed(2)}/${minFarMargin.toFixed(2)} m).`);
