/**
 * Offline geometry-constrained common spatial textile shear. Preserves cloth
 * XY, original mount, collar, source mesh indices. Builds actual prop front
 * and non-collar body rear constraints on a shared continuous spatial field.
 * Candidate only; all physical geometry, strain, temporal continuity require
 * independent exact tests. Inspired by XPBD positional constraint projection
 * and cloth collision/contact thickness rather than a full time-step simulator.
 */
import {MeshBVH} from '../combined-animation-analog-local/vendor/three-mesh-bvh-0.10.1.module.js';
const names=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'];
const widths=[41,67,67],vis=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
function s(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function worldVerts(T,m,M,direction=1){const v=new Float32Array(m.geometry.attributes.position.count*3),p=new T.Vector3();for(let k=0;k<v.length;k+=3){m.getVertexPosition(k/3,p);p.applyMatrix4(m.matrixWorld).applyMatrix4(M);p.z*=direction;v.set(p.toArray(),k);}return v;}
function shape(T,v,ix){const g=new T.BufferGeometry(),bb=new T.Box3(),p=new T.Vector3();g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(new T.BufferAttribute(Uint32Array.from(ix),1));for(let k=0;k<v.length;k+=3)bb.expandByPoint(p.fromArray(v,k));return{g,b:null,ix:g.index.array,bb,v};}
function ensure(g){return g.b??(g.b=new MeshBVH(g.g,{indirect:true}));}
export function solveSeededInner(T,nativeRoot,props,{margin=.004,bodyMargin=.004,collarRestY=1.47,grid=.03,iters=80,smoothing=.42,coarseLimit=.13,direction=1,gradientLimit=.58,passes=8,topRamp=.09,planar=null,seedField=null,seedWeight=.08}={}){
 nativeRoot.updateMatrixWorld(true);const M=nativeRoot.matrixWorld.clone(),inv=M.clone().invert(),p3=new T.Vector3();
 let planarBound=null;if(planar){let gx=0,gy=0,vmax=0;const a=planar.values;
 for(let j=0;j<planar.ny;j++)for(let i=0;i<planar.nx;i++){const k=2*(j*planar.nx+i);vmax=Math.max(vmax,Math.hypot(a[k],a[k+1]));if(i+1<planar.nx)gx=Math.max(gx,Math.hypot(a[k+2]-a[k],a[k+3]-a[k+1])/planar.gridX);if(j+1<planar.ny){const n=k+2*planar.nx;gy=Math.max(gy,Math.hypot(a[n]-a[k],a[n+1]-a[k+1])/planar.gridY);}}
 const bound=Math.hypot(gx,gy+vmax*1.5/.09);const scale=Math.min(1,.75/Math.max(bound,1e-8));planar={...planar,values:planar.values.map(v=>v*scale)};planarBound={bound,scale,conservative:bound*scale};}
 function applyPlanar(v){if(!planar)return v;const out=v.slice();for(let k=0;k<v.length;k+=3){const x=v[k],y=v[k+1],X=(x-planar.x0)/planar.gridX,Y=(y-planar.y0)/planar.gridY,i=Math.floor(X),j=Math.floor(Y);if(i<0||j<0||i>=planar.nx-1||j>=planar.ny-1)continue;const f=X-i,g=Y-j,w=s((planar.pinY-y)/.09)*s((y-1)/.12),ids=[j*planar.nx+i,j*planar.nx+i+1,(j+1)*planar.nx+i,(j+1)*planar.nx+i+1],weights=[(1-f)*(1-g),f*(1-g),(1-f)*g,f*g];for(let q=0;q<4;q++){out[k]+=w*weights[q]*planar.values[2*ids[q]];out[k+1]+=w*weights[q]*planar.values[2*ids[q]+1];}}return out;}
 const P=props.map(p=>{const v=Float32Array.from(p.v);for(let k=0;k<v.length;k+=3){p3.fromArray(v,k).applyMatrix4(inv);p3.z*=direction;v.set(p3.toArray(),k);}return shape(T,v,p.ix);}),cloth=[],body=[];let pinY=Infinity;
 for(let j=0;j<names.length;j++)for(const suffix of ['','_1','_2']){const m=nativeRoot.getObjectByName(names[j]+suffix),orig=worldVerts(T,m,inv,direction),v=applyPlanar(orig),g=shape(T,v,m.geometry.index.array),rest=m.geometry.attributes.position;
  cloth.push({m,g,v,orig,rest,demand:new Float32Array(rest.count),vRecords:[]});if(suffix!=='_2')for(let k=0;k<rest.count;k++)if(rest.getY(k)>=collarRestY||k<widths[j])pinY=Math.min(pinY,v[k*3+1]);}
 // Exact original collar join remains untouched. The field is shared
 // across all outer/lining/hem meshes (and is independent of panel UV).
 pinY-=.001;const W=y=>s((pinY-y)/topRamp)*s((y-1.00)/.12);
 const activex=new T.Box3();for(const g of P)activex.union(g.bb);activex.expandByScalar(.17);
 nativeRoot.traverse(m=>{if(!m.isMesh||!vis(m)||!m.geometry?.index?.count||cloth.some(c=>c.m===m)||m.material?.transparent||m.material?.alphaTest||/^MarshalBatch_(19|20|21)_/.test(m.name))return;const v=worldVerts(T,m,inv,direction),g=shape(T,v,m.geometry.index.array);if(g.bb.max.x<activex.min.x||g.bb.min.x>activex.max.x||g.bb.max.y<1||g.bb.min.y>pinY){g.g.dispose();return;}body.push(g);});
 const nx=Math.ceil(1.2/grid)+1,ny=Math.ceil(.72/grid)+1,x0=-.60,y0=.94,n=nx*ny,gridX=1.2/(nx-1),gridY=.72/(ny-1),field=new Float64Array(n),next=new Float64Array(n),metrics={pinY,bodyMeshes:body.length,propConstraints:0,conflicts:0,bodyCaps:0,passes:[],panels:[]},records=[];
 function basis(x,y){const t=(x-x0)/gridX,u=(y-y0)/gridY,i=Math.floor(t),j=Math.floor(u),fx=t-i,fy=u-j;if(i<0||j<0||i>=nx-1||j>=ny-1)return null;const w=W(y);if(w<1e-8)return null;return{ids:[j*nx+i,j*nx+i+1,(j+1)*nx+i,(j+1)*nx+i+1],w:[w*(1-fx)*(1-fy),w*fx*(1-fy),w*(1-fx)*fy,w*fx*fy]};}
 if(seedField){if(seedField.length!==field.length)throw Error('Seed field dimensions mismatch');field.set(seedField);}
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,0,1));
 function frontRear(S,x,y){const b=S.bb;if(x<b.min.x||x>b.max.x||y<b.min.y||y>b.max.y)return null;
  ray.origin.set(x,y,b.max.z+.1);ray.direction.set(0,0,-1);const a=ensure(S).raycastFirst(ray,T.DoubleSide);
  ray.origin.set(x,y,b.min.z-.1);ray.direction.set(0,0,1);const r=ensure(S).raycastFirst(ray,T.DoubleSide);
  return a&&r?[r.point.z,a.point.z]:null;}
 function bodyCap(x,y,z){let cap=coarseLimit;ray.origin.set(x,y,z+.00005);ray.direction.set(0,0,1);for(const b of body){const q=b.bb;if(x<q.min.x||x>q.max.x||y<q.min.y||y>q.max.y||q.max.z<z+.00005||q.min.z>z+coarseLimit+bodyMargin)continue;const hit=ensure(b).raycastFirst(ray,T.DoubleSide,0,cap+bodyMargin+.00005);if(hit)cap=Math.min(cap,Math.max(0,hit.point.z-z-bodyMargin));}const wy=p3.set(x,y,direction*z).applyMatrix4(M).y,dy=M.elements[9]*direction;if(dy<0)cap=Math.min(cap,Math.max(0,(wy-.004)/(-dy)));return cap;}
 // Exact actual triangle collision support. All vertices from each original
 // intersecting triangle constrain the shared field, including hidden lining
 // and hem, as well as the continuous projected prop volume.
 for(const c of cloth)for(let k=0;k<c.v.length;k+=3){const x=c.v[k],y=c.v[k+1],z=c.v[k+2],bs=basis(x,y);if(!bs||c.rest.getY(k/3)>=collarRestY)continue;if(x<activex.min.x||x>activex.max.x||y<activex.min.y||y>activex.max.y)continue;let L=Math.max(0,c.demand[k/3]),U=bodyCap(x,y,z);const intervals=[];
 for(const b of P){const rr=frontRear(b,x,y);if(rr){intervals.push(rr);if(z>=rr[0]-margin&&z<=rr[1]+margin)L=Math.max(L,rr[1]+margin-z);if(c.demand[k/3]>0)L=Math.max(L,rr[1]+margin-z);}}
 if(L>0)metrics.propConstraints++;if(U<coarseLimit)metrics.bodyCaps++;if(L>U+1e-5){metrics.conflicts++;metrics.maxConflict=Math.max(metrics.maxConflict??0,L-U);}
 const rec={...bs,L,U,intervals,z};records.push(rec);c.vRecords[k/3]=rec;}
 let largest=0;
 function value(c){let q=0;for(let i=0;i<c.ids.length;i++)q+=field[c.ids[i]]*c.w[i];return q;}
 function project(c,goal){let q=value(c),d=goal-q,norm=0;for(let i=0;i<c.ids.length;i++)norm+=c.w[i]*c.w[i];if(norm<1e-12)return;for(let i=0;i<c.ids.length;i++){const k=c.ids[i];field[k]=Math.max(0,Math.min(coarseLimit,field[k]+d*c.w[i]/norm));}}
 const faceConstraints=new Map();
 for(let pass=0;pass<passes;pass++){
  for(let it=0;it<iters;it++){
   next.set(field);for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i,avg=(field[k-1]+field[k+1]+field[k-nx]+field[k+nx])*.25;next[k]=(1-smoothing)*field[k]+smoothing*avg;if(seedField)next[k]+=(seedField[k]-next[k])*seedWeight;}field.set(next);
   function gradientRaise(){for(let sweep=0;sweep<2;sweep++){for(let jj=0;jj<ny;jj++)for(let ii=0;ii<nx;ii++){const j=sweep?ny-1-jj:jj,i=sweep?nx-1-ii:ii,k=j*nx+i;for(const [q,h]of [[i+1<nx?k+1:-1,gradientLimit*gridX],[i>0?k-1:-1,gradientLimit*gridX],[j+1<ny?k+nx:-1,gradientLimit*gridY],[j>0?k-nx:-1,gradientLimit*gridY]])if(q>=0){if(field[k]>field[q]+h)field[q]=Math.min(coarseLimit,field[k]-h);else if(field[q]>field[k]+h)field[k]=Math.min(coarseLimit,field[q]-h);}}}}
   // Upper envelope of actual constraints, then keep the actual body
   // back surface hard; unresolved conflicts are reported, never forced.
   for(const c of records)if(c.L>0&&value(c)<c.L)project(c,c.L);
   gradientRaise();
   for(const c of records)if(value(c)>c.U)project(c,c.U);
  }
  let lowerResidual=0,upperResidual=0,newContacts=0,active=0;for(const c of records){const d=value(c);lowerResidual=Math.max(lowerResidual,c.L-d);upperResidual=Math.max(upperResidual,d-c.U);if(d>1e-5)active++;
   for(const [lo,hi] of c.intervals??[]){const z=c.z+d;if(z>=lo-margin&&z<=hi+margin&&hi+margin-c.z>c.L+1e-6){c.L=hi+margin-c.z;newContacts++;}}
  }
  // Exact displaced triangle contacts; projected vertices alone cannot
  // guarantee no triangle crosses the obstacle edge. Build actual geometry
  // for this temporary iterate, derive new hard lower constraints only
  // for confirmed triangle pairs, then solve again.
  let triContacts=0,missing=0;
  for(const c of cloth){const v=c.v.slice();for(let k=0;k<v.length;k+=3){const r=basis(v[k],v[k+1]);if(r&&c.rest.getY(k/3)<collarRestY)v[k+2]+=value(r);}const g=shape(T,v,c.g.ix);
   for(const prop of P){if(!g.bb.intersectsBox(prop.bb))continue;ensure(g).bvhcast(ensure(prop),new T.Matrix4(),{intersectsTriangles:(a,b,i,j)=>{if(!a.intersectsTriangle(b))return false;triContacts++;// Actual triangle intersection segment and barycentric field. Do
   // not use far extrema of a long accessory triangle.
   const line=new T.Line3();a.intersectsTriangle(b,line,true);
   const points=[line.start.clone(),line.end.clone(),line.getCenter(new T.Vector3())],ids=[...g.ix.slice(i*3,i*3+3)];
   for(const pt of points){const br=a.getBarycoord(pt,new T.Vector3());if(!br||!Number.isFinite(br.x)||Math.min(br.x,br.y,br.z)<-.01||Math.max(br.x,br.y,br.z)>1.01)continue;
    const rr=frontRear(prop,pt.x,pt.y);if(!rr)continue;
    const inc=rr[1]+margin-pt.z;if(inc<=1e-6)continue;
    const ww=new Map();for(let h=0;h<3;h++){const vtx=ids[h],bs=basis(c.v[3*vtx],c.v[3*vtx+1]),coef=br.getComponent(h);if(!bs||coef<=0)continue;for(let z=0;z<bs.ids.length;z++)ww.set(bs.ids[z],(ww.get(bs.ids[z])??0)+coef*bs.w[z]);}
    if(!ww.size){missing++;continue;}
    const rec={ids:[...ww.keys()],w:[...ww.values()],U:coarseLimit,intervals:[],z:0};
    rec.L=value(rec)+inc;const key=c.m.name+':'+i+':'+Math.round(br.x*16)+':'+Math.round(br.y*16),prior=faceConstraints.get(key);if(!prior){faceConstraints.set(key,rec);records.push(rec);newContacts++;}else if(rec.L>prior.L+1e-6){prior.L=rec.L;prior.ids=rec.ids;prior.w=rec.w;newContacts++;}
   }return false;}});}g.g.dispose();
  }
  metrics.passes.push({pass,active,lowerResidual,upperResidual,newContacts,triContacts,missing});if(!newContacts&&pass>0)break;
 }
 const positions=new Map(),baselinePositions=new Map(),outLocal=new Map(),q=new T.Vector3();function toWorld(v){const out=new Float32Array(v.length);for(let k=0;k<v.length;k+=3){q.fromArray(v,k);q.z*=direction;q.applyMatrix4(M);out.set(q.toArray(),k);}return out;}
 for(const c of cloth){const out=c.v.slice();for(let k=0;k<out.length;k+=3){const r=basis(out[k],out[k+1]);if(r&&c.rest.getY(k/3)<collarRestY){const d=value(r);out[k+2]+=d;largest=Math.max(largest,d);}}outLocal.set(c.m.name,out);positions.set(c.m.name,toWorld(out));baselinePositions.set(c.m.name,toWorld(c.orig));}
 const len=(v,a,b)=>Math.hypot(v[3*a]-v[3*b],v[3*a+1]-v[3*b+1],v[3*a+2]-v[3*b+2]);
 for(const c of cloth.filter(c=>names.includes(c.m.name))){const I=c.g.ix,v=outLocal.get(c.m.name),N=v.length/3,seen=new Set();let minRatio=Infinity,maxRatio=0,maxChange=0,pinDrift=0;for(let k=0;k<N;k++){const d=Math.hypot(v[k*3]-c.orig[k*3],v[k*3+1]-c.orig[k*3+1],v[k*3+2]-c.orig[k*3+2]);maxChange=Math.max(maxChange,d);if(c.rest.getY(k)>=collarRestY)pinDrift=Math.max(pinDrift,d);}for(let k=0;k<I.length;k+=3){let tri=[I[k],I[k+1],I[k+2]];for(let j=0;j<3;j++){const a=Math.min(tri[j],tri[(j+1)%3]),b=Math.max(tri[j],tri[(j+1)%3]),h=a+N*b;if(seen.has(h))continue;seen.add(h);const l=len(v,a,b),old=len(c.orig,a,b);if(old>1e-8){minRatio=Math.min(minRatio,l/old);maxRatio=Math.max(maxRatio,l/old);}}}metrics.panels.push({name:c.m.name,pinDrift,maxChange,minRatio,maxRatio});}
 metrics.planarBound=planarBound;metrics.direction=direction;metrics.amp=largest;metrics.maxChange=largest;metrics.records=records.length;
 for(const b of [...body,...P,...cloth.map(x=>x.g)])b.g.dispose();
 return{positions,baselinePositions,metrics,planarField:planar,field:{nx,ny,x0,y0,gridX,gridY,pinY,direction,topRamp,values:Float32Array.from(field)}};
}
