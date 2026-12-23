// Eclipse skyline gate: actual vertex bounds, material/mesh contracts, and
// deterministic rendering. Existing audit-arena-horizon.mjs separately proves
// the original support seats, continuous surface and camera edge math.
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeArenaHorizon,horizonHeight} from './dist/arena-horizon.js';
import {isoFrame,isoScreen} from './dist/isometric.js';
const parent=new T.Group(),scene=new T.Scene();scene.add(parent);
const {group,audit}=makeArenaHorizon(T,parent);
const again=makeArenaHorizon(T,new T.Group());
assert.deepEqual(audit,again.audit);
assert.equal(audit.batches,5);assert(audit.instances<450&&audit.triangles<10500);
assert.equal(audit.collisions,0);assert.equal(audit.shadows,0);assert.equal(audit.runtimeUpdates,0);
const attrs=group.children.filter(o=>o.isInstancedMesh);
for(const [i,m] of attrs.entries()) {
 const other=again.group.children.filter(o=>o.isInstancedMesh)[i];
 assert.deepEqual(m.instanceMatrix.array,other.instanceMatrix.array);
 assert.deepEqual(m.instanceColor.array,other.instanceColor.array);
}
const glow=attrs.find(m=>m.name.endsWith('aperture batch'));
assert(glow&&glow.count===audit.furnaceWindows&&glow.count>=40&&glow.count<90);
assert(glow.material.emissiveIntensity>0&&glow.material.fog!==false&&!glow.material.transparent);
assert(!group.children.some(o=>o.isLight||o.castShadow||o.receiveShadow));
const matrix=new T.Matrix4(),point=new T.Vector3(),pos=new T.Vector3(),angle=new T.Quaternion(),scale=new T.Vector3();
const boxes=[],towerWindows=[];
for(const mesh of attrs) {
 const g=mesh.geometry,a=g.getAttribute('position');
 for(let i=0;i<mesh.count;i++) {
  mesh.getMatrixAt(i,matrix); matrix.decompose(pos,angle,scale);
  let lo=Infinity,hi=-Infinity,nearest=Infinity;
  for(let j=0;j<a.count;j++){
   point.fromBufferAttribute(a,j).applyMatrix4(matrix);
   lo=Math.min(lo,point.y); hi=Math.max(hi,point.y);
   nearest=Math.min(nearest,Math.hypot(point.x,point.z));
  }
  assert(nearest>24,'Exterior prop encroaches on arena');
  const entry={pos:pos.clone(),q:angle.clone(),s:scale.clone(),lo,hi};
  if(mesh===glow){assert(nearest>=32);towerWindows.push(entry);}
  else if(mesh.name.endsWith('box batch'))boxes.push(entry);
 }
}
// Window prism should intersect a large facade box. Check overlap using its
// real world transform and inverse local frame, not expected generator values.
const p=new T.Vector3(),inv=new T.Matrix4(),bmat=new T.Matrix4(),wm=new T.Matrix4();
let maxTower=0,windowsSeated=0,foundations=0;
for(const b of boxes){
 if(b.s.y>5.75&&b.s.x>3.5&&b.s.z>3.5){
  maxTower=Math.max(maxTower,b.hi);
  if(b.lo<horizonHeight(b.pos.x,b.pos.z)+.2)foundations++;
 }
}
assert(maxTower>12);assert(foundations>=19);
for(const w of towerWindows) {
 wm.compose(w.pos,w.q,w.s);
 let seat=false;
 for(const b of boxes){
  if(b.s.y<4||b.s.x<3.0||b.s.z<3.0||b.pos.distanceTo(w.pos)>15)continue;
  bmat.compose(b.pos,b.q,b.s);inv.copy(bmat).invert();
  for(const a of [-.48,.48])for(const c of [-.48,.48]){
   for(const d of [-.48,.48]){
    p.set(a,c,d).applyMatrix4(wm).applyMatrix4(inv);
    if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<.501)seat=true;
   }
  }
  if(seat)break;
 }
 assert(seat,'window is not attached to a tower facade');windowsSeated++;
}
// Warm distant glazing is outside active target envelope; preserve actual
// default/maximum zoom and perspective-independent camera corner behavior.
let visible=0;
for(let k=0;k<8;k++){
 const a=k*Math.PI/4,hero={x:17*Math.sin(a),z:17*Math.cos(a)};
 const view=isoFrame({...hero,aspect:844/390,yaw:a,zoom:80});
 for(const b of boxes) {
  const p=isoScreen(view,{x:b.pos.x,y:b.hi,z:b.pos.z});
  if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.depth>4&&p.depth<view.far)visible++;
 }
}
assert(visible>0,'tower silhouette is never in camera');
console.log(JSON.stringify({batches:audit.batches,triangles:audit.triangles,instances:audit.instances,windowsSeated,foundations,maxTower,visibleTowerSamples:visible}));
