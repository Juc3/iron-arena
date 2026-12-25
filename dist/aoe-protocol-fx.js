import {AOE_SPARKS,SPARK_RADIUS,WALTZ_RADIUS,WALTZ_HALF_ARC,sparkAt,waltzAngle,haloRadius} from './aoe-protocols.js';
import {ELEMENTAL_PALETTES,SHAPES,elementalPalette,decorateElemental,tintElemental,animateElemental,setElementalShape} from './elemental-fx.js';
// Optional original equipment hues. Geometry and contacts do not vary by tint.
const paletteIds=['sunken-crown','ashglass-crescent','oathglass-rapier','eclipse-talon','thornwheel','carillon-maul','caldera-axe','lantern-glaive','gateward','rift-talons','glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary'];
const paletteByItem=Object.freeze(Object.fromEntries(paletteIds.map(id=>{const {dark,mid,bright,white}=elementalPalette(id);return [id,[dark,mid,bright,white]];})));
const warm=[0x792b11,0xff5b11,0xffac32,0xffedcf];
// Cast cue colors come from the same palette as the visually active field.
export const FOCUS_PERSPECTIVE_CUE=Object.freeze({perspective:true});
const areaDefaultCues=Object.freeze({
 sparks:Object.freeze({rim:0x71e3ff,focus:0xc7ffff,perspective:true}),
 waltz:Object.freeze({rim:0xffc477,focus:0xffe3a5,perspective:true}),
 halo:Object.freeze({rim:0xffc477,focus:0xffe3a5,perspective:true})
});
const areaItemCues=new Map(Object.entries(paletteByItem).map(([id,p])=>[id,Object.freeze({rim:p[2],focus:p[3],perspective:true})]));
export function areaCueStyle(id,item){return Object.hasOwn(areaDefaultCues,id)?areaItemCues.get(item)??areaDefaultCues[id]:null;}
const TAU=Math.PI*2,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function aoeVisuals(T,world){
 const root=new T.Group();root.name='Foundry area protocol effects';world.add(root);
 const group=name=>{const o=new T.Group();o.name=name;root.add(o);return o;};
 const material=(color,opacity)=>{
  const m=new T.MeshBasicMaterial({color,opacity,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  // A narrow edge fade prevents near-wall friendly effects extending past
  // the actual ring. This is one shader branch, no mask texture or render pass.
  m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vAoeWorldXZ;').replace('#include <project_vertex>',`vec4 aoeWorld=vec4(transformed,1.0);
#ifdef USE_INSTANCING
 aoeWorld=instanceMatrix*aoeWorld;
#endif
 vAoeWorldXZ=(modelMatrix*aoeWorld).xz;
#include <project_vertex>`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAoeWorldXZ;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float aoeRadialFade=1.0-smoothstep(17.95,18.02,length(vAoeWorldXZ));
if(aoeRadialFade<=0.0) discard;`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=aoeRadialFade;');
  };
  m.customProgramCacheKey=()=> 'foundry-aoe-boundary-v1';return m;
 };
 const mesh=(g,geo,mat)=>{const o=new T.Mesh(geo,mat);g.add(o);return o;};
 // In this horizontal ring basis, angle zero is +Z and positive angles
 // advance toward +X: exactly the authoritative in-game bearing basis.
 const ring=(inner,outer,arc=TAU,start=0,segments=64)=>{const g=new T.RingGeometry(inner,outer,segments,1,start,arc);g.rotateX(-Math.PI/2);g.rotateY(-Math.PI/2);return g;};
 const inst=(g,geo,mat)=>{const o=new T.InstancedMesh(geo,mat,AOE_SPARKS);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(o);return o;};

 // Art meshes built once before the first cast. Distinct geometry pools
 // allow real angular ice/amber facets instead of tinting a single sprite.
 function clusterBuilder(){
  const pos=[],uv=[],colors=[],ix=[];
  function face(points,tex,shade=1){const b=pos.length/3;for(let j=0;j<points.length;j++){pos.push(...points[j]);uv.push(...tex[j]);colors.push(shade,shade,shade);}for(let j=1;j<points.length-1;j++)ix.push(b,b+j,b+j+1);}
  function quad(x,z,y0,h,w,angle,shade=1,lean=0){const dx=Math.cos(angle)*w*.5,dz=Math.sin(angle)*w*.5;const lx=Math.cos(angle)*lean,lz=Math.sin(angle)*lean;face([[x-dx,y0,z-dz],[x+dx,y0,z+dz],[x+dx+lx,y0+h,z+dz+lz],[x-dx+lx,y0+h,z-dz+lz]],[[0,0],[1,0],[1,1],[0,1]],shade);}
  function slant(x0,z0,y0,x1,z1,y1,width){
   const len=Math.hypot(x1-x0,z1-z0)||1,dx=-(z1-z0)/len*width*.5,dz=(x1-x0)/len*width*.5;
   face([[x0-dx,y0,z0-dz],[x0+dx,y0,z0+dz],[x1+dx,y1,z1+dz],[x1-dx,y1,z1-dz]],[[0,0],[1,0],[1,1],[0,1]]);
  }
  function prism(x,z,base,height,half,angle,lean,debris=false){const sides=4;for(let j=0;j<sides;j++){const a=angle+j*TAU/sides,b=angle+(j+1)*TAU/sides,px=Math.cos(a),pz=Math.sin(a),qx=Math.cos(b),qz=Math.sin(b),rx=lean*Math.cos(angle),rz=lean*Math.sin(angle),c=.34+(j%3)*.28;
    const p=[x+px*half,base,z+pz*half],q=[x+qx*half,base,z+qz*half],r=[x+rx*.7+px*half*.67,base+height*.60,z+rz*.7+pz*half*.67],s=[x+rx*.7+qx*half*.67,base+height*.60,z+rz*.7+qz*half*.67],tip=[x+rx,base+height,z+rz];
    const d=debris?2:0;face([p,q,s,r],[[0,.04+d],[1,.04+d],[1,.72+d],[0,.72+d]],c);face([r,s,tip],[[0,.72+d],[1,.72+d],[.5,1+d]],Math.min(1,c+.15));
  }}
  function finish(){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(ix);geo.computeBoundingSphere();return geo;}
  return {quad,slant,prism,finish};
 }
 function sparkShape(kind){
  const m=clusterBuilder();
  if(kind===2||kind===6){
   // Tall, splayed crystal growth with distinct central needles and
   // shorter irregular peripheral fragments. Vertices remain < radius 1.
   for(let i=0;i<15;i++){
    const a=i*2.399,r=i<4?.07+.025*i:.19+.13*(i%3),x=Math.sin(a)*r,z=Math.cos(a)*r;
    const h=(kind===2?.59:.41)*(i<4?1.0+.21*(i%3):.31+.19*(i%4));
    m.prism(x,z,.012,h,i<4?.26+.033*(i%3):.17+.037*(i%3),Math.PI*.5-a,i<4?.36:.40);
   }
   // Fragments share the shard draw. GPU age supplies rise/fall and breakup.
   for(let i=0;i<9;i++){
    const a=i*2.399+.4,r=.25+.04*(i%5);
    m.prism(Math.cos(a)*r,Math.sin(a)*r,.08+.055*(i%4),.07+.035*(i%4),.057+.009*(i%3),a,.10,true);
   }
  }else if(kind===3){
   // Fan out low lightning sheets from a common center to splayed
   // edge endpoints. No tall card/needle silhouette. 5 short arcs fit
   // exactly in the existing visual footprint and one instanced draw.
   for(let i=0;i<5;i++){
    const a=i*TAU/5+.19*Math.sin(i*2.4),r=.70+.09*(i%3);
    m.slant(Math.sin(a)*.08,Math.cos(a)*.08,.065+(.018*(i%2)),Math.sin(a)*r,Math.cos(a)*r,.14+.068*(i%3),.50-.035*(i%2));
   }
  }else{
   const count=5;
   for(let i=0;i<count;i++){
    const a=i*2.399,x=i?Math.cos(a)*.22:0,z=i?Math.sin(a)*.22:0,h=(kind===5?1.02:kind===4?.60:.96)*(.50+.14*(i%4)),w=1.40-.12*(i%4);
    m.quad(x,z,.01,h,w,a);m.quad(x,z,.01,h,w,a+Math.PI*.5);
   }
  }
  return m.finish();
 }
 const sparkShapes=Object.freeze([null,...[1,2,3,4,5,6].map(sparkShape)]);
 const shapeForTheme=theme=>theme===2||theme===6?SHAPES.crystalGrowth:theme===3?SHAPES.bolt:theme===4?SHAPES.orb:SHAPES.flame;
 const sparks=group('Arc Moths'),waltz=group('Furnace Waltz'),halo=group('Kiln Halo');
 const mothDark=material(0x12324c,.48),mothGlow=material(0xffffff,.58),mothCore=material(0xffffff,.96),mothTrail=material(0xffffff,.52);
 const mothBacking=inst(sparks,ring(.68,1,TAU,0,24),mothDark);
 // Compact ground-facing storm cores and directional wake; each is
 // bounded by the actual spark radius and uses only four instanced draws.
 const plane=(w=2,h=2)=>{const g=new T.PlaneGeometry(w,h);g.rotateX(-Math.PI/2);return g;};
 const mothLight=inst(sparks,sparkShapes[3],mothGlow),mothGlyph=inst(sparks,plane(),mothCore),mothStreak=inst(sparks,plane(2,1),mothTrail);
 mothGlow.vertexColors=true;decorateElemental(T,mothGlow,SHAPES.bolt,ELEMENTAL_PALETTES.storm);
 decorateElemental(T,mothCore,SHAPES.bolt,ELEMENTAL_PALETTES.storm);
 decorateElemental(T,mothTrail,SHAPES.bolt,ELEMENTAL_PALETTES.storm);
 const mothAll=[mothBacking,mothLight,mothGlyph,mothStreak],mothQuiet=[mothBacking,mothGlyph];
 for(let i=0;i<AOE_SPARKS;i++){mothLight.setColorAt(i,new T.Color(i%2?0x9c86ff:0x71e3ff));mothStreak.setColorAt(i,new T.Color(i%2?0x906ef2:0x54d8eb));mothGlyph.setColorAt(i,new T.Color(i%2?0xe2d1ff:0xc7ffff));}
 for(const o of [mothLight,mothStreak,mothGlyph])o.instanceColor.needsUpdate=true;
 const sectorInk=material(0x462320,.22),sectorFill=material(0xd07e44,.11),sectorHot=material(0xffc477,.86),sectorBand=material(0xff994f,.57),quietWaltz=material(0xffc477,.72);
 const sector=mesh(waltz,ring(.35,WALTZ_RADIUS,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorFill);sector.position.y=.065;
 const sectorEdge=mesh(waltz,ring(WALTZ_RADIUS-.23,WALTZ_RADIUS+.06,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorInk);sectorEdge.position.y=.078;
 const sectorRim=mesh(waltz,ring(WALTZ_RADIUS-.06,WALTZ_RADIUS,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorHot);sectorRim.position.y=.086;
 const ribbonPositions=[],ribbonIndices=[],ribbonColors=[],ribbonUV=[];
 // Three curling, tapering streaming arcs. Two intersecting soft
 // ribbon surfaces per arc provide a genuinely 3D cross section:
 // a radial/horizontal sheet carries the broad warm body, a vertical
 // sheet gives visible height at every orbit azimuth. Same indexed draw.
 // No invented range or flat opaque targeting wedge.
 const paths=[
  // Sweep extends only backwards as a tapered decorative wake; exact
  // authoritative sector and floor rim remain unchanged and separate.
  {u0:-.35,u1:1,r0:.86,r1:.96,h:.50,w:.48,tone:.99},
  {u0:-.26,u1:.96,r0:.65,r1:.72,h:.70,w:.42,tone:.85},
  {u0:-.11,u1:.91,r0:.43,r1:.52,h:.89,w:.35,tone:.70}
 ];
 const segments=42;
 for(const path of paths)for(let cross=0;cross<2;cross++){
  const base=ribbonPositions.length/3;
  for(let i=0;i<=segments;i++){
   const u=i/segments,t=path.u0+(path.u1-path.u0)*u,a=-WALTZ_HALF_ARC+t*2*WALTZ_HALF_ARC,swell=Math.pow(Math.sin(Math.PI*u),.55);
   const yawCurve=.018*Math.sin(u*Math.PI),r=Math.min(WALTZ_RADIUS-.034,(path.r0+(path.r1-path.r0)*u)*WALTZ_RADIUS);
   const h=.085+path.h*swell*(.85+.15*u)+.035*Math.sin(u*8.)*swell;
   const width=path.w*(.08+.92*swell)*(1-.16*u),roll=.64+.20*u;
   for(let j=0;j<5;j++){
    const v=j/4,d=v*2-1,shade=Math.pow(Math.max(0,1-d*d),.6);
    let off,dy;
    if(cross===0){off=d*width*.58*roll;dy=(.23*d-.19*d*d)*width;}
    else{off=-.11*d*width;dy=d*width*.66;}
    const rr=Math.min(WALTZ_RADIUS-.012,r+off),yy=Math.max(.048,h+dy);
    ribbonPositions.push(Math.sin(a+yawCurve)*rr,yy,Math.cos(a+yawCurve)*rr);
    const tone=path.tone*(cross===0?.89:1)*(.54+.46*shade);
    ribbonColors.push(tone,tone,tone);ribbonUV.push(u,v);
   }
   if(i<segments){const b=base+i*5,n=b+5;for(let j=0;j<4;j++)ribbonIndices.push(b+j,b+j+1,n+j,n+j,b+j+1,n+j+1);}
  }
 }
 const ribbonGeo=new T.BufferGeometry();ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(ribbonPositions,3));ribbonGeo.setAttribute('color',new T.Float32BufferAttribute(ribbonColors,3));ribbonGeo.setAttribute('uv',new T.Float32BufferAttribute(ribbonUV,2));ribbonGeo.setIndex(ribbonIndices);ribbonGeo.computeBoundingSphere();sectorBand.color.setHex(0xffffff);sectorBand.vertexColors=true;
 const ribbon=mesh(waltz,ribbonGeo,sectorBand),sectorParts=[sector,sectorEdge,sectorRim,ribbon];
 decorateElemental(T,sectorBand,SHAPES.ribbon,ELEMENTAL_PALETTES.fire);
 const quietGeo=ring(WALTZ_RADIUS-.145,WALTZ_RADIUS+.025,TAU,0,64);
 // Custom multiband ring keeps a dark edge under the bright virtual range mark.
 const rangeP=[],rangeC=[],rangeI=[],rangeR=[WALTZ_RADIUS-.145,WALTZ_RADIUS-.10,WALTZ_RADIUS-.025,WALTZ_RADIUS+.025],rangeV=[.13,.70,1,.15];
 for(let i=0;i<=64;i++){const a=TAU*i/64;for(let j=0;j<4;j++){rangeP.push(Math.sin(a)*rangeR[j],0,Math.cos(a)*rangeR[j]);rangeC.push(rangeV[j],rangeV[j],rangeV[j]);}if(i<64)for(let j=0;j<3;j++){const k=i*4+j;rangeI.push(k,k+1,k+4,k+4,k+1,k+5);}}
 quietGeo.dispose();const rangeGeo=new T.BufferGeometry();rangeGeo.setAttribute('position',new T.Float32BufferAttribute(rangeP,3));rangeGeo.setAttribute('color',new T.Float32BufferAttribute(rangeC,3));rangeGeo.setIndex(rangeI);rangeGeo.computeBoundingSphere();quietWaltz.vertexColors=true;
 const quiet=mesh(waltz,rangeGeo,quietWaltz);quiet.position.y=.089;
 const haloDark=material(0x4c3825,.36),haloWarm=material(0xffb85e,.25),haloRim=material(0xffe3a5,.87),haloEtch=material(0xf8a65d,.52);
 const marks=()=>{const pos=[];const point=(r,a)=>[r*Math.sin(a),0,r*Math.cos(a)];const tri=(...p)=>p.forEach(v=>pos.push(...v));for(let i=0;i<12;i++){const a=i*TAU/12+.05;for(let j=0;j<4;j++){const u=a+j*.057,v=u+.057;const p=point(.875,u),q=point(.910,u),r=point(.875,v),s=point(.910,v);tri(p,q,r);tri(r,q,s);}const c=i*TAU/12+.36;const tip=point(.961,c),left=point(.924,c-.028),base=point(.888,c),right=point(.924,c+.028);tri(tip,left,base);tri(tip,base,right);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeBoundingSphere();return g;};
 // Rising crossed wisps, all within the pulse rim. Built as one batch;
 // tapered upper crests read from the orthographic and perspective views.
 function haloShape(kind){
  const m=clusterBuilder(),cold=kind===2||kind===6,storm=kind===3,count=cold?22:storm?26:26;
  const seed=(i,salt)=>{const v=Math.sin((i+1)*127.1+(salt+1)*311.7+kind*57.53)*43758.5453123;return v-Math.floor(v);};
  for(let i=0;i<count;i++){
    const angle=(i+(seed(i,0)-.5)*.84)*TAU/count,phase=i*2.399,r=.90+.069*seed(i,1),x=Math.sin(angle)*r,z=Math.cos(angle)*r;
    if(cold){
      const h=(kind===2?.94:.70)*(.43+.14*(i%4)+.20*Math.sin(i*1.72)**2);
      m.prism(x,z,.02,h,.084+.023*(i%3),phase,.065);
      if(i%2===0)m.prism(x*.94,z*.94,.02,h*.71,.075,phase+.8,.040);
      if(i%3===0)m.prism(x*.89,z*.89,.01,h*.51,.060,phase+1.7,.045);
    }else if(storm){
      // Low ragged corona arcs over the expanding edge, rather than
      // pillar-shaped electric tongues. Same world radius and draw.
      const a=angle+.27*(seed(i,2)-.5),r1=.98-.04*seed(i,3),r0=.71+.08*seed(i,4);
      m.slant(Math.sin(a)*r0,Math.cos(a)*r0,.045,Math.sin(angle)*r1,Math.cos(angle)*r1,.19+.26*seed(i,5),.14+.07*seed(i,6));
    }else{
      // Nonperiodic mix of low broad ember mantle, rolling medium
      // billows and irregular taller updrafts. Seeded angular drift
      // avoids repeated pickets while world-offset flipbook supplies phase.
      const tall=seed(i,2)>.68,scale=kind===5?1.23:kind===4?.86:1.0;
      const h=scale*(tall?.93+.49*seed(i,3):.43+.53*seed(i,3));
      const w=tall?.30+.13*seed(i,4):.36+.19*seed(i,4),tangent=-angle+(seed(i,5)-.5)*.37;
      const shade=.66+.34*seed(i,6),lean=(seed(i,7)-.5)*.17;
      m.quad(x,z,.015,h,w,tangent,shade,lean);
      // Broad lower smoke/fire mantle in offset inner band. Width and
      // height variation are independent from the main upright tongues.
      const b=angle+(seed(i,9)-.5)*.09,rr=.79+.064*seed(i,10);
      m.quad(Math.sin(b)*rr,Math.cos(b)*rr,.015,.31+.35*seed(i,11),.39+.21*seed(i,12),tangent+.26+.49*seed(i,13),.63+.24*seed(i,14),lean*.61);
    }
  }return m.finish();
 }
 const haloShapes=Object.freeze([null,...[1,2,3,4,5,6].map(haloShape)]);

 const haloBack=mesh(halo,ring(.72,1.16),haloDark),haloField=mesh(halo,haloShapes[1],haloWarm),haloLight=mesh(halo,ring(.965,1.035),haloRim),haloTrace=mesh(halo,marks(),haloEtch);
 decorateElemental(T,haloDark,SHAPES.haloMantle,ELEMENTAL_PALETTES.fire);haloWarm.vertexColors=true;decorateElemental(T,haloWarm,SHAPES.flame,ELEMENTAL_PALETTES.fire);
 haloBack.position.y=.062;haloField.position.y=.072;haloLight.position.y=.085;haloTrace.position.y=.078;
 const a0={x:0,z:0},a1={x:0,z:0},obj=new T.Object3D(),colorScratch=new T.Color();
 let tintLast=Symbol('not yet');let activeId=Symbol('not yet'),themeKind=3;
 const layers=[mothGlow,mothCore,mothTrail,sectorBand,haloDark,haloWarm];
 let lastRef=null,lastId=null,lastAge=0,lastX=0,lastZ=0,lastPhase=0,lastDuration=0,lastPalette=null,lastReduced=false,lastInk=false;
 function tint(item,id){
  if(item===tintLast&&id===activeId)return;tintLast=item;activeId=id;
  const p=Object.hasOwn(paletteByItem,item)?paletteByItem[item]:null,[dark,mid,bright,white]=p??warm;
  const theme=elementalPalette(item,id==='sparks'?ELEMENTAL_PALETTES.storm:ELEMENTAL_PALETTES.fire);themeKind=theme.kind;
  for(const mat of layers)tintElemental(mat,theme);
  if(id==='sparks'){mothLight.geometry=sparkShapes[theme.kind];setElementalShape(mothGlow,shapeForTheme(theme.kind));setElementalShape(mothCore,theme.kind===3?SHAPES.electricField:SHAPES.groundPlasma);setElementalShape(mothTrail,theme.kind===3?SHAPES.stormWake:SHAPES.groundPlasma);}
  if(id==='halo'){haloField.geometry=haloShapes[theme.kind];setElementalShape(haloWarm,shapeForTheme(theme.kind));}
  if(id==='waltz')ribbon.scale.y=theme.kind===2?1.35:theme.kind===4?.70:theme.kind===5?1.24:1;
  sectorInk.color.setHex(dark);sectorFill.color.setHex(mid);sectorHot.color.setHex(bright);sectorBand.color.setHex(bright);quietWaltz.color.setHex(bright);
  haloDark.color.setHex(dark);haloWarm.color.setHex(mid);haloRim.color.setHex(white);haloEtch.color.setHex(bright);
  for(let i=0;i<AOE_SPARKS;i++){
   const storm=theme.kind===3,middle=storm?(i%2?0x497eff:0x7458ee):p?(i%2?mid:bright):(i%2?0x9c86ff:0x71e3ff);
   mothLight.setColorAt(i,colorScratch.setHex(middle));
   mothStreak.setColorAt(i,colorScratch.setHex(storm?middle:p?(i%2?mid:bright):(i%2?0x906ef2:0x54d8eb)));
   mothGlyph.setColorAt(i,colorScratch.setHex(storm?middle:p?white:(i%2?0xe2d1ff:0xc7ffff)));
  }
  for(const o of [mothLight,mothStreak,mothGlyph])o.instanceColor.needsUpdate=true;
 }
 function set(o,i,x,z,y,yaw,sx,sz,sy=1){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.scale.set(sx,sy,sz);obj.updateMatrix();o.setMatrixAt(i,obj.matrix);}
 function draw(s,p,active,reduced=false,time=0,ink=false){
  const a=active&&s?.aoe;
  sparks.visible=!!a&&a.id==='sparks';waltz.visible=!!a&&a.id==='waltz';halo.visible=!!a&&a.id==='halo';
  root.visible=sparks.visible||waltz.visible||halo.visible;
  if(!root.visible){lastRef=null;return;}
  const palette=a.palette??null;
  // 120 Hz displays may render the same 60 Hz authoritative area state
  // twice. Existing matrices are already exact, so avoid redundant CPU
  // compositions/uploads on duplicate visual-only frames.
  if(lastRef===a&&lastId===a.id&&lastAge===a.age&&lastX===a.x&&lastZ===a.z&&lastPhase===a.phase&&lastDuration===a.duration&&lastPalette===palette&&lastReduced===reduced&&lastInk===ink)return;
  lastRef=a;lastId=a.id;lastAge=a.age;lastX=a.x;lastZ=a.z;lastPhase=a.phase;lastDuration=a.duration;lastPalette=palette;lastReduced=reduced;lastInk=ink;
  tint(palette,a.id);
  for(const mat of layers)animateElemental(mat,reduced?0:a.age,reduced,ink);
  const q=clamp(a.age/a.duration,0,1),fade=clamp((1-q)/.15,0,1);
  if(sparks.visible){
   mothLight.visible=!reduced;mothStreak.visible=!reduced;
   mothDark.opacity=(reduced?.62:.27)*fade;mothGlow.opacity=.98*fade;mothCore.opacity=.92*fade;mothTrail.opacity=.65*fade;
   for(let i=0;i<AOE_SPARKS;i++){
    sparkAt(a,i,a.age,a1);sparkAt(a,i,Math.max(0,a.age-.20),a0);
    const dx=a1.x-a0.x,dz=a1.z-a0.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    set(mothBacking,i,a1.x,a1.z,.068,yaw,SPARK_RADIUS,SPARK_RADIUS);
    set(mothGlyph,i,a1.x,a1.z,.090,yaw,reduced?.135:SPARK_RADIUS,reduced?.19:SPARK_RADIUS);
    if(!reduced){
      const cold=themeKind===2||themeKind===6;
      // Cosmetic eruption height only. Core location, radius, and quiet
      // marker remain exact. Low stages read as moving mist, not sliding ice.
      const pulse=(a.age*1.65+i*.173)%1,grow=clamp(pulse/.21,0,1),shatter=clamp((.86-pulse)/.49,0,1);
      const sy=cold?.34+.66*Math.min(grow,shatter):1;
      set(mothLight,i,a1.x,a1.z,.078,yaw,SPARK_RADIUS,SPARK_RADIUS,sy);
      set(mothStreak,i,(a0.x+a1.x)/2,(a0.z+a1.z)/2,.081,yaw,.22,Math.max(.05,d*1.06));
    }
   }
   for(const o of reduced?mothQuiet:mothAll)o.instanceMatrix.needsUpdate=true;
  }
  if(waltz.visible){
   waltz.position.set(a.x,0,a.z);waltz.rotation.y=reduced?0:waltzAngle(a,a.age);
   for(const o of sectorParts)o.visible=!reduced;quiet.visible=true;
   sectorInk.opacity=.22*fade;sectorFill.opacity=.045*fade;sectorHot.opacity=.48*fade;sectorBand.opacity=.99*fade;quietWaltz.opacity=(reduced?.78:.14)*fade;
  }
  if(halo.visible){
   const radius=haloRadius(a,a.age);halo.position.set(a.x,0,a.z);halo.scale.set(radius,1,radius);
   haloTrace.visible=!reduced;haloField.visible=!reduced;haloDark.opacity=(reduced?.62:.90)*fade;haloWarm.opacity=.96*fade;haloRim.opacity=(reduced?.94:.51)*fade;haloEtch.opacity=(reduced?.82:.40)*fade;
  }
 }
 draw.root=root;draw(root,null,false);return draw;
}
