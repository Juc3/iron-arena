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
export const SHAPES=Object.freeze({ring:0,shear:1,crush:2,pierce:3,split:4,fan:5,shock:6,dodge:7,orb:8,bolt:9,shield:10,detail:11,ribbon:12,flame:13,crystal:14,electricField:15,crystalGrowth:16,groundPlasma:17,haloMantle:18,stormWake:19});
const common=`
varying vec2 vElementUv;
varying vec3 vElementWorld;
varying float vElementFacing;
uniform vec3 elementOuter;
uniform vec3 elementCore;
uniform float elementShape;
uniform float elementTheme;
uniform float elementPhase;
uniform float elementQuiet;
uniform float elementInk;
uniform sampler2D elementFlipbook;
uniform float elementFlipbookReady;
vec3 elementPlumeFrame(vec2 uv,float index){
 // Exactly 8x4 cells, each 112x128. Inset one half texel at edges.
 vec2 local=mix(vec2(.5/112.,.5/128.),vec2(1.-.5/112.,1.-.5/128.),vec2(uv.x,1.-uv.y));
 vec2 tile=vec2(mod(index,8.),floor(index/8.));
 return texture2D(elementFlipbook,(tile+local)/vec2(8.,4.)).rgb;
}
vec3 elementPlume(vec2 uv,float phase,vec2 world){
 float f=fract(phase*1.12+world.x*.17+world.y*.19)*32.;
 float i=floor(f);
 return mix(elementPlumeFrame(uv,i),elementPlumeFrame(uv,mod(i+1.,32.)),fract(f));
}
float elementHash(vec2 p){return fract(sin(dot(p,vec2(27.17,91.73)))*43758.54);}
float elementStroke(float d,float w){return 1.0-smoothstep(w*.30,w,abs(d));}
float elementWindow(float x,float lo,float hi){return smoothstep(lo,lo+.12,x)*(1.0-smoothstep(hi-.12,hi,x));}
// Three-octave bounded value noise. World-position offsets keep crossing
// cards and neighbouring tongues from sharing one flat animated pattern.
float elementNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(elementHash(i),elementHash(i+vec2(1,0)),f.x),mix(elementHash(i+vec2(0,1)),elementHash(i+vec2(1,1)),f.x),f.y);
}
float elementFbm(vec2 p){
 return .56*elementNoise(p)+.29*elementNoise(p*2.07+19.1)+.15*elementNoise(p*4.09-12.3);
}
float electricPath(float y,float seed,float tick){
 float fy=(y+1.)*5.5,iy=floor(fy);
 return mix(elementHash(vec2(iy+seed,tick)),elementHash(vec2(iy+seed+1.,tick)),fract(fy))-.5;
}
float elementHex(vec2 p){
 const vec2 size=vec2(1.,1.7320508);
 vec2 a=mod(p,size)-size*.5,b=mod(p-.5*size,size)-size*.5;
 vec2 q=abs(dot(a,a)<dot(b,b)?a:b);return max(q.x,dot(q,vec2(.5,.8660254)));
}
`;
const fragment=`
vec2 eUv=vElementUv;if(elementShape==16.)eUv.y=mod(eUv.y,2.);vec2 eP=eUv*2.0-1.0;
float eR=length(eP),eA=atan(eP.y,eP.x),eT=elementPhase;
float eMask=0.,eHot=0.,eFeather=0.,eFleck=0.,eSmoke=0.;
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
 float turbulent=elementFbm(eP*vec2(7.,5.5)+vec2(eT*3.,-eT*4.)+vElementWorld.xz*.3);
 float ripple=.10*(turbulent-.48);
 eMask=elementStroke(eArc+ripple,.24)*sweep*(.60+.40*turbulent);
 eHot=max(elementStroke(eArc+.055+ripple,.060),elementStroke(eR-.62-eWave,.031)*.61)*sweep;
 eFeather=elementStroke(eR-.51-eWave,.10)*sweep*.60;
 }else if(elementShape==2.||elementShape==6.){
 // Dense incandescent center at contact, rapidly cooling turbulent
 // cloud behind a jagged expanding shell and radial fractures.
 float phase=clamp(eT,0.,1.),ridge=.27+.54*phase;
 float n=elementFbm(eP*5.6+vec2(phase*2.1,-phase*1.7)+vElementWorld.xz*.63);
 float jag=.09*(n-.5)+eWave;
 float spokeAngle=eA+sin(eR*11.+n*4.)*.08;
 float spokes=pow(max(0.,cos(spokeAngle*8.+n*1.8)),10.);
 float core=1.-smoothstep(.12+.27*phase,.56+.31*phase,eR+jag);
 float hotCore=core*(1.-smoothstep(.11,.69,phase))*(.53+.47*n);
 eMask=max(max(elementStroke(eR-ridge-jag,.19),spokes*elementWindow(eR,.08,.96)*.76),core*(.71+.29*n)*(1.-phase*.70));
 eHot=max(max(elementStroke(eR-ridge-jag,.047)*(1.-phase*.42),hotCore),spokes*elementWindow(eR,.10,.87)*.65*(1.-phase));
 eFeather=.63*(1.-smoothstep(.13,.87,eR))*(1.-phase)*n;
  }else if(elementShape==3.||elementShape==9.){
 // A jagged continuous spine with two independently forked paths, a
 // hot thin core and broad colored corona. No frame-random CPU state.
 float x=eP.x,y=eP.y,seed=floor(vElementWorld.x*3.+vElementWorld.z*4.);
 float tick=floor(eT*19.+seed),body=elementWindow(y,-1.,1.);
 float spine=electricPath(y,seed+3.,tick)*.24;
 float width=.040+.08*(1.-abs(y)),d=abs(x-spine);
 float branchA=spine+(.18-y)*.54+electricPath(y,seed+38.,tick)*.16;
 float branchB=spine-(y+.34)*.58+electricPath(y,seed+71.,tick)*.11;
 float forkA=abs(x-branchA),forkB=abs(x-branchB);
 float aWin=elementWindow(y,-.84,.33),bWin=elementWindow(y,-.45,.91);
 float fork=max(elementStroke(forkA,.035)*aWin,elementStroke(forkB,.032)*bWin);
 float forkGlow=max(elementStroke(forkA,.13)*aWin,elementStroke(forkB,.12)*bWin);
 eMask=max(elementStroke(d,width*2.7)*body,forkGlow*.73);
 eHot=max(elementStroke(d,width*.58)*body,fork*.91);
 eFeather=max(elementStroke(d,width*4.)*.4,forkGlow*.53)*body;
 if(elementTheme==2.||elementTheme==6.){float shard=max(0.,1.-abs(x)*1.94-abs(y)*.84);eMask=max(eMask,shard*.86);eHot=max(eHot,elementStroke(x,.075)*body*.7);}
 }else if(elementShape==5.){
 float sweep=elementWindow(eA,-2.5,2.5);
 float ray=pow(max(0.,cos(eA*5.+eT*4.)),6.);
 eMask=elementStroke(eR-.67-eWave,.17)*sweep;
 eHot=elementStroke(eR-.70-eWave,.05)*sweep;
 eFeather=ray*elementWindow(eR,.14,.93)*sweep*.57;
 }else if(elementShape==8.){
 // Thick luminous core surrounded by rolling plasma and an irregular
 // incandescent corona, rather than a hollow icon.
 float n=elementFbm(eP*5.3+vec2(eT*1.2,-eT*.51)+vElementWorld.xz*.7);
 float jag=.63+.17*(n-.5)+.045*sin(9.*eA+eT*5.);
 float cloud=1.-smoothstep(jag*.58,jag*1.24,eR);
 eMask=max(cloud*(.70+.30*n),elementStroke(eR-jag,.19)*.93);
 eHot=max((1.-smoothstep(.09,.40,eR))*(.74+.26*n),elementStroke(eR-jag,.055)*.74);
 eFeather=(1.-smoothstep(.57,.97,eR))*.62*n;
 }else if(elementShape==10.){
 // Readable curved cellular shield. Front-facing panels are
 // translucent colored glass with faint cell seams, while the outer
 // Fresnel rim and edge-on cells carry the luminous energy. Keep the
 // player silhouette visible; don't stack an opaque white mesh cage.
 vec2 lattice=vElementUv*vec2(8.,6.93);
 float d=elementHex(lattice),edge=smoothstep(.437,.497,d);
 float pole=pow(abs(sin(vElementUv.y*3.14159265)),.65);
 float front=clamp(vElementFacing,0.,1.),fres=pow(1.-front,2.1);
 float rear=gl_FrontFacing?1.:.39;
 float glow=elementFbm(vElementUv*vec2(22.,15.)+vec2(eT*.23,-eT*.12));
 eMask=clamp((.18+.53*edge+.15*edge*fres)*pole+.56*fres,0.,1.)*rear;
 eHot=clamp((.42*edge+.30*edge*fres)*pole+.49*fres+.10*glow,0.,1.)*rear;
 eFeather=.14*glow*pole*(.35+.65*fres)*rear;
 }else if(elementShape==11.){
 // Lit bevels and central ember across existing authored glyph meshes.
 float vein=elementFbm(vElementUv*vec2(10.,17.)+vElementWorld.xz*.9);
 float shardEdge=elementStroke(vElementUv.x-.12,.065)+elementStroke(vElementUv.x-.92,.055);
 float pointed=smoothstep(.69,.97,vElementUv.y);
 eMask=.83+.17*vein;
 eHot=clamp(.09+.32*shardEdge+.45*pointed+.19*pow(vein,3.),0.,1.);
 }else if(elementShape==12.){
 // Tornado-like curved streaming ribbons; hot crescent at the
 // crest, softer turbulence envelope, smoothly tapered ends. Avoid
 // repeated triangular sawteeth and flat, opaque aiming wedges.
 float u=vElementUv.x,v=vElementUv.y;
 float noise=elementFbm(vec2(u*12.-eT*4.1,v*6.2+eT*.51)+vElementWorld.xz*.26);
 float warp=v+.014*sin(u*12.-eT*8.)+.038*(noise-.5);
 float edge=smoothstep(0.,.16,u)*(1.-smoothstep(.83,1.,u));
 float inner=elementStroke(warp-.48,.43),outer=elementStroke(warp-.75,.21);
 eMask=min(1.,.96*inner+.35*outer)*edge*(.86+.14*noise);
 eHot=elementStroke(warp-.67,.13)*(.64+.36*noise)*edge;
 eFeather=.78*elementStroke(warp-.48,.51)*edge*(.72+.28*noise);
 float embers=pow(max(0.,sin(u*87.-eT*20.+noise*4.)*cos(v*21.+noise*7.)),18.);
 eHot=max(eHot,embers*.65*edge*elementStroke(warp-.83,.15));
 }else if(elementShape==13.){
 // Rising turbulent plume. The lower incandescent region rolls into
 // fading ragged smoke; color is decomposed from density and heat.
 float h=clamp(vElementUv.y,0.,1.),x=eP.x;
 vec2 seed=vElementWorld.xz*2.3;
 float t=eT*2.7;
 float n=elementFbm(vec2(x*4.5,h*5.5-t)+seed);
 float coarse=elementFbm(vec2(x*1.9,h*2.7-t*.51)+seed+5.7);
 float warp=.17*sin(h*8.+seed.x+eT*3.)+.48*(coarse-.5)*h;
 float bodyWidth=mix(.84,.14,smoothstep(.12,1.0,h));
 float d=abs(x+warp)/max(.13,bodyWidth);
 float eroded=1.-smoothstep(.65,1.,d+(.48-n)*.85);
 float heightGate=smoothstep(0.,.07,h)*(1.-smoothstep(.87,1.,h));
 float lobes=clamp(.35+.95*n,0.,1.);
 float hot=1.-smoothstep(.18,.72,h+(.49-n)*.18);
 eMask=eroded*heightGate*lobes;
 eHot=eroded*hot*max(.20,1.-smoothstep(.18,.74,d))*heightGate*(.38+.62*n);
 eFeather=(1.-smoothstep(.42,1.07,d))*heightGate*.6;
 eSmoke=(1.-smoothstep(.48,1.08,abs(x+warp)/max(.19,bodyWidth*1.42)))*smoothstep(.43,.76,h)*(1.-smoothstep(.82,1.,h))*smoothstep(.2,.64,coarse);
 // Original ray-integrated plume flipbook: smooth motion between
 // 32 generated density/heat/smoke frames, with old analytic fallback.
 if(elementFlipbookReady>.5){
   vec3 plume=elementPlume(vElementUv,eT,vElementWorld.xz);
   eMask=max(eMask*.28,plume.r*(.84+.16*n));
   eHot=max(eHot*.35,plume.g*.97);
   eFeather=max(eFeather*.40,plume.r*.37);
   eSmoke=max(eSmoke*.40,plume.b);
 }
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
 }else if(elementShape==15.){
 // Dense low radial electric field, eight localized roaming points rather
 // than a vertical icon. Multiple fork families with a colored plasma
 // mantle, distinct from frost's upright opaque shards.
 float n=elementFbm(eP*5.8+vec2(eT*.71,-eT*.92)+vElementWorld.xz*.55);
 float phase=floor(eT*18.);
 float theta=eA;
 float bend=.70*(n-.48)+.13*sin(eR*19.+phase*.91);
 float armA=abs(sin(theta*3.0+eR*3.8+bend+phase*.31));
 float armB=abs(sin(theta*5.0-eR*5.1+bend+phase*.34));
 float radial=elementWindow(eR,.07,.97)*(.64+.36*n);
 float branches=max((1.-smoothstep(.045,.40,armA)),(1.-smoothstep(.03,.29,armB))*.65)*radial;
 float inner=1.-smoothstep(.05,.34,eR);
 float mantle=(1.-smoothstep(.43,1.,eR))*(.57+.43*n);
 float rim=elementStroke(eR-(.62+.14*(n-.5)),.12)*smoothstep(.18,.67,n);
 eMask=max(mantle*.76,max(branches*.98,rim*.64));
 eHot=max(max((1.-smoothstep(.035,.19,armA))*radial*.91,(1.-smoothstep(.020,.16,armB))*radial*.60),inner*.72);
 eFeather=mantle*.83;
 }else if(elementShape==16.){
 // Faceted blue ice masses with dark mineral interior and hot fracture
 // ridges; only the smallest GPU animated fragments use the second UV lane.
 float h=eUv.y;
 float veins=elementFbm(eUv*vec2(5.,8.)+vElementWorld.xz*.55);
 float ridges=elementStroke(eUv.x-.075,.068);
 float sharp=elementStroke(sin(eUv.x*9.+h*13.+veins*3.),.10);
 eMask=.93+.07*veins;
 eHot=clamp(.06+.49*ridges+.05*sharp+(elementTheme==2.?.63:.20)*smoothstep(.74,.98,h),0.,1.);
 eFeather=.08*sharp;
 }else if(elementShape==17.){
 // Diffuse grounded, irregular plasma. Build opacity from noise rather
 // than outline; bright scattered crystalline/magical glints ride on top.
 float n=elementFbm(eP*6.2+vec2(eT*.6,-eT*.87)+vElementWorld.xz*.63);
 float edge=1.-smoothstep(.40,.99,eR+(.5-n)*.18);
 float glint=pow(max(0.,sin(eP.x*24.+n*17.)*cos(eP.y*22.-n*14.)),7.);
 eMask=edge*(.53+.47*n);eHot=edge*(.18+.34*n+.46*glint);
 eFeather=edge*.78;
 }else if(elementShape==18.){
 // A broad irregular burning ground band, inside the actual pulse rim.
 float n=elementFbm(vec2(eA*8.,eR*10.-eT*3.)+vElementWorld.xz*.56);
 float swell=.84+.055*(n-.5)+.035*sin(eA*13.+eT*3.);
 float band=elementStroke(eR-swell,.25);
 eMask=band*(.65+.35*n);eHot=elementStroke(eR-swell+.018,.11)*(.44+.56*n);
 eFeather=band*.82;
 }else if(elementShape==19.){
 // Stretch the existing traversed trail, not the contact radius. Multiple
 // short bent filaments sit inside a blue-violet low plasma wake.
 float y=eP.y,x=eP.x,seed=floor(vElementWorld.x*2.+vElementWorld.z*2.3);
 float t=floor(eT*13.),env=elementWindow(y,-1.,1.);
 float n=elementFbm(eP*vec2(5.,6.)+vec2(seed,eT*2.));
 float spine=.27*electricPath(y,seed,t);
 float branchA=spine+.25*(y+.50)+.38*electricPath(y,seed+19.,t);
 float branchB=spine-.40*(y-.21)+.37*electricPath(y,seed+41.,t);
 float main=elementStroke(x-spine,.14),a=elementStroke(x-branchA,.11),b=elementStroke(x-branchB,.09);
 float body=(1.-smoothstep(.22,.94,abs(x)+.20*(.5-n)))*env;
 eMask=max(body*.73,max(main,max(a,b))*.92*env);
 eHot=max(main*.79,max(a*.64,b*.65))*env;
 eFeather=body*.65;
 }
 // Shape-specific elemental motifs, not just hue swaps. Break up outer
// silhouettes and bright interiors; no stochastic per-frame changes.
if(elementQuiet<.5&&(elementShape==8.||elementShape==13.)){
 if(elementTheme==1.){
  float tongues=.56+.16*sin(eP.x*15.+eT*5.+sin(eP.y*8.))+.13*sin(eP.x*29.-eT*3.);
  eMask*=clamp(1.19-abs(eP.x)*.28-abs(eP.y)*.10+(tongues-.55)*.45,0.,1.);
  eHot*=.78+.22*max(0.,tongues);eFeather=max(eFeather,.35*eMask*tongues);
 }else if(elementTheme==4.){
  float spiral=elementStroke(sin(eA*3.+eR*10.-eT*4.),.28);
  eHot*=.38+.62*spiral;eMask*=.62+.38*spiral;eFeather=max(eFeather,.40*spiral*elementWindow(eR,.40,.92));
 }else if(elementTheme==5.){
  float fil=pow(max(0.,cos(eP.x*22.+sin(eP.y*5.)*1.1-eT*2.)),5.);
  eHot*=.45+.55*fil;eMask*=.74+.26*fil;eFeather=max(eFeather,.44*fil*elementWindow(eR,.1,.87));
 }
}
float eCover=1.-smoothstep(.89,1.,eR);
if(elementShape==10.||elementShape==11.||elementShape==12.||elementShape==16.)eCover=1.;
else if(elementShape==13.||elementShape==14.)eCover=1.-smoothstep(.92,1.3,eR);
else if(elementShape==0.||elementShape==18.) eCover=1.-smoothstep(.97,1.,eR);
if(elementQuiet>.5)eCover=1.;
if(elementQuiet<.5&&elementShape!=10.&&elementShape!=12.){
 vec2 cell=floor((eP+.02*eT)*15.);
 eFleck=step(.977,elementHash(cell))*elementStroke(length(fract((eP+.02*eT)*15.)-.5),.23)*elementWindow(eR,.2,.94)*.5;
}
float eAlpha=clamp(max(max(eMask,eSmoke*.68),max(eFeather,eFleck))*eCover,0.,1.);
if(elementInk>.5){eAlpha=eAlpha>.74?.92:eAlpha>.34?.49:eAlpha>.11?.19:0.;eHot=step(.54,eHot);}
vec3 eColor=mix(elementOuter,diffuseColor.rgb,clamp(eMask*1.22,0.,1.));
float hotMix=clamp(max(eHot,eFleck*.65),0.,1.);
if((elementShape==13.||elementShape==12.||elementShape==18.)&&elementTheme==1.){
 vec3 bodyOrange=mix(vec3(.30,.024,.003),vec3(1.,.18,.012),clamp(eMask,0.,1.));
 vec3 hotOrange=mix(vec3(1.,.47,.035),elementCore,smoothstep(.82,.99,eHot)*.61);
 eColor=mix(bodyOrange,hotOrange,hotMix);
 
}else if(elementTheme==3.&&(elementShape==3.||elementShape==9.||elementShape==15.||elementShape==19.)){
 // Saturated blue corona, small white fork junctions. Do not let the
 // new bloom turn the entire spark into an overexposed icicle.
 vec3 stormBody=mix(vec3(.035,.045,.37),vec3(.09,.24,1.0),eMask);
 eColor=mix(eColor,stormBody,eMask*.73);
 eColor=mix(eColor,elementCore,smoothstep(.58,1.,hotMix)*.75);
 }else if(elementShape==16.&&elementTheme==2.){
 // Not a white icicle: azure/cyan facets with selective pale highlights.
 float facet=clamp(diffuseColor.b*1.12,.10,.94);
 vec3 icyBody=mix(vec3(.012,.043,.13),vec3(.045,.34,.70),facet);
 eColor=mix(icyBody,diffuseColor.rgb,.14);
 eColor=mix(eColor,elementCore,smoothstep(.35,.83,hotMix)*.84);
 }else if(elementShape==17.&&elementTheme==2.){
 vec3 mist=mix(vec3(.012,.055,.20),vec3(.025,.28,.62),eMask);
 eColor=mix(mist,elementCore,smoothstep(.60,.95,hotMix)*.37);
 }else if(elementShape==10.){
 // Saturated translucent cells and a sparse bright edge; white only
 // at glancing Fresnel crests, not every panel over the player.
 float rim=pow(1.-clamp(vElementFacing,0.,1.),2.1);
 eColor=mix(elementOuter,diffuseColor.rgb,.51+.32*rim);
 eColor=mix(eColor,elementCore,smoothstep(.40,.96,hotMix)*(.55+.45*rim));
 }else eColor=mix(eColor,elementCore,hotMix);
// Most old palette values were <=1 linear and never passed the existing
// HDR bloom threshold. Raise only the radiant core, not the entire floor
// marker; direct/ink rendering still has the same authored alpha boundary.
if(elementQuiet<.5&&elementInk<.5){
 float flare=elementShape==0.?1.35:elementShape==11.?1.15:elementShape==10.?1.48:3.45;
 if(elementTheme==3.&&(elementShape==3.||elementShape==9.||elementShape==15.||elementShape==19.))flare=1.58;
 if(elementShape==16.||elementShape==17.)flare=.70;
 if(elementShape==16.&&elementTheme==2.)flare=.98;
 if(elementShape==12.||elementShape==18.)flare=1.25;
 if(elementShape==13.&&elementTheme==1.)flare=1.8;
 eColor*=1.+flare*pow(max(eHot,eFleck*.45),1.15);
 if(elementShape==13.){vec3 soot=mix(elementOuter,vec3(.075,.069,.064),elementTheme==1.?.8:.31);eColor=mix(eColor,soot,eSmoke*(1.-eHot)*.76);}
}
diffuseColor.rgb=eColor;diffuseColor.a*=eAlpha;
if(diffuseColor.a<.008) discard;
`;
// One original density-mask atlas per Three runtime. Game startup can
// display the analytic fallback before asynchronous upload; no per-cast
// request, texture allocation, or framebuffer pass. No source footage pixels.
const plumeBooks=new WeakMap();
export function getElementalPlumeBook(T){
 let book=plumeBooks.get(T);if(book)return book;
 const fallback=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);fallback.needsUpdate=true;
 book={elementFlipbook:{value:fallback},elementFlipbookReady:{value:0}};
 plumeBooks.set(T,book);
 if(typeof Image!=='undefined'&&typeof document!=='undefined'&&typeof document.createElementNS==='function'){
  try{new T.TextureLoader().load(new URL('./art-materials/vfx-plume-atlas.png',import.meta.url).href,texture=>{
   texture.colorSpace=T.NoColorSpace;texture.flipY=false;texture.generateMipmaps=false;
   texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
   book.elementFlipbook.value=texture;book.elementFlipbookReady.value=1;fallback.dispose();
  },undefined,()=>{});}catch{}
 }
 return book;
}
// Chain existing clip/geometry hooks, preserve their cache key + color space.
// All mutable state allocated at construction; all draws update uniforms only.
export function decorateElemental(T,material,shape,palette=gold){
 const {dark,white,kind}=palette;
 const state={elementOuter:{value:new T.Color(dark)},elementCore:{value:new T.Color(white)},elementShape:{value:shape},elementTheme:{value:kind},elementPhase:{value:0},elementQuiet:{value:0},elementInk:{value:0}};
 const prior=material.onBeforeCompile.bind(material),priorKey=material.customProgramCacheKey();
 material.transparent=true;material.depthTest=true;material.depthWrite=false;material.forceSinglePass=true;
 material.userData.elemental=state;
 material.onBeforeCompile=shader=>{
  prior(shader);Object.assign(shader.uniforms,state,getElementalPlumeBook(T));
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vElementUv;\nvarying vec3 vElementWorld;\nvarying float vElementFacing;\nuniform float elementShape;\nuniform float elementPhase;').replace('#include <begin_vertex>',`#include <begin_vertex>
vElementUv=uv;
if(elementShape==16.){
  float seed=dot(position.xz,vec2(2.17,4.31));
  float t=fract(elementPhase*1.36+seed*.17+.24);
  if(uv.y>1.5){
    float lift=max(0.,4.*t*(1.-t))*.30;
    transformed.y+=lift;
    transformed.xz*=.89+.32*t;
  }else{
    // Repeated roaming spark crystals rise irregularly out of the floor;
    // actual world position and contact radius remain authoritative.
    transformed.y*=.86+.14*sin(elementPhase*6.+seed);
  }
}
vec4 elementalPos=vec4(transformed,1.);
#ifdef USE_INSTANCING
 elementalPos=instanceMatrix*elementalPos;
#endif
vElementWorld=(modelMatrix*elementalPos).xyz;
vec3 elementalView=(modelViewMatrix*elementalPos).xyz;
vec3 normalView=normalMatrix*normal;
vec3 elementalN=length(normalView)>.001?normalize(normalView):vec3(0.,0.,1.);
vElementFacing=abs(dot(elementalN,isOrthographic?vec3(0.,0.,1.):normalize(-elementalView)));
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common).replace('#include <color_fragment>','#include <color_fragment>\n'+fragment);
 };
 material.customProgramCacheKey=()=>priorKey+'|iron-elemental-v1-rich-v4';
 return material;
}
export function tintElemental(material,p){const state=material.userData.elemental;if(!state||!p)return;state.elementOuter.value.setHex(p.dark);state.elementCore.value.setHex(p.white);state.elementTheme.value=p.kind;}
export function animateElemental(material,phase,quiet=false,ink=false){const state=material.userData.elemental;if(!state)return;state.elementPhase.value=Number.isFinite(phase)?phase:0;state.elementQuiet.value=quiet?1:0;state.elementInk.value=ink?1:0;}
export function setElementalShape(material,shape){const state=material.userData.elemental;if(state)state.elementShape.value=shape;}
