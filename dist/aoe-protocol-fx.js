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
  function quad(x,z,y0,h,w,angle){const dx=Math.cos(angle)*w*.5,dz=Math.sin(angle)*w*.5;face([[x-dx,y0,z-dz],[x+dx,y0,z+dz],[x+dx,y0+h,z+dz],[x-dx,y0+h,z-dz]],[[0,0],[1,0],[1,1],[0,1]]);}
  function prism(x,z,base,height,half,angle,lean){const sides=5;for(let j=0;j<sides;j++){const a=angle+j*TAU/sides,b=angle+(j+1)*TAU/sides,px=Math.cos(a),pz=Math.sin(a),qx=Math.cos(b),qz=Math.sin(b),rx=lean*Math.cos(angle),rz=lean*Math.sin(angle),c=.34+(j%3)*.28;
    const p=[x+px*half,base,z+pz*half],q=[x+qx*half,base,z+qz*half],r=[x+rx*.7+px*half*.74,base+height*.70,z+rz*.7+pz*half*.74],s=[x+rx*.7+qx*half*.74,base+height*.70,z+rz*.7+qz*half*.74],tip=[x+rx,base+height,z+rz];
    face([p,q,s,r],[[0,.04],[1,.04],[1,.72],[0,.72]],c);face([r,s,tip],[[0,.72],[1,.72],[.5,1]],Math.min(1,c+.15));
  }}
  function finish(){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(ix);geo.computeBoundingSphere();return geo;}
  return {quad,prism,finish};
 }
 function sparkShape(kind){
  const m=clusterBuilder();
  if(kind===2||kind===6){
   // Angular raised shards with irregular cross sections and facet colors.
   for(let i=0;i<5;i++){const a=i*2.399,x=Math.sin(a)*.46,z=Math.cos(a)*.46,h=(kind===2?.62:.45)*(.55+.22*(i%4));m.prism(x,z,.012,h,.15+.026*(i%3),a,.17);}
  }else{
   const count=kind===3?2:3;
   for(let i=0;i<count;i++){const a=i*2.399,x=i?Math.cos(a)*.35:0,z=i?Math.sin(a)*.35:0,h=(kind===5?.81:kind===4?.48:kind===3?.66:.72)*(.67+.22*i),w=1.14-.09*i;
    m.quad(x,z,.01,h,w,a);m.quad(x,z,.01,h,w,a+Math.PI*.5);
   }
  }
  return m.finish();
 }
 const sparkShapes=Object.freeze([null,...[1,2,3,4,5,6].map(sparkShape)]);
 const shapeForTheme=theme=>theme===2||theme===6?SHAPES.detail:theme===3?SHAPES.bolt:theme===4?SHAPES.orb:SHAPES.flame;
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
 for(let i=0;i<=40;i++){
  const u=i/40,a=-WALTZ_HALF_ARC+u*2*WALTZ_HALF_ARC,swell=Math.pow(Math.sin(Math.PI*u),.8),ragged=.78+.18*Math.sin(i*1.89)+.10*Math.sin(i*.81),width=.12+.80*swell*(.65+.35*u),outer=WALTZ_RADIUS-.025;
  for(const [r,y,c] of [[outer-width,.065+.10*swell,0x878787],[outer-width*.43,.12+.75*swell*ragged,0xdadada],[outer,.09+.08*swell,0xffffff]]){ribbonPositions.push(Math.sin(a)*r,y,Math.cos(a)*r);const color=new T.Color(c);ribbonColors.push(color.r,color.g,color.b);ribbonUV.push(u,c===0x878787?0:c===0xdadada?.5:1);}
  if(i<40){const b=i*3,n=b+3;for(let j=0;j<2;j++)ribbonIndices.push(b+j,b+j+1,n+j,n+j,b+j+1,n+j+1);}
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
 function haloShape(kind){const m=clusterBuilder();for(let i=0;i<16;i++){const angle=i*TAU/16,phase=i*2.399,x=Math.sin(angle),z=Math.cos(angle),h=(kind===5?1.17:kind===4?.74:kind===2?1.02:kind===6?.79:kind===3?.90:1.06)*(.47+.16*(i%4)+.16*Math.sin(i*1.72)**2);if(kind===2||kind===6){
    m.prism(x,z,.02,h,.058+.012*(i%3),phase,.048);if(i%2===0)m.prism(x*.94,z*.94,.02,h*.62,.041,phase+.8,.028);if(i%4===0)m.prism(x*.91,z*.91,.01,h*.38,.034,phase+1.7,.028);
   }else{const width=kind===5?.105+.029*(i%3):kind===4?.18+.028*(i%3):.13+.027*(i%3),offset=.026*Math.sin(phase);m.quad(x,z,.02,h,width,angle);m.quad(x*(1+offset),z*(1+offset),.01,h*.71,width*.82,angle+Math.PI*.5);}
  }return m.finish();}
 const haloShapes=Object.freeze([null,...[1,2,3,4,5,6].map(haloShape)]);

 const haloBack=mesh(halo,ring(.83,1.17),haloDark),haloField=mesh(halo,haloShapes[1],haloWarm),haloLight=mesh(halo,ring(.965,1.035),haloRim),haloTrace=mesh(halo,marks(),haloEtch);
 decorateElemental(T,haloDark,SHAPES.ring,ELEMENTAL_PALETTES.fire);haloWarm.vertexColors=true;decorateElemental(T,haloWarm,SHAPES.flame,ELEMENTAL_PALETTES.fire);
 haloBack.position.y=.062;haloField.position.y=.072;haloLight.position.y=.085;haloTrace.position.y=.078;
 const a0={x:0,z:0},a1={x:0,z:0},obj=new T.Object3D(),colorScratch=new T.Color();
 let tintLast=Symbol('not yet');let activeId=Symbol('not yet');
 const layers=[mothGlow,mothCore,mothTrail,sectorBand,haloDark,haloWarm];
 let lastRef=null,lastId=null,lastAge=0,lastX=0,lastZ=0,lastPhase=0,lastDuration=0,lastPalette=null,lastReduced=false,lastInk=false;
 function tint(item,id){
  if(item===tintLast&&id===activeId)return;tintLast=item;activeId=id;
  const p=Object.hasOwn(paletteByItem,item)?paletteByItem[item]:null,[dark,mid,bright,white]=p??warm;
  const theme=elementalPalette(item,id==='sparks'?ELEMENTAL_PALETTES.storm:ELEMENTAL_PALETTES.fire);
  for(const mat of layers)tintElemental(mat,theme);
  if(id==='sparks'){mothLight.geometry=sparkShapes[theme.kind];setElementalShape(mothGlow,shapeForTheme(theme.kind));}
  if(id==='halo'){haloField.geometry=haloShapes[theme.kind];setElementalShape(haloWarm,shapeForTheme(theme.kind));}
  if(id==='waltz')ribbon.scale.y=theme.kind===2?1.35:theme.kind===4?.70:theme.kind===5?1.24:1;
  sectorInk.color.setHex(dark);sectorFill.color.setHex(mid);sectorHot.color.setHex(bright);sectorBand.color.setHex(bright);quietWaltz.color.setHex(bright);
  haloDark.color.setHex(dark);haloWarm.color.setHex(mid);haloRim.color.setHex(white);haloEtch.color.setHex(bright);
  for(let i=0;i<AOE_SPARKS;i++){mothLight.setColorAt(i,colorScratch.setHex(p?(i%2?mid:bright):(i%2?0x9c86ff:0x71e3ff)));mothStreak.setColorAt(i,colorScratch.setHex(p?(i%2?mid:bright):(i%2?0x906ef2:0x54d8eb)));mothGlyph.setColorAt(i,colorScratch.setHex(p?white:(i%2?0xe2d1ff:0xc7ffff)));}
  for(const o of [mothLight,mothStreak,mothGlyph])o.instanceColor.needsUpdate=true;
 }
 function set(o,i,x,z,y,yaw,sx,sz){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.scale.set(sx,1,sz);obj.updateMatrix();o.setMatrixAt(i,obj.matrix);}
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
  for(const mat of layers)animateElemental(mat,reduced?0:a.age,false,ink);
  const q=clamp(a.age/a.duration,0,1),fade=clamp((1-q)/.15,0,1);
  if(sparks.visible){
   mothLight.visible=!reduced;mothStreak.visible=!reduced;
   mothDark.opacity=.62*fade;mothGlow.opacity=.98*fade;mothCore.opacity=.98*fade;mothTrail.opacity=.82*fade;
   for(let i=0;i<AOE_SPARKS;i++){
    sparkAt(a,i,a.age,a1);sparkAt(a,i,Math.max(0,a.age-.20),a0);
    const dx=a1.x-a0.x,dz=a1.z-a0.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    set(mothBacking,i,a1.x,a1.z,.068,yaw,SPARK_RADIUS,SPARK_RADIUS);
    set(mothGlyph,i,a1.x,a1.z,.090,yaw,.135,.19);
    if(!reduced){set(mothLight,i,a1.x,a1.z,.078,yaw,SPARK_RADIUS,SPARK_RADIUS);set(mothStreak,i,(a0.x+a1.x)/2,(a0.z+a1.z)/2,.081,yaw,.10,Math.max(.05,d*1.06));}
   }
   for(const o of reduced?mothQuiet:mothAll)o.instanceMatrix.needsUpdate=true;
  }
  if(waltz.visible){
   waltz.position.set(a.x,0,a.z);waltz.rotation.y=reduced?0:waltzAngle(a,a.age);
   for(const o of sectorParts)o.visible=!reduced;quiet.visible=true;
   sectorInk.opacity=.22*fade;sectorFill.opacity=.12*fade;sectorHot.opacity=.94*fade;sectorBand.opacity=.87*fade;quietWaltz.opacity=(reduced?.78:.14)*fade;
  }
  if(halo.visible){
   const radius=haloRadius(a,a.age);halo.position.set(a.x,0,a.z);halo.scale.set(radius,1,radius);
   haloTrace.visible=!reduced;haloField.visible=!reduced;haloDark.opacity=.62*fade;haloWarm.opacity=.89*fade;haloRim.opacity=.94*fade;haloEtch.opacity=.82*fade;
  }
 }
 draw.root=root;draw(root,null,false);return draw;
}
