const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const delta=(x,y)=>((x-y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
export const MAX_BLUR_PIXELS=3;
export function motionCues({speed,impulse,perspective,rolling,rollPhase=0,yaw,previousYaw,dt,mode,reduced,bobEnabled,blurEnabled,healthy,hardCut=false}){
 if(reduced||hardCut)return {bob:0,blur:0};
 const mass=perspective==='first'?.013:.021;
 const angle=delta(yaw,previousYaw),rate=clip(angle/Math.max(dt,1/90),-8,8);
 const bob=!rolling&&bobEnabled?-mass*clip(speed,0,1)*clip(impulse,0,1):0;
 const quick=clip((Math.abs(rate)-1.2)/4.3,0,1);
 const dodge=rolling&&rollPhase>.13&&rollPhase<.69?.40:0;
 const strength=blurEnabled&&mode!=='steady'&&healthy?Math.max(quick,dodge):0;
 return {bob,blur:strength<.18?0:clip((rate<-.08?-1:1)*strength*MAX_BLUR_PIXELS,-MAX_BLUR_PIXELS,MAX_BLUR_PIXELS)};
}
export function makeMotionLens(T,renderer){
 const enabled=renderer.isWebGLRenderer&&typeof renderer.setRenderTarget==='function';
 const uniforms={tex:{value:null},offset:{value:0}};
 let target=null,calls=0,broken=false,w0=0,h0=0;
 const scene=new T.Scene(),camera=new T.Camera();
 const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,toneMapped:true,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D tex;uniform float offset;
  void main(){float radius=length((v-.5)*vec2(1.,.78));
   float edge=smoothstep(.12,.51,radius);
   vec3 c=texture2D(tex,v).rgb;
   if(edge>.025){
    vec2 d=vec2(offset*edge,0.);
    c=mix(c,(texture2D(tex,v-d).rgb+c*1.75+texture2D(tex,v+d).rgb)/3.75,edge*.72);
   }
   gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 });const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;scene.add(quad);
 function draw(world,eye,blur,w,h,scale){
  calls=0;
  if(!enabled||broken||!Number.isFinite(blur)||Math.abs(blur)<.1){renderer.render(world,eye);return;}
  const width=Math.max(8,Math.round(w*Math.min(scale,1.06))),height=Math.max(8,Math.round(h*Math.min(scale,1.06))),old=renderer.getRenderTarget();
  const debug=renderer.debug,onError=debug?.onShaderError;let failed=false;
  if(debug)debug.onShaderError=()=>{failed=true;};
  try{
   if(!target){
    const fp=renderer.extensions?.has('EXT_color_buffer_float')||renderer.extensions?.has('EXT_color_buffer_half_float');
    if(!fp){broken=true;renderer.render(world,eye);return;}
    target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false});
    uniforms.tex.value=target.texture;w0=width;h0=height;
   }else if(w0!==width||h0!==height){target.setSize(width,height);w0=width;h0=height;}
   uniforms.offset.value=clip(blur,-MAX_BLUR_PIXELS,MAX_BLUR_PIXELS)/width;
   renderer.setRenderTarget(target);renderer.render(world,eye);
   renderer.setRenderTarget(old);renderer.render(scene,camera);
   if(failed)throw new Error('Motion lens shader unavailable');
   calls=1;
  }catch{broken=true;renderer.setRenderTarget(old);renderer.render(world,eye);}
  finally{if(debug)debug.onShaderError=onError;renderer.setRenderTarget(old);}
 }
 return {draw,extraPasses:()=>calls};
}

// The isometric floor never changes framebuffer or recompiles the full world
// for a dodge. Use a cheap opacity-only DOM accent with a clear center.
export function isoRollAccent({rolling,rollPhase,enabled,reduced,steady,hardCut=false}){
 if(!rolling||!enabled||reduced||steady||hardCut)return 0;
 const u=clip((rollPhase-.13)/.54,0,1);
 return Math.sin(Math.PI*u)**2;
}
