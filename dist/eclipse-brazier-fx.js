import {getElementalPlumeBook} from './elemental-fx.js';
// Local fire and smoke at actual furnace/brazier coals. Shared authored 32
// frame flipbook with elemental VFX (RGB density/heat/smoke, NOT source footage).
// One transparent, depth-tested batched draw; no dynamic lights, FBO, or
// per-frame CPU particle update. Two crossed world-space cards per emitter.
export function makeEclipseBrazierFx(T,group,emitters){
 const plume=getElementalPlumeBook(T),clock={value:0};
 const geometry=new T.PlaneGeometry(1,1);
 const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:true,forceSinglePass:true});
 material.userData.preserveArtColor=true;
 const prev=material.onBeforeCompile,prior=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>prior+'|eclipse-brazier-plume-1';
 material.onBeforeCompile=function(shader,renderer){
  prev.call(this,shader,renderer);Object.assign(shader.uniforms,plume,{brazierClock:clock});
  shader.vertexShader='varying vec2 vBrazierUv;\nvarying vec3 vBrazierOrigin;\nvarying float vBrazierFacing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vBrazierUv=uv;
    vBrazierFacing=1.;
    #ifdef USE_INSTANCING
      vBrazierOrigin=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      vec3 vCard=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
      vec3 nCard=normalize(mat3(modelViewMatrix*instanceMatrix)*normal);
      vBrazierFacing=abs(dot(nCard,isOrthographic?vec3(0.,0.,1.):normalize(-vCard)));
    #else
      vBrazierOrigin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
    #endif
  `);
  shader.fragmentShader=`uniform float brazierClock;
  uniform sampler2D elementFlipbook;
  uniform float elementFlipbookReady;
  varying vec2 vBrazierUv;varying vec3 vBrazierOrigin;varying float vBrazierFacing;
  vec3 brazierFrame(vec2 uv,float i){
    vec2 local=mix(vec2(.5/112.,.5/128.),vec2(1.-.5/112.,1.-.5/128.),vec2(uv.x,1.-uv.y));
    vec2 tile=vec2(mod(i,8.),floor(i/8.));return texture2D(elementFlipbook,(tile+local)/vec2(8.,4.)).rgb;
  }
  vec3 brazierSample(vec2 uv,float t){
    // Soft analytic startup fallback remains visible while atlas streams.
    float x=uv.x*2.-1.,y=uv.y;
    float sway=.12*sin(y*7.+t*7.)+.08*sin(y*15.-t*8.);
    float width=max(.12,.88*(1.-y));
    float f=(1.-smoothstep(width*.18,width,abs(x-sway*y)))*(1.-smoothstep(.55,.88,y));
    vec3 fallback=vec3(f,f*(1.-smoothstep(.12,.58,y)),f*.20+max(0.,1.-abs(x-sway)*2.8)*smoothstep(.40,.78,y)*(.83-smoothstep(.78,1.,y)*.83));
    if(elementFlipbookReady<.5)return fallback;
    float f0=fract(t*.77+dot(vBrazierOrigin.xz,vec2(.117,.093)))*32.;
    float i=floor(f0);return mix(brazierFrame(uv,i),brazierFrame(uv,mod(i+1.,32.)),fract(f0));
  }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvB=vBrazierUv;
    vec3 pB=brazierSample(uvB,brazierClock);
    float density=pB.r,hot=pB.g,smoke=pB.b;
    float fade=(1.-smoothstep(.84,1.,uvB.y))*smoothstep(0.,.045,uvB.y);
    float alpha=(.86*density+.31*smoke*(1.-hot))*fade*(.25+.75*vBrazierFacing);
    vec3 darkSmoke=vec3(.055,.061,.069);
    vec3 ember=vec3(.72,.052,.004);
    vec3 flame=mix(ember,vec3(2.20,.64,.065),smoothstep(.12,.72,hot));
    flame=mix(flame,vec3(2.75,1.75,.73),smoothstep(.65,1.,hot));
    outgoingLight=mix(darkSmoke,flame,smoothstep(.05,.36,density));
    diffuseColor.a=clamp(alpha,0.,.94);
    if(diffuseColor.a<.018)discard;
    #include <opaque_fragment>`);
 };
 const count=emitters.length*2,mesh=new T.InstancedMesh(geometry,material,count);
 mesh.name='Eclipse live flame and smoke';mesh.renderOrder=4;
 mesh.receiveShadow=false;mesh.castShadow=false;
 const transform=new T.Object3D();let index=0;
 for(const e of emitters){
  const [a,x,y,r,w,h]=e,sa=Math.sin(a),ca=Math.cos(a);
  for(let j=0;j<2;j++){
   transform.position.set(x*ca+r*sa,y+h*.5,r*ca-x*sa);
   transform.scale.set(w,h,1);
   transform.rotation.set(0,a+.39+j*Math.PI/2,0);transform.updateMatrix();
   mesh.setMatrixAt(index++,transform.matrix);
  }
 }
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
 const reduce=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 return {mesh,count,triangles:count*2,update(seconds){clock.value=reduce.matches?0:(Number.isFinite(seconds)?seconds%3600:0);}};
}
