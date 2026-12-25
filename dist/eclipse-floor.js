import {createEclipsePhotoAtlases,applyEclipsePhotoSurface,eclipseMaterialProfile} from './eclipse-photo-materials.js';
// Eclipse Crucible: original basalt flagstones, mechanically engraved
// sun/laurel seal and a flush drainage rim. All decoration is non-solid.
// Geometry stays below 0.025 m and shares world-space UVs at one repeat/4m.
export function makeEclipseFloor(T,group) {
 const TAU=Math.PI*2, floorY=-.012, radius=26, batches=[];
 const profile=eclipseMaterialProfile(),toolkit=profile==='toolkit';
 const audit={floorY:0,radius:18,floor:'neutral PBR placeholders',detail:'3 neutral floor maps and 1 metal map',mapUploads:0,
   mainTriangles:0,shadowTriangles:0,batchCount:0,instances:0,highestY:0,emissive:0,materials:4};
 const atlas=createEclipsePhotoAtlases(T,toolkit?['floor','inlay']:['floor'],{profile});
 let metalPending=null,metalState='placeholder';
 let metal=null,metalReady=Promise.resolve();
 if(!toolkit){
   const c=document.createElement('canvas');c.width=c.height=2;const ctx=c.getContext('2d'),pixels=ctx.createImageData(2,2);
   for(let i=0;i<4;i++)pixels.data.set([183,182,181,255],i*4);ctx.putImageData(pixels,0,0);
   metal=new T.CanvasTexture(c);metal.wrapS=metal.wrapT=T.RepeatWrapping;metal.colorSpace=T.SRGBColorSpace;
   metal.name='eclipse-metal-color.webp';metal.minFilter=T.LinearMipmapLinearFilter;metal.anisotropy=8;
   metalReady=typeof Image!=='undefined'&&typeof document!=='undefined'?new Promise(resolve=>{
     metalState='loading';
     new T.TextureLoader().load(new URL('./lighting/eclipse-metal-color.webp',import.meta.url).href,t=>{
       if(t.image){metalPending=t.image;metalState='decoded';}else metalState='failed';
       t.dispose();resolve();
     },undefined,()=>{metalState='failed';resolve();});
   }):Promise.resolve();
 }
 const textureReady=Promise.all([atlas.ready,metalReady]);
 function textureStats(){return toolkit?atlas.stats():{...atlas.stats(),metal:metalState};}
 function applyPending(onTexture){
   const applied=atlas.applyPending(onTexture);
   if(applied){audit.mapUploads++;const stats=atlas.stats();audit.detail=stats.loaded+'/'+stats.total+' aligned '+(toolkit?'floor and metal inlay PBR':'scanned floor')+' maps ready';if(stats.states['floor-color']==='applied')audit.floor=toolkit?'2048px scanned irregular slate · 2.37m physical repeat':'1024px photo-derived wet slate flagstone';return true;}
   if(metalPending){const old=metal,next=new T.Texture(metalPending);next.name=old.name;next.colorSpace=old.colorSpace;next.wrapS=old.wrapS;next.wrapT=old.wrapT;next.minFilter=old.minFilter;next.anisotropy=old.anisotropy;next.needsUpdate=true;metal=next;steel.map=next;steel.needsUpdate=true;old.dispose();metalPending=null;onTexture?.(next);metalState='applied';audit.mapUploads++;return true;}
   return false;
 }
 const basalt = new T.MeshStandardMaterial({name:'Eclipse · wet volcanic flagstones',color:toolkit?0xb5b7bb:0xa2a9b2,roughness:toolkit?.92:.73,metalness:toolkit?0:.035,envMapIntensity:toolkit?1.06:1.12});
 const quartz = new T.MeshStandardMaterial({name:'Eclipse · aged mineral inlay',color:0xf5e7d1,roughness:.81,metalness:.08,envMapIntensity:1.02,vertexColors:true});
 applyEclipsePhotoSurface(basalt,atlas,'floor',{normal:toolkit?1.22:1.08,ao:toolkit?.80:.83});
 if(toolkit){
  // Stable world-UV microclimate variation breaks identical scan brightness
  // repeats, without adding another texture lookup, pass or baked shadows.
  basalt.customProgramCacheKey=()=> 'eclipse-slate-toolkit-patina-v1';
  basalt.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     #ifdef USE_MAP
       vec2 epMacro=vMapUv;
       float epWeather=0.97+0.058*sin(epMacro.x*1.67+epMacro.y*0.57)*sin(epMacro.y*1.19-epMacro.x*0.31)+0.032*sin(epMacro.x*0.63-epMacro.y*2.12);
       diffuseColor.rgb*=epWeather;
     #endif
   `);
  };
 }
 // Aged tesserae need their own reflectance rather than identical dark
 // basalt multiplied by pigment. Reuse the scan's linear luminance for
 // patina (no new map or fetch); lift its reflectance between .26 and .74,
 // preserving photographed mottling and joint weathering. No emittance.
 applyEclipsePhotoSurface(quartz,atlas,'floor',{normal:.49,ao:.34});
 quartz.userData.eclipsePhotoSurface.colorSource='scan luminance remapped to aged mineral patina over original vertex colors';
 quartz.customProgramCacheKey=()=> 'eclipse-mineral-patina-v1';
 quartz.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #ifdef USE_MAP
       vec4 mineralTexel = texture2D( map, vMapUv );
       float mineralLuma = dot(mineralTexel.rgb,vec3(.2126,.7152,.0722));
       float mineralPatina = clamp(.27+1.40*mineralLuma,.26,.74);
       diffuseColor.rgb *= mineralPatina;
       diffuseColor.a *= mineralTexel.a;
     #endif
   `);
 };
 const steel = new T.MeshStandardMaterial({name:'Eclipse · oxidized iron and bronze inlay',color:0xf0d9bc,map:metal,
    roughness:toolkit?.76:.39,metalness:toolkit?.86:.48,envMapIntensity:toolkit?1.22:1.25,vertexColors:true});
 if(toolkit)applyEclipsePhotoSurface(steel,atlas,'inlay',{uvMetres:2,normal:.62,ao:.55,metalMap:true});
 const shadow = new T.MeshStandardMaterial({name:'Eclipse · drainage shadow seams',color:0x151922,roughness:.97,metalness:0});
 const materials=[basalt,quartz,steel,shadow];
 const mat4=new T.Matrix4();
 function add(g,m,name){
  g.userData.arenaSurface='floor';g.computeBoundingBox();
  const mesh=new T.InstancedMesh(g,m,1);mesh.name=name;
  mesh.setMatrixAt(0,mat4);mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=false;
  group.add(mesh);batches.push(mesh);audit.batchCount++;audit.instances++;
  audit.mainTriangles+=(g.index?.count??g.getAttribute('position').count)/3;
  audit.highestY=Math.max(audit.highestY,g.boundingBox.max.y);
  return mesh;
 }
 const disk=new T.CircleGeometry(radius,192);disk.rotateX(-Math.PI/2);disk.translate(0,floorY,0);
 const uv=disk.attributes.uv,p=disk.attributes.position;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/4,-p.getZ(i)/4);
 add(disk,basalt,'Eclipse floor / seamless basalt court');
 // One tightly batched surface buffer per material. Triangle winding faces up.
 function painter(material,name,uvScale=4){
  const pos=[],norm=[],tex=[],rgb=[];
  const tint=new T.Color();
  function tri(a,b,c,col,shade=1){
   const cross=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
   if(Math.abs(cross)<1e-10)return;
   if(cross<0)[b,c]=[c,b];
   tint.setHex(col).multiplyScalar(shade);
   for(const q of [a,b,c]){
    const [x,z,y]=q;pos.push(x,y,z);norm.push(0,1,0);tex.push(x/uvScale,-z/uvScale);rgb.push(tint.r,tint.g,tint.b);
   }
  }
  const polar=(r,a,y)=>[Math.sin(a)*r,Math.cos(a)*r,y];
  function quad(a,b,c,d,color,s=1){tri(a,b,c,color,s);tri(a,c,d,color,s);}
  function annulus(inner,outer,a,b,y,col,n=60,s=1){
   for(let j=0;j<n;j++){
    const l=a+(b-a)*j/n,h=a+(b-a)*(j+1)/n;
    quad(polar(inner,l,y),polar(outer,l,y),polar(outer,h,y),polar(inner,h,y),col,s);
   }
  }
  function circle(r,y,col,n=96){for(let j=0;j<n;j++)tri([0,0,y],polar(r,TAU*j/n,y),polar(r,TAU*(j+1)/n,y),col);}
  function band(inner,outer,y,col,n=144){annulus(inner,outer,0,TAU,y,col,n);}
  function leaf(r,a,sign,y,col,shade=1){
    // A tapered laurel leaf leans outwards along its arc. Two tone halves
    // represent worn silver, with a short, subtle center ridge.
    const cx=Math.sin(a)*r,cz=Math.cos(a)*r;
    const radial=[Math.sin(a),Math.cos(a)],tangent=[Math.cos(a)*sign,-Math.sin(a)*sign];
    const ux=radial[0]*.72+tangent[0]*.69,uz=radial[1]*.72+tangent[1]*.69,vx=-uz,vz=ux;
    const q=(l,w)=>[cx+ux*l+vx*w,cz+uz*l+vz*w,y];
    const base=q(-.22,0),tip=q(.48,0),left=q(.045,.13),right=q(.045,-.13),mid=q(.09,0);
    tri(base,left,mid,col,shade*.82);tri(left,tip,mid,col,shade*.91);
    tri(base,mid,right,col,shade*.97);tri(mid,tip,right,col,shade*1.05);
  }
  function finish(){
   const g=new T.BufferGeometry();for(const [n,a,d] of [['position',pos,3],['normal',norm,3],['uv',tex,2],['color',rgb,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,d));
   return add(g,material,name);
  }
  return {tri,quad,annulus,circle,band,leaf,polar,finish};
 }
 const recess=painter(shadow,'Eclipse floor / dark recesses');
 // Recesses below any stone or metal overlay. These are planar shading, not
 // collision holes or actual hazardous regions.
 recess.band(15.96,16.88,-.007,0x161a20,192);
 recess.band(7.46,7.58,-.006,0x20272c,144);
 recess.band(1.22,1.45,-.006,0x20272c,96);
 recess.band(8.55,8.63,-.006,0x20272c,152);
 recess.finish();
 const s=painter(quartz,'Eclipse floor / pale sunwheel and laurel seal');
 // Broad original sunwheel and muted double ring, mirroring the concept's
 // engraved imperial medallion without strong warm danger-telegraph hues.
 s.circle(1.20,.001,0xd2c6ae,96);
 for(let j=0;j<12;j++){
  const a=j*TAU/12,width=j%3===0?.105:.053;
  // Long tapered spokes broken into stone courses, with gaps at joints.
  for(let k=0;k<4;k++){
   const r0=1.53+k*1.40,r1=r0+1.375,w0=width*(1-.08*k);
   s.quad(s.polar(r0,a-w0,.0015),s.polar(r1,a-w0*.58,.0015),s.polar(r1,a+w0*.58,.0015),s.polar(r0,a+w0,.0015),
      j%3===0?0xbeb3a0:0xa4b0b1,.87+((k*7+j*3)%5)*.05);
  }
 }
 s.band(7.18,7.30,.001,0xaeb8b7,160);s.band(7.38,7.46,.001,0xa3a9af,160);
 s.band(8.37,8.47,.002,0xa6aeae,160);s.band(8.68,8.79,.001,0xb0b8af,160);
 // Laurel halves remain recognizable at zoomed-out isometric framing.
 for(const sign of [-1,1]){
  const base=(sign===1?0:Math.PI);
  for(let j=0;j<18;j++){
   const a=base+.24+j*(Math.PI-.48)/17;
   s.leaf(7.92,a,sign,.002,0xcab18d,.88+((j*11)%7)*.025);
   s.leaf(7.91+.11,a+.04,sign,.0025,0xbca481,.99);
  }
 }
 for(let j=0;j<4;j++){
  const a=j*TAU/4;
  s.annulus(8.83,15.81,a-.010,a+.010,.001,0x939fa9,1,.73);
  s.annulus(17.06,18.30,a-.014,a+.014,.001,0x87939e,1,.76);
 }
 s.finish();
 const m=painter(steel,'Eclipse floor / sunwheel bronze joints and iron drain',2);
 // A subtle machinery plaque and 12 dull bronze rivets around the sunwheel.
 m.band(1.205,1.26,.005,0x958267,96);m.band(1.40,1.46,.003,0x6d7783,96);
 m.band(7.53,7.61,.003,0x67717b,160);
 m.band(8.51,8.56,.003,0x917b60,160);
 for(let j=0;j<12;j++){
  const a=j*TAU/12;
  m.annulus(.90,1.11,a-.035,a+.035,.004,0x6f7886,1);
 }
 // Segmented gratings: dark trough with metallic perimeter tracks and 280
 // thin slats, not luminous strips. Fine color differences break repetition.
 m.band(15.94,16.06,.005,0x78828c,192);
 m.band(16.75,16.9,.005,0x6c7684,192);
 m.band(16.07,16.11,.007,0x949ca3,192);
 m.band(16.69,16.74,.007,0x8a949e,192);
 const slots=280;
 for(let j=0;j<slots;j++){
  const a=TAU*j/slots;
  const half=j%14===0?.0085:.0022;
  const tilt=j%14===0?0:.005;
  m.quad(m.polar(16.10,a-half,.009),m.polar(16.70,a-half+tilt,.009),m.polar(16.70,a+half+tilt,.009),m.polar(16.10,a+half,.009),
      j%14===0?0x8a775d:0x74808d,.84+(j%7)*.044);
 }
 // Repeated worn inlay blocks echo a heavy ring assembled in sections.
 for(let j=0;j<24;j++){
  const a=TAU*j/24;
  m.annulus(16.91,17.04,a-.015,a+.015,.004,0x9d8970,1,.82);
 }
 m.band(17.10,17.135,.003,0x6e7478,192);
 m.finish();
 return {applyPending,applyBakedFloor:applyPending,textureReady,textureStats,materials,audit,batches};
}
