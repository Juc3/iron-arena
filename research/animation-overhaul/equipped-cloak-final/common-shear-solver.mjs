import {MeshBVH} from '../combined-animation-analog-local/vendor/three-mesh-bvh-0.10.1.module.js';
/**
 * Diagnostic: coherent cape panel drape target. The exact source obstacle
 * projected envelope specifies rear excursion, and the authored collar
 * row and lower train remain pinned. No per-vertex target discontinuity.
 * This is not a production cloth solver, and must pass independent geometry
 * and same-frame strain before any candidate use.
 */
const panelNames=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'],width=[41,67,67];
function verts(T,m,M){const v=new Float64Array(m.geometry.attributes.position.count*3),p=new T.Vector3();for(let i=0;i<v.length/3;i++){m.getVertexPosition(i,p);p.applyMatrix4(m.matrixWorld).applyMatrix4(M);v.set(p.toArray(),i*3);}return v;}
function s(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function box(T,v){const b=new T.Box3(),p=new T.Vector3();for(let i=0;i<v.length;i+=3)b.expandByPoint(p.fromArray(v,i));return b;}
function geoBVH(T,v,ix){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(v),3));g.setIndex(new T.BufferAttribute(Uint32Array.from(ix),1));return {g,ix,b:new MeshBVH(g,{indirect:true}),bb:box(T,v)};}
function sourceData(T,a,b,c,inv,w){const A=verts(T,a,inv),B=verts(T,b,inv),C=verts(T,c,inv),N=A.length/3,mid=new Float64Array(A.length),rest=new Float64Array(A.length);
 const p=a.geometry.attributes.position,q=b.geometry.attributes.position,h=c.geometry.attributes.position,mp=new Map(),key=(g,i)=>[g.getX(i),g.getY(i),g.getZ(i)].join(':');for(let i=0;i<N;i++){for(let k=0;k<3;k++)mid[i*3+k]=(A[i*3+k]+B[i*3+k])/2;rest.set([(p.getX(i)+q.getX(i))/2,(p.getY(i)+q.getY(i))/2,(p.getZ(i)+q.getZ(i))/2],i*3);mp.set(key(p,i),i);mp.set(key(q,i),N+i);}
 const map=Array.from({length:h.count},(_,i)=>mp.get(key(h,i)));if(map.some(i=>i===undefined))throw Error('Hem map invalid');return{A,B,C,mid,rest,map,N,w,H:N/w,meshes:[a,b,c]};}
export function solveCommonShear(T,nativeRoot,props,{margin=.006,spread=.008,lowerTransitionRows=25,amplifier=1,relax=0,profile=null,amplitude=null,collarRestY=1.47}={}){
 nativeRoot.updateMatrixWorld(true);const M=nativeRoot.matrixWorld.clone(),inv=M.clone().invert(),P=props.map(p=>{const v=Float64Array.from(p.v),q=new T.Vector3();for(let k=0;k<v.length;k+=3){q.fromArray(v,k).applyMatrix4(inv);v.set(q.toArray(),k);}return geoBVH(T,v,p.ix);});
 const panels=panelNames.map((name,i)=>sourceData(T,nativeRoot.getObjectByName(name),nativeRoot.getObjectByName(name+'_1'),nativeRoot.getObjectByName(name+'_2'),inv,width[i]));
 let minV=1,maxV=0,required=0,demands=0,minY=Infinity,maxY=-Infinity,pinY=Infinity;const active=[];for(const p of panels)for(let k=0;k<p.N;k++)if(p.rest[3*k+1]>=collarRestY||k<p.w)pinY=Math.min(pinY,p.A[3*k+1],p.B[3*k+1]);
 for(const p of panels){const demand=new Float64Array(p.N);
  const parts=[[p.A,p.meshes[0],k=>k],[p.B,p.meshes[1],k=>k],[p.C,p.meshes[2],k=>p.map[k]%p.N]];
  for(const [v,m,map] of parts){const cloth=geoBVH(T,v,m.geometry.index.array);
  for(const prop of P){if(!cloth.bb.intersectsBox(prop.bb))continue;
   cloth.b.bvhcast(prop.b,new T.Matrix4(),{intersectsTriangles:(a,b,i,j)=>{if(!a.intersectsTriangle(b))return false;
   for(const k of cloth.ix.slice(i*3,i*3+3)){const u=map(k),row=Math.floor(u/p.w)/(p.H-1);
   const x=p.mid[3*u],y=p.mid[3*u+1],r=new T.Ray(new T.Vector3(x,y,prop.bb.max.z+.1),new T.Vector3(0,0,-1));
   const hit=prop.b.raycastFirst(r,T.DoubleSide);
   const z=(hit?Math.max(hit.point.z,b.a.z,b.b.z,b.c.z):Math.max(b.a.z,b.b.z,b.c.z))+margin;
   const d=z-p.mid[u*3+2];if(d>0){demand[u]=Math.max(demand[u],d);minV=Math.min(minV,row);maxV=Math.max(maxV,row);required=Math.max(required,d);minY=Math.min(minY,p.mid[u*3+1]);maxY=Math.max(maxY,p.mid[u*3+1]);demands++;}}
   return false;}});
  }cloth.g.dispose();
  }active.push(demand);}
 for(const p of P)p.g.dispose();
 const localProfile=profile??{pinY:pinY-.001,topPlateau:Math.min(pinY-.015,maxY+.007),bottomPlateau:minY-.015,bottomEnd:minY-.32};
 const {pinY:fixedPinY,topPlateau,bottomPlateau,bottomEnd}=localProfile;
 const W=y=>Number.isFinite(topPlateau)&&fixedPinY>topPlateau&&bottomPlateau>bottomEnd?s((fixedPinY-y)/(fixedPinY-topPlateau))*s((y-bottomEnd)/(bottomPlateau-bottomEnd)):0;
 let amp=0,pinnedDemands=0;
 for(let j=0;j<panels.length;j++){const p=panels[j];for(let k=0;k<p.N;k++){const d=active[j][k];if(d<=0)continue;const w=Math.min(W(p.A[k*3+1]),W(p.B[k*3+1]));if(w<=1e-7)pinnedDemands++;else amp=Math.max(amp,d/w);}}
 const fitAmplitude=amp*amplifier;amp=amplitude??fitAmplitude;
 const positions=new Map(),baselinePositions=new Map(),metrics={minV,maxV,minY,maxY,pinY,profile:localProfile,amp,fitAmplitude,required,demands,pinnedDemands,totalContacts:demands,panels:[],maxChange:0},q=new T.Vector3();
 const edgeLen=(v,a,b)=>Math.hypot(v[a*3]-v[b*3],v[a*3+1]-v[b*3+1],v[a*3+2]-v[b*3+2]);
 const toWorld=(src)=>{const dst=new Float32Array(src.length);for(let i=0;i<src.length;i+=3){q.fromArray(src,i).applyMatrix4(M);dst.set(q.toArray(),i);}return dst;};
 for(const p of panels){const out=p.mid.slice(),minY=Infinity;
  for(let k=0;k<p.N;k++){out[k*3+2]+=amp*W(p.mid[k*3+1]);}
  // Optional arclength relaxation: compensate dorsal bend using source
  // y/x tangents down each column. This preserves vertical segment length
  // where possible and is not an arbitrary compression of the textile.
  if(relax>0){for(let col=0;col<p.w;col++){for(let row=1;row<p.H;row++){const i=(row*p.w+col)*3,j=i-p.w*3;const dx=p.mid[i]-p.mid[j],dy=p.mid[i+1]-p.mid[j+1],dz=out[i+2]-out[j+2],L=Math.hypot(dx,dy,p.mid[i+2]-p.mid[j+2]),l=Math.hypot(dx,dy),avail=Math.sqrt(Math.max(0,L*L-dz*dz));if(l>1e-8){const scale=avail/l;out[i]=out[j]+dx*(1+relax*(scale-1));out[i+1]=out[j+1]+dy*(1+relax*(scale-1));}}}}
  let minRatio=Infinity,maxRatio=0,minRest=Infinity,maxRest=0,maxChange=0,pinDrift=0,flips=0;const set=new Set(),I=p.meshes[0].geometry.index.array;
  const A=p.A.slice(),B=p.B.slice(),C=p.C.slice();
  for(let k=0;k<p.N;k++){const i=k*3,delta=[out[i]-p.mid[i],out[i+1]-p.mid[i+1],out[i+2]-p.mid[i+2]],l=Math.hypot(...delta);maxChange=Math.max(maxChange,l);if(k<p.w)pinDrift=Math.max(pinDrift,l);A[i+2]+=amp*W(p.A[i+1]);B[i+2]+=amp*W(p.B[i+1]);}
  for(let k=0;k<p.map.length;k++)C[3*k+2]+=amp*W(p.C[3*k+1]);
  for(let i=0;i<I.length;i+=3){let tri=[I[i],I[i+1],I[i+2]];for(let j=0;j<3;j++){const a=Math.min(tri[j],tri[(j+1)%3]),b=Math.max(tri[j],tri[(j+1)%3]),h=a+p.N*b;if(set.has(h))continue;set.add(h);const l=edgeLen(out,a,b),src=edgeLen(p.mid,a,b),r=edgeLen(p.rest,a,b);if(src>1e-7){minRatio=Math.min(minRatio,l/src);maxRatio=Math.max(maxRatio,l/src);}if(r>1e-7){minRest=Math.min(minRest,l/r);maxRest=Math.max(maxRest,l/r);}}}
  for(const [m,base,dst] of [[p.meshes[0],p.A,A],[p.meshes[1],p.B,B],[p.meshes[2],p.C,C]]){positions.set(m.name,toWorld(dst));baselinePositions.set(m.name,toWorld(base));}
  metrics.maxChange=Math.max(metrics.maxChange,maxChange);metrics.panels.push({name:p.meshes[0].name,minRatio,maxRatio,minRest,maxRest,maxChange,pinDrift});
 }return{positions,baselinePositions,metrics};
}
