import {makeEclipseBrazierFx} from './eclipse-brazier-fx.js';
import {addEclipseArchitecture} from './eclipse-architecture.js';
// Iron Arena / Eclipse Crucible. Everything in the movement disc is flush decoration.
import {makeEclipseFloor} from './eclipse-floor.js';
import {createEclipsePhotoAtlases,applyEclipsePhotoSurface,configureEclipsePhotoGeometry} from './eclipse-photo-materials.js';
export function makeArena(T, scene) {
 const group=new T.Group(); group.name='Eclipse Crucible • moonlit mechanical coliseum'; scene.add(group);
 const TAU=Math.PI*2, COUNT=20;
 let seed=5571429;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const nois=(x,y)=>{let n=Math.imul(x+94,374761393)^Math.imul(y+307,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 function surface(kind,base) {
   const c=document.createElement('canvas');c.width=c.height=128;
   const g=c.getContext('2d'), d=g.createImageData(128,128);
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=x/128,v=y/128,k=(x+y*128)*4,hash=nois(x,y);
    const tides=Math.sin((u*2+v)*TAU)*3+Math.cos((u*5-v*3)*TAU)*4+Math.sin((v*4-u)*TAU)*6;
    let detail=kind==='timber'?Math.sin(u*TAU*27+Math.sin(v*TAU*2)*.9)*6+Math.sin((u+.004*Math.sin(v*TAU*3))*TAU*67)*4:
      kind==='rust'?Math.pow(Math.abs(Math.sin((u*3+v*2)*TAU)*Math.sin((v*5-u*4)*TAU)),2)*34-9:
      kind==='slag'?Math.pow(hash,7)*34-5:Math.sin((v*6+.12*Math.sin(u*TAU*2))*TAU)*5.2;
    for(let q=0;q<3;q++)d.data[k+q]=base[q]+tides+detail+(hash-.5)*18;d.data[k+3]=255;
   }
   g.putImageData(d,0,0);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
 }
 const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.8,...props});
 const cloth=surface('timber',[130,121,119]); cloth.name='eclipse original cloth weave';
 const lime=material(0xc2c0bb,{name:'Eclipse · chipped cut-stone coping',roughness:.88});
 const dark=material(0xa6aaae,{name:'Eclipse · bonded dark stone wall',roughness:.94});
 const photographed=material(0xa5a8ab,{name:'Eclipse · weathered carved ashlar',roughness:.90});
 const rust=material(0xbc967d,{name:'Eclipse · oxidized forged iron',metalness:.86,roughness:.87});
 const iron=material(0xaeb3ba,{name:'Eclipse · worn blued steel',metalness:.94,roughness:.65,envMapIntensity:1.20});
 const brass=material(0xf1cc94,{name:'Eclipse · worn bronze hardware',metalness:.72,roughness:.59,envMapIntensity:1.28});
 // Guardians are ceremonial cast rather than black, so their silhouette
 // should read against the basalt piers. Retain scanned wear/roughness,
 // with controlled alloy base color independent of the uncalibrated dark scan.
 const sentinelSteel=material(0xbcc0c1,{name:'Eclipse · sentinel tarnished silver alloy',metalness:.49,roughness:.61,envMapIntensity:1.13});
 const sentinelBronze=material(0xbfa476,{name:'Eclipse · sentinel antique bronze edging',metalness:.54,roughness:.59,envMapIntensity:1.16});
 const clay=material(0x9d4756,{name:'Eclipse · old crimson cloth',map:cloth,roughness:.96});
 const lamp=material(0xff9440,{emissive:0xff6225,emissiveIntensity:1.75,roughness:.58});
 const coals=material(0x201515,{roughness:.96,emissive:0xa33512,emissiveIntensity:.24});
 const weatheredArches=lime.clone();weatheredArches.name='Eclipse · scalloped voussoir stone';weatheredArches.color.setHex(0xb2b2b1);weatheredArches.vertexColors=true;
 // Court maps requested first, before the larger architecture queue.
 const floor=makeEclipseFloor(T,group);
 const atlases=createEclipsePhotoAtlases(T,['masonry','cutstone','iron']);
 const metric=(m,id,normal,ao,metalMap=false)=>applyEclipsePhotoSurface(m,atlases,id,{metric:true,normal,ao,metalMap});
 metric(dark,'masonry',.95,.85);
 metric(photographed,'cutstone',.68,.76);metric(lime,'cutstone',.74,.68);metric(weatheredArches,'cutstone',.86,.85);
 metric(rust,'iron',.58,.70,true);metric(iron,'iron',.46,.55,true);metric(brass,'iron',.32,.4,false);
 metric(sentinelSteel,'iron',.42,.37,false);
 metric(sentinelBronze,'iron',.30,.37,false);
 // Muted alloy midtones without erasing the genuine oxidation pattern:
 // reuse the shared photo texture and remap its linear luminance in the
 // existing albedo sample. This adds no map, draw or sample.
 function antiqueAlloy(m){
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.userData.eclipsePhotoSurface.colorSource='scan luminance over original aged alloy base color';
   m.customProgramCacheKey=()=>key+'|sentinel-antique-alloy-v1';
   m.onBeforeCompile=function(shader,renderer){
     prior.call(this,shader,renderer);
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       #ifdef USE_MAP
         vec4 alloyTexel=texture2D(map,vMapUv);
         float alloyLuma=dot(alloyTexel.rgb,vec3(.2126,.7152,.0722));
         diffuseColor.rgb*=clamp(.24+1.30*alloyLuma,.24,.76);
         diffuseColor.a*=alloyTexel.a;
       #endif
     `);
   };
 }
 antiqueAlloy(sentinelSteel);antiqueAlloy(sentinelBronze);
 const textureReady=Promise.all([atlases.ready,floor.textureReady]);
 const texAudit={source:atlases.profile==='toolkit'
  ?'ToolKit PBR · Poly Haven CC0 Slab Tiles and Stone Brick Wall 001 high-detail scans, ambientCG CC0 Metal015 inlay; prior Rock Boulder Dry/Rusty Metal 04 retained (TOOLKIT-PBR-SOURCES.json and ECLIPSE-PHOTO-SOURCES.json)'
  :'Poly Haven CC0 photo-derived PBR (Stone Brick Wall 001, Rock Boulder Dry, Rusty Metal 04, Large Floor Tiles 02; see ECLIPSE-PHOTO-SOURCES.json)',
  get maps(){return atlases.stats()},get floor(){return floor.audit.floor},get detail(){return atlases.stats().loaded+'/9 architecture maps applied; '+floor.audit.detail},
  get floorMaps(){return floor.textureStats()}};
 function applyBakedFloor(onTexture){
   if(floor.applyPending(onTexture))return true;
   return atlases.applyPending(onTexture);
 }
 const B=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.5,1,12), tapered=new T.CylinderGeometry(.31,.48,1,12), shaft=new T.CylinderGeometry(.38,.46,1,12);
 const chips=new T.IcosahedronGeometry(1,0);
 const d=new T.Object3D(), clr=new T.Color(), bins=new Map();
 function put(geometry,mat,x,y,z,w,h,q,ry=0,shade=1,flags='r',rx=0,rz=0,ground=false) {
   const id=geometry.id+'/'+mat.id+'/'+flags;
   if(!bins.has(id))bins.set(id,{geometry,mat,flags,entries:[]});
   d.position.set(x,y,z);d.rotation.set(rx,ry,rz);d.scale.set(w,h,q);d.updateMatrix();
   if(ground) {
      const a=geometry.attributes.position, e=d.matrix.elements;
      let low=Infinity;
      for(let i=0;i<a.count;i++)low=Math.min(low,e[1]*a.getX(i)+e[5]*a.getY(i)+e[9]*a.getZ(i));
      e[13]=-.017-low;
   }
   bins.get(id).entries.push([d.matrix.clone(),shade]);
 }
 function at(geo,mat,a,x,y,z,w,h,q,shade=.95+rand()*.12,flags='r',pitch=0,roll=0){
    const sa=Math.sin(a),ca=Math.cos(a);put(geo,mat,x*ca+z*sa,y,z*ca-x*sa,w,h,q,a,shade,flags,pitch,roll);
 }
 function arch(inner,outer,depth,crown,sections=11){
   const pos=[],norm=[],uv=[],color=[];
   function append(shape,d,tint,offset=0){
    const g=new T.ExtrudeGeometry(shape,{steps:1,curveSegments:3,depth:d,bevelEnabled:false});
    g.translate(0,0,-d*.5+offset);
    pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
    for(let k=0;k<g.attributes.position.count;k++)color.push(tint,tint*.976,tint*.934);
    g.dispose();
   }
   for(let j=0;j<sections;j++){
    const low=Math.PI*j/sections+.008,high=Math.PI*(j+1)/sections-.008;
    const s=new T.Shape();
    s.moveTo(inner*Math.cos(low),inner*Math.sin(low));s.lineTo(outer*Math.cos(low),outer*Math.sin(low));
    s.absarc(0,0,outer,low,high,false);s.lineTo(inner*Math.cos(high),inner*Math.sin(high));s.absarc(0,0,inner,high,low,true);s.closePath();
    const tint=j===Math.floor(sections/2)?1.18:.86+(j%5)*.047;
    append(s,depth,tint);
   }
   // A recessed masonry spandrel bridges the arch into its load beam.
   // The shell belongs in the same instanced batch as the fitted stones.
   const fill=new T.Shape(), r=outer-.067;
   fill.moveTo(-outer-.02,-.045);
   fill.lineTo(-r,-.045);
   for(let j=0;j<=24;j++){
     const a=Math.PI*(1-j/24);
     fill.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }
   fill.lineTo(r,-.045);fill.lineTo(outer+.02,-.045);
   fill.lineTo(outer+.02,crown);fill.lineTo(-outer-.02,crown);fill.closePath();
   append(fill,depth*.71,.81,depth*.09);
   const g=new T.BufferGeometry();
   for(const [k,a] of Object.entries({position:pos,normal:norm,uv,color}))g.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));
   return g;
 }
 // Eclipse floor is constructed in four batches by makeEclipseFloor.
 const eclipse=addEclipseArchitecture(T,{at,B,cylinder,tapered,shaft,chips,arch,material,rand,
   materials:{dark,photographed,lime,weatheredArches,iron,rust,brass,clay,lamp,coals,sentinelSteel,sentinelBronze}});
 const furnaceLights=eclipse.furnaceLights;
 const flameFx=makeEclipseBrazierFx(T,group,eclipse.flameEmitters);
 // Rubble and slag stay beyond the 18m disc and share a small instanced mesh.
 for(let i=0;i<102;i++){
   const a=rand()*TAU, r=18.82+rand()*1.3,h=.06+rand()*.16,w=.11+.26*rand();
   put(chips,i%4===0?rust:dark,Math.sin(a)*r,h*.6,Math.cos(a)*r,w,h,w*(.7+rand()*.4),a,.76+rand()*.31,'r',rand()*.72,rand()*.68,true);
 }
 let mainTriangles=floor.audit.mainTriangles+flameFx.triangles,shadowTriangles=floor.audit.shadowTriangles;
 let instances=floor.audit.instances+flameFx.count;
 for(const {geometry,mat,flags,entries} of bins.values()){
   if(mat.userData.eclipsePhotoSurface?.metric)configureEclipsePhotoGeometry(T,geometry);
   const m=new T.InstancedMesh(geometry,mat,entries.length);
   m.name=geometry.name||'Eclipse Crucible masonry / fixtures';
   for(let i=0;i<entries.length;i++){
    const [matrix,s]=entries[i];
    m.setMatrixAt(i,matrix);m.setColorAt(i,clr.setRGB(s,s*(.984+i%3*.011),s*(.969+i%4*.012)));
   }
   m.receiveShadow=flags.includes('r');m.castShadow=flags.includes('s');m.computeBoundingSphere();group.add(m);
   const n=(geometry.index?.count??geometry.attributes.position.count)*m.count/3;
   mainTriangles+=n;if(m.castShadow)shadowTriangles+=n;instances+=m.count;
 }
 for(const [a,x,y,r] of furnaceLights){
   const l=new T.PointLight(0xffa060,29,6.1,2);l.position.set(x*Math.cos(a)+r*Math.sin(a),y,r*Math.cos(a)-x*Math.sin(a));group.add(l);
 }
 // Restrained ember drift over the perimeter, no transparent sheets or lights in the play area.
 const sparkGeometry=new T.BufferGeometry(), count=56, sparks=new Float32Array(count*3), phases=[];
 for(let i=0;i<count;i++){
   const a=TAU*(i%10)/10+(rand()-.5)*.071, r=18.9+rand()*.65;
   sparks[i*3]=Math.sin(a)*r;sparks[i*3+1]=.95+rand()*2.05;sparks[i*3+2]=Math.cos(a)*r;
   phases.push(rand()*TAU);
 }
 sparkGeometry.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
 const particles=new T.Points(sparkGeometry,new T.PointsMaterial({color:0xff7e44,size:.038,opacity:.42,transparent:true,depthWrite:false}));
 group.add(particles);
 let frame=0;
 return {radius:18,group,applyBakedFloor,textureReady,textureStats:()=>({architecture:atlases.stats(),floor:floor.textureStats()}),audit:{masonry:'stepped cavea, monumental gate and winches, sentinel sculptures, upper arcades and grounded rubble',architecture:eclipse.features,bays:COUNT,batchCount:bins.size+2+floor.audit.batchCount,instances,mainTriangles,shadowTriangles,floorY:0,texture:texAudit,style:'Eclipse Crucible',floor:floor.audit,ambientFlameCards:flameFx.count},update(t){
  flameFx.update(t);
  if(++frame%4!==0)return;
  const attr=sparkGeometry.attributes.position;
  for(let i=0;i<count;i++){
    const j=i*3;attr.setXYZ(i,sparks[j]+.15*Math.cos(t*.47+phases[i]),sparks[j+1]+.23*Math.sin(t*.7+phases[i]),sparks[j+2]+.13*Math.sin(phases[i]+t*.4));
  }
  attr.needsUpdate=true;
 }};
}
