// Exact static visual mesh queries. Local, opt-in; does not alter renderer,
// geometry index/position buffers, gameplay collision/targeting, or Three raycast.
import {MeshBVH,ObjectBVH,SAH,REVISION} from './vendor/three-mesh-bvh-0.10.1.module.js';
const MAX_STATIC_TRIANGLES=900000,MAX_INSTANCES=15000;
const finite3=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
const materialVisible=m=>!!m&&m.visible!==false&&!m.transparent&&!m.alphaTest&&!m.displacementMap;
const materialList=m=>Array.isArray(m)?m:[m];
function visibleInTree(o){for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;}
function meshStatic(T,o){
 const g=o.geometry;
 return o.isMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&g?.isBufferGeometry&&g.attributes.position?.itemSize===3
   &&g.attributes.position.usage!==T.DynamicDrawUsage&&!g.morphAttributes.position?.length
   &&!o.morphTargetInfluences?.length&&visibleInTree(o)&&materialList(o.material).every(materialVisible)
   &&!/(\bflame\b|\bsmoke\b|\bember\b)/i.test(o.name);
}
function triangles(g){const count=g.index?.count??g.attributes.position.count;
 return Math.max(0,Math.floor(Math.min(g.drawRange.count,count-g.drawRange.start)/3));}
const treeBytes=t=>{
 const buffers=new Set([...t._roots??[],t._indirectBuffer?.buffer,t.primitiveBuffer?.buffer].filter(Boolean));
 return [...buffers].reduce((s,b)=>s+b.byteLength,0);
};
export function staticArenaMeshes(T,root,exclude=[]){
 if(!root?.isObject3D)throw Error('Static arena root missing');
 const excluded=new Set(exclude.filter(Boolean)),meshes=[];
 function visit(o){if(excluded.has(o)||!o.visible)return;if(meshStatic(T,o))meshes.push(o);for(const c of o.children)visit(c);}
 root.updateWorldMatrix(true,true);visit(root);return meshes;
}
export function makeStaticArenaBVH(T,root,{exclude=[]}={}){
 if(T.REVISION!=='180'||REVISION!=='0.10.1')throw Error('Toolkit BVH renderer version mismatch');
 const meshes=staticArenaMeshes(T,root,exclude),trees=new Map();let instanceCount=0,triCount=0,uniqueTriangles=0;
 if(!meshes.length)throw Error('No static visual triangle meshes');
 for(const m of meshes){
  const n=m.isInstancedMesh?m.count:1,count=triangles(m.geometry);
  if(!Number.isSafeInteger(n)||n<1||!count)throw Error('Invalid static mesh geometry');
  instanceCount+=n;triCount+=n*count;
 }
 if(instanceCount>MAX_INSTANCES||triCount>MAX_STATIC_TRIANGLES)throw Error('Static diagnostic memory budget exceeded');
 const start=performance.now();
 for(const m of meshes){const g=m.geometry;if(trees.has(g))continue;
  // Indirect mode preserves original indexed AND non-indexed geometry byte-for-byte.
  trees.set(g,new MeshBVH(g,{strategy:SAH,indirect:true,targetLeafSize:8,setBoundingBox:false}));uniqueTriangles+=triangles(g);
 }
 let hierarchy=new ObjectBVH(meshes,{includeInstances:true,precise:false,strategy:SAH,targetLeafSize:4});
 const buildMs=performance.now()-start,bytes=treeBytes(hierarchy)+[...trees.values()].reduce((s,b)=>s+treeBytes(b),0);
 const summary=Object.freeze({version:REVISION,three:T.REVISION,meshes:meshes.length,instances:instanceCount,triangles:triCount,uniqueGeometries:trees.size,uniqueTriangles,bytes,buildMs});
 const worldMatrix=new T.Matrix4(),instanceMatrix=new T.Matrix4(),inverse=new T.Matrix4(),localRay=new T.Ray(),localDirection=new T.Vector3(),probe=new T.Vector3(),linear=new T.Matrix3();
 const worldRay=new T.Ray(),raycaster=new T.Raycaster();
 let closed=false;
 function assertRay(ray,near,far){
  if(closed)throw Error('Static diagnostic released');
  if(!finite3(ray?.origin)||!finite3(ray?.direction)||Math.abs(ray.direction.lengthSq()-1)>1e-5||!Number.isFinite(near)||near<0||!(far>near)||Number.isNaN(far))throw Error('Invalid normalized static ray');
 }
 function result(obj,instanceId,faceIndex,point,distance,candidates){
  return {object:obj.name||obj.geometry.name||obj.geometry.type,objectId:obj.id,instanceId:obj.isInstancedMesh?instanceId:null,
    faceIndex,point:point.toArray(),distance,candidates,kind:obj.geometry.userData.arenaSurface==='floor'?'rendered floor':'rendered static fixture',material:materialList(obj.material).map(m=>m.name||m.type).join(', ')};
 }
 function raycast(ray,{near=0,far=Infinity}={}){
  assertRay(ray,near,far);worldRay.copy(ray);let nearest=far,best=null,candidates=0;
  hierarchy.shapecast({
   boundsTraverseOrder:box=>box.distanceToPoint(worldRay.origin),
   intersectsBounds:box=>{
    if(box.containsPoint(worldRay.origin))return true;
    return !!worldRay.intersectBox(box,probe)&&probe.distanceToSquared(worldRay.origin)<=nearest*nearest+1e-8;
   },
   intersectsObject:(obj,instanceId)=>{
    if(!visibleInTree(obj)||!trees.has(obj.geometry))return false;
    candidates++;worldMatrix.copy(obj.matrixWorld);
    if(obj.isInstancedMesh){obj.getMatrixAt(instanceId,instanceMatrix);worldMatrix.multiply(instanceMatrix);}
    if(Math.abs(worldMatrix.determinant())<1e-14)return false;
    inverse.copy(worldMatrix).invert();localRay.origin.copy(worldRay.origin).applyMatrix4(inverse);
    // Distances must be transformed with the inverse linear scale. Merely
    // transforming a normalized ray would break nonuniformly-scaled instances.
    localDirection.copy(worldRay.direction).applyMatrix3(linear.setFromMatrix4(inverse));
    const length=localDirection.length();if(!(length>0))return false;
    localRay.direction.copy(localDirection).divideScalar(length);
    const hit=trees.get(obj.geometry).raycastFirst(localRay,obj.material,near*length,nearest*length);
    if(!hit)return false;
    const point=hit.point.applyMatrix4(worldMatrix),distance=point.distanceTo(worldRay.origin);
    if(distance<near-1e-7||distance>nearest+1e-7)return false;
    if(!best||distance<nearest){nearest=distance;best=result(obj,instanceId,hit.faceIndex,point,distance,candidates);}
    return false;
   }
  });
  if(best)best.candidates=candidates;
  return best;
 }
 function bruteRaycast(ray,{near=0,far=Infinity}={}){
  assertRay(ray,near,far);raycaster.ray.copy(ray);raycaster.near=near;raycaster.far=far;
  const hit=raycaster.intersectObjects(meshes.filter(visibleInTree),false)[0];
  return hit?result(hit.object,hit.instanceId,hit.faceIndex,hit.point,hit.distance,null):null;
 }
 function dispose(){if(closed)return;closed=true;trees.clear();meshes.length=0;hierarchy=null;}
 return {summary,raycast,bruteRaycast,dispose};
}
export function deterministicArenaRays(T,{count=32,radius=18,includeExterior=true}={}){
 const rays=[];const add=(name,origin,direction)=>rays.push({name,ray:new T.Ray(new T.Vector3(...origin),new T.Vector3(...direction).normalize())});
 add('Center floor',[0,8,0],[0,-1,0]);
 add('Inside movement rim',[radius-.63,7,0],[0,-1,0]);
 add('Gate sight line',[0,2,0],[0,0,1]);
 add('Opposite wall',[0,2,0],[0,0,-1]);
 add('Overhead miss',[0,50,0],[0,1,0]);
 add('Parallel miss',[0,35,0],[1,0,0]);
 if(includeExterior){add('Outer landscape',[70,18,-4],[0,-1,0]);add('Distant backdrop',[-90,20,130],[0,-1,0]);}
 // Radial floor probes and horizontal architecture rays, offset from coplanar seams.
 for(let i=0;rays.length<count;i++){
  const a=(i*.618033988749895%1)*Math.PI*2+.021,r= i%2?radius+.7+(i%7)*.56:radius*.85*(.18+((i*.731)%1)*.78);
  if(i%3===0)add('Wall '+(i+1),[Math.sin(a)*.31,1.37+(i%5)*.74,Math.cos(a)*.31],[Math.sin(a),.008*(i%2),Math.cos(a)]);
  else add('Floor '+(i+1),[Math.sin(a)*r,12.4,Math.cos(a)*r],[.002,-1,-.003]);
 }
 return rays;
}
export function benchmarkStaticBVH(inspector,probes,{near=.001,far=1200,repeats=1,tolerance=1e-5}={}){
 if(!Array.isArray(probes)||!probes.length||!Number.isInteger(repeats)||repeats<1||repeats>5)throw Error('Invalid benchmark probes');
 // Both queries use exactly the same visible mesh set. Warm one of each, then
 // separate timed passes (performance figures are diagnostic, never proof of FPS).
 inspector.raycast(probes[0].ray,{near,far});inspector.bruteRaycast(probes[0].ray,{near,far});
 const a=[],b=[],t0=performance.now();
 for(let n=0;n<repeats;n++)for(const p of probes)a.push(inspector.raycast(p.ray,{near,far}));
 const bvhMs=performance.now()-t0,t1=performance.now();
 for(let n=0;n<repeats;n++)for(const p of probes)b.push(inspector.bruteRaycast(p.ray,{near,far}));
 const bruteMs=performance.now()-t1;let mismatch=0,hitCount=0,maxDistanceError=0,maxPointError=0;
 const comparisons=a.map((hit,i)=>{
  const brute=b[i];let distanceError=null,pointError=null,pass=!!hit===!!brute;
  if(hit&&brute){hitCount++;distanceError=Math.abs(hit.distance-brute.distance);
    pointError=Math.hypot(...hit.point.map((v,k)=>v-brute.point[k]));maxDistanceError=Math.max(maxDistanceError,distanceError);maxPointError=Math.max(maxPointError,pointError);
    pass=distanceError<=tolerance&&pointError<=tolerance;
  }
  if(!pass)mismatch++;
  return {name:probes[i%probes.length].name,pass,distanceError,pointError,bvh:hit,brute};
 });
 return {queries:a.length,hitCount,missCount:a.length-hitCount,mismatch,maxDistanceError,maxPointError,bvhMs,bruteMs,speedup:bvhMs>0?bruteMs/bvhMs:null,comparisons};
}
