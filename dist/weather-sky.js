import {SKY_PRESETS} from './sky-presets.js';
export const SKY_QUALITY=Object.freeze({
 steady:Object.freeze({width:192,height:96,steps:8,interval:.65}),
 auto:Object.freeze({width:288,height:144,steps:12,interval:.34}),
 detail:Object.freeze({width:416,height:208,steps:16,interval:.25})
});
export const WEATHER_POINTS=192;
const KINDS={none:0,dust:1,rain:2,storm:2,snow:3,pollen:4};
const COLOR_UNIFORMS=['horizon','zenith','low','high'];
const VERT='varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const QUAD='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Each sample integrates a 3D density in a finite cloud layer.
// Only the cached low-resolution panoramas pay the volumetric cost.
const VOLUME=`
 varying vec2 uv0;
 uniform vec3 horizon,zenith,low,high,sun;
 uniform float coverage,altitude,depth,wind,time;
 uniform int steps;
 const float PI=3.14159265359;
 float hashes(vec3 p){p=fract(p*.3183099+vec3(.1,.7,.9));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hashes(i),hashes(i+vec3(1,0,0)),f.x),mix(hashes(i+vec3(0,1,0)),hashes(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hashes(i+vec3(0,0,1)),hashes(i+vec3(1,0,1)),f.x),mix(hashes(i+vec3(0,1,1)),hashes(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float density(vec3 p,float h){
  vec3 st=p*vec3(.025,.034,.025);st.xz+=vec2(.010,.005)*time*wind;
  float s=noise3(st)+.32*noise3(st*2.2+vec3(10.1,6.9,4.2))+.11*noise3(st*4.8);
  float profile=smoothstep(0.,.26,h)*(1.-smoothstep(.51,1.,h));
  return smoothstep(.93-coverage*.66,1.17-coverage*.64,s)*profile;
 }
 void main(){
  float a=(uv0.x-.5)*2.*PI,e=(uv0.y-.5)*PI,ce=cos(e);
  vec3 d=vec3(sin(a)*ce,sin(e),cos(a)*ce);
  float h=dot(d,sun),sunDot=max(0.,h);
  float stars=step(.99935,hashes(vec3(floor(uv0*vec2(472.,228.)),.43)));
  vec3 base=mix(horizon,zenith,smoothstep(-.12,.78,d.y))+(low*.44+high*.12)*pow(sunDot,28.);
  base+=high*pow(sunDot,690.)*.76;
  float night=1.-smoothstep(.020,.070,dot(zenith,vec3(.2126,.7152,.0722)));
  base+=vec3(stars*.28*night*smoothstep(.06,.36,d.y));
  vec3 scatter=vec3(0.);float trans=1.;
  if(d.y>.022){
   float entry=altitude/max(d.y,.04),exit=min((altitude+depth)/max(d.y,.04),940.);
   float stride=max(0.,(exit-entry)/float(steps)),seed=fract(sin(dot(uv0,vec2(12.9898,78.233)))*43758.5453);
   if(stride>.0){
    for(int i=0;i<16;i++){
     if(i>=steps||trans<.055)break;
     float t=entry+(float(i)+.20+.57*seed)*stride;
     vec3 p=d*t;float f=density(p,clamp((p.y-altitude)/depth,0.,1.));
     if(f>.018){
      float sunProbe=noise3((p+sun*13.)*vec3(.025,.034,.025)+vec3(time*wind*.01,0.,time*wind*.005));
      float lighting=clamp(.28+.58*(1.-sunProbe)+.20*pow(sunDot,8.),.14,.98);
      float absorbed=1.-exp(-f*stride*.084);
      scatter+=trans*absorbed*mix(low,high,lighting);
      trans*=1.-absorbed;
     }
    }
   }
  }
  vec3 col=mix(base,scatter+base*trans,smoothstep(.025,.14,d.y));
  gl_FragColor=vec4(col,1.);
 }
`;
const DOME=`
 varying vec3 direction;
 uniform sampler2D panorama;
 uniform vec3 horizon,zenith,high,sun;
 uniform float available,ink;
 const float PI=3.14159265359;
 void main(){
  vec3 d=normalize(direction);float el=asin(clamp(d.y,-1.,1.));
  vec2 uv=vec2(atan(d.x,d.z)/(2.*PI)+.5,el/PI+.5);
  vec3 fallback=mix(horizon,zenith,smoothstep(-.14,.8,d.y))+high*.4*pow(max(0.,dot(d,sun)),90.);
  vec3 c=fallback;if(available>.5)c=texture2D(panorama,uv).rgb;
  if(ink>.5){
   // Grade the finished cloud/sky image, including no-RT fallback. Preserve
   // chroma and keep the dimmest weather from collapsing to a black flat.
   float l=dot(c,vec3(.2126,.7152,.0722)), perceptual=sqrt(max(l,0.));
   float quant=floor(perceptual*17.+.5)/17.;
   c*=mix(1.,(quant*quant+.003)/(l+.003),.84);
  }
  gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
const PARTICLES=`
 uniform float time,amount,mode;
 attribute vec3 seed;
 varying vec3 tint;
 varying float alpha;
 void main(){
  vec3 p=seed;
  float fall=mode==2.?2.1:mode==3.?.26:.13;
  p.y=mod(seed.y-time*fall+6.,6.)+.4;
  p.x+=sin(time*(mode==3.?.51:.36)+seed.y)*.43+(mode==2.?(.32*p.y):0.);
  float visibleStep=step(fract(seed.x*.719+seed.z*.385),amount);
  tint=mode==2.?vec3(.52,.72,.87):mode==3.?vec3(.89,.94,1.):mode==4.?vec3(1.,.87,.47):vec3(.91,.64,.38);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp((mode==2.?46.:mode==3.?33.:28.)/max(3.,-mv.z),1.75,13.);
  alpha=visibleStep*smoothstep(1.5,3.,-mv.z)*.55;
 }`;
const DOTS=`
 uniform float mode,ink;
 varying vec3 tint;
 varying float alpha;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float m=mode==2.?(1.-smoothstep(.01,.17,abs(p.x+p.y*.22)))*(1.-smoothstep(.28,.50,abs(p.y))):max(0.,1.-length(p)*2.0);
  if(ink>.5)m=m>.61?1.:m>.24?.45:0.;
  gl_FragColor=vec4(tint,m*alpha);if(gl_FragColor.a<.018)discard;
 #include <colorspace_fragment>
 }`;
export function makeWeatherSky(T,world,renderer,{sun,rim,touch=false}={}){
 const presets=SKY_PRESETS, uniforms={};
 for(const key of COLOR_UNIFORMS)uniforms[key]={value:new T.Color()};
 for(const key of ['coverage','altitude','depth','wind','time','steps'])uniforms[key]={value:0};
 uniforms.sun={value:new T.Vector3()};
 const skyUniforms={horizon:uniforms.horizon,zenith:uniforms.zenith,high:uniforms.high,sun:uniforms.sun,available:{value:0},panorama:{value:null},ink:{value:0}};
 const dome=new T.Mesh(new T.SphereGeometry(83,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,depthTest:false,uniforms:skyUniforms,vertexShader:VERT,fragmentShader:DOME
 }));
 dome.frustumCulled=false;dome.renderOrder=-100;world.add(dome);
 const enabled=!!renderer.isWebGLRenderer && typeof renderer.setRenderTarget==='function';
 const panoScene=new T.Scene(),panoCam=new T.Camera();
 const panoGeo=new T.PlaneGeometry(2,2),panoMat=new T.ShaderMaterial({uniforms,vertexShader:QUAD,fragmentShader:VOLUME,depthWrite:false,depthTest:false,toneMapped:false});
 const panoQuad=new T.Mesh(panoGeo,panoMat);panoQuad.frustumCulled=false;panoScene.add(panoQuad);
 const seed=new Float32Array(WEATHER_POINTS*3),hash=n=>{const a=Math.sin(n*127.1+7.9)*43758.5453;return a-Math.floor(a);};
 for(let i=0;i<WEATHER_POINTS;i++){seed[i*3]=(hash(i*3+1)-.5)*32;seed[i*3+1]=hash(i*3+2)*6;seed[i*3+2]=(hash(i*3+3)-.5)*32;}
 const pGeo=new T.BufferGeometry();pGeo.setAttribute('position',new T.BufferAttribute(seed,3));pGeo.setAttribute('seed',new T.BufferAttribute(seed,3));
 const fx={time:{value:0},amount:{value:0},mode:{value:0}};
 fx.ink=skyUniforms.ink;
 const particles=new T.Points(pGeo,new T.ShaderMaterial({uniforms:fx,vertexShader:PARTICLES,fragmentShader:DOTS,transparent:true,depthWrite:false,toneMapped:false}));
 particles.frustumCulled=false;particles.visible=false;world.add(particles);
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const boltMat=new T.LineBasicMaterial({color:0xafa9ee,transparent:true,opacity:.65,toneMapped:false,depthWrite:false});
 const boltGeo=new T.BufferGeometry().setFromPoints([[19,27,-20],[19.6,22,-20],[18.7,21,-20],[20,17,-20],[19.9,11,-20]].map(p=>new T.Vector3(...p)));
 const bolt=new T.Line(boltGeo,boltMat);bolt.visible=false;world.add(bolt);
 const fill=world.children.find(n=>n.isHemisphereLight);
 const gate=world.children.find(n=>n.isSpotLight&&n.name==='Pale stone return at training gate');
 const baseline={probe:world.environmentIntensity,gate:gate?.intensity,exposure:renderer.toneMappingExposure};
 const neutral=new T.Color('#cdd9f0'),fogFallback=world.fog;
 let quality='auto',current=presets[0],nextAt=0,target=null,dirty=true,good=enabled,validated=false,renders=0;
 const sunPosition=new T.Vector3(),lightColor=new T.Color();
 function setMode(mode){
  const m=SKY_QUALITY[mode]?mode:'auto';if(m===quality&&target)return;
  quality=m;const q=SKY_QUALITY[m];uniforms.steps.value=q.steps;
  if(good){
   if(!target){target=new T.WebGLRenderTarget(q.width,q.height,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.UnsignedByteType});target.texture.wrapS=T.RepeatWrapping;skyUniforms.panorama.value=target.texture;}
   else target.setSize(q.width,q.height);
  }
  dirty=true;
 }
 function setPreset(id){
  const p=presets.find(x=>x.id===id)||presets[0];current=p;
  for(const key of COLOR_UNIFORMS)uniforms[key].value.set(p[key]);
  uniforms.sun.value.set(...p.sun).normalize();
  uniforms.coverage.value=p.clouds;uniforms.altitude.value=p.altitude;uniforms.depth.value=p.depth;uniforms.wind.value=p.wind;
  if(fogFallback?.isFogExp2){fogFallback.color.set(p.fogColor);fogFallback.density=p.fogDensity;}
  if(sun){sun.color.set(p.sunColor);sun.intensity=p.sunIntensity;sunPosition.copy(uniforms.sun.value).multiplyScalar(27);sunPosition.y=Math.max(9,sunPosition.y);sun.position.copy(sunPosition);}
  if(fill){lightColor.set(p.zenith).lerp(neutral,.70);fill.color.copy(lightColor);fill.intensity=.90+Math.min(1.7,p.sunIntensity)*.12;}
  if(rim)rim.intensity=Math.max(1.20,Math.min(1.72,1.22+p.sunIntensity*.15));
  if(p.lightBalance){
   const b=p.lightBalance;
   if(fill){fill.color.set('#809fd7');fill.intensity=b.fill;}
   if(rim)rim.intensity=b.rim;
   if(gate)gate.intensity=baseline.gate*b.gate;
   world.environmentIntensity=baseline.probe*b.probe;
   if(baseline.exposure!==undefined)renderer.toneMappingExposure=b.exposure;
  }else{
   if(gate)gate.intensity=baseline.gate;
   world.environmentIntensity=baseline.probe;
   if(baseline.exposure!==undefined)renderer.toneMappingExposure=baseline.exposure;
  }
  fx.mode.value=KINDS[p.kind]??0;fx.amount.value=p.FX;particles.visible=fx.mode.value>0&&p.FX>0;
  skyUniforms.available.value=0;bolt.visible=false;dirty=true;
  return p;
 }
 function update(elapsed,camera,player,{deferRefresh=false,fogDepthScale=1}={}){
  dome.position.copy(camera.position);particles.position.set(player.x,0,player.z);
  if(fogFallback?.isFogExp2)fogFallback.density=current.fogDensity*fogDepthScale;
  fx.time.value=reduced.matches?0:elapsed;
  bolt.visible=!reduced.matches&&current.kind==='storm'&&(elapsed%17.73)>10.56&&(elapsed%17.73)<10.70;
  if(!good||!target||deferRefresh||(!dirty&&(elapsed<nextAt||reduced.matches)))return;
  const old=renderer.getRenderTarget(),debug=!validated?renderer.debug:null;
  const onError=debug?.onShaderError;let shaderFailed=false;
  if(debug)debug.onShaderError=()=>{shaderFailed=true;};
  try{uniforms.time.value=reduced.matches?0:elapsed;renderer.setRenderTarget(target);renderer.render(panoScene,panoCam);renders++;
   if(shaderFailed){good=false;skyUniforms.available.value=0;}
   else {validated=true;skyUniforms.available.value=1;nextAt=elapsed+SKY_QUALITY[quality].interval;dirty=false;}
  }catch{good=false;skyUniforms.available.value=0;}
  finally{if(debug)debug.onShaderError=onError;renderer.setRenderTarget(old);}
 }
 setMode(quality);setPreset(current.id);
 return {presets,setPreset,setMode,update,setCel(enabled){skyUniforms.ink.value=enabled?1:0;},invalidateGPU(){dirty=true;skyUniforms.available.value=0;},stats:()=>({mode:quality,preset:current.id,cloudBudget:SKY_QUALITY[quality],volumeTarget:!!target&&good,renders,passesPerRefresh:1})};
}
