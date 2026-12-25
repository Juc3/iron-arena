import {IRONROOT_WALKABLE,IRONROOT_OUTLINE,IRONROOT_RADIUS,insideIronrootUnion,ironrootXZ} from './ironroot-layout.js';
import {createEclipsePhotoAtlases,applyEclipsePhotoSurface,eclipseMaterialProfile} from './eclipse-photo-materials.js';

// Original Ironroot terrain, aligned with approved pre-art: broad dirt court,
// irregular slate footways, steep exposed river bank and a real level bridge
// deck. Only the authored union is traversable; the supporting bed is scenery.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=(a,b,c=0)=>{let n=Math.imul((a|0)+31241,1597334677)^Math.imul((b|0)+19139,-2048144789)^Math.imul((c|0)+123733,1274126177);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;};
const DIST=[-512,-400,-300,-220,-160,-112,-82,-62,-48,-40,...Array.from({length:77},(_,i)=>i-38),40,48,62,82,112,160,220,300,400,512];
export const IRONROOT_RIVER=Object.freeze({uMin:11.3,uMax:16.4,vMin:-24,vMax:24,falls:Object.freeze([-6,-13])});
export function ironrootRiverY(v){return v>=-6?-4.7:v>=-13?-5.55:-6.35;}
function distanceToUnion(u,v){
 let d=Infinity;for(const a of IRONROOT_WALKABLE){const du=Math.max(a.uMin-u,0,u-a.uMax),dv=Math.max(a.vMin-v,0,v-a.vMax);d=Math.min(d,Math.hypot(du,dv));}return d;
}
function rawGround(u,v){
 const d=distanceToUnion(u,v),r=Math.hypot(u,v);
 // Near the authored plateau keep a genuine rock/earth stratum below the
 // deck, then terrain swells into a continuous forest horizon at altitude.
 const ripple=.15*Math.sin(u*.31+v*.17)+.11*Math.sin(v*.48-u*.21)+.065*Math.cos((u+v)*.61);
 const near=-.52-Math.min(d,12)*.038+ripple*Math.min(1,d*.45+.2);
 const hills=near+smooth(35,90,r)*(1.2*Math.sin(u*.063+v*.028)+.95*Math.cos(v*.04-u*.043)-.42);
 const channel=smooth(9.9,11.35,u)*(1-smooth(16.35,18.05,u))*smooth(-29,-23,v)*(1-smooth(23,29,v));
 const bottom=ironrootRiverY(v)-.76+.14*Math.sin(v*.81+u*.73)+.09*Math.cos(v*.39-u*1.9);
 return mix(hills,bottom,channel);
}
function bracket(value){
 if(value<=DIST[0])return [DIST[0],DIST[1],0];
 for(let lo=0,hi=DIST.length-1;lo<hi-1;){const m=(lo+hi)>>1;if(value<DIST[m])hi=m;else lo=m;if(lo===hi-1){const a=DIST[lo],b=DIST[hi];return [a,b,clamp((value-a)/(b-a),0,1)];}}
 return [DIST.at(-2),DIST.at(-1),1];
}
// Exact piecewise-triangle interpolation of the rendered exterior mesh.
// This is the shared ground query for rooted scenery, river rocks and audits.
export function ironrootExteriorHeight(u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v))return -.65;
 const [u0,u1,s]=bracket(u),[v0,v1,t]=bracket(v);
 const a=rawGround(u0,v0),b=rawGround(u1,v0),c=rawGround(u1,v1),d=rawGround(u0,v1);
 return t<=s?a+(b-a)*s+(c-b)*t:a+(c-d)*s+(d-a)*t;
}
export function ironrootTerrainHeight(u,v){return insideIronrootUnion(u,v)?0:ironrootExteriorHeight(u,v);}
function terrainMaps(T){
 const files={color:{file:'ironroot-dirt-color.webp',pixel:[105,84,68],slots:['map'],srgb:true},normal:{file:'ironroot-dirt-normal.webp',pixel:[128,128,255],slots:['normalMap'],srgb:false},arm:{file:'ironroot-dirt-arm.webp',pixel:[235,218,0],slots:['aoMap','roughnessMap'],srgb:false}};
 const state={},textures={},materials=[],pending=[],promises=[],loader=typeof Image!=='undefined'&&typeof document!=='undefined'?new T.TextureLoader():null;
 function config(t,k){const f=files[k];t.name=f.file;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/1.55);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;t.colorSpace=f.srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.needsUpdate=true;return t;}
 for(const [k,f] of Object.entries(files)){
  textures[k]=config(new T.DataTexture(new Uint8Array([...f.pixel,255]),1,1),k);
  state['ironroot-'+k]=loader?'loading':'placeholder';
  if(loader)promises.push(new Promise(resolve=>loader.load(new URL('./lighting/'+f.file,import.meta.url).href,t=>{
   if(t.image?.width===1024&&t.image?.height===1024){pending.push([k,config(t,k)]);state['ironroot-'+k]='decoded';}
   else{t.dispose();state['ironroot-'+k]='failed';}resolve();
  },undefined,()=>{state['ironroot-'+k]='failed';resolve();})));
 }
 function applyMaterial(m){
  materials.push(m);for(const [k,f] of Object.entries(files))for(const slot of f.slots)m[slot]=textures[k];
  m.aoMapIntensity=.72;m.normalScale.set(.9,.9);
  m.userData.ironrootSurface='original periodic soil + grit (physical normal/AO/roughness)';
  return m;
 }
 function applyPending(onTexture){
  const x=pending.shift();if(!x)return false;const [k,t]=x,old=textures[k];textures[k]=t;
  for(const m of materials){for(const slot of files[k].slots)if(m[slot]===old)m[slot]=t;m.needsUpdate=true;}
  state['ironroot-'+k]='applied';old.dispose();onTexture?.(t);return true;
 }
 function stats(){const all=Object.values(state);return {total:all.length,loaded:all.filter(s=>s==='applied').length,decoded:all.filter(s=>s==='decoded').length,failed:Object.keys(state).filter(k=>state[k]==='failed'),states:{...state},resolutionBytes:3*Math.ceil(1024*1024*4*4/3)};}
 return {applyMaterial,applyPending,stats,ready:Promise.all(promises).then(stats)};
}
function color(T,hex,brightness=1){return new T.Color(hex).multiplyScalar(brightness);}
export function makeIronrootTerrain(T,parent,{atlases=null}={}){
 const group=new T.Group();group.name='Ironroot March · original plateau, river strata and paths';parent.add(group);
 const ownAtlas=!atlases,profile=eclipseMaterialProfile();atlases=atlases??createEclipsePhotoAtlases(T,['floor','cutstone'],{profile});
 if(!atlases.sets.has('floor')||!atlases.sets.has('cutstone'))throw Error('Ironroot terrain needs floor and cutstone atlases');
 const dirtMaps=terrainMaps(T),dirt=dirtMaps.applyMaterial(new T.MeshStandardMaterial({name:'Ironroot · damp ochre earth and fine gravel',color:0xf0dfca,roughness:.91,metalness:0,vertexColors:true,envMapIntensity:.85}));
 const exterior=dirtMaps.applyMaterial(new T.MeshStandardMaterial({name:'Ironroot · dark forest soil',color:0xb7b6a7,roughness:.98,metalness:0,vertexColors:true,envMapIntensity:.77}));
 const soilMacro=(m)=>{
  // Continuous world-metre wet/dry soil patches and sparse moss. The
  // underlying aligned 1.55m PBR soil maps still provide fine grain.
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|ironroot-earth-macro-v2';
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    float irSoilHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
    float irSoilNoise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      return mix(mix(irSoilHash(i),irSoilHash(i+vec2(1.0,0.0)),f.x),
                 mix(irSoilHash(i+vec2(0.0,1.0)),irSoilHash(i+vec2(1.0,1.0)),f.x),f.y);
    }`).replace('#include <map_fragment>',`#include <map_fragment>
    #ifdef USE_MAP
      vec2 irMetres=vMapUv*1.55;
      vec2 irWarp=vec2(irSoilNoise(irMetres*.29+vec2(17.5,8.1)),irSoilNoise(irMetres*.31+vec2(-5.3,21.7)))*1.83;
      float irBroad=irSoilNoise(irMetres*.36+irWarp);
      float irMid=irSoilNoise(irMetres*.95+irWarp*.8+vec2(6.4));
      float irWet=smoothstep(.34,.69,irBroad*.72+irMid*.28);
      float irMoss=smoothstep(.67,.87,irSoilNoise(irMetres*.58+irWarp*.7));
      vec3 irDry=vec3(1.10,1.02,.86),irDamp=vec3(.54,.50,.44);
      diffuseColor.rgb*=mix(mix(irDry,irDamp,irWet),vec3(.54,.65,.38),irMoss*.45);
    #endif
   `);
  };
 };
 soilMacro(dirt);soilMacro(exterior);
 const litter=new T.MeshStandardMaterial({name:'Ironroot · flush autumn leaf litter and moss blades',color:0xffffff,roughness:.96,metalness:0,vertexColors:true,envMapIntensity:.77,polygonOffset:true,polygonOffsetFactor:-1});
 const slate=new T.MeshStandardMaterial({name:'Ironroot · weathered irregular slate flags',color:0xe1dfd2,roughness:.86,metalness:0,vertexColors:true,envMapIntensity:.95});
 applyEclipsePhotoSurface(slate,atlases,'floor',{uvMetres:1,normal:1.05,ao:.68});
 const cliff=new T.MeshStandardMaterial({name:'Ironroot · weathered cut-rock strata',color:0xc6c3b8,roughness:.94,metalness:0,vertexColors:true,side:T.DoubleSide,envMapIntensity:.78});
 applyEclipsePhotoSurface(cliff,atlases,'cutstone',{uvMetres:1,normal:.85,ao:.77});
 const bridgeDark=new T.MeshStandardMaterial({name:'Ironroot · dark bridge mortar and slab edge',color:0x9b978e,roughness:.96,metalness:0,vertexColors:true});
 applyEclipsePhotoSurface(bridgeDark,atlases,'floor',{uvMetres:1,normal:.72,ao:.8});
 const wet=new T.MeshStandardMaterial({name:'Ironroot · shallow rain puddles',color:0x454b4b,roughness:.21,metalness:.08,vertexColors:true,envMapIntensity:1.10,polygonOffset:true,polygonOffsetFactor:-1});
 const batches=[],audit={floorY:0,radius:IRONROOT_RADIUS,walkableArea:620,bridgeWidth:6,bridgeLength:6,ground:'original earthen PBR and irregular scattered stone slabs',externalExtent:512,riverBed:'real stepped rock channel; water separately authored',floor:'flush earth and slate',detail:'soil albedo/normal/ARM 1024, aligned stone atlas',materials:7,pathSlabs:0,puddles:0,litterLeaves:0,litterBlades:0,shoreShelves:0,cliffSegments:0,boulders:0,mainTriangles:0,shadowTriangles:0,batchCount:0,instances:0,highestWalkableY:0};
 function register(geo,material,name,{floor=false,shadow=false}={}){
  if(!geo.attributes.position?.count)return null;
  if(floor)geo.userData.arenaSurface='floor';geo.computeBoundingBox();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,material);m.name=name;m.receiveShadow=true;m.castShadow=shadow;group.add(m);batches.push(m);
  const n=(geo.index?.count??geo.attributes.position.count)/3;audit.mainTriangles+=n;if(shadow)audit.shadowTriangles+=n;audit.instances++;audit.batchCount++;
  if(floor)audit.highestWalkableY=Math.max(audit.highestWalkableY,geo.boundingBox.max.y);
  return m;
 }
 // Triangle painter: q=[u,v,y, optional texture world u,optional texture v].
 function painter(mat,name,options={}){
  const pos=[],uv=[],rgb=[];
  function tri(a,b,c,tint,up=false){
   if(up&&(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];
   for(const p of [a,b,c]){const w=ironrootXZ(p[0],p[1]);pos.push(w.x,p[2],w.z);uv.push(p[3]??p[0],p[4]??p[1]);rgb.push(tint.r,tint.g,tint.b);}
  }
  function quad(a,b,c,d,tint,up=false){tri(a,b,c,tint,up);tri(a,c,d,tint,up);}
  function finish(){if(!pos.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return register(g,mat,name,options);}
  return {tri,quad,finish};
 }
 // Exact flat top union; separate bridge material without a second surface
 // occupying the same space. Vertex color macro field avoids uniform flatness.
 const soilTop=painter(dirt,'Ironroot · continuous walkable earthen court',{floor:true});
 const deckTop=painter(bridgeDark,'Ironroot · level bridge deck (walkable top)',{floor:true});
 const soilTint=new T.Color();
 for(const r of IRONROOT_WALKABLE){
  const p=r.id==='stone-bridge'?deckTop:soilTop;
  for(let u=r.uMin;u<r.uMax;u++)for(let v=r.vMin;v<r.vMax;v++){
   const m=.91+.08*Math.sin(u*.79+v*.42)+.055*Math.cos(v*.91-u*.5)+.06*(hash(u,v,4)-.5);
   soilTint.setRGB(m,m*.97,m*.90);
   p.quad([u,v,0],[u+1,v,0],[u+1,v+1,0],[u,v+1,0],soilTint,true);
  }
 }
 soilTop.finish();deckTop.finish();
 // Exterior bed: nonuniform grid gives metre-scale ravine geometry at the
 // map and extends to a full 1024x1024 scenic horizon; no open void.
 const gp=[],guv=[],gc=[],gi=[],N=DIST.length,tint=new T.Color();
 for(const v of DIST)for(const u of DIST){
  const w=ironrootXZ(u,v),y=rawGround(u,v);gp.push(w.x,y,w.z);guv.push(u,v);
  const moisture=.12*Math.sin(u*.24+v*.46)+.07*Math.cos(v*.31-u*.56),river=smooth(9.9,11.3,u)*(1-smooth(16.4,18.05,u))*smooth(-29,-23,v)*(1-smooth(23,29,v));
  tint.setRGB(mix(.76+moisture,.60,river),mix(.78+moisture,.68,river),mix(.69+moisture*.65,.69,river));gc.push(tint.r,tint.g,tint.b);
 }
 for(let v=0;v<N-1;v++)for(let u=0;u<N-1;u++){const a=v*N+u,b=a+1,c=a+N+1,d=a+N;gi.push(a,b,c,a,c,d);}
 const externalGeo=new T.BufferGeometry();externalGeo.setAttribute('position',new T.Float32BufferAttribute(gp,3));externalGeo.setAttribute('uv',new T.Float32BufferAttribute(guv,2));externalGeo.setAttribute('color',new T.Float32BufferAttribute(gc,3));externalGeo.setIndex(gi);externalGeo.computeVertexNormals();
 register(externalGeo,exterior,'Ironroot · continuous exterior earth and stepped ravine bed');
 // Art-derived broad routes. Stone flags are individual irregular convex
 // slabs with tiny bevels and mortar gaps over dirt, all within flush tolerance.
 const routes=[{line:[[-6,-12],[-5,-8],[-4,-4],[-2,-1],[2,5],[5,9],[7,14],[7,18]],width:1.35},
  {line:[[1,0],[4,1],[8,2],[12,2],[16,2],[20,2]],width:1.2},
  {line:[[-10,-7],[-8,-7],[-5,-6],[-3,-4]],width:1.25},
  {line:[[-9,8],[-6,7],[-3,5]],width:.8}];
 function distSegment(u,v,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=clamp(((u-a[0])*x+(v-a[1])*y)/(x*x+y*y),0,1);return Math.hypot(u-a[0]-t*x,v-a[1]-t*y);}
 function roadMask(u,v){let score=0;for(const r of routes)for(let i=1;i<r.line.length;i++)score=Math.max(score,1-smooth(r.width*.6,r.width*1.55,distSegment(u,v,r.line[i-1],r.line[i])));return score;}
 const slabs=painter(slate,'Ironroot · chipped slate flags and path remnants',{floor:true}),edgesPainter=painter(bridgeDark,'Ironroot · recessed slate edges',{floor:true});
 const tile=.91,startU=-11,startV=-13,stonePalette=[0xb8ad98,0x9d9a8f,0xccc0a8,0x8f9691,0x9c8f80,0xbdb09b,0xa7a8a0];
 function corner(i,j){return [startU+i*tile+(hash(i,j,71)-.5)*.39,startV+j*tile+(hash(i,j,72)-.5)*.39];}
 for(let i=0;i<36;i++)for(let j=0;j<36;j++){
  const pts=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)],u=pts.reduce((s,p)=>s+p[0],0)/4,v=pts.reduce((s,p)=>s+p[1],0)/4;
  if(!insideIronrootUnion(u,v))continue;
  const bridge=u>10&&u<16&&v>-1&&v<5,gate=v>13.4&&u>3.8&&u<10,lookout=u>=16;
  const route=roadMask(u,v),patch=.5+.5*Math.sin(u*.91+v*.59+2.25*Math.cos(v*.71-u*.43)),chance=bridge?.97:gate?.81+.14*patch:lookout?.18+.63*route:.08+.73*route*(.62+.38*patch)+.045*patch;
  if(hash(i,j,90)>chance)continue;
  const shrinkU=bridge?.90+.045*hash(i,j,93):gate?.83+.12*hash(i,j,93):.66+.27*hash(i,j,93),shrinkV=bridge?.87+.07*hash(i,j,94):gate?.76+.18*hash(i,j,94):.60+.31*hash(i,j,94);
  let poly=pts.map(p=>[u+(p[0]-u)*shrinkU,v+(p[1]-v)*shrinkV]);
  // Chip two corners, preserving the actual slab polygon rather than
  // painting rectangular cubes on the path.
  const cut=Math.floor(hash(i,j,96)*4),next=(cut+2)%4,clipped=[];
  for(let q=0;q<4;q++){const p=poly[q];if(q===cut||q===next||(!bridge&&hash(i,j,95)>.64&&q===(cut+1)%4)){const a=poly[(q+3)%4],b=poly[(q+1)%4],s=.09+hash(i,j,q+108)*.25;clipped.push([mix(p[0],a[0],s),mix(p[1],a[1],s)],[mix(p[0],b[0],s),mix(p[1],b[1],s)]);}else clipped.push(p);}
  poly=clipped;
  if(!poly.every(p=>insideIronrootUnion(p[0],p[1])))continue;
  const y=.004+hash(i,j,97)*.007,top=poly.map(p=>[u+(p[0]-u)*.982,v+(p[1]-v)*.982,y]),rim=poly.map(p=>[p[0],p[1],-.003]);
  const shade=.73+hash(i,j,98)*.39,c=color(T,stonePalette[Math.floor(hash(i,j,102)*stonePalette.length)],shade),edgeC=color(T,0x80776b,.65+hash(i,j,99)*.22);
  for(let q=0;q<top.length;q++){const n=(q+1)%top.length;slabs.tri([u,v,y],top[q],top[n],c,true);edgesPainter.quad(rim[q],rim[n],top[n],top[q],edgeC,true);}
  audit.pathSlabs++;
 }
 edgesPainter.finish();slabs.finish();
 // Rain patches only in sparse low sites; no physics puddle obstacle.
 const pool=painter(wet,'Ironroot · flush irregular rain-darkened hollows',{floor:true});
 for(let i=0;i<25;i++){
  const u=-8.7+18.0*hash(i,0,331),v=-10.7+23.0*hash(i,1,332),a=.16+hash(i,2,333)*.48,b=.10+hash(i,3,334)*.34;
  if(roadMask(u,v)>.83||u>8.7||!insideIronrootUnion(u,v))continue;
  const ps=[];for(let j=0;j<11;j++){const t=j*Math.PI*2/11,scale=.82+.28*hash(i,j,335);ps.push([u+Math.cos(t)*a*scale,v+Math.sin(t)*b*scale,.0025]);}
  if(!ps.every(p=>insideIronrootUnion(p[0],p[1])))continue;
  const c=color(T,0x78807d,.7+hash(i,4,336)*.22);for(let j=0;j<ps.length;j++)pool.tri([u,v,.0025],ps[j],ps[(j+1)%ps.length],c,true);
  audit.puddles++;
 }
 pool.finish();
 // Low-cost merged leaf/grass ground decals in edge clusters, no collision,
 // no opaque standing grass and no central-court obstructions.
 const debris=painter(litter,'Ironroot · flush clustered autumn litter and moss',{floor:true});
 const leafColors=[0xd06e28,0xaf4824,0x8f4421,0x703719,0xc68e3d,0x9b5c2b,0x7d5326],grassColors=[0x535940,0x5d6544,0x757451,0x424b37,0x887b4e];
 for(let i=0;i<168;i++){
  const u=-9.7+29.3*hash(i,1,681),v=-11.7+29.2*hash(i,2,682);
  if(!insideIronrootUnion(u,v))continue;
  // Leave the broad central fight lane mostly bare and avoid bridge
  // paving. Autumn debris concentrates under perimeter trees and walls.
  if(u>10&&u<16&&v>=-1&&v<=5)continue;
  if(u>-5.4&&u<6.4&&v>-4.2&&v<7.0&&hash(i,3,683)>.12)continue;
  for(let j=0;j<6;j++){
   const x=u+(hash(i,j,684)-.5)*.7,z=v+(hash(i,j,685)-.5)*.7,a=hash(i,j,686)*Math.PI*2,co=Math.cos(a),si=Math.sin(a),len=.045+hash(i,j,687)*.085,w=len*(.23+hash(i,j,688)*.28),y=.007+hash(i,j,689)*.003;
   const leaf=hash(i,j,690)>.25,quad=[[-len,0],[0,w],[len,0],[0,-w]].map(([l,b])=>[x+l*co-b*si,z+l*si+b*co,y]);
   if(!quad.every(p=>insideIronrootUnion(p[0],p[1])))continue;
   const palette=leaf?leafColors:grassColors,c=color(T,palette[Math.floor(hash(i,j,691)*palette.length)],.78+hash(i,j,692)*.34);
   if(leaf){debris.tri(quad[0],quad[1],quad[2],c,true);debris.tri(quad[0],quad[2],quad[3],c.clone().multiplyScalar(.77),true);audit.litterLeaves++;}
   else{debris.tri(quad[0],quad[1],quad[2],c,true);audit.litterBlades++;}
  }
 }
 debris.finish();
 // Grounded rocky escarpments. External outline top remains exactly at y=0;
 // uneven lower strata lean outwards, never narrow the authored playable top.
 const strata=painter(cliff,'Ironroot · layered fractured river-bank cliffs',{shadow:true});
 for(let k=0;k<IRONROOT_OUTLINE.length;k++){
  const a=IRONROOT_OUTLINE[k],b=IRONROOT_OUTLINE[(k+1)%IRONROOT_OUTLINE.length],du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv),ou=dv/len,ov=-du/len;
  const isBridge=Math.abs(dv)<1e-9&&Math.min(a[0],b[0])===10&&Math.max(a[0],b[0])===16;
  // The real arch supplied by architecture carries the deck. Under its
  // sides a shallow masonry slab edge leaves the ravine genuinely open.
  const layers=isBridge?1:4,n=Math.ceil(len/(isBridge?.8:.66)),rings=[];
  for(let j=0;j<=n;j++){
   const s=j/n,baseU=a[0]+du*s,baseV=a[1]+dv*s,depth=isBridge?.22:Math.max(.48,-ironrootExteriorHeight(baseU+ou*1.1,baseV+ov*1.1)+.45);
   const col=[];
   for(let l=0;l<=layers;l++){
    const t=l/layers,offset=isBridge?0:t*(.28+.32*hash(k,j,400))+Math.sin(t*Math.PI)*(.16+.37*hash(k,j+l,401));
    const slope=t*(depth+(isBridge?0:.28*(hash(k,j+l,402)-.5)));
    const u=baseU+ou*offset,v=baseV+ov*offset,y=-slope;
    col.push([u,v,y,s*len,y]);
   }
   rings.push(col);
  }
  for(let j=0;j<n;j++)for(let l=0;l<layers;l++){
   const shade=.73+.24*hash(k,j,l+410),base=l===0&&!isBridge?0xb2b0a0:0xa2a3a1,c=color(T,base,shade);
   strata.quad(rings[j][l],rings[j+1][l],rings[j+1][l+1],rings[j][l+1],c);
   audit.cliffSegments++;
  }
  // Irregular natural rock lips below the safe top edge soften the straight
  // collider silhouette, without suggesting a second walkable surface.
  if(!isBridge&&(Math.min(a[0],b[0])>=9.8||k===0||k===11||k===12)){
   for(let j=0;j<n;j+=2){
    if(hash(k,j,511)>.76)continue;const s0=(j+.08)/n,s1=Math.min(1,(j+1.75)/n),sm=(s0+s1)/2,bu=a[0]+du*sm,bv=a[1]+dv*sm;
    const depth=.22+.16*hash(k,j,512),wide=.21+.57*hash(k,j,513);
    const A=[a[0]+du*s0,a[1]+dv*s0,-depth],B=[a[0]+du*s1,a[1]+dv*s1,-depth-.09],C=[bu+ou*wide+du*.06/len,bv+ov*wide+dv*.06/len,-depth-.27],D=[bu+ou*wide*.6,bv+ov*wide*.6,-depth-.85];
    const c=color(T,0x8e9386,.69+.30*hash(k,j,514));
    strata.tri(A,B,C,c);strata.tri(A,C,D,c.clone().multiplyScalar(.70));strata.tri(B,C,D,c.clone().multiplyScalar(.83));audit.shoreShelves++;
   }
  }
 }
 strata.finish();
 // Angular boulder volumes rooted in the lower ravine, not scattered as
 // collidable player obstacles. Actual triangulated faces, varied aspect
 // and fracture displacement, merged into one material batch.
 const boulders=painter(cliff,'Ironroot · fractured river stones and exposed ledges',{shadow:true});
 const ico=new T.IcosahedronGeometry(1,1),ip=ico.attributes.position;
 for(let i=0;i<108;i++){
  const bank=i%3,u=bank===0?10.4+hash(i,1,601)*1.2:bank===1?15.7+hash(i,1,602)*1.9:11.7+hash(i,1,603)*3.5;
  const v=-22+44*hash(i,2,604),sx=.28+hash(i,3,605)*(bank===2?.9:1.35),sz=.22+hash(i,4,606)*.94,sy=.25+hash(i,5,607)*(bank===2?.68:1.1);
  if(insideIronrootUnion(u,v))continue;
  const y=ironrootExteriorHeight(u,v)+sy*.12,rot=hash(i,6,608)*Math.PI*2,co=Math.cos(rot),si=Math.sin(rot),c=color(T,i%4?0x9a9c96:0x858b8b,.8+.26*hash(i,7,609));
  function vert(k){
   const x=ip.getX(k),z=ip.getZ(k),h=ip.getY(k),hsh=hash(Math.round(x*1000)+i*111,Math.round(z*1000),Math.round(h*1000)+610),f=.8+.36*hsh;
   return [u+f*(x*sx*co-z*sz*si),v+f*(x*sx*si+z*sz*co),y+f*h*sy,u+x*sx+h*sy*.47,v+z*sz+h*sy*.72];
  }
  // No scenic rock's upper silhouette crosses a reachable platform.
  if(y+sy>.025)continue;
  for(let j=0;j<ip.count;j+=3)boulders.tri(vert(j),vert(j+1),vert(j+2),c);
  audit.boulders++;
 }
 ico.dispose();boulders.finish();
 function textureStats(){
  const a=atlases.stats(),d=dirtMaps.stats();return {profile:a.profile,total:a.total+d.total,loaded:a.loaded+d.loaded,decoded:a.decoded+d.decoded,failed:[...a.failed,...d.failed],states:{...a.states,...d.states},resolutionBytes:a.resolutionBytes+d.resolutionBytes,atlas:a,dirt:d};
 }
 function applyPending(onTexture){return dirtMaps.applyPending(onTexture)||atlases.applyPending(onTexture);}
 const materials=[dirt,exterior,slate,cliff,bridgeDark,wet,litter];
 return {group,audit,heightAt:ironrootTerrainHeight,textureReady:Promise.all([atlases.ready,dirtMaps.ready]),textureStats,applyPending,applyBakedFloor:applyPending,materials,batches,atlases,ownAtlas,update(){}};
}
