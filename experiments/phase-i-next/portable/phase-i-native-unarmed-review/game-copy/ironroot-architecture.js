// Ironroot March · original ruined fort and shrine architecture.
// Scene units are metres; the u/v layout is screen-oriented and is converted
// explicitly to the existing world x/z basis. All terrain/gameplay remains
// outside this module. Repeated blocks are instanced in spatial sectors;
// true masonry arches use small indexed-equivalent prism strips, not decals.
import {createEclipsePhotoAtlases,applyEclipsePhotoSurface,configureEclipsePhotoGeometry} from './eclipse-photo-materials.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {ironrootTerrainHeight} from './ironroot-terrain.js';
const SQ=Math.SQRT1_2,PI=Math.PI,TAU=2*PI;
const UV=(u,v)=>[(v-u)*SQ,(v+u)*SQ];
const fromWorld=(x,z)=>[(z-x)*SQ,(x+z)*SQ];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeIronrootArchitecture(T,parent,{atlases=null,seed=0x4d415243}={}){
 const ownsAtlas=!atlases;
 atlases=atlases??createEclipsePhotoAtlases(T,['masonry','cutstone','iron']);
 const group=new T.Group();group.name='Ironroot · ruined watchfort architecture';parent.add(group);
 let rng=seed>>>0;
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const audit={source:'Original geometry; approved Ironroot March art and pinned MIT construction principles (693ca2ec); existing CC0 physically scaled toolkit atlases',
   pieces:0,stoneBlocks:0,mortarUnits:0,ruinWalls:0,archRings:0,voussoirs:0,bridgeArches:0,bridgeRailPosts:0,
   shrineGuardians:0,gateOpeningMetres:5.60,gateSpringY:2.95,gateInnerRadius:2.80,watchtowerHeight:0,banners:0,foundationStones:0,mossCaps:0,
   mainTriangles:0,shadowTriangles:0,instances:0,batches:0,customBatches:0,nearWallsMaxY:0,landmarks:{}};
 const colliders=[],anchors={shrines:[{u:-8.03,v:-8.45,y:1.05},{u:-8.03,v:-5.65,y:1.05}],
   gates:[{u:3.30,v:12.65,y:1.10},{u:10.70,v:12.65,y:1.10}],
   ravine:[{u:10.35,v:-3.25,y:.94},{u:10.35,v:7.30,y:.94}]};
 const obstacle=(id,uMin,uMax,vMin,vMax)=>colliders.push(Object.freeze({id,uMin,uMax,vMin,vMax}));
 // Cool stone in the wet shade, with moss and warm antique metal as restrained
 // accents. Texture repeat for each atlas remains 1/tile in metric or metre UV.
 const mat=(name,color,rest={})=>new T.MeshStandardMaterial({name,color,roughness:.87,...rest});
 const materials={
  masonry:mat('Ironroot · individual rough ashlar stones',0xc3c5b2,{roughness:.92,envMapIntensity:1.02}),
  cut:mat('Ironroot · dressed weathered stone',0xcfcbb8,{roughness:.9,envMapIntensity:1.0}),
  mortar:mat('Ironroot · old recessed lime mortar',0x626654,{roughness:1}),
  iron:mat('Ironroot · blackened iron joints',0x6e7471,{metalness:.74,roughness:.72}),
  bronze:mat('Ironroot · antique sun crest bronze',0xb9955a,{metalness:.67,roughness:.62,envMapIntensity:1.0}),
  timber:mat('Ironroot · old dark timber and splintered joints',0x514433,{roughness:.97}),
  endgrain:mat('Ironroot · split wood endgrain',0x6c5540,{roughness:.94}),
  cloth:mat('Ironroot · torn oxblood cloth',0x703535,{side:T.DoubleSide,roughness:.96,vertexColors:true}),
  emblem:mat('Ironroot · worn banner marks',0xb49a63,{side:T.DoubleSide,roughness:1,vertexColors:true}),
  arch:mat('Ironroot · individual fitted arch stones',0xc4c6b2,{roughness:.9,vertexColors:true}),
  archMortar:mat('Ironroot · recessed arch joints',0x62634e,{roughness:1,vertexColors:true}),
  carved:mat('Ironroot · sculpted limestone guardian',0xb2b4a2,{roughness:.93,vertexColors:true}),
  bronzeDetail:mat('Ironroot · engraved bronze ornaments',0xb9955a,{metalness:.67,roughness:.62,vertexColors:true}),
  fill:mat('Ironroot · arched bridge masonry spandrel',0x9fa594,{roughness:.94,vertexColors:true}),
  moss:mat('Ironroot · low lichen-moss encrustation',0x6e8a45,{roughness:.99})
 };
 const metric=(m,id,normal,ao,metalMap=false)=>applyEclipsePhotoSurface(m,atlases,id,{metric:true,normal,ao,metalMap});
 // Individual geometric ashlar units must not wear the scanned brick-wall
 // pattern inside each brick. Use the physically scaled rock scan for stone
 // faces; keep coursed masonry scan on continuous spandrel fill.
 metric(materials.masonry,'cutstone',.98,.82);metric(materials.cut,'cutstone',.76,.78);metric(materials.moss,'cutstone',.80,.80);
 metric(materials.iron,'iron',.42,.60,true);metric(materials.bronze,'iron',.34,.40,false);
 for(const [n,id,normal,ao] of [['arch','cutstone',.76,.75],['carved','cutstone',.66,.68],['fill','masonry',.84,.78],['bronzeDetail','iron',.30,.45]])
  applyEclipsePhotoSurface(materials[n],atlases,id,{metric:false,uvMetres:1,normal,ao});
 // Original small modular silhouettes. Each block variant has nipped/chipped
 // corners and a real bevel. Geometry is normalized to a unit bounding box;
 // all per-piece dimensions are authored metres rather than incidental units.
 const unitize=g=>{g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());g.translate(-c.x,-c.y,-c.z);g.scale(1/Math.max(.001,s.x),1/Math.max(.001,s.y),1/Math.max(.001,s.z));g.computeBoundingBox();return g;};
 const chipped=(i=0)=>{
   const s=new T.Shape(),p=.038+(i%3)*.024,q=.031+(i*7%3)*.016;
   s.moveTo(-.5+p,-.5);s.lineTo(.5-q,-.5);s.lineTo(.5,-.5+q);
   s.lineTo(.5,.5-p);s.lineTo(.5-p,.5);s.lineTo(-.5+q,.5);s.lineTo(-.5,.5-q);s.lineTo(-.5,-.5+p);s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth:.86,steps:1,curveSegments:1,bevelEnabled:true,bevelThickness:.05,bevelSize:.038,bevelSegments:1});g.translate(0,0,-.43);
   return unitize(g);
 };
 const rubbleGeometry=i=>{
  const g=new T.DodecahedronGeometry(.65,0),p=g.attributes.position;
  for(let n=0;n<p.count;n++){
   const x=p.getX(n),y=p.getY(n),z=p.getZ(n),q=1+.14*Math.sin(x*13.1+y*9.7+z*12.7+i*1.93);
   p.setXYZ(n,x*q+.06*Math.sin(y*12+i),y*(.91+.18*Math.sin(z*7+i)),z*q);
  }
  g.computeVertexNormals();return unitize(g);
 };
 const G={box:new T.BoxGeometry(1,1,1),b0:chipped(0),b1:chipped(1),b2:chipped(2),
   rock0:rubbleGeometry(0),rock1:rubbleGeometry(1),cyl:new T.CylinderGeometry(.5,.5,1,10),
   taper:new T.CylinderGeometry(.42,.5,1,10),orb:new T.SphereGeometry(.5,12,8),
   carvedBase:new T.CylinderGeometry(.45,.52,1,12)};
 const bins=new Map(),custom=new Map(),batches=[],tm=new T.Object3D(),col=new T.Color();
 const clampShade=s=>clamp(s,.57,1.2);
 function matrixAt(u,v,y,yaw,sx,sy,sz,rx=0,rz=0){
  const [x,z]=UV(u,v);tm.position.set(x,y,z);tm.rotation.set(rx,yaw,rz,'YXZ');tm.scale.set(sx,sy,sz);tm.updateMatrix();return tm.matrix.clone();
 }
 function put(chunk,geo,material,u,v,y,sx,sy,sz,yaw=0,shade=1,cast=true,rx=0,rz=0,tint=null){
  if(!(sx>0&&sy>0&&sz>0))return;
  const key=chunk+'|'+geo+'|'+material+'|'+(cast?1:0);
  if(!bins.has(key))bins.set(key,{chunk,geo:G[geo],material:materials[material],entries:[],cast});
  bins.get(key).entries.push({matrix:matrixAt(u,v,y,yaw,sx,sy,sz,rx,rz),shade:clampShade(shade),tint});
  audit.pieces++;
 }
 const box=(c,m,u,v,y,sx,sy,sz,yaw=PI/4,s=1,cast=true)=>put(c,'box',m,u,v,y,sx,sy,sz,yaw,s,cast);
 function stone(c,m,u,v,y,w,h,d,yaw=PI/4,s=.9,cast=true){
  const i=Math.floor(rand()*3);
  // Narrow variations in warm/cool shading rather than painted light.
  const t=rand(),tint=t<.22?[.83,.98,.68]:t>.80?[1.12,.98,.80]:[1,.994,.957];
  put(c,'b'+i,m,u,v,y,w,h,d,yaw+(rand()-.5)*.022,s*(.79+rand()*.36),cast,0,(rand()-.5)*.018,tint);
  audit.stoneBlocks++;
 }
 function rock(c,u,v,y,w,h,d,yaw=rand()*TAU,s=.87,grounded=true){
  const ground=grounded?ironrootTerrainHeight(u,v):0;
  const cy=ground<-.04?ground+Math.min(y,h*.48):y;
  put(c,rand()<.5?'rock0':'rock1','cut',u,v,cy,w,h,d,yaw,s*(.85+rand()*.22));
 }
 // Root each exterior masonry foundation into the ACTUAL terrain surface,
 // not the playable y=0 plane. Low retaining courses support cliff-edge
 // parapets. Deterministic variant selection does not consume scene RNG.
 function foundation(c,u,v,w,d,yaw,top=0){
   if(c==='bridge'||top<-.001)return;
   const cx=Math.cos(yaw),sx=Math.sin(yaw),heights=[];
   for(const a of [-w*.5,0,w*.5])for(const b of [-d*.5,0,d*.5]){
    const x=cx*a+sx*b,z=-sx*a+cx*b,[du,dv]=fromWorld(x,z);
    heights.push(ironrootTerrainHeight(u+du,v+dv));
   }
   const ground=Math.min(...heights),bottom=ground-.08;
   if(ground>=top-.045)return;
   const count=Math.max(1,Math.ceil((top-bottom)/.43)),h=(top-bottom)/count;
   for(let j=0;j<count;j++){
    const k=Math.abs(Math.floor(Math.sin(u*17.31+v*29.82+j*6.17)*15739.18))%3,cy=bottom+h*(j+.5);
    put(c,'b'+k,'masonry',u,v,cy,Math.max(.10,w-.014),Math.max(.10,h-.016),d*.96,yaw,.86+j%3*.035,true,0,0,[.96,.99,.86]);
    box(c,'mortar',u,v,cy,w,h,d*.66,yaw,.9,false);audit.foundationStones++;audit.stoneBlocks++;audit.mortarUnits++;
   }
 }
 function mossCap(c,u,v,y,w,d,yaw){
   const h=Math.sin(u*9.1+v*13.7)*1737.13,t=h-Math.floor(h);
   if(t>.39)return;
   // Thin irregular low patches sit on the real coping surface, not as
   // hovering foliage. Small instance geometry only; no extra source maps.
   const k=t<.18?'rock0':'rock1';
   put(c,k,'moss',u,v,y+.010,w*.66,.045,d*.62,yaw+(t-.2)*.6,.88+t*.22,false);
   audit.mossCaps++;
 }
 function addCustom(c,m,g,matrix,shade=1,tint=[1,1,1],cast=true){
  let q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(matrix);
  const p=q.getAttribute('position'),n=p.count;
  if(!q.getAttribute('normal'))q.computeVertexNormals();
  if(!q.getAttribute('uv'))q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));
  if(!q.getAttribute('color')){const rgb=new Float32Array(n*3);for(let i=0;i<n;i++){rgb[i*3]=shade*tint[0];rgb[i*3+1]=shade*tint[1];rgb[i*3+2]=shade*tint[2];}q.setAttribute('color',new T.Float32BufferAttribute(rgb,3));}
  else {const rgb=q.getAttribute('color');for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,rgb.getX(i)*shade*tint[0],rgb.getY(i)*shade*tint[1],rgb.getZ(i)*shade*tint[2]);}
  for(const k of Object.keys(q.attributes))if(!['position','normal','uv','color'].includes(k))q.deleteAttribute(k);
  const key=c+'|'+m+'|'+(cast?1:0);if(!custom.has(key))custom.set(key,{chunk:c,material:materials[m],cast,geometries:[]});custom.get(key).geometries.push(q);
  audit.pieces++;
 }
 // Actual wall course placement. A backing mortar unit is slightly inset
 // behind each occupied stone; no huge empty rectangle hides ruin gaps.
 function wall(c,u0,v0,u1,v1,y,h,depth=.65,{broken=false,cap=true,material='masonry',shade=.91,course=.41}={}){
  const L=Math.hypot(u1-u0,v1-v0);if(L<.14)return;
  const du=(u1-u0)/L,dv=(v1-v0)/L,[wx,wz]=UV(du,dv),yaw=Math.atan2(-wz,wx),rows=Math.ceil(h/course);
  const phases=[rand()*TAU,rand()*TAU];
  const heightAt=x=>broken?Math.max(course,h-.11-.42*(.5+.5*Math.sin(x*1.38+phases[0]))-.25*(.5+.5*Math.sin(x*3.16+phases[1]))-.16*(Math.sin(x*4.1+phases[1])>.55?1:0)):h;
  for(let row=0;row<rows;row++){
    const bottom=y+row*course;
    let x=0;
    if(row%2===1){const first=Math.min(L,.36+rand()*.14);addBrick(0,first,bottom,row);x=first;}
    while(x<L-.08){let w=Math.min(L-x,(broken?.60:.48)+rand()*(broken?.53:.43));if(L-(x+w)<.18)w=L-x;addBrick(x,w,bottom,row);x+=w;}
  }
  function addBrick(x,w,bottom,row){
    const mid=x+w*.5,limit=heightAt(mid),bh=Math.min(course,y+limit-bottom);
    if(bh<.13||w<.12)return;
    const u=u0+du*mid,v=v0+dv*mid,cy=bottom+bh*.5;
    if(row===0&&y===0)foundation(c,u,v,w,depth,yaw);
    // Mortar is never wider than the authored wall. Stone joints stay real.
    box(c,'mortar',u,v,cy,w,bh,depth*.76,yaw,.88,false);audit.mortarUnits++;
    stone(c,material,u,v,cy,w-.014,Math.max(.10,bh-.016),depth*(.96+rand()*.07),yaw,shade*(row===0?.90:1));
    if(cap&&bottom+bh>=y+limit-.055&&(!broken||rand()>.3)){
      stone(c,'cut',u,v,bottom+bh+.064,Math.max(.16,w-.018),.128,depth*1.18,yaw,.92);
      mossCap(c,u,v,bottom+bh+.128,Math.max(.16,w-.018),depth*1.18,yaw);
    }
  }
  audit.ruinWalls++;
 }
 function pier(c,u,v,w,d,h,{base=.0,cap=true,shade=.93,yaw=PI/4}={}){
   if(base===0)foundation(c,u,v,w,d,yaw);
   stone(c,'cut',u,v,base+.11,w,.22,d,yaw,shade);
   stone(c,'masonry',u,v,base+.33,w*.90,.22,d*.90,yaw,.88);
   const width=w*.77,dep=d*.77,rows=Math.max(1,Math.floor((h-.61)/.38));
   const step=(h-.61)/rows;
   for(let j=0;j<rows;j++)stone(c,'masonry',u,v,base+.46+step*(j+.5),width*(.98+.02*(j%2)),step-.015,dep,yaw,shade);
   if(cap){
     stone(c,'cut',u,v,base+h-.10,w*.96,.20,d*.96,yaw,1);
     stone(c,'cut',u,v,base+h+.045,w*1.03,.09,d*1.03,yaw,.95);
     mossCap(c,u,v,base+h+.09,w*1.03,d*1.03,yaw);
   }
 }
 // World-space rod/beam between u/v/y endpoints (cylinder default axis y).
 function link(c,geo,m,a,b,wx,wz=wx,s=.9,cast=true){
   const [ax,az]=UV(a[0],a[1]),[bx,bz]=UV(b[0],b[1]),p=new T.Vector3(ax,a[2],az),q=new T.Vector3(bx,b[2],bz),d=q.clone().sub(p);
   const length=d.length();if(length<.001)return;
   const key=c+'|'+geo+'|'+m+'|'+(cast?1:0);
   if(!bins.has(key))bins.set(key,{chunk:c,geo:G[geo],material:materials[m],entries:[],cast});
   tm.position.copy(p).add(q).multiplyScalar(.5);tm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());tm.scale.set(wx,length,wz);tm.updateMatrix();
   bins.get(key).entries.push({matrix:tm.matrix.clone(),shade:clampShade(s),tint:null});audit.pieces++;
 }
 // Two-center pointed arch uses intersecting arcs, producing real piers,
 // springing, arch crown and a void beneath. Semicircular arches follow
 // regular radius. Every wedge is a prism with front/back/intrados/extrados
 // and closed end surfaces; all UVs are authored metres.
 function archPoint(t,half,thickness,pointed){
   if(!pointed){const a=PI*(1-t),r=half+thickness;return [Math.cos(a)*r,Math.sin(a)*r];}
   const r=2*half+thickness;
   if(t<=.5){const end=Math.acos(-half/r),a=PI-(PI-end)*t*2;return [half+Math.cos(a)*r,Math.sin(a)*r];}
   const start=Math.acos(half/r),a=start*(2-2*t);return [-half+Math.cos(a)*r,Math.sin(a)*r];
 }
 function prismBuilder(){
   const p=[],uv=[],rgb=[];
   const tri=(a,b,c,tex,k)=>{for(const [j,v] of [[0,a],[1,b],[2,c]]){p.push(...v);uv.push(...tex[j]);rgb.push(k*.995,k,k*.965);}};
   const quad=(a,b,c,d,k,tex=null)=>{
     const t=tex??[[a[0],a[1]],[b[0],b[1]],[c[0],c[1]],[d[0],d[1]]];
     tri(a,b,c,[t[0],t[1],t[2]],k);tri(a,c,d,[t[0],t[2],t[3]],k);
   };
   const finish=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;};
   return {quad,finish};
 }
 function archGeometry(half,thickness,depth,segments,pointed,gap=true,innerOffset=0){
   const b=prismBuilder(),f=-depth*.5,z=depth*.5,r=half+innerOffset,segmentsEven=(segments%2===0||!pointed)?segments:segments+1;
   for(let j=0;j<segmentsEven;j++){
    const edge=gap?.012:0,lo=(j+edge)/segmentsEven,hi=(j+1-edge)/segmentsEven,k=gap?(.86+rand()*.20):1;
    const pp=(t,outer,w)=>{const a=archPoint(t,r,outer?thickness:0,pointed);return [a[0],a[1],w];};
    for(let n=0;n<2;n++){
     const l=lo+(hi-lo)*n*.5,h=lo+(hi-lo)*(n+1)*.5;
     const ilf=pp(l,false,f),ihf=pp(h,false,f),olf=pp(l,true,f),ohf=pp(h,true,f);
     const ilz=pp(l,false,z),ihz=pp(h,false,z),olz=pp(l,true,z),ohz=pp(h,true,z);
     // Positive/back and negative/front face winding.
     b.quad(ilf,olf,ohf,ihf,k);b.quad(ilz,ihz,ohz,olz,k);
     const ar=half*PI,innerUV=[[l*ar,0],[h*ar,0],[h*ar,depth],[l*ar,depth]];
     b.quad(ilf,ihf,ihz,ilz,k*.86,innerUV);
     b.quad(ohf,olf,olz,ohz,k*.94,[[h*ar,0],[l*ar,0],[l*ar,depth],[h*ar,depth]]);
    }
    const ilf=pp(lo,false,f),olf=pp(lo,true,f),ilz=pp(lo,false,z),olz=pp(lo,true,z);
    const ihf=pp(hi,false,f),ohf=pp(hi,true,f),ihz=pp(hi,false,z),ohz=pp(hi,true,z);
    b.quad(ilf,ilz,olz,olf,k*.82,[[0,0],[0,depth],[thickness,depth],[thickness,0]]);
    b.quad(ihf,ohf,ohz,ihz,k*.82,[[0,0],[thickness,0],[thickness,depth],[0,depth]]);
   }
   return b.finish();
 }
 function arch(c,u,v,spring,half,thickness,depth,{pointed=false,axis='u',segments=16,shade=1,bridge=false}={}){
   const yaw=axis==='u'?PI/4:-PI/4,M=matrixAt(u,v,spring,yaw,1,1,1);
   // Recessed continuous joint core prevents daylight through hairline seams.
   const core=archGeometry(half,thickness-.035,depth*.65,segments,pointed,false,.017);
   addCustom(c,'archMortar',core,M,.86);core.dispose();
   const g=archGeometry(half,thickness,depth,segments,pointed,true);
   addCustom(c,'arch',g,M,shade);g.dispose();audit.archRings++;audit.voussoirs+=segments;if(bridge)audit.bridgeArches++;
 }
 function banner(c,u,v,h,yaw,width=.78,height=1.92){
   const rows=10,cols=6,p=[],uv=[],co=[],ix=[];
   const lengths=[.90,1,.94,.86,.97,.88,.92];
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const s=i/cols,t=j/rows,x=(s-.5)*width,y=-t*height*lengths[i],z=.052*Math.sin(s*TAU*2.5+t*.9)*Math.sin(t*PI*.72)+.026*t*t;
     p.push(x,y,z);uv.push(s,t);const k=.78+.18*Math.sin(s*PI)**2+.06*Math.cos(t*9+s*11);co.push(k,k*.94,k*.90);
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,d=a+cols+1,e=d+1;ix.push(a,d,b,b,d,e);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(ix);g.computeVertexNormals();
   const M=matrixAt(u,v,h,yaw,1,1,1);addCustom(c,'cloth',g,M,1);g.dispose();
   // Original abstract sun emblem: eight irregular stitched radii and circle,
   // positioned just above cloth surface, without borrowing reference marks.
   const emblem=prismBuilder(),centre=[0,-height*.32,.083],rad=width*.15;
   for(let i=0;i<24;i++){
     const a=TAU*i/24,b=TAU*(i+1)/24;
     const q=(r,a)=>[centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a),centre[2]];
     emblem.quad(q(rad,a),q(rad,b),q(rad*.82,b),q(rad*.82,a),.93);
   }
   for(let j=0;j<8;j++){
     const a=TAU*j/8,cs=Math.cos(a),sn=Math.sin(a),l=rad*(j%2===0?1.82:1.48),w=.009;
     const q=(r,t)=>[centre[0]+cs*r-sn*t,centre[1]+sn*r+cs*t,centre[2]];
     emblem.quad(q(rad*1.13,-w),q(l,-w*.42),q(l,w*.42),q(rad*1.13,w),.86);
   }
   const eg=emblem.finish();addCustom(c,'emblem',eg,M,1,[1,1,.92]);eg.dispose();audit.banners++;
 }
 function ped(c,u,v,y){
  const w=.70;
  foundation(c,u,v,w,w,PI/4);
  stone(c,'cut',u,v,.105,w,.21,w,PI/4,.95);
  stone(c,'masonry',u,v,(y-.19-.21)*.5+.21,.55+.015,(y-.19-.21),.55,PI/4,.91);
  stone(c,'cut',u,v,y-.095,w*.92,.19,w*.92,PI/4,1);
 }
 function shortWallCap(c,u,v,y,w,d,yaw=PI/4){stone(c,'cut',u,v,y,w,.15,d,yaw,.98);}
 // ----------------------------------------------------------------------
 // West-side shrine, authentic open masonry niche, carved guardian and
 // low ruined arcades. Giant tree/root mass is owned by the forest module.
 // ----------------------------------------------------------------------
 const W='west',shU=-9.37,shV=-7.00;
 // Niche back plane outside the approach; full real stone volume.
 wall(W,-10.63,-8.58,-10.63,-5.42,0,3.05,.48,{broken:true,material:'masonry',shade:.9});
 wall(W,-10.63,-8.63,-9.15,-8.63,0,2.27,.47,{broken:true,cap:true});
 wall(W,-10.63,-5.37,-9.15,-5.37,0,2.35,.47,{broken:true,cap:true});
 // Stepped pedestal inside the nonwalkable shrine footprint.
 for(let i=0;i<3;i++){
   const u=-8.43-.25*i,h=.10+i*.10;stone(W,'cut',u,shV,h*.5,2.95-i*.16,h,.48,-PI/4,.93);
 }
 pier(W,-9.10,shV-1.25,.77,.80,1.92,{yaw:-PI/4});
 pier(W,-9.10,shV+1.25,.77,.80,1.92,{yaw:-PI/4});
 arch(W,-9.1,shV,1.90,.91,.32,1.00,{pointed:true,axis:'v',segments:14,shade:1});
 arch(W,-8.60,shV,1.90,.91,.115,.16,{pointed:true,axis:'v',segments:14,shade:.97});
 // Root-side stepped lateral buttresses integrated into the niche piers.
 for(const s of [-1,1]){
    stone(W,'cut',-9.62,shV+s*1.58,.26,.78,.52,.70,-PI/4,.89);
    stone(W,'masonry',-9.70,shV+s*1.55,.80,.56,.58,.53,-PI/4,.91);
    stone(W,'cut',-9.79,shV+s*1.52,1.25,.42,.32,.45,-PI/4,.97);
 }
 // Original robed stone guardian, visible as continuous carved volumes.
 // Hand-authored radial drapery, layered hood and shoulders, folded hands.
 const statueU=-9.93,statueV=-7,statueYaw=-PI/4,statueBase=.34;
 stone(W,'cut',statueU,statueV,.17,1.22,.34,1.16,statueYaw,1);
 const robe=new T.LatheGeometry([new T.Vector2(.38,0),new T.Vector2(.49,.12),new T.Vector2(.45,.35),new T.Vector2(.35,.69),new T.Vector2(.25,1.19),new T.Vector2(.29,1.36),new T.Vector2(.35,1.60),new T.Vector2(.24,1.75),new T.Vector2(.13,1.83)],24);
 const rp=robe.attributes.position;for(let i=0;i<rp.count;i++){let x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),a=Math.atan2(z,x),r=1+.075*Math.cos(a*9+.22*y)+.03*Math.sin(a*4-y*5);rp.setXYZ(i,x*r,y,z*r);}robe.computeVertexNormals();
 addCustom(W,'carved',robe,matrixAt(statueU,statueV,statueBase,statueYaw,1,1,1),.92);robe.dispose();
 const head=new T.SphereGeometry(.16,12,10);head.scale(.91,1.18,.88);addCustom(W,'carved',head,matrixAt(statueU+.015,statueV,statueBase+1.95,statueYaw,1,1,1),.82);head.dispose();
 const hood=new T.SphereGeometry(.235,16,10,-PI*.75,PI*1.5,0,PI*.80);hood.scale(1.01,1.22,1.12);addCustom(W,'carved',hood,matrixAt(statueU-.07,statueV,statueBase+1.98,statueYaw,1,1,1),.94);hood.dispose();
 // Shoulders, sleeves, bent forearms all anchored to the carved torso.
 for(const s of [-1,1]){
  put(W,'orb','cut',statueU-.025,statueV+s*.245,statueBase+1.63,.36,.32,.32,statueYaw,.89);
  link(W,'taper','cut',[statueU+.03,statueV+s*.31,statueBase+1.59],[statueU+.14,statueV+s*.38,statueBase+1.27],.27,.30,.94);
  link(W,'taper','cut',[statueU+.14,statueV+s*.38,statueBase+1.27],[statueU+.37,statueV+s*.085,statueBase+1.15],.20,.22,.9);
  put(W,'orb','cut',statueU+.38,statueV+s*.073,statueBase+1.14,.18,.19,.15,statueYaw,.85);
 }
 stone(W,'cut',statueU+.34,statueV,statueBase+1.08,.24,.36,.13,statueYaw,.90);
 // Worn halo of small brass petals behind head (original abstract sunburst).
 const halo=new T.TorusGeometry(.31,.016,6,24);addCustom(W,'bronzeDetail',halo,matrixAt(statueU-.19,statueV,statueBase+1.99,statueYaw,1,1,1),.8);halo.dispose();
 audit.shrineGuardians++;
 for(const a of anchors.shrines)ped(W,a.u,a.v,a.y);
 obstacle('shrine-grounded-niche',-10.90,-8.15,-9.0,-5.0);
 obstacle('shrine-brazier-plinth-a',-8.45,-7.60,-8.9,-8.0);
 obstacle('shrine-brazier-plinth-b',-8.45,-7.60,-6.10,-5.20);
 audit.landmarks.shrine={u:-9.1,v:shV,face:'+u',openingWidth:1.82,peakY:3.80};
 // West / camera edge ruins: low discontinuous rubble walls outside the
 // traversable base plus a credible arch fragment row beyond the practice court.
 wall(W,-10.58,-11.7,-10.58,-9.10,0,1.39,.63,{broken:true});
 wall(W,-10.58,-4.92,-10.58,2.80,0,1.62,.67,{broken:true});
 wall(W,-10.58,3.05,-10.58,6.25,0,1.15,.68,{broken:true});
 for(const v of [6.4,8.64,10.88,13.12])pier(W,-10.35,v,.81,.88,1.78,{yaw:-PI/4,shade:.91});
 for(const v of [7.52,9.76,12.0])arch(W,-10.35,v,1.72,.69,.28,.75,{axis:'v',segments:11,shade:.89});
 wall(W,-10.66,6.2,-10.66,8.7,0,.91,.47,{broken:true});
 wall(W,-10.65,10.1,-10.65,13.36,0,1.16,.47,{broken:true});
 obstacle('west-ruined-arcades',-10.95,-9.70,5.93,13.58);
 // Grounded broken pier bases and loose masonry outside path.
 for(let i=0;i<25;i++){const v=-11.4+rand()*24.9,u=-10.4-rand()*.72;
  rock(W,u,v,.08+rand()*.07,.28+rand()*.39,.18+rand()*.21,.25+rand()*.38);}
 // ----------------------------------------------------------------------
 // North fortified gate: named real masonry void, continuous structural
 // piers and attached buttresses. The onward exit is scenic beyond v18.
 // ----------------------------------------------------------------------
 const N='north',gU=7,gV=14;
 for(const s of [-1,1]){
  const u=gU+s*3.70;
  pier(N,u,gV,1.70,1.59,3.22,{shade:.91});
  // Raised courses extend from the impost into a short square spire.
  for(let j=0;j<3;j++)stone(N,'masonry',u+s*.20,gV,3.32+j*.37,.95,.35,1.02,PI/4,.93);
  stone(N,'cut',u+s*.20,gV,4.45,1.20,.20,1.21,PI/4,.97);
  for(const du of [-.36,.36])for(const dv of [-.36,.36])if(rand()>.16)
   stone(N,'cut',u+s*.20+du,gV+dv,4.69,.30,.28,.30,PI/4,.88+rand()*.13);
  // Narrow front molding, physically seated against pier; never blocks opening.
  for(const dv of [-.73,.73]){
   stone(N,'cut',u,gV+dv,1.56,.34,2.27,.14,PI/4,.95);
   stone(N,'cut',u,gV+dv,.43,.52,.20,.22,PI/4,.87);
  }
  stone(N,'masonry',u+s*.65,gV+.48,.28,.64,.55,.76,PI/4,.87);
  stone(N,'masonry',u+s*.58,gV+.43,.81,.50,.51,.67,PI/4,.88);
  stone(N,'cut',u+s*.50,gV+.36,1.2,.42,.27,.48,PI/4,.96);
 }
 arch(N,gU,gV,2.95,2.80,.56,1.04,{axis:'u',segments:20,shade:1});
 // Thin face archivolt bands, not a dark decal or an extra fake arch opening.
 arch(N,gU,gV-.46,2.95,2.80,.15,.20,{axis:'u',segments:20,shade:.96});
 arch(N,gU,gV+.46,2.95,2.80,.15,.20,{axis:'u',segments:20,shade:.94});
 // Carved center keystone and bronze sun crest seated on the crown.
 stone(N,'cut',gU,gV,6.42,.48,.36,.85,PI/4,1.02);
 const crestY=6.85,crestV=gV-.36;
 const tor=new T.TorusGeometry(.32,.045,8,20);tor.rotateX(PI);addCustom(N,'bronzeDetail',tor,matrixAt(gU,crestV,crestY,PI/4,1,1,1),.89);tor.dispose();
 for(let i=0;i<8;i++){const a=TAU*i/8,r=.32,L=(i%2===0?.57:.48);
  link(N,'cyl','bronze',[gU+Math.cos(a)*r,crestV,crestY+Math.sin(a)*r],
   [gU+Math.cos(a)*L,crestV,crestY+Math.sin(a)*L],.055,.055,.92);}
 // Oxblood banners anchored to actual iron rods on the face of each pier.
 for(const s of [-1,1]){
  const u=gU+s*3.70;link(N,'cyl','iron',[u-.54,gV-.92,3.03],[u+.54,gV-.92,3.03],.065,.065,.86);
  banner(N,u,gV-.96,2.99,PI/4,.82,1.94);
 }
 for(const a of anchors.gates)ped(N,a.u,a.v,a.y);
 obstacle('gate-west-pier',2.40,4.18,13.15,14.85);
 obstacle('gate-east-pier',9.82,11.60,13.15,14.85);
 obstacle('gate-west-light-plinth',2.89,3.71,12.24,13.06);
 obstacle('gate-east-light-plinth',10.29,11.11,12.24,13.06);
 audit.landmarks.gate={u:gU,v:gV,clearU:[4.20,9.80],springY:2.95,innerCrownY:5.75,crownY:6.31,crestY:7.42};
 wall(N,-10.25,14.70,2.42,14.70,0,2.28,.78,{broken:true,shade:.89});
 wall(N,11.58,14.65,13.65,14.65,0,1.65,.72,{broken:true,shade:.9});
 for(const u of [-9.6,-5.85,-1.8,1.73])pier(N,u,14.77,.91,.94,1.77,{shade:.90});
 // Back wall offsets and disconnected ruins outside play.
 wall(N,-10.3,14.82,-11.6,17.5,0,1.22,.64,{broken:true});
 wall(N,12.00,15.1,13.20,17.7,0,1.36,.70,{broken:true});
 // ----------------------------------------------------------------------
 // East ravine rim, actual under-deck arch and low stone parapets. Deck top
 // y=0 is supplied by the terrain module (actual playable union).
 // ----------------------------------------------------------------------
 const E='east',B='bridge';
 wall(E,10.39,-11.65,10.39,-1.75,0,.95,.53,{broken:true,course:.29});
 wall(E,10.40,5.70,10.40,13.65,0,.87,.53,{broken:true,course:.29});
 for(const v of [-10.94,-7.75,-5.25,-1.83,5.74,9.58,12.8]){
  pier(E,10.38,v,.62,.62,.92,{shade:.92});
 }
 for(const a of anchors.ravine){
  // Embed bowls on rim, but keep posts off the walkable centerline.
  ped(E,a.u,a.v,a.y);
 }
 obstacle('ravine-light-post-a',9.91,10.79,-3.69,-2.81);
 obstacle('ravine-light-post-b',9.91,10.79,6.86,7.74);
 // Bridge stone prism and full extruded arch. The annular opening spans
 // the scenically deep water; no visual geometry is used as gameplay collider.
 const bridgeU=13,bridgeV=2,spring=-3.0,half=2.48,thickness=.46;
 arch(B,bridgeU,bridgeV,spring,half,thickness,6.68,{axis:'u',segments:18,shade:.85,bridge:true});
 const sp=prismBuilder(),R=half+thickness,X=3.02,z0=-3.34,z1=3.34,top=-.09,NX=30;
 for(let i=0;i<NX;i++){
  const xa=-X+2*X*i/NX,xb=-X+2*X*(i+1)/NX;
  const minY=x=>Math.min(top,spring+Math.sqrt(Math.max(0,R*R-x*x))-.012);
  const a=minY(xa),b=minY(xb);if(top-Math.min(a,b)<.005)continue;
  // Fill over the extrados while leaving the entire inner arch opening free.
  sp.quad([xa,a,z0],[xa,top,z0],[xb,top,z0],[xb,b,z0],.91);
  sp.quad([xa,a,z1],[xb,b,z1],[xb,top,z1],[xa,top,z1],.92);
  sp.quad([xa,a,z0],[xb,b,z0],[xb,b,z1],[xa,a,z1],.83,[[xa,0],[xb,0],[xb,z1-z0],[xa,z1-z0]]);
  sp.quad([xa,top,z0],[xa,top,z1],[xb,top,z1],[xb,top,z0],.88,[[xa,0],[xa,z1-z0],[xb,z1-z0],[xb,0]]);
 }
 const spg=sp.finish();addCustom(B,'fill',spg,matrixAt(bridgeU,bridgeV,0,PI/4,1,1,1),1);spg.dispose();
 for(const u of [9.82,16.18]){
  for(let row=0;row<10;row++)for(let j=0;j<7;j++){
   stone(B,'masonry',u,bridgeV+(j-3)*.82,-3.63+row*.36,.94,.345,.80,PI/4,.80+.1*rand());
  }
  for(const v of [bridgeV-3.14,bridgeV+3.14])for(let row=0;row<10;row++){
   put(B,'b'+(row%3),'masonry',u,v,-3.63+row*.36,.94,.345,.66,PI/4,.86);
   audit.stoneBlocks++;audit.foundationStones++;
  }
 }
 // Long low bridge parapets face the water; inside edges v=-1/+5 remain
 // outside the full 6m traversable deck. Caps and posts are conservative.
 for(const v of [-1.34,5.34]){
   // Actual bridge side coping beam under rail base: top is flush, width
   // extends exterior only. The wider visible arch now carries this beam.
   for(let j=0;j<9;j++){
    put(B,'b'+(j%3),'cut',10.04+j*.74,v,-.13,.74,.26,.66,PI/4,.94);audit.stoneBlocks++;audit.foundationStones++;
   }
   wall(B,9.97,v,16.03,v,0,.63,.43,{broken:false,cap:false,course:.29});
   for(let j=0;j<9;j++){
     const u=10.04+j*.74,y=.65+.055*Math.sin(PI*j/8);
     stone(B,'cut',u,v,y,.72,.145,.54,PI/4,.97);
   }
   for(const u of [10.14,12.02,13.98,15.86]){
    pier(B,u,v,.56,.56,.82,{shade:.97});audit.bridgeRailPosts++;
   }
 }
 obstacle('bridge-lower-parapet',9.65,16.35,-1.63,-1.03);
 obstacle('bridge-upper-parapet',9.65,16.35,5.03,5.63);
 audit.landmarks.bridge={u:[10,16],v:[-1,5],deckTop:0,innerSpan:4.96,springY:spring,outerCrownY:spring+half+thickness,railPostMaxY:.91};
 // Lookout edge low stone fragments preserve a coherent barrier silhouette.
 wall(E,20.43,-3.10,20.43,7.20,0,.91,.57,{broken:true,course:.31});
 wall(E,16.25,-3.43,20.34,-3.43,0,.84,.56,{broken:true,course:.31});
 wall(E,16.25,7.43,20.30,7.43,0,.95,.57,{broken:true,course:.31});
 for(const v of [-3.12,.10,3.40,7.12])pier(E,20.42,v,.67,.67,1.0,{shade:.91});
 // ----------------------------------------------------------------------
 // Foreground sheltered ruin: near side intentionally low, never a full
 // obstructive facade. Scattered rubble follows outer wall rather than path.
 // ----------------------------------------------------------------------
 const S='south';
 wall(S,-10.12,-12.60,-5.9,-12.60,0,.93,.62,{broken:true,course:.30});
 wall(S,-5.2,-12.61,-1.75,-12.61,0,.64,.57,{broken:true,course:.30});
 wall(S,1.6,-12.63,6.20,-12.63,0,.74,.56,{broken:true,course:.29});
 wall(S,6.29,-12.58,10.24,-12.58,0,1.02,.59,{broken:true,course:.30});
 for(const u of [-10.02,-5.95,1.65,6.30,10.18])pier(S,u,-12.62,.65,.65,.96,{shade:.9});
 audit.nearWallsMaxY=1.15;
 for(let i=0;i<36;i++)rock(S,-10+rand()*20,-12.5-rand()*.75,.06+rand()*.13,.26+rand()*.55,.14+rand()*.22,.23+rand()*.46);
 // ----------------------------------------------------------------------
 // Far damaged watchtower. Masonry footings, broken walls and supported
 // timber floor/rack: no floating cage or full intact rooftop. Outside play.
 // ----------------------------------------------------------------------
 const F='far',tu=8.15,tv=22.4;
 foundation(F,tu,tv,5.45,5.35,PI/4);
 stone(F,'cut',tu,tv,-.28,5.56,.56,5.44,PI/4,.89);
 stone(F,'masonry',tu,tv,.19,5.15,.38,5.05,PI/4,.91);
 wall(F,tu-2.40,tv-2.40,tu-2.40,tv+2.40,.38,5.38,.80,{broken:true,course:.41});
 wall(F,tu+2.40,tv-2.40,tu+2.40,tv+2.40,.38,4.67,.80,{broken:true,course:.41});
 wall(F,tu-2.40,tv+2.40,tu+2.40,tv+2.40,.38,5.90,.80,{broken:true,course:.41});
 // Front wall has true lower portal void under original arch.
 wall(F,tu-2.4,tv-2.4,tu-1.25,tv-2.4,.38,3.16,.80,{broken:true});
 wall(F,tu+1.25,tv-2.4,tu+2.4,tv-2.4,.38,2.94,.80,{broken:true});
 pier(F,tu-1.15,tv-2.36,.73,.78,1.82,{base:.38,shade:.88});
 pier(F,tu+1.15,tv-2.36,.73,.78,1.82,{base:.38,shade:.88});
 arch(F,tu,tv-2.4,2.17,.78,.32,.79,{axis:'u',segments:13,shade:.91});
 // Square upper partial timber floor visibly seats on stone beams and walls.
 for(let i=0;i<8;i++){
   const v=tv-1.87+i*.49;
   link(F,'b1','timber',[tu-2.19,v,2.87],[tu+2.18,v,2.87],.19,.22,.82+rand()*.13);
   if(i%3!==1)box(F,'timber',tu,v,3.03,4.17,.11,.42,PI/4,.88+rand()*.14);
 }
 // Real structural column bases on remaining wall/deck connections.
 for(const a of [[tu-1.96,tv-1.94,3.0,6.72],[tu+1.96,tv-1.94,3.0,6.18],[tu-1.96,tv+1.94,3.0,7.05],[tu+1.96,tv+1.94,3.0,6.50]]){
  link(F,'b1','timber',[a[0],a[1],a[2]],[a[0],a[1],a[3]],.24,.26,.83);
 }
 link(F,'b2','timber',[tu-1.96,tv-1.94,6.68],[tu-1.96,tv+1.94,7.05],.22,.23,.89);
 link(F,'b1','timber',[tu-1.96,tv+1.94,7.02],[tu+1.96,tv+1.94,6.50],.23,.23,.87);
 link(F,'b0','timber',[tu+1.96,tv+1.94,6.45],[tu+1.96,tv-1.94,6.15],.24,.22,.9);
 link(F,'b0','timber',[tu-1.96,tv-1.94,4.05],[tu-1.96,tv+1.94,6.45],.18,.20,.83);
 link(F,'b1','timber',[tu+1.96,tv-1.94,6.05],[tu+1.96,tv+1.94,4.12],.17,.20,.85);
 // Missing roof; surviving sloped beams sit on upper posts and tie to a
 // partial ridge beam. Fallen timber ends show in scene rather than float.
 link(F,'b0','timber',[tu-1.96,tv+1.94,7.02],[tu,tv+1.94,7.72],.20,.20,.82);
 link(F,'b0','timber',[tu+1.96,tv+1.94,6.50],[tu,tv+1.94,7.72],.20,.20,.85);
 link(F,'b1','timber',[tu,tv+1.94,7.72],[tu,tv+.42,7.51],.18,.22,.88);
 for(const a of [[tu-2.8,tv-1.4,.25,tu-4.1,tv-.1,.13],[tu+2.25,tv-.8,1.82,tu+4,tv-2.8,.16],[tu-2.15,tv+2.4,2.6,tu-4.2,tv+1.9,.19]]){
  link(F,'b0','timber',[a[0],a[1],a[2]],[a[3],a[4],a[5]],.20,.24,.88);
 }
 for(let i=0;i<68;i++){
   const a=rand()*TAU,r=2.7+rand()*2.2,u=tu+Math.cos(a)*r,rawV=tv+Math.sin(a)*r;
   const v=u>3.6&&u<10.4?Math.max(19.0,rawV):rawV;
   rock(F,u,v,.1+rand()*.21,.34+rand()*.56,.22+rand()*.44,.36+rand()*.60);
 }
 // End-of-region broken rubble visible beyond the gate without placing
 // an invisible barrier through the middle of the traversable court.
 // Scenic continuation beyond v18: supported paving makes the rubble
 // visibly grounded without extending the playable collision union.
 foundation(F,7,18.70,5.80,1.34,PI/4);
 for(let j=0;j<8;j++)put(F,'b'+(j%3),'cut',4.32+j*.76,18.70,-.045,.74,.09,1.30,PI/4,.88);
 for(let i=0;i<15;i++)rock(F,4.1+i*.42,19.08+rand()*.23,.15+rand()*.20,.48+rand()*.37,.31+rand()*.40,.52+rand()*.46,undefined,.87,false);
 link(F,'b1','timber',[4.3,19.1,.26],[9.6,19.3,.31],.26,.28,.82);
 audit.watchtowerHeight=7.85;audit.landmarks.watchtower={u:tu,v:tv,maxY:audit.watchtowerHeight,beyondGate:true};
 // ----------------------------------------------------------------------
 // Compile static instanced batches. All bins are bounded spatial sectors,
 // so dense architecture does not require one Mesh per visible stone.
 // ----------------------------------------------------------------------
 for(const [key,b] of bins){
  if(b.material.userData.eclipsePhotoSurface?.metric)configureEclipsePhotoGeometry(T,b.geo);
  const mesh=new T.InstancedMesh(b.geo,b.material,b.entries.length);mesh.name='Ironroot '+key;mesh.userData.ironrootSector=b.chunk;
  for(let i=0;i<b.entries.length;i++){
   const {matrix,shade:s,tint}=b.entries[i];mesh.setMatrixAt(i,matrix);
   const t=tint??[1,.99,.965];mesh.setColorAt(i,col.setRGB(s*t[0],s*t[1],s*t[2]));
  }
  mesh.castShadow=b.cast;mesh.receiveShadow=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);batches.push(mesh);
  const triangles=(b.geo.index?.count??b.geo.getAttribute('position').count)/3*b.entries.length;
  audit.mainTriangles+=triangles;if(b.cast)audit.shadowTriangles+=triangles;audit.instances+=b.entries.length;
 }
 for(const [key,b] of custom){
   const combined=mergeGeometries(b.geometries,false);
   if(!combined)throw Error('Ironroot custom geometry merge failed: '+key);
   for(const g of b.geometries)g.dispose();
   combined.computeBoundingBox();combined.computeBoundingSphere();
   const mesh=new T.Mesh(combined,b.material);mesh.name='Ironroot custom '+key;mesh.userData.ironrootSector=b.chunk;
   mesh.castShadow=b.cast;mesh.receiveShadow=true;group.add(mesh);batches.push(mesh);
   const triangles=(combined.index?.count??combined.getAttribute('position').count)/3;
   audit.mainTriangles+=triangles;if(b.cast)audit.shadowTriangles+=triangles;audit.instances++;audit.customBatches++;
 }
 audit.batches=batches.length;audit.colliderCount=colliders.length;audit.ownsAtlas=ownsAtlas;
 group.updateMatrixWorld(true);
 return {group,materials,colliders,anchors,atlas:atlases,textureReady:atlases.ready,
   applyPending(onTexture){return ownsAtlas?atlases.applyPending(onTexture):false;},
   textureStats:()=>atlases.stats(),batches,audit,
   // Explicit caller-owned shared atlas option; static architecture does not
   // advance gameplay clocks or request per-frame update work.
   ownsAtlas,update(){}};
}
