/* Independent actual-world-coordinate verifier. Candidate is only allowed to differ on the nine cloth primitives. */
import assert from 'node:assert/strict';
const panels=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'];
const topN=[41,67,67];
function dist(a,i,b,j){const x=3*i,y=3*j;return Math.hypot(a[x]-b[y],a[x+1]-b[y+1],a[x+2]-b[y+2]);}
function area(a,i,j,k){const p=3*i,q=3*j,r=3*k,ux=a[q]-a[p],uy=a[q+1]-a[p+1],uz=a[q+2]-a[p+2],vx=a[r]-a[p],vy=a[r+1]-a[p+1],vz=a[r+2]-a[p+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;}
function stat(a){if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),q=p=>b[Math.min(b.length-1,Math.floor(p*(b.length-1)))];return {n:b.length,min:b[0],p01:q(.01),p05:q(.05),p50:q(.50),p95:q(.95),p99:q(.99),max:b.at(-1)};}
function edges(ix){const o=new Map();for(let i=0;i<ix.length;i+=3){for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){const low=Math.min(a,b),high=Math.max(a,b);o.set(low+':'+high,[low,high]);}}return [...o.values()];}
function key(a,i){return a[i*3]+','+a[i*3+1]+','+a[i*3+2];}
function posArray(m){const p=m.geometry.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)a.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);return a;}
function exactIndex(m){return Uint32Array.from(m.geometry.index.array);}
function isCloth(n){return panels.some(p=>n===p||n===p+'_1'||n===p+'_2');}
export function makeIndependentClothAudit(T,MeshBVH,native){
 const rest=new Map();native.traverse(m=>{if(m.isMesh&&isCloth(m.name)){const v=posArray(m),ix=exactIndex(m),keys=Array.from({length:v.length/3},(_,i)=>key(v,i));rest.set(m.name,{name:m.name,v,ix,keys,edges:edges(ix),mesh:m});}});assert.equal(rest.size,9);
 const defs=panels.map((n,k)=>{const o=rest.get(n),l=rest.get(n+'_1'),h=rest.get(n+'_2'),oa=new Map(o.keys.map((s,i)=>[s,i])),la=new Map(l.keys.map((s,i)=>[s,i]));const hem=h.keys.map(s=>oa.has(s)?{n:o.name,i:oa.get(s)}:la.has(s)?{n:l.name,i:la.get(s)}:null);assert(hem.every(Boolean),'actual authored hem map');assert.equal(hem.length,new Set(hem.map(x=>x.n+':'+x.i)).size);assert.equal(o.v.length,l.v.length);return{n,o,l,h,hem,top:topN[k]};});
 function metric(base,candidate){
  const b=new Map(base.map(g=>[g.name,g])),c=new Map(candidate.map(g=>[g.name,g]));assert.equal(b.size,9);assert.equal(c.size,9);
  let overallAnchor=0,overallSeamError=0,overallFloor=Infinity;
  const report=[],nativeWorldScale=native.getWorldScale(new T.Vector3()).toArray();
  for(const d of defs){
   const B=b.get(d.n),C=c.get(d.n),BL=b.get(d.l.name),CL=c.get(d.l.name),BH=b.get(d.h.name),CH=c.get(d.h.name);
   let anchor=0,seam=0,floor=Infinity,deltaMax=0;
   const m=d.o.mesh.matrixWorld,restWorld=new Float64Array(d.o.v.length),q=new T.Vector3(),e=m.elements; const localWorldScale=d.o.mesh.getWorldScale(new T.Vector3()).toArray();
   for(let z=0;z<d.o.v.length;z+=3){const x=d.o.v[z],y=d.o.v[z+1],w=d.o.v[z+2];restWorld.set([e[0]*x+e[4]*y+e[8]*w,e[1]*x+e[5]*y+e[9]*w,e[2]*x+e[6]*y+e[10]*w],z);}
   for(const [x,y] of [[B,C],[BL,CL]]){assert.equal(x.v.length,y.v.length);for(let i=0;i<d.top;i++)anchor=Math.max(anchor,dist(x.v,i,y.v,i));for(let i=0;i<y.v.length/3;i++){floor=Math.min(floor,y.v[3*i+1]);deltaMax=Math.max(deltaMax,dist(x.v,i,y.v,i));}}
   for(let j=0;j<CH.v.length/3;j++){const s=d.hem[j],g=c.get(s.n);floor=Math.min(floor,CH.v[3*j+1]);seam=Math.max(seam,dist(CH.v,j,g.v,s.i));}
   const thickness=[],baseThickness=[],thicknessRatio=[],stretch=[],baseStretch=[],deltaStretch=[],areaRatio=[],baseAreaRatio=[],deltaArea=[],upperStretch=[],upperBaseStretch=[],upperDeltaStretch=[];
   for(let i=0;i<C.v.length/3;i++){const a=dist(C.v,i,CL.v,i),b=dist(B.v,i,BL.v,i);thickness.push(a);baseThickness.push(b);thicknessRatio.push(a/Math.max(b,1e-10));}
   for(const [i,j] of d.o.edges){const a=dist(C.v,i,C.v,j),b=dist(B.v,i,B.v,j),r=dist(restWorld,i,restWorld,j);stretch.push(a/Math.max(r,1e-10));baseStretch.push(b/Math.max(r,1e-10));deltaStretch.push(a/Math.max(b,1e-10));if(Math.min(d.o.v[3*i+1],d.o.v[3*j+1])>=1.12){upperStretch.push(a/Math.max(r,1e-10));upperBaseStretch.push(b/Math.max(r,1e-10));upperDeltaStretch.push(a/Math.max(b,1e-10));}}
   for(let q=0;q<d.o.ix.length;q+=3){const i=d.o.ix[q],j=d.o.ix[q+1],k=d.o.ix[q+2],a=area(C.v,i,j,k),b=area(B.v,i,j,k),r=area(restWorld,i,j,k);areaRatio.push(a/Math.max(r,1e-12));baseAreaRatio.push(b/Math.max(r,1e-12));deltaArea.push(a/Math.max(b,1e-12));}
   overallAnchor=Math.max(overallAnchor,anchor);overallSeamError=Math.max(overallSeamError,seam);overallFloor=Math.min(overallFloor,floor);
   report.push({name:d.n,localWorldScale,anchor,hemSeam:seam,floor,deltaMax,thickness:stat(thickness),baseThickness:stat(baseThickness),thicknessVsBase:stat(thicknessRatio),edgeStretchRest:stat(stretch),baseEdgeStretchRest:stat(baseStretch),edgeStretchVsBase:stat(deltaStretch),upperEdgeStretchRest:stat(upperStretch),upperBaseEdgeStretchRest:stat(upperBaseStretch),upperEdgeStretchVsBase:stat(upperDeltaStretch),areaVsRest:stat(areaRatio),baseAreaVsRest:stat(baseAreaRatio),areaVsBase:stat(deltaArea)});
  }
  return {nativeWorldScale,overallAnchor,overallSeamError,overallFloor,panels:report};
 }
 function build(g){
  const out={...g};out.geometry=new T.BufferGeometry();out.geometry.setAttribute('position',new T.BufferAttribute(g.v,3));out.geometry.setIndex(new T.BufferAttribute(g.ix,1));out.geometry.computeBoundingBox();out.bb=out.geometry.boundingBox;out.bvh=new MeshBVH(out.geometry,{indirect:true});return out;
 }
 function intersections(A,B,{same=false,clothSelf=false,keysA=null,keysB=null}={}){
  if(!A.bb.intersectsBox(B.bb))return {n:0,pairs:[]};let n=0;const pairs=[];
  A.bvh.bvhcast(B.bvh,new T.Matrix4(),{intersectsTriangles:(a,b,i,j)=>{
   if(same&&i>=j)return false;
   if(clothSelf){const ia=A.ix.subarray(3*i,3*i+3),ib=B.ix.subarray(3*j,3*j+3);
    if(same&&ia.some(k=>ib.includes(k)))return false;
    if(!same&&keysA&&keysB&&ia.some(k=>ib.some(h=>keysA[k]===keysB[h])))return false;
   }
   if(!a.intersectsTriangle(b))return false;
   n++;pairs.push(i+':'+j);return false;
  }});return{n,pairs};
 }
 function auditWithBuilt(cloth,S,P){
  const C=cloth.map(build);const out={clothBody:0,clothCollar:0,clothProps:0,clothSelf:0,clothSamePanelSelf:0,clothCrossPanelSelf:0,byPair:{},trianglePairs:{},collarRestY:{}};
  const add=(type,a,b,z)=>{if(z.n){const k=type+'|'+a.name+'|'+b.name;out.byPair[k]=z.n;out.trianglePairs[k]=z.pairs;out[type]+=z.n;
   if(type==='clothSelf')out[a.name.replace(/_\d+$/,'')===b.name.replace(/_\d+$/,'')?'clothSamePanelSelf':'clothCrossPanelSelf']+=z.n;
   if(type==='clothCollar'){const r=rest.get(a.name);let lo=Infinity,hi=-Infinity;for(const p of z.pairs){const i=Number(p.split(':')[0]);for(const v of r.ix.subarray(3*i,3*i+3)){const y=r.v[3*v+1];lo=Math.min(lo,y);hi=Math.max(hi,y);}}out.collarRestY[k]=[lo,hi];}
  }};
  try{
   for(const c of C){
    for(const s of S)add(/^MarshalBatch_(19_19|20_20|21_21)$/.test(s.name)?'clothCollar':'clothBody',c,s,intersections(c,s));
    for(const p of P)add('clothProps',c,p,intersections(c,p));
   }
   for(let i=0;i<C.length;i++)for(let k=i;k<C.length;k++)add('clothSelf',C[i],C[k],intersections(C[i],C[k],{same:i===k,clothSelf:true,keysA:rest.get(C[i].name).keys,keysB:rest.get(C[k].name).keys}));
  }finally{for(const x of C)x.geometry.dispose();}
  return out;
 }
 function auditCollision(cloth,solids,props){const S=solids.map(build),P=props.map(build);try{return auditWithBuilt(cloth,S,P);}finally{for(const x of [...S,...P])x.geometry.dispose();}}
 function compareCollision(base,candidate,solids,props){
  const S=solids.map(build),P=props.map(build);let a,b;try{a=auditWithBuilt(base,S,P);const same=base.every((g,i)=>g.v.length===candidate[i].v.length&&g.v.every((v,j)=>v===candidate[i].v[j]));b=same?structuredClone(a):auditWithBuilt(candidate,S,P);}finally{for(const x of [...S,...P])x.geometry.dispose();}const newPairs={clothBody:0,clothCollar:0,clothProps:0,clothSelf:0},newPairRegions={};
  const region=(n,idx)=>{const r=rest.get(n);if(!r||!idx.size)return null;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const i of idx){for(const v of r.ix.subarray(3*i,3*i+3)){for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],r.v[3*v+k]);hi[k]=Math.max(hi[k],r.v[3*v+k]);}}}return {triangles:idx.size,lo,hi};};
  function tris(z){const x=new Set(),y=new Set();for(const p of z){const [i,j]=p.split(':').map(Number);x.add(i);y.add(j);}return [x,y];}
  for(const [k,pairs] of Object.entries(b.trianglePairs)){
   const raw=a.trianglePairs[k]??[],old=new Set(raw),added=pairs.filter(z=>!old.has(z)),[type,n,m]=k.split('|');newPairs[type]+=added.length;
   if(!added.length)continue;
   const [ax,ay]=tris(raw),[bx,by]=tris(added);
   newPairRegions[k]={added:added.length,old:raw.length,oldRegionA:region(n,ax),oldRegionB:region(m,ay),newRegionA:region(n,bx),newRegionB:region(m,by),newTriangleA:[...bx].filter(x=>!ax.has(x)).length,newTriangleB:[...by].filter(x=>!ay.has(x)).length};
  }
  // Original overlapping train-panel center boundary is not a new hard off-seam
  // self-collision. Derive its exact same-frame rest-x corridor from original
  // triangle crossings; don't invent a broad exclusion. Report raw pairs too.
  const isTrainSeam=k=>k.includes('Character_Cloak_Train_LMesh')&&k.includes('Character_Cloak_Train_RMesh');
  const maxX=r=>r?Math.max(Math.abs(r.lo[0]),Math.abs(r.hi[0])):0;
  let originalCenterSeamMaxAbsX=0;
  for(const [k,pairs] of Object.entries(a.trianglePairs))if(k.startsWith('clothSelf|')&&isTrainSeam(k)){const [,n,m]=k.split('|'),[x,y]=tris(pairs);originalCenterSeamMaxAbsX=Math.max(originalCenterSeamMaxAbsX,maxX(region(n,x)),maxX(region(m,y)));}
  const regionWithin=(x,y)=>x&&y&&[0,1,2].every(i=>x.lo[i]>=y.lo[i]-1e-6&&x.hi[i]<=y.hi[i]+1e-6);
  let newOffSeam=0,newTrainSeamPairIDs=0,newCollarOutOfJoin=0,newCollarJoinPairIDs=0;
  for(const [k,z] of Object.entries(newPairRegions)){
   if(k.startsWith('clothSelf|')){if(isTrainSeam(k)&&z.old>0&&Math.max(maxX(z.newRegionA),maxX(z.newRegionB))<=originalCenterSeamMaxAbsX+1e-6)newTrainSeamPairIDs+=z.added;else newOffSeam+=z.added;}
   if(k.startsWith('clothCollar|')){if(regionWithin(z.newRegionA,z.oldRegionA))newCollarJoinPairIDs+=z.added;else newCollarOutOfJoin+=z.added;}
  }
  const seamClassification={originalCenterSeamMaxAbsX,newOffSeam,newTrainSeamPairIDs,newCollarOutOfJoin,newCollarJoinPairIDs};
  // No triangle-set payload bloat. Return aggregate and every nonzero pair name.
  delete a.trianglePairs;delete b.trianglePairs;
  return {baseline:a,candidate:b,newPairs,newPairRegions,seamClassification};
 }
 return {metric,compareCollision,auditCollision,rest};
}
