// Independent scene-wide audit of final Three.js geometry. No browser/GPU claim.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import { makeArena } from './dist/arena.js';
import { makeArenaHorizon } from './dist/arena-horizon.js';
import { makeArenaLights } from './dist/arena-lights.js';
import { isoFrame, isoScreen, ISO_NEAR, ISO_YAW, ISO_ELEVATION } from './dist/isometric.js';
import { SKY_PRESETS } from './dist/sky-presets.js';

const previous=globalThis.document;
globalThis.document={ createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})}) };
try{
 const world=new T.Scene(),arena=makeArena(T,world),horizon=makeArenaHorizon(T,arena.group),gallery=makeArenaLights(T,arena.group,world);
 world.updateMatrixWorld(true);
 const source=[],tall=[],allSurfaces=[],floorMeshes=[];
 let draws=0,instances=0,triangles=0,shadowTriangles=0,texturePairs=0,minRaised=Infinity,maxY=0;
 const matrix=new T.Matrix4(),point=new T.Vector3();
 arena.group.traverse(o=>{
  if(o.isPoints)draws++;
  if(!o.isMesh)return;
  draws++;const n=o.isInstancedMesh?o.count:1,geo=o.geometry,a=geo.attributes.position,m=o.material;
  instances+=n;const count=(geo.index?.count??a.count)/3;
  triangles+=n*count;if(o.castShadow)shadowTriangles+=n*count;
  if(m.normalMap&&m.roughnessMap)texturePairs++;
  geo.computeBoundingBox();
  if(geo.userData.arenaSurface==='floor'){floorMeshes.push(o);return;}
  for(let i=0;i<n;i++){
   if(o.isInstancedMesh)o.getMatrixAt(i,matrix);else matrix.identity();
   matrix.premultiply(o.matrixWorld);
   const b=geo.boundingBox.clone().applyMatrix4(matrix);
   const mesh=new T.Mesh(geo,m);mesh.matrixAutoUpdate=false;mesh.matrixWorld.copy(matrix);
   const entry={o,i,b,mesh,center:b.getCenter(new T.Vector3()),matrix:matrix.clone()};
   source.push(entry);if(b.max.y>.25)tall.push(entry);
   // Exact transformed vertex clearance, not object-center-radius only.
   for(let j=0;j<a.count;j++){
    point.fromBufferAttribute(a,j).applyMatrix4(matrix);
    maxY=Math.max(maxY,point.y);
    if(point.y>.025){minRaised=Math.min(minRaised,Math.hypot(point.x,point.z));assert(Math.hypot(point.x,point.z)>18,'raised object invades playable disc');}
   }
  }
 });
 assert.equal(arena.radius,18);assert(draws<=70,'scene budget: <=70 draws for environment and gallery fixtures');
 // Intentional reviewed fidelity profile: detailed, supported sentinels and depth-tested
 // flame cards add ~5k triangles over the old masonry budget. Do not accept arbitrary
 // later geometry; exact arena-layout audit also pins accepted geometry signatures.
 const budgetProfiles={98540:109380,113972:124812,119612:130452,119016:129856};
 assert(budgetProfiles[arena.audit.mainTriangles]!==undefined,'unknown arena geometry profile');
 assert.equal(triangles,budgetProfiles[arena.audit.mainTriangles],'exact scene triangle budget of reviewed profile');
 assert(triangles<=131000,'reviewed fidelity scene triangle ceiling');
 assert(shadowTriangles<42000,'unchanged shadow triangle ceiling');assert(floorMeshes.length===5,'four arena floor batches plus horizon underlap');
 assert.equal(arena.audit.architecture.sentinelStatues,2);assert.equal(arena.audit.architecture.winches,2);
 assert.equal(gallery.stats().localSpots,4);assert.equal(world.children.filter(o=>o.isSpotLight).length,4);
 assert.equal(arena.group.children.filter(o=>o.isPointLight).length,2);
 // Each former floating arc lamp now has its own metal standard. Verify the
 // actual fixture transforms form a linked tower grounded at the floor.
 const [brackets,caps,lenses]=gallery.fixtures.children;
 assert.equal(brackets.count,40);assert.equal(caps.count,8);assert.equal(lenses.count,8);
 const worldBox=(mesh,index)=>{
  mesh.geometry.computeBoundingBox();mesh.getMatrixAt(index,matrix);
  return mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld));
 };
 let lampLinks=0;
 for(let i=0;i<8;i++){
  const [bracket,post,foot,collar,head]=Array.from({length:5},(_,k)=>worldBox(brackets,i+k*8));
  const cap=worldBox(caps,i),lens=worldBox(lenses,i);
  assert(foot.min.y<.005&&foot.min.y>-.025,'fixture foot must rest flush to arena floor');
  for(const [a,b] of [[foot,post],[foot,collar],[collar,post],[post,head],[head,bracket],[bracket,cap],[cap,lens]]){
   assert(a.intersectsBox(b),'disconnected lamp fixture '+i);lampLinks++;
  }
 }
 // Positive vertical gap at floor seam. Raycast every radial strip through the
 // center and perimeter, including overlap with the continuous exterior.
 const ray=new T.Raycaster(new T.Vector3(0,3,0),new T.Vector3(0,-1,0),0,6);
 let minFloor=Infinity,maxFloor=-Infinity,seamSamples=0,playSamples=0;
 for(let k=0;k<24;k++)for(const r of [0,.3,1.2,3,7.4,8.6,12,16.2,17.37,18,25.90,25.99,26,26.01,26.10,27,35,70]){
  const a=Math.PI*2*(k+.37)/24;ray.ray.origin.set(Math.sin(a)*r,3,Math.cos(a)*r);
  const hits=ray.intersectObjects(floorMeshes,false);assert(hits.length,'floor hole at '+[k,r]);
  const y=hits[0].point.y;
  if(r<=18){playSamples++;minFloor=Math.min(minFloor,y);maxFloor=Math.max(maxFloor,y);assert(y>=-.025&&y<=.025,'floor not flush');}
  if(r>25.8&&r<26.11){seamSamples++;assert(y<.010&&y>-.06,'floor discontinuity');if(r<25.99)assert(hits.length>=2,'missing horizon underlap');}
 }
 // Actual ray triangles, with same camera-space clipping as the production ISO
 // shader. Bbox broad phase used solely to avoid needless triangle traversal.
 const direction=new T.Vector3,origin=new T.Vector3,rayOpt=new T.Raycaster(),aim=new T.Vector3;
 let tested=0,occluded=0,examples=[],wideGateSeen=0,wideGateTotal=0;
 const hitEnvironment=(start,dir,far,cutFrame,cutDepth,shadowOnly=false)=>{
  rayOpt.set(start,dir);rayOpt.near=.002;rayOpt.far=far;let nearest=null;
  for(const e of source){
   if(shadowOnly&&!e.o.castShadow)continue;
   if(!rayOpt.ray.intersectsBox(e.b))continue;
   for(const h of rayOpt.intersectObject(e.mesh,false)){
    if(cutFrame&&e.o.isInstancedMesh&&h.point.y>.23&&isoScreen(cutFrame,h.point).depth<cutDepth)continue;
    if(h.distance<far&&(!nearest||h.distance<nearest.h.distance))nearest={e,h};
   }
  }
  return nearest;
 };
 const cases=[];
 for(const aspect of [390/844,844/390])for(const zoom of [80,100,145])for(const elevation of [29,60].map(x=>x*Math.PI/180).concat(ISO_ELEVATION)){
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4;
   cases.push({x:Math.sin(a)*17.37,z:Math.cos(a)*17.37,aspect,zoom,elevation,yaw:a+Math.PI*.75});
   cases.push({x:0,z:-7,aspect,zoom,elevation,yaw:a});
   if(zoom===80&&elevation===ISO_ELEVATION){
    const x=Math.sin(a)*12,z=Math.cos(a)*12,target={x:x-10*Math.sin(a),z:z-10*Math.cos(a)};
    cases.push({x,z,aspect,zoom,elevation,yaw:a+Math.PI*.75,target});
   }
  }
 }
 const gate=new T.Vector3(Math.sin(Math.PI/5)*22.27,4.68,Math.cos(Math.PI/5)*22.27);
 for(const c of cases){
  const f=isoFrame(c),cut=Math.max(ISO_NEAR,Math.min(isoScreen(f,{x:c.x,y:1.4,z:c.z}).depth,c.target?isoScreen(f,{...c.target,y:1.4}).depth:Infinity)-1.5);
  // Orthographic rays are parallel forward vectors. Ray begins at actual
  // sample's own screen pixel at camera near distance; ray travels towards it.
  direction.set(...f.aim).sub(new T.Vector3(...f.camera)).normalize();
  for(const subject of [c,...(c.target?[c.target]:[])])for(const y of [.06,.65,1.25,1.8]){
   aim.set(subject.x,y,subject.z);const d=isoScreen(f,aim).depth;origin.copy(aim).addScaledVector(direction,-d+ISO_NEAR);
   const hit=hitEnvironment(origin,direction,d-ISO_NEAR-.003,f,cut);
   tested++;if(hit){occluded++;if(examples.length<10)examples.push({c,y,mesh:hit.e.o.name,pos:hit.h.point.toArray()});}
  }
  if(c.zoom===80){wideGateTotal++;const p=isoScreen(f,gate);if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.depth>ISO_NEAR&&p.depth<f.far)wideGateSeen++;}
 }
 // Verify direct shadow availability at the actual spawn and center and
 // quantify perimeter shadowing; don't require a shadowless arena.
 const shadow={};
 for(const p of SKY_PRESETS){
  direction.set(...p.sun).normalize();let shaded=0,spawn=false,center=false;
  const locations=[new T.Vector3(0,1.25,-7),new T.Vector3(0,1.25,0)];
  for(let i=0;i<16;i++){const a=i*Math.PI/8;locations.push(new T.Vector3(Math.sin(a)*17.37,1.25,Math.cos(a)*17.37));}
  for(let i=0;i<locations.length;i++){const hit=hitEnvironment(locations[i],direction,65,null,0,true);if(hit){shaded++;if(i===0)spawn=true;if(i===1)center=true;}}
  shadow[p.id]={shaded,total:locations.length,spawn,center};
 }
 console.log(JSON.stringify({draws,instances,triangles,shadowTriangles,texturePairs,lampLinks,minRaised,maxY,minFloor,maxFloor,playSamples,seamSamples,actorRays:{tested,occluded,examples},wideGateSeen,wideGateTotal,shadow},null,2));
 assert.equal(occluded,0,'isometric cutaway leaves an actual actor sample obscured');
}finally{globalThis.document=previous;}
