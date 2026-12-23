// Original analytic VFX. No sampled source artwork, framebuffer pass,
// dynamic light allocation, per-cast texture, or gameplay authority here.
// Three r180 MeshBasicMaterial preserves tone/color conversion and depth.
// Each effect is a bounded surface with a bright core and feathered mantle.
const palette=(dark,mid,bright,white,kind)=>Object.freeze({dark,mid,bright,white,kind});
const fire=palette(0x792b11,0xff5b11,0xffac32,0xffedcf,1);
const frost=palette(0x21608e,0x3ba3e7,0x8deaff,0xe6faff,2);
const storm=palette(0x293f91,0x5575ff,0x9ddcff,0xf6f5ff,3);
const voidP=palette(0x3b1b69,0x7a44ce,0xc79aff,0xf7dfff,4);
const verdant=palette(0x174d38,0x27c872,0xa7f78b,0xe5ffd3,5);
const gold=palette(0x765323,0xf6aa42,0xffd589,0xfff5ce,6);
export const ELEMENTAL_PALETTES=Object.freeze({fire,frost,storm,void:voidP,verdant,gold});
const equipment=Object.freeze({
 'sunken-crown':fire,'ashglass-crescent':frost,'oathglass-rapier':frost,
 'eclipse-talon':voidP,'thornwheel':verdant,'carillon-maul':gold,'caldera-axe':fire,
 'lantern-glaive':verdant,'gateward':gold,'rift-talons':voidP,
 'glass-choir':frost,'cinder-orrery':fire,'null-canticle':voidP,'sable-codex':gold,
 'thunder-reliquary':storm
});
export function elementalPalette(id,fallback){return Object.hasOwn(equipment,id)?equipment[id]:fallback;}
export const SHAPES=Object.freeze({ring:0,shear:1,crush:2,pierce:3,split:4,fan:5,shock:6,dodge:7,orb:8,bolt:9,shield:10,detail:11,ribbon:12,flame:13,crystal:14});
const common=`
varying vec2 vElementUv;
uniform vec3 elementOuter;
uniform vec3 elementCore;
uniform float elementShape;
uniform float elementTheme;
uniform float elementPhase;
uniform float elementQuiet;
uniform float elementInk;
float elementHash(vec2 p){return fract(sin(dot(p,vec2(27.17,91.73)))*43758.54);}
float elementStroke(float d,float w){return 1.0-smoothstep(w*.30,w,abs(d));}
float elementWindow(float x,float lo,float hi){return smoothstep(lo,lo+.12,x)*(1.0-smoothstep(hi-.12,hi,x));}
`;
const fragment=`
vec2 eP=vElementUv*2.0-1.0;
float eR=length(eP),eA=atan(eP.y,eP.x),eT=elementPhase;
float eMask=0.,eHot=0.,eFeather=0.,eFleck=0.;
float eWave=sin(7.0*eA+eT*5.0)*.032+sin(13.0*eA-eT*7.0)*.021;
float eArc=eR-(.72+eWave);
if(elementQuiet>.5||elementShape==7.){
 eMask=elementStroke(eR-.75,.12);eHot=elementStroke(eR-.75,.044);
}else if(elementShape==0.){
 // Lit annulus, interrupted inner runes, low outer edge. Works on a true
 // ring as well as a bounded quad, never extends beyond its geometry.
 eMask=elementStroke(eR-.89,.105);
 eHot=elementStroke(eR-.925,.035);
 float tick=step(.28,cos(eA*12.0+eT*.35));eFeather=.52*tick*elementStroke(eR-.80,.030);
}else if(elementShape==1.||elementShape==4.){
 // Sweeping crescents with a razor-thin white hot ridge.
 float sweep=elementWindow(eA, -2.92, 2.02);
 if(elementShape==4.)sweep=max(elementWindow(eA,-2.9,-.35),elementWindow(eA,.2,2.8));
 eMask=elementStroke(eArc,.18)*sweep;
 eHot=elementStroke(eArc+.055,.050)*sweep;
 eFeather=elementStroke(eR-.51-eWave,.06)*sweep*.55;
}else if(elementShape==2.||elementShape==6.){
 // Brief radial fracture, concentric outward pulse and localized flash.
 float ridge=.36+.40*clamp(eT,0.,1.);
 float spokes=pow(max(0.,cos(eA*7.0+sin(eR*11.)*.3)),11.);
 eMask=max(elementStroke(eR-ridge-eWave,.15),spokes*elementWindow(eR,.08,.94)*.78);
 eHot=max(elementStroke(eR-ridge-eWave,.035),elementStroke(eR-.15,.14)*max(0.,1.-eT*2.2));
 eFeather=.48*(1.-smoothstep(.13,.74,eR))*(1.-eT);
}else if(elementShape==3.||elementShape==9.){
 // A branched needle/bolt follows the actual forward axis.
 float x=eP.x, y=eP.y;
 float spine=sin(y*12.+eT*5.)*.055+sin(y*28.-eT*9.)*.036;
 float width=.045+.11*(1.-abs(y));
 float body=elementWindow(y,-1.,1.);
 eMask=elementStroke(x-spine,width*2.1)*body;
 eHot=elementStroke(x-spine,width*.65)*body;
 float fork=abs(x-spine)-abs(y+.12)*.37;
 eFeather=elementStroke(fork,.065)*elementWindow(y,-.84,.10)*.75;
 if(elementTheme==2.||elementTheme==6.){float shard=max(0.,1.-abs(x)*2.2-abs(y)*.84);eMask=max(eMask,shard*.7);}
}else if(elementShape==5.){
 float sweep=elementWindow(eA,-2.5,2.5);
 float ray=pow(max(0.,cos(eA*5.+eT*4.)),6.);
 eMask=elementStroke(eR-.67-eWave,.17)*sweep;
 eHot=elementStroke(eR-.70-eWave,.05)*sweep;
 eFeather=ray*elementWindow(eR,.14,.93)*sweep*.57;
}else if(elementShape==8.){
 // A compact soft core with arcing field filaments; no bright square.
 float jag=.66+.055*sin(8.*eA+eT*6.)+.05*sin(17.*eA-eT*3.);
 eMask=max(1.-smoothstep(.10,.80,eR),elementStroke(eR-jag,.13)*.88);
 eHot=max(1.-smoothstep(.06,.23,eR),elementStroke(eR-jag,.035)*.8);
 eFeather=elementStroke(eR-.86,.05)*step(.35,sin(eA*9.+eT*4.))*.6;
}else if(elementShape==10.){
 // Compact shield bubble: hex-like staggered cells and latitude rims.
 vec2 cell=vElementUv*vec2(12.,7.);cell.x+=mod(floor(cell.y),2.)*.5;
 vec2 f=abs(fract(cell)-.5);
 float hex=max(f.x*.91+f.y*.45,f.y);
 float edge=smoothstep(.40,.49,hex);
 float pole=pow(abs(sin(vElementUv.y*3.14159265)),.9);
 eMask=(.16+.55*edge)*pole;
 eHot=.62*edge*pole;
 eFeather=elementStroke(vElementUv.y-.30,.027)+elementStroke(vElementUv.y-.72,.023);
}else if(elementShape==11.){
 // Lit bevels and central ember across existing authored glyph meshes.
 eMask=.86+.14*sin(vElementUv.y*18.+eT*4.);
 eHot=.26+.36*pow(max(0.,cos(eA*5.+eT)),4.);
}else if(elementShape==12.){
 // Flowing bands on an authored sector/ribbon. The geometry contains
 // the exact outer gameplay arc, not a shader approximation of range.
 float stripe=.53+.18*sin(eP.x*15.+eP.y*11.-eT*13.)+.09*sin(eP.x*28.-eT*17.);
 eMask=.48+.45*stripe;
 eHot=pow(max(0.,stripe),3.)*.9;
 eFeather=.26*pow(max(0.,sin(eP.x*22.+eP.y*17.-eT*10.)),8.);
}else if(elementShape==13.){
 // Eroded flame/smoke tongue silhouette on a vertical quad.
 float s=eP.x+sin(eP.y*6.+eT*4.)*.15;
 float envelope=.68*max(0.,.95-abs(eP.y)*.6);
 float d=abs(s)/max(.10,envelope);
 float edge=1.-smoothstep(.58,1.,d);
 float w=elementWindow(eP.y,-1.,1.);
 eMask=edge*w; eHot=(1.-smoothstep(.12,.65,d))*w*(1.-smoothstep(.12,1.,eP.y));eFeather=.24*edge*w;
}else if(elementShape==14.){
 // Angular crystal silhouette and offset triangular fractured faces.
 float h=clamp((eP.y+1.)*.5,0.,1.);
 float side=.74*(1.-h*.72);
 float lean=(h-.25)*.19;
 float angular=abs(eP.x-lean)/max(.10,side);
 float pointed=abs(eP.x-lean)*1.4+h;
 float body=(1.-smoothstep(.83,1.,angular))*(1.-smoothstep(.93,1.03,pointed))*smoothstep(0.,.08,h);
 float bevel=elementStroke(eP.x-lean,.09)+elementStroke(eP.x-lean+side*.64,.055);
 eMask=body*(.68+.27*step(0.,eP.x-lean));eHot=body*clamp(bevel*.78+.18,0.,1.);eFeather=body*.20;
}
// Shape-specific elemental motifs, not just hue swaps. Break up outer
// silhouettes and bright interiors; no stochastic per-frame changes.
if(elementQuiet<.5&&(elementShape==8.||elementShape==13.)){
 if(elementTheme==1.){
  float tongues=.56+.16*sin(eP.x*15.+eT*5.+sin(eP.y*8.))+.13*sin(eP.x*29.-eT*3.);
  eMask*=clamp(1.19-abs(eP.x)*.28-abs(eP.y)*.10+(tongues-.55)*.45,0.,1.);
  eHot*=.57+.43*max(0.,tongues);eFeather=max(eFeather,.23*eMask*tongues);
 }else if(elementTheme==4.){
  float spiral=elementStroke(sin(eA*3.+eR*10.-eT*4.),.28);
  eHot*=.34+.66*spiral;eMask*=.62+.38*spiral;eFeather=max(eFeather,.28*spiral*elementWindow(eR,.40,.92));
 }else if(elementTheme==5.){
  float fil=pow(max(0.,cos(eP.x*22.+sin(eP.y*5.)*1.1-eT*2.)),5.);
  eHot*=.48+.52*fil;eMask*=.66+.34*fil;eFeather=max(eFeather,.27*fil*elementWindow(eR,.1,.87));
 }
}
float eCover=1.-smoothstep(.89,1.,eR);
if(elementShape==10.||elementShape==11.||elementShape==12.)eCover=1.;
else if(elementShape==13.||elementShape==14.)eCover=1.-smoothstep(.92,1.3,eR);
else if(elementShape==0.) eCover=1.-smoothstep(.97,1.,eR);
if(elementQuiet>.5)eCover=1.;
if(elementQuiet<.5&&elementShape!=10.&&elementShape!=12.){
 vec2 cell=floor((eP+.02*eT)*15.);
 eFleck=step(.977,elementHash(cell))*elementStroke(length(fract((eP+.02*eT)*15.)-.5),.23)*elementWindow(eR,.2,.94)*.5;
}
float eAlpha=clamp(max(eMask,max(eFeather,eFleck))*eCover,0.,1.);
if(elementInk>.5){eAlpha=eAlpha>.74?.92:eAlpha>.34?.49:eAlpha>.11?.19:0.;eHot=step(.54,eHot);}
vec3 eColor=mix(elementOuter,diffuseColor.rgb,clamp(eMask*1.22,0.,1.));
eColor=mix(eColor,elementCore,clamp(max(eHot,eFleck*.65),0.,1.));
diffuseColor.rgb=eColor;diffuseColor.a*=eAlpha;
if(diffuseColor.a<.008) discard;
`;
// Chain existing clip/geometry hooks, preserve their cache key + color space.
// All mutable state allocated at construction; all draws update uniforms only.
export function decorateElemental(T,material,shape,palette=gold){
 const {dark,white,kind}=palette;
 const state={elementOuter:{value:new T.Color(dark)},elementCore:{value:new T.Color(white)},elementShape:{value:shape},elementTheme:{value:kind},elementPhase:{value:0},elementQuiet:{value:0},elementInk:{value:0}};
 const prior=material.onBeforeCompile.bind(material),priorKey=material.customProgramCacheKey();
 material.transparent=true;material.depthTest=true;material.depthWrite=false;material.forceSinglePass=true;
 material.userData.elemental=state;
 material.onBeforeCompile=shader=>{
  prior(shader);Object.assign(shader.uniforms,state);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vElementUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvElementUv=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common).replace('#include <color_fragment>','#include <color_fragment>\n'+fragment);
 };
 material.customProgramCacheKey=()=>priorKey+'|iron-elemental-v1';
 return material;
}
export function tintElemental(material,p){const state=material.userData.elemental;if(!state||!p)return;state.elementOuter.value.setHex(p.dark);state.elementCore.value.setHex(p.white);state.elementTheme.value=p.kind;}
export function animateElemental(material,phase,quiet=false,ink=false){const state=material.userData.elemental;if(!state)return;state.elementPhase.value=Number.isFinite(phase)?phase:0;state.elementQuiet.value=quiet?1:0;state.elementInk.value=ink?1:0;}
export function setElementalShape(material,shape){const state=material.userData.elemental;if(state)state.elementShape.value=shape;}
