import {AOE_SPARKS,SPARK_RADIUS,WALTZ_RADIUS,WALTZ_HALF_ARC,sparkAt,waltzAngle,haloRadius} from './aoe-protocols.js';
// Optional original equipment hues. Geometry and contacts do not vary by tint.
const paletteByItem=Object.freeze({
 'ashglass-crescent':[0x1a7489,0x3897a7,0x9feeff,0xbceaff],
 'eclipse-talon':[0x42297c,0x7152af,0xb9a0ff,0xddd0ff],
 'rift-talons':[0x3a2970,0x7a60ca,0xc6bbff,0xe4d9ff],
 'glass-choir':[0x1f5868,0x4caab2,0xa2f0f0,0xd3ffff],
 'thunder-reliquary':[0x253a86,0x477bda,0xaad9ff,0xc9edff],
 'null-canticle':[0x4c2c77,0x8564c7,0xcabaff,0xf2ddff],
 'oathglass-rapier':[0x305a86,0x5d9ed8,0xc0e7ff,0xe0f4ff],
 'lantern-glaive':[0x155f55,0x3ca68c,0xa7f2d2,0xd9ffda],
 gateward:[0x584326,0xc6994c,0xffd781,0xffedb1]
});
const warm=[0x462320,0xd07e44,0xffc477,0xffe3a5];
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
 const planar=(points)=>{const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);return geo;};
 const planarMulti=paths=>{const p=[];for(const points of paths){const geo=planar(points),g=geo.index?geo.toNonIndexed():geo;for(const n of g.attributes.position.array)p.push(n);if(g!==geo)g.dispose();geo.dispose();}const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.computeBoundingSphere();return out;};
 // In this horizontal ring basis, angle zero is +Z and positive angles
 // advance toward +X: exactly the authoritative in-game bearing basis.
 const ring=(inner,outer,arc=TAU,start=0,segments=64)=>{const g=new T.RingGeometry(inner,outer,segments,1,start,arc);g.rotateX(-Math.PI/2);g.rotateY(-Math.PI/2);return g;};
 const inst=(g,geo,mat)=>{const o=new T.InstancedMesh(geo,mat,AOE_SPARKS);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(o);return o;};
 const sparks=group('Arc Moths'),waltz=group('Furnace Waltz'),halo=group('Kiln Halo');
 const mothDark=material(0x12324c,.48),mothGlow=material(0xffffff,.58),mothCore=material(0xffffff,.96),mothTrail=material(0xffffff,.52);
 const mothBacking=inst(sparks,ring(.68,1,TAU,0,12),mothDark);
 const wings=planarMulti([ [[-.06,-.72],[-.96,-.24],[-.42,.10],[-.62,.69],[-.10,.38]], [[.06,-.72],[.96,-.24],[.42,.10],[.62,.69],[.10,.38]] ]);
 const glyph=planar([[-.22,-1],[.53,-.16],[.04,-.16],[.31,.24],[-.17,1],[.02,.29],[-.56,.29],[-.13,-.26],[-.50,-.26]]);
 const trail=planarMulti([[[0,-.56],[.17,.18],[.03,.70],[-.17,.18]],[[-.06,-.10],[-.56,.36],[-.11,.24],[-.02,.66]],[[.05,-.05],[.48,.31],[.12,.19],[.04,.58]]]);
 const mothLight=inst(sparks,wings,mothGlow),mothGlyph=inst(sparks,glyph,mothCore),mothStreak=inst(sparks,trail,mothTrail);
 const mothAll=[mothBacking,mothLight,mothGlyph,mothStreak],mothQuiet=[mothBacking,mothGlyph];
 for(let i=0;i<AOE_SPARKS;i++){mothLight.setColorAt(i,new T.Color(i%2?0x9c86ff:0x71e3ff));mothStreak.setColorAt(i,new T.Color(i%2?0x906ef2:0x54d8eb));mothGlyph.setColorAt(i,new T.Color(i%2?0xe2d1ff:0xc7ffff));}
 for(const o of [mothLight,mothStreak,mothGlyph])o.instanceColor.needsUpdate=true;
 const sectorInk=material(0x462320,.22),sectorFill=material(0xd07e44,.11),sectorHot=material(0xffc477,.86),sectorBand=material(0xff994f,.57),quietWaltz=material(0xffc477,.72);
 const sector=mesh(waltz,ring(.35,WALTZ_RADIUS,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorFill);sector.position.y=.065;
 const sectorEdge=mesh(waltz,ring(WALTZ_RADIUS-.23,WALTZ_RADIUS+.06,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorInk);sectorEdge.position.y=.078;
 const sectorRim=mesh(waltz,ring(WALTZ_RADIUS-.06,WALTZ_RADIUS,2*WALTZ_HALF_ARC,-WALTZ_HALF_ARC,48),sectorHot);sectorRim.position.y=.086;
 const ribbonPositions=[],ribbonIndices=[],ribbonColors=[];
 for(let i=0;i<=40;i++){
  const u=i/40,a=-WALTZ_HALF_ARC+u*2*WALTZ_HALF_ARC,swell=Math.pow(Math.sin(Math.PI*u),.8),width=.12+.65*swell*(.65+.35*u),outer=WALTZ_RADIUS-.025;
  for(const [r,y,c] of [[outer-width,.065+.10*swell,0x878787],[outer-width*.43,.12+.40*swell,0xdadada],[outer,.09+.08*swell,0xffffff]]){ribbonPositions.push(Math.sin(a)*r,y,Math.cos(a)*r);const color=new T.Color(c);ribbonColors.push(color.r,color.g,color.b);}
  if(i<40){const b=i*3,n=b+3;for(let j=0;j<2;j++)ribbonIndices.push(b+j,b+j+1,n+j,n+j,b+j+1,n+j+1);}
 }
 const ribbonGeo=new T.BufferGeometry();ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(ribbonPositions,3));ribbonGeo.setAttribute('color',new T.Float32BufferAttribute(ribbonColors,3));ribbonGeo.setIndex(ribbonIndices);ribbonGeo.computeBoundingSphere();sectorBand.color.setHex(0xffffff);sectorBand.vertexColors=true;
 const ribbon=mesh(waltz,ribbonGeo,sectorBand),sectorParts=[sector,sectorEdge,sectorRim,ribbon];
 const quietGeo=ring(WALTZ_RADIUS-.145,WALTZ_RADIUS+.025,TAU,0,64);
 // Custom multiband ring keeps a dark edge under the bright virtual range mark.
 const rangeP=[],rangeC=[],rangeI=[],rangeR=[WALTZ_RADIUS-.145,WALTZ_RADIUS-.10,WALTZ_RADIUS-.025,WALTZ_RADIUS+.025],rangeV=[.13,.70,1,.15];
 for(let i=0;i<=64;i++){const a=TAU*i/64;for(let j=0;j<4;j++){rangeP.push(Math.sin(a)*rangeR[j],0,Math.cos(a)*rangeR[j]);rangeC.push(rangeV[j],rangeV[j],rangeV[j]);}if(i<64)for(let j=0;j<3;j++){const k=i*4+j;rangeI.push(k,k+1,k+4,k+4,k+1,k+5);}}
 quietGeo.dispose();const rangeGeo=new T.BufferGeometry();rangeGeo.setAttribute('position',new T.Float32BufferAttribute(rangeP,3));rangeGeo.setAttribute('color',new T.Float32BufferAttribute(rangeC,3));rangeGeo.setIndex(rangeI);rangeGeo.computeBoundingSphere();quietWaltz.vertexColors=true;
 const quiet=mesh(waltz,rangeGeo,quietWaltz);quiet.position.y=.089;
 const haloDark=material(0x4c3825,.36),haloWarm=material(0xffb85e,.25),haloRim=material(0xffe3a5,.87),haloEtch=material(0xf8a65d,.52);
 const marks=()=>{const pos=[];const point=(r,a)=>[r*Math.sin(a),0,r*Math.cos(a)];const tri=(...p)=>p.forEach(v=>pos.push(...v));for(let i=0;i<12;i++){const a=i*TAU/12+.05;for(let j=0;j<4;j++){const u=a+j*.057,v=u+.057;const p=point(.875,u),q=point(.910,u),r=point(.875,v),s=point(.910,v);tri(p,q,r);tri(r,q,s);}const c=i*TAU/12+.36;const tip=point(.961,c),left=point(.924,c-.028),base=point(.888,c),right=point(.924,c+.028);tri(tip,left,base);tri(tip,base,right);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeBoundingSphere();return g;};
 const haloBack=mesh(halo,ring(.83,1.17),haloDark),haloField=mesh(halo,ring(.86,1.14),haloWarm),haloLight=mesh(halo,ring(.965,1.035),haloRim),haloTrace=mesh(halo,marks(),haloEtch);
 haloBack.position.y=.062;haloField.position.y=.072;haloLight.position.y=.085;haloTrace.position.y=.078;
 const a0={x:0,z:0},a1={x:0,z:0},obj=new T.Object3D(),colorScratch=new T.Color();
 let tintLast=Symbol('not yet');
 let lastRef=null,lastId=null,lastAge=0,lastX=0,lastZ=0,lastPhase=0,lastDuration=0,lastPalette=null,lastReduced=false;
 function tint(item){
  if(item===tintLast)return;tintLast=item;
  const p=Object.hasOwn(paletteByItem,item)?paletteByItem[item]:null,[dark,mid,bright,white]=p??warm;
  sectorInk.color.setHex(dark);sectorFill.color.setHex(mid);sectorHot.color.setHex(bright);sectorBand.color.setHex(bright);quietWaltz.color.setHex(bright);
  haloDark.color.setHex(dark);haloWarm.color.setHex(mid);haloRim.color.setHex(white);haloEtch.color.setHex(bright);
  for(let i=0;i<AOE_SPARKS;i++){mothLight.setColorAt(i,colorScratch.setHex(p?(i%2?mid:bright):(i%2?0x9c86ff:0x71e3ff)));mothStreak.setColorAt(i,colorScratch.setHex(p?(i%2?mid:bright):(i%2?0x906ef2:0x54d8eb)));mothGlyph.setColorAt(i,colorScratch.setHex(p?white:(i%2?0xe2d1ff:0xc7ffff)));}
  for(const o of [mothLight,mothStreak,mothGlyph])o.instanceColor.needsUpdate=true;
 }
 function set(o,i,x,z,y,yaw,sx,sz){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.scale.set(sx,1,sz);obj.updateMatrix();o.setMatrixAt(i,obj.matrix);}
 function draw(s,p,active,reduced=false,time=0){
  const a=active&&s?.aoe;
  sparks.visible=!!a&&a.id==='sparks';waltz.visible=!!a&&a.id==='waltz';halo.visible=!!a&&a.id==='halo';
  root.visible=sparks.visible||waltz.visible||halo.visible;
  if(!root.visible){lastRef=null;return;}
  const palette=a.palette??null;
  // 120 Hz displays may render the same 60 Hz authoritative area state
  // twice. Existing matrices are already exact, so avoid redundant CPU
  // compositions/uploads on duplicate visual-only frames.
  if(lastRef===a&&lastId===a.id&&lastAge===a.age&&lastX===a.x&&lastZ===a.z&&lastPhase===a.phase&&lastDuration===a.duration&&lastPalette===palette&&lastReduced===reduced)return;
  lastRef=a;lastId=a.id;lastAge=a.age;lastX=a.x;lastZ=a.z;lastPhase=a.phase;lastDuration=a.duration;lastPalette=palette;lastReduced=reduced;
  tint(palette);
  const q=clamp(a.age/a.duration,0,1),fade=clamp((1-q)/.15,0,1);
  if(sparks.visible){
   mothLight.visible=!reduced;mothStreak.visible=!reduced;
   mothDark.opacity=.40*fade;mothGlow.opacity=.46*fade;mothCore.opacity=.90*fade;mothTrail.opacity=.49*fade;
   for(let i=0;i<AOE_SPARKS;i++){
    sparkAt(a,i,a.age,a1);sparkAt(a,i,Math.max(0,a.age-.20),a0);
    const dx=a1.x-a0.x,dz=a1.z-a0.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    set(mothBacking,i,a1.x,a1.z,.068,yaw,SPARK_RADIUS,SPARK_RADIUS);
    set(mothGlyph,i,a1.x,a1.z,.090,yaw,.135,.19);
    if(!reduced){set(mothLight,i,a1.x,a1.z,.078,yaw,.22,.24);set(mothStreak,i,(a0.x+a1.x)/2,(a0.z+a1.z)/2,.081,yaw,.095,Math.max(.05,d*1.06));}
   }
   for(const o of reduced?mothQuiet:mothAll)o.instanceMatrix.needsUpdate=true;
  }
  if(waltz.visible){
   waltz.position.set(a.x,0,a.z);waltz.rotation.y=reduced?0:waltzAngle(a,a.age);
   for(const o of sectorParts)o.visible=!reduced;quiet.visible=true;
   sectorInk.opacity=.20*fade;sectorFill.opacity=.14*fade;sectorHot.opacity=.84*fade;sectorBand.opacity=.62*fade;quietWaltz.opacity=(reduced?.78:.14)*fade;
  }
  if(halo.visible){
   const radius=haloRadius(a,a.age);halo.position.set(a.x,0,a.z);halo.scale.set(radius,1,radius);
   haloTrace.visible=!reduced;haloField.visible=!reduced;haloDark.opacity=.33*fade;haloWarm.opacity=.21*fade;haloRim.opacity=.84*fade;haloEtch.opacity=.68*fade;
  }
 }
 draw.root=root;draw(root,null,false);return draw;
}
