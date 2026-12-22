/**
 * Iron Arena: original fictional game props projected from the approved
 * generated model-art references. The front and side images govern shape,
 * color and ornament. These geometry values are visual game-scene units only.
 * This factory produces true indexed volumetric, closed-surface meshes,
 * including the ornamental open spaces; never screen-facing art billboards.
 * PBR atlases are loaded lazily, with a solid fallback for non-browser audits.
 */
const ART=/* ART_TRACES */;
export const BLADE_PROP_IDS=Object.freeze(Object.keys(ART));
const caches=new WeakMap();
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function sample(rows,y){
 if(y<=rows[0][0])return rows[0][1];
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  if(y<=b[0])return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]));
 }
 return rows.at(-1)[1];
}
const ringKey=(a,b)=>a<b?a+','+b:b+','+a;
function intervals(rings,y){
 const intersections=[];
 for(const ring of rings)for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  if((a[1]>y)===(b[1]>y))continue;
  intersections.push(lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])));
 }
 intersections.sort((a,b)=>a-b);
 const spans=[];
 for(let j=0;j+1<intersections.length;j+=2)spans.push([intersections[j],intersections[j+1]]);
 return spans;
}
function closestSpan(rings,x,y){
 let spans=intervals(rings,y);if(!spans.length)spans=intervals(rings,y+.01);if(!spans.length)spans=intervals(rings,y-.01);
 if(!spans.length)return [x,x];
 let best=spans[0],d=Infinity;
 for(const s of spans){
  const dist=Math.max(0,s[0]-x,x-s[1]);
  if(dist<d){best=s;d=dist;}if(!dist)return s;
 }
 return best;
}
function wrapSpan(spec,y){return closestSpan([spec.outline,...spec.holes],spec.origin[0],y);}
function isWrap(spec,p){
 const [x,y]=p,[lo,hi]=spec.wrapRange;
 if(y<lo||y>hi)return false;
 const span=wrapSpan(spec,y);
 return x>=span[0]-.2&&x<=span[1]+.2;
}
function edgeDistance(rings,x,y){
 let d=Infinity;
 for(const r of rings)for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/Math.max(dx*dx+dy*dy,1e-8),0,1);
  d=Math.min(d,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));
 }
 return d;
}
function transformedPoint(spec,point){
 const [x,y]=point, factor=sample(spec.grip,y),span=closestSpan([spec.outline,...spec.holes],x,y);
 const center=(span[0]+span[1])*.5;
 const xx=factor>1.001?center+(x-center)*factor:x;
 let gx=(xx-spec.origin[0])*spec.xScale*spec.flip,gy=sample(spec.yMap,y);
 // Fit the paired props to the actual game hand's compact sleeve. This
 // localized contour fit leaves the artist's head and crescent intact.
 if(spec.source.startsWith('04-')){
  gx*=1-.23*(1-smooth((Math.abs(gy)-.055)/.068));
  // Taper the heel where the armored cuff closes during the return.
  if(gy<-.048)gx*=1-.38*smooth((-gy-.048)/.037);
  // Compact the inward decorated cheek only where its paired visual
  // presentation crosses the mirrored prop; preserve the outer crescent.
  if(gx<0&&gy>.14&&gy<.59)gx*=1-.31*smooth((gy-.14)/.045)*(1-smooth((gy-.48)/.11));
 }
 if(spec.source.startsWith('02-')&&gy<-.058)gx*=1-.26*smooth((-gy-.058)/.048);
 return [gx,gy];
}
function relief(id,x,y){
 function medal(cx,cy,r,amp){
  const t=Math.hypot((x-cx)/r,(y-cy)/r);
  return amp*(Math.exp(-(((t-.83)/.075)**2))+.35*Math.exp(-(((t-.36)/.33)**2)));
 }
 switch(id){
 case 'sunken-crown':return medal(136,257,47,.014)+medal(136,33,18,.006);
 case 'ashglass-crescent':return medal(174,205,25,.013)+medal(74,338,8,.006)+medal(210,22,14,.005);
 case 'oathglass-rapier':{
  let tx=Math.abs(x-91)/21,ty=Math.abs(y-241)/35;
  return Math.max(0,1-tx-ty)*.019+medal(91,30,19,.004);
 }
 case 'eclipse-talon':return medal(102,266,29,.016);
 case 'thornwheel':return medal(130,165,49,.009)+medal(140,776,15,.007);
 }
 return 0;
}
function depthAt(spec,id,p,boundary){
 const [x,y]=p,ring=[spec.outline,...spec.holes];
 let half=sample(spec.thickness,y);const gy=sample(spec.yMap,y),range=spec.wrapRange;
 // Match source side profile directly outside the game-specific palm adapter.
 // The art's narrow grip is deliberately thickened where Praetor holds it;
 // shoulder, head and tip depth otherwise follow the photographed side.
 const gripBlend=smooth((y-range[0]+7)/13)*smooth((range[1]+7-y)/13);
 const measured=sample(spec.sideW,y)*spec.xScale*1.04;
 half=lerp(half,Math.min(half,Math.max(.001,measured)),(id==='thornwheel'?.18:.80)*(1-gripBlend));
 if(id==='eclipse-talon'&&gy<-.048)half*=1-.40*smooth((-gy-.048)/.039);
 if(id==='ashglass-crescent'&&gy<-.058)half*=1-.31*smooth((-gy-.058)/.048);
 if(id==='oathglass-rapier'){if(Math.abs(gy)<.10)half*=.93;if(gy<-.090)half*=1-.36*smooth((-gy-.090)/.044);}
 // Actual source side references show thinner outskirts of the ivory fan,
 // bronze hook and long crescent than at the central shoulders.
 if(id==='ashglass-crescent'&&x<141&&y>119&&y<267){
  const taper=smooth((141-x)/24)*smooth((y-119)/9)*smooth((267-y)/11);
  half*=1-.49*taper;
 }
 if(id==='eclipse-talon'&&x>154&&y>141&&y<315)half*=1-.44*smooth((x-154)/36);
 if(id==='thornwheel'&&x>190&&y<285)half*=1-.73*smooth((x-190)/218);
 const s=closestSpan(ring,x,y);
 const width=Math.max(.01,s[1]-s[0]);
 const tx=clamp((x-s[0])/width,0,1);
 // Broad central raised face, tapered chamfer near each actual outline
 // and negative-space boundary, with shape-dependent surface curvature.
 const d=edgeDistance(ring,x,y);
 const roll=boundary?0:Math.max(0,1-Math.abs(2*tx-1)**1.65);
 const edgeRise=smooth(d/Math.max(5,Math.min(13,width*.24)));
 const profile=smooth(Math.max(0,roll))*edgeRise;
 const sideEdge=clamp(.20+spec.bodyDepth*.09,.2,.3);
 const grip=sample(spec.grip,y)>1.25;
 const rise=grip?Math.sin(Math.PI*tx)**.62*edgeRise:profile;
 const e=boundary?0:edgeRise;
 let zmax=half*(sideEdge+(1-sideEdge)*rise)+relief(id,x,y)*e;
 if(isWrap(spec,p)){
  const [lo,hi]=spec.wrapRange,blend=smooth((y-lo)/5)*smooth((hi-y)/5);
  // A round/elliptical sleeve cross section replaces the flat edge at the
  // palm. It remains narrow at the traced silhouette and has no step at
  // the exposed ends of the collar.
  const round=half*Math.sqrt(Math.max(0,1-(2*tx-1)**2));
  zmax=lerp(zmax,Math.max(.0005,round),blend);
 }
 // Solid low domes for the illustrated medallion centers, bounded
 // by the measured overall side silhouette. These are geometric relief,
 // not duplicated image stickers.
 function boss(cx,cy,r,base,amp){
  const q=Math.hypot((x-cx)/r,(y-cy)/r),mix=(1-smooth((q-.87)/.20))*edgeRise;
  const dome=base+amp*(.35*Math.max(0,1-q*q)+.65*Math.exp(-(((q-.77)/.10)**2)));
  zmax=lerp(zmax,dome,mix);
 }
 if(id==='sunken-crown')boss(136,257,44,.043,.013);
 if(id==='ashglass-crescent')boss(174,205,22,.035,.010);
 if(id==='eclipse-talon')boss(102,266,25,.044,.011);
 if(id==='thornwheel'){
  const q=Math.hypot((x-132)/49,(y-165)/49);
  const raised=Math.exp(-(((q-.92)/.08)**2))*edgeRise;
  zmax=lerp(zmax,.027+.007*raised,raised*.72);
 }
 if(id==='ashglass-crescent'&&x<147&&y>120&&y<270){
  const segs=[[[42,149],[144,186]],[[27,201],[134,208]],[[36,250],[129,231]]];
  for(const [a,b] of segs){
   const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
   const dist=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
   zmax+=.0054*Math.exp(-((dist/3)**2))*edgeRise;
  }
 }
 let center=(sample(spec.sideC,y)-sample(spec.sideC,spec.origin[1]))*spec.xScale*.25;
 if(id==='oathglass-rapier'&&y>13&&y<71){
  // A small sculpted effigy face on the upper finial, rather than a flat
  // face with a surrounding rectangle. Rear cross-section stays rounded.
  const nose=Math.exp(-(((x-91)/5)**2+((y-43)/8)**2))*edgeRise*.008;
  zmax+=nose*.5;center+=nose*.5;
 }
 return [Math.max(.00048,zmax),center];
}
function geometry(T,spec,id){
 const rings=[spec.outline,...spec.holes];
 const pts=rings.flat().map(p=>p.slice());
 const mapped=pts.map((p,i)=>{const q=transformedPoint(spec,p);q[0]+=Math.sin(i*13.127)*.000012;q[1]+=Math.cos(i*9.413)*.000012;return q;});
 let offset=0;const vectors=rings.map(r=>r.map(()=>new T.Vector2(...mapped[offset++])));
 let triangles=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1));
 // Ensure stable front orientation; mirrored artist references still make
 // correctly wound faces and nonnegative indexed areas.
 function orient(t){const a=mapped[t[0]],b=mapped[t[1]],c=mapped[t[2]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cross<0)return[t[0],t[2],t[1]];return t;}
 triangles=triangles.map(orient);
 // Conforming edge refinement: shared edge midpoint indexes prevent
 // T-junctions along curved surfaces and preserve every traced aperture.
 const maxLen=id==='thornwheel'?.052:id==='sunken-crown'?.035:id==='oathglass-rapier'?.050:.035;
 for(let pass=0;pass<10;pass++){
  const marks=new Map();
  for(const tri of triangles)for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],u=mapped[a],v=mapped[b],key=ringKey(a,b);
   const p=[(pts[a][0]+pts[b][0])*.5,(pts[a][1]+pts[b][1])*.5];
   const wrapped=isWrap(spec,p),dx=Math.abs(u[0]-v[0]),dy=Math.abs(u[1]-v[1]);
   const local=id==='sunken-crown'?Math.hypot(p[0]-136,p[1]-257)<50:id==='ashglass-crescent'?Math.hypot(p[0]-174,p[1]-205)<28:id==='eclipse-talon'?Math.hypot(p[0]-102,p[1]-266)<33:id==='oathglass-rapier'?p[1]<71:false;
   const refine=wrapped?(dx>.013||dy>(id==='thornwheel'?.095:.032)):Math.hypot(dx,dy)>(local?.015:maxLen);
   if(marks.has(key)||!refine)continue;
   const mp=[(u[0]+v[0])*.5,(u[1]+v[1])*.5];
   marks.set(key,pts.length);pts.push(p);mapped.push(mp);
  }
  if(!marks.size)break;
  const next=[];
  for(const [a,b,c] of triangles){
   const ab=marks.get(ringKey(a,b)),bc=marks.get(ringKey(b,c)),ca=marks.get(ringKey(c,a));
   if(ab!==undefined&&bc!==undefined&&ca!==undefined){next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}
   else if(ab!==undefined&&bc!==undefined){next.push([b,bc,ab],[a,ab,c],[ab,bc,c]);}
   else if(bc!==undefined&&ca!==undefined){next.push([c,ca,bc],[b,bc,a],[bc,ca,a]);}
   else if(ca!==undefined&&ab!==undefined){next.push([a,ab,ca],[c,ca,b],[ca,ab,b]);}
   else if(ab!==undefined){next.push([a,ab,c],[ab,b,c]);}
   else if(bc!==undefined){next.push([b,bc,a],[bc,c,a]);}
   else if(ca!==undefined){next.push([c,ca,b],[ca,a,b]);}
   else next.push([a,b,c]);
  }
  triangles=next.map(orient);
 }
 // Exact directed boundary edges emerge from the same triangulation.
 const edges=new Map();
 for(const tri of triangles)for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3],key=ringKey(a,b);
  if(edges.has(key))edges.get(key).count++;
  else edges.set(key,{a,b,count:1});
 }
 const boundaryEdges=[...edges.values()].filter(e=>e.count===1);
 const boundaryIds=new Set(boundaryEdges.flatMap(e=>[e.a,e.b]));
 const z=pts.map((p,i)=>depthAt(spec,id,p,boundaryIds.has(i)));
 const fw=spec.front[2]-spec.front[0],fh=spec.front[3]-spec.front[1];
 const sw=spec.side[2]-spec.side[0];
 const [fp,fu,fi]=[[],[],[]],V=pts.length;
 for(const sign of [1,-1])for(let i=0;i<pts.length;i++){
  const [x,y]=mapped[i], [m,center]=z[i];
  fp.push(x,y,center+sign*m);fu.push(pts[i][0]/fw,1-pts[i][1]/fh);
 }
 for(const [a,b,c] of triangles)fi.push(a,b,c,a+V,c+V,b+V);
 // Separate material assignment for narrow side-surface loops, but the
 // wall and face coordinates remain identical along the stitched seam.
 const edgeSlots={outer:{p:[],u:[],i:[],slots:new Map()},inner:{p:[],u:[],i:[],slots:new Map()}};
 function ev(target,i,frac){
  const {p:ep,u:eu,slots}=target,key=i+':'+frac;
  if(slots.has(key))return slots.get(key);
  const [x,y]=mapped[i],[[,rawY],[m,center]]=[pts[i],z[i]];
  const idx=ep.length/3;ep.push(x,y,center+frac*m);
  const u=sample(spec.sideC,rawY)+frac*sample(spec.sideW,rawY);
  eu.push(clamp(u/sw,0,1),1-rawY/fh);slots.set(key,idx);return idx;
 }
 const walls=[1,0,-1];
 for(const {a,b} of boundaryEdges){
  const mid=[(pts[a][0]+pts[b][0])*.5,(pts[a][1]+pts[b][1])*.5];
  // Inner apertures are restrained exposed metal. The artist's side
  // panels are not projected repeatedly across every Gothic window.
  const inner=spec.holes.length&&edgeDistance(spec.holes,...mid)<edgeDistance([spec.outline],...mid);
  const target=edgeSlots[inner?'inner':'outer'];
  for(let i=0;i<walls.length-1;i++){
   const u=walls[i],v=walls[i+1],a0=ev(target,a,u),a1=ev(target,a,v),b0=ev(target,b,u),b1=ev(target,b,v);
   target.i.push(a0,a1,b1,a0,b1,b0);
  }
 }
 function out(pos,uv,index,normals=null){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else g.computeVertexNormals();
  g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 // Calculate continuous front/back surface normals before the material
 // split so round sleeves and ceramic/metal shoulders transition cleanly.
 const all=out(fp,fu,fi),ns=all.getAttribute('normal');
 const body={p:[],u:[],i:[],n:[],map:new Map()},wrap={p:[],u:[],i:[],n:[],map:new Map()},rear={p:[],u:[],i:[],n:[],map:new Map()};
 function uvWrap(index){
  const i=index%V,sign=index<V?1:-1,[x,y]=pts[i],s=wrapSpan(spec,y);
  const sn=clamp(2*(x-s[0])/Math.max(.01,s[1]-s[0])-1,-1,1),cs=sign*Math.sqrt(Math.max(0,1-sn*sn));
  return [(Math.atan2(sn,cs)+Math.PI)/(2*Math.PI),1-(y-spec.wrapRange[0])/(spec.wrapRange[1]-spec.wrapRange[0])];
 }
 function add(target,index,uv,key){
  if(!target.map.has(key)){
   target.map.set(key,target.p.length/3);target.p.push(fp[index*3],fp[index*3+1],fp[index*3+2]);target.u.push(...uv);
   target.n.push(ns.getX(index),ns.getY(index),ns.getZ(index));
  }target.i.push(target.map.get(key));
 }
 for(let k=0;k<fi.length;k+=3){
  const tri=[fi[k],fi[k+1],fi[k+2]];
  if(tri.every(i=>isWrap(spec,pts[i%V]))){
   const uv=tri.map(uvWrap),spread=Math.max(...uv.map(v=>v[0]))-Math.min(...uv.map(v=>v[0]));
   for(let j=0;j<3;j++){const u=uv[j];if(spread>.5&&u[0]<.5)u[0]+=1;add(wrap,tri[j],u,tri[j]+'|'+(u[0]>=1?1:0));}
  }else {const target=id==='oathglass-rapier'&&tri.every(i=>i>=V&&pts[i%V][1]<78)?rear:body;for(const i of tri)add(target,i,[fu[i*2],target===rear?1-pts[i%V][1]/78:fu[i*2+1]],i);}
 }
 all.dispose();
 const meshes={faces:out(body.p,body.u,body.i,body.n)};
 if(wrap.i.length)meshes.wrap=out(wrap.p,wrap.u,wrap.i,wrap.n);if(rear.i.length)meshes.rear=out(rear.p,rear.u,rear.i,rear.n);
 if(edgeSlots.outer.i.length){const e=edgeSlots.outer;meshes.edges=out(e.p,e.u,e.i);}
 if(edgeSlots.inner.i.length){const e=edgeSlots.inner;meshes.apertures=out(e.p,e.u,e.i);}
 return {...meshes,info:{openWindows:spec.holes.length,polygonVertices:rings.flat().length,faceTriangles:fi.length/3,edgeTriangles:(edgeSlots.outer.i.length+edgeSlots.inner.i.length)/3,wrappedTriangles:wrap.i.length/3}};
}
/** Artist-conforming raised circular medallion rims. Each is a closed
 * decorative game mesh; the metal sits partly within the face surface and
 * projects a little above it. The artist's original engraving UV remains
 * contiguous rather than stretching a whole side photo around the emblem.
 */
function medallionRims(T,spec,id){
 const style={
  'sunken-crown':[136,257,40,3.3,.0044],
  'ashglass-crescent':[174,205,20,2.5,.0038],
  'eclipse-talon':[102,266,25,2.5,.0038]
 }[id];
 if(!style)return null;
 const [cx,cy,major,minor,zMinor]=style,fw=spec.front[2]-spec.front[0],fh=spec.front[3]-spec.front[1];
 const P=[],U=[],I=[],N=48,M=8;
 for(const sign of [1,-1]){
  const base=P.length/3;
  for(let i=0;i<N;i++){
   const a=i/N*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
   const c=[cx+dx*major,cy+dy*major],half=depthAt(spec,id,c,false);
   for(let j=0;j<M;j++){
    const b=j/M*Math.PI*2,r=major+minor*Math.cos(b);
    const p=[cx+dx*r,cy+dy*r],m=transformedPoint(spec,p);
    P.push(m[0],m[1],half[1]+sign*(half[0]-.0009+zMinor*Math.sin(b)));
    U.push(p[0]/fw,1-p[1]/fh);
   }
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   const a=base+i*M+j,b=base+((i+1)%N)*M+j,c=base+((i+1)%N)*M+(j+1)%M,d=base+i*M+(j+1)%M;
   // The screen-to-game transform may reverse winding; orient the closed
   // surface consistently by radial normal after constructing faces.
   I.push(a,b,c,a,c,d);
  }
  // Correct orientation sign using signed volume for this closed shell.
  let vol=0;
  const from=I.length-N*M*6;
  for(let k=from;k<I.length;k+=3){
   const [a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3];
   vol+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);
  }
  if(vol<0)for(let k=from;k<I.length;k+=3){const x=I[k+1];I[k+1]=I[k+2];I[k+2]=x;}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function textures(T,id,onError){
 // Node audits intentionally don't need a DOM or asynchronous PNG decode.
 // In browser the texture object is returned immediately; source is fetched
 // once per prop and cached with the template. No render-time allocation.
 if(typeof document==='undefined')return null;
 const loader=new T.TextureLoader(),map=name=>{
  const t=loader.load(new URL('./arsenal-textures/blades/'+id+'-'+name+'.webp',import.meta.url).href,undefined,undefined,()=>queueMicrotask(()=>onError?.(name)));
  t.name=id+' '+name;t.anisotropy=2;
  if(name==='face'||name==='edge'||name==='emission'||name==='wrap'||name==='rear-finial')t.colorSpace=T.SRGBColorSpace;if(name==='wrap')t.wrapS=T.RepeatWrapping;
  return t;
 };
 return {face:map('face'),edge:map('edge'),normal:map('normal'),orm:map('orm'),emission:map('emission'),wrap:map('wrap'),rear:id==='oathglass-rapier'?map('rear-finial'):null};
}
function template(T,id){
 const spec=ART[id],built=geometry(T,spec,id),root=new T.Group();
 const failed=new Set(),tex=textures(T,id,name=>{
  failed.add(name);
  const m=name==='edge'?edgeMaterial:name==='wrap'?sleeveMaterial:name==='rear-finial'?rearMaterial:faceMaterial;
  if(name==='face'||name==='edge'||name==='wrap'||name==='rear-finial'){m.map=null;m.color.set(name==='wrap'?0x514942:spec.palette);}
  if(name==='normal')m.normalMap=null;
  if(name==='orm'){m.roughnessMap=null;m.metalnessMap=null;m.roughness=.48;m.metalness=.54;}
  if(name==='emission'){m.emissiveMap=null;m.emissiveIntensity=0;}
  m.needsUpdate=true;root.userData.failedArtAtlases=[...failed];
 });
 const faceMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:spec.palette,metalness:tex?1:.55,roughness:tex?1:.4,envMapIntensity:.8});
 faceMaterial.name=id+' weathered printed PBR face';
 if(tex){faceMaterial.map=tex.face;faceMaterial.normalMap=tex.normal;faceMaterial.normalScale.set(.56,.56);faceMaterial.roughnessMap=tex.orm;faceMaterial.metalnessMap=tex.orm;faceMaterial.emissiveMap=tex.emission;faceMaterial.emissive=new T.Color(0xffffff);faceMaterial.emissiveIntensity=.22;}
 const edgeMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:spec.palette,metalness:.67,roughness:.42,envMapIntensity:.92});
 if(tex)edgeMaterial.map=tex.edge;
 edgeMaterial.name=id+' sculpted edge relief';
 const sleeveMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:0x514942,metalness:.24,roughness:.63,envMapIntensity:.62});
 if(tex)sleeveMaterial.map=tex.wrap;
 sleeveMaterial.name=id+' rounded artist-textured grip';
 const rearMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:0xb5ab97,metalness:.15,roughness:.52,envMapIntensity:.6});if(tex?.rear)rearMaterial.map=tex.rear;rearMaterial.name=id+' rear effigy ivory';
 const innerColor=id==='sunken-crown'?0x514737:id==='thornwheel'?0x72512d:0x8b704e;
 const apertureMaterial=new T.MeshStandardMaterial({color:innerColor,metalness:.52,roughness:.58,envMapIntensity:.7});
 apertureMaterial.name=id+' exposed aperture inner metal';
 for(const [key,m] of [['faces',faceMaterial],['edges',edgeMaterial],['wrap',sleeveMaterial],['apertures',apertureMaterial],['rear',rearMaterial]]){
  if(!built[key])continue;
  const mesh=new T.Mesh(built[key],m);mesh.name='arsenal-'+id+'-'+key;mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
 }
 const rims=medallionRims(T,spec,id);if(rims){const m=new T.Mesh(rims,faceMaterial);m.name='arsenal-'+id+'-raised-medallion-rims';m.receiveShadow=true;root.add(m);}
 // Explicit faceted crystal volume: the artist's duelist cage has genuine
 // openings, not black painted holes. The central jewel emerges on both
 // visible sides and remains joined to the illustrated central structure.
 if(id==='oathglass-rapier'){
  const [cx,cy]=transformedPoint(spec,[91,241]);
  const gx=.030,gy=.047,outline=[[0,gy],[gx*.24,gy*.22],[gx,0],[gx*.24,-gy*.22],[0,-gy],[-gx*.24,-gy*.22],[-gx,0],[-gx*.24,gy*.22]];
  const pos=[cx,cy,.051,cx,cy,-.051],ix=[];
  for(const [x,y] of outline)pos.push(cx+x,cy+y,0);
  for(let i=0;i<8;i++){let a=2+i,b=2+(i+1)%8;ix.push(0,b,a,1,a,b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  // Faceted faces retain a visible gem-like star at gameplay distance.
  const faceted=g.toNonIndexed();g.dispose();faceted.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:0x98c9ff,metalness:.15,roughness:.24,emissive:0x223e90,emissiveIntensity:.24});
  const mesh=new T.Mesh(faceted,m);mesh.name='oathglass-faceted-star';mesh.receiveShadow=true;root.add(mesh);
 }
 root.name=id;root.userData.arsenalId=id;root.userData.artProjection='Original artist sheet (front/side), sculpted volume';root.userData.artMetrics=built.info;
 return root;
}
export function createBladeProp(T,requestedId,{mirror=false}={}){
 const id=String(requestedId);
 if(!Object.hasOwn(ART,id))return null;
 let shared=caches.get(T);if(!shared)caches.set(T,shared=new Map());
 if(!shared.has(id))shared.set(id,template(T,id));
 const prop=shared.get(id).clone(true);
 if(mirror)prop.scale.x=-Math.abs(prop.scale.x);
 return prop;
}
