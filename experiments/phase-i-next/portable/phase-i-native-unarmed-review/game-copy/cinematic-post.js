/**
 * Bounded linear-HDR post stack for Three.js r180/WebGL2.
 * One scene render, three quarter-resolution bloom passes, one full-resolution
 * output pass. Steady/cel/inspection can bypass all targets and extra draws.
 * Sources: r180 OutputPass, UnrealBloomPass and WebGLRenderTarget APIs.
 * Camera motion uses depth reprojection, not per-object motion vectors. Spatial
 * antialiasing uses current frame edges; never accumulates moving-scene history.
 */
const QUAD = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const BRIGHT = `
 varying vec2 vUv;
 uniform sampler2D source;
 uniform vec2 texel;
 uniform float threshold;
 vec3 highlight(vec3 color){
   color=max(color,vec3(0.));
   float luma=dot(color,vec3(.2126,.7152,.0722));
   float knee=.35;
   float soft=clamp(luma-threshold+knee,0.,2.*knee);
   soft=soft*soft/(4.*knee+.001);
   return min(color,vec3(8.))*max(soft,luma-threshold)/max(luma,.001);
 }
 void main(){
   vec2 t=texel*1.25;
   vec3 c=highlight(texture2D(source,vUv+vec2(-t.x,-t.y)).rgb)
          +highlight(texture2D(source,vUv+vec2(t.x,-t.y)).rgb)
          +highlight(texture2D(source,vUv+vec2(-t.x,t.y)).rgb)
          +highlight(texture2D(source,vUv+vec2(t.x,t.y)).rgb);
   gl_FragColor=vec4(c*.25,1.);
 }`;
const BLUR = `
 varying vec2 vUv;
 uniform sampler2D source;
 uniform vec2 stride;
 void main(){
   vec3 c=texture2D(source,vUv).rgb*.227027;
   c+=(texture2D(source,vUv+stride*1.384615).rgb+
       texture2D(source,vUv-stride*1.384615).rgb)*.316216;
   c+=(texture2D(source,vUv+stride*3.230769).rgb+
       texture2D(source,vUv-stride*3.230769).rgb)*.070270;
   gl_FragColor=vec4(c,1.);
 }`;
const OUTPUT = `
 varying vec2 vUv;
 uniform sampler2D source,bloom,depthMap;
 uniform vec2 texel;
 uniform float bloomStrength,blurStrength,orthographic,nearPlane,farPlane;
 uniform mat4 previousClipFromCurrent;
 float ironPostLuma(vec3 c){
   c=max(c,vec3(0.));
   // Compress radiance for the edge test so bright emissives don't dominate it.
   return dot(c/(vec3(1.)+c),vec3(.2126,.7152,.0722));
 }
 vec3 spatialAA(vec2 uv,vec3 c){
   float l=ironPostLuma(c);
   float n=ironPostLuma(texture2D(source,uv+vec2(0.,texel.y)).rgb);
   float s=ironPostLuma(texture2D(source,uv-vec2(0.,texel.y)).rgb);
   float e=ironPostLuma(texture2D(source,uv+vec2(texel.x,0.)).rgb);
   float w=ironPostLuma(texture2D(source,uv-vec2(texel.x,0.)).rgb);
   float low=min(l,min(min(n,s),min(e,w)));
   float high=max(l,max(max(n,s),max(e,w)));
   if(high-low<max(.045,high*.13))return c;
   vec2 dir=vec2(n-s,w-e);
   float peak=max(abs(dir.x),abs(dir.y));
   if(peak<.002)return c;
   dir=dir/peak*texel*.6;
   vec3 neighbors=(texture2D(source,uv-dir).rgb+texture2D(source,uv+dir).rgb)*.5;
   return mix(c,neighbors,.43*smoothstep(.045,.20,high-low));
 }
 float eyeDepth(float d){
   if(orthographic>.5)return mix(nearPlane,farPlane,d);
   return nearPlane*farPlane/max(farPlane-d*(farPlane-nearPlane),.001);
 }
 vec3 motion(vec2 uv,vec3 c){
   if(blurStrength<=0.)return c;
   float d=texture2D(depthMap,uv).x;
   if(d>.9995)return c;
   vec4 last=previousClipFromCurrent*vec4(uv*2.-1.,d*2.-1.,1.);
   if(last.w<=.00001)return c;
   vec2 previous=last.xy/last.w*.5+.5;
   vec2 pixels=(previous-uv)/texel;
   // Exposure bounded to a small fraction of movement, never a long streak.
   float speed=length(pixels);
   if(speed<.75||speed>120.)return c;
   vec2 delta=pixels*min(blurStrength,3.5/max(speed,.001))*texel;
   vec3 sum=c*2.;
   float weight=2.,z=eyeDepth(d);
   for(int i=1;i<=3;i++){
     vec2 u=uv+delta*float(i)/3.;
     if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;
     float other=eyeDepth(texture2D(depthMap,u).x);
     float gate=1.-smoothstep(.065+.012*z,.20+.025*z,abs(other-z));
     sum+=texture2D(source,u).rgb*gate;
     weight+=gate;
   }
   return sum/max(weight,.001);
 }
 void main(){
   vec3 color=texture2D(source,vUv).rgb;
   color=spatialAA(vUv,color);
   color=motion(vUv,color);
   color+=min(texture2D(bloom,vUv).rgb,vec3(2.5))*bloomStrength;
   gl_FragColor=vec4(max(color,vec3(0.)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function makeCinematicPost(T,renderer){
 const dimensions=new T.Vector2();
 const currentVP=new T.Matrix4(),previousVP=new T.Matrix4(),inverseVP=new T.Matrix4(),previousClipFromCurrent=new T.Matrix4();
 let target=null,bloomA=null,bloomB=null,width=0,height=0,hasDepth=false;
 let validHistory=false,lastScene=null,lastCamera=null,lastTime=0,failed=false;
 let active=false,passes=0,reason='not rendered',cameraBlur=false;
 const fullScreen=new T.Scene(),screenCamera=new T.Camera();
 const triangleGeometry=new T.BufferGeometry();
 triangleGeometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const material=(fragmentShader,uniforms,toneMapped=false)=>new T.ShaderMaterial({
   vertexShader:QUAD,fragmentShader,uniforms,toneMapped,depthWrite:false,depthTest:false,
   blending:T.NoBlending
 });
 const bright=material(BRIGHT,{
   source:{value:null},texel:{value:new T.Vector2()},threshold:{value:1.1}
 });
 const filter=material(BLUR,{source:{value:null},stride:{value:new T.Vector2()}});
 const output=material(OUTPUT,{
   source:{value:null},bloom:{value:null},depthMap:{value:null},texel:{value:new T.Vector2()},
   bloomStrength:{value:.12},blurStrength:{value:0},orthographic:{value:1},
   nearPlane:{value:.1},farPlane:{value:122},
   previousClipFromCurrent:{value:previousClipFromCurrent}
 },true);
 const quad=new T.Mesh(triangleGeometry,bright);quad.frustumCulled=false;fullScreen.add(quad);
 function resetHistory(){validHistory=false;lastCamera=null;lastScene=null;lastTime=0;}
 function releaseTargets(){
   target?.dispose();bloomA?.dispose();bloomB?.dispose();
   target=bloomA=bloomB=null;width=height=0;hasDepth=false;
   bright.uniforms.source.value=null;filter.uniforms.source.value=null;
   output.uniforms.source.value=output.uniforms.bloom.value=output.uniforms.depthMap.value=null;
   resetHistory();
 }
 function createTarget(w,h,depth,depthTexture){
   const options={type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:depth,stencilBuffer:false,
     minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,colorSpace:T.LinearSRGBColorSpace};
   if(depthTexture){
     options.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
     options.depthTexture.minFilter=options.depthTexture.magFilter=T.NearestFilter;
   }
   return new T.WebGLRenderTarget(w,h,options);
 }
 function supported(){
   return renderer.isWebGLRenderer&&renderer.getRenderTarget&&renderer.getDrawingBufferSize&&
     (renderer.extensions?.has('EXT_color_buffer_float')||renderer.extensions?.has('EXT_color_buffer_half_float'));
 }
 function direct(scene,camera,why){
   active=false;passes=0;reason=why;cameraBlur=false;releaseTargets();renderer.render(scene,camera);
 }
 function ensure(w,h,depth){
   if(target&&w===width&&h===height&&depth===hasDepth)return;
   releaseTargets();
   width=w;height=h;hasDepth=depth;
   target=createTarget(w,h,true,depth);
   const bw=Math.max(2,Math.round(w/4)),bh=Math.max(2,Math.round(h/4));
   bloomA=createTarget(bw,bh,false,false);bloomB=createTarget(bw,bh,false,false);
   // If the GPU rejects float attachments, bail before submitting a scene.
   const gl=renderer.getContext();
   for(const t of [target,bloomA,bloomB]){
     renderer.setRenderTarget(t);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('HDR target unavailable');
   }
   bright.uniforms.texel.value.set(1/w,1/h);
   output.uniforms.texel.value.set(1/w,1/h);
   output.uniforms.source.value=target.texture;
   output.uniforms.bloom.value=bloomA.texture;
   // Bind a harmless color texture when no depth attachment is requested.
   output.uniforms.depthMap.value=target.depthTexture||target.texture;
 }
 function render(scene,camera,{mode='auto',style='foundry',enabled=true,reduced=false,hardCut=false,motionBlur=false}={}){
   if(!enabled||mode==='steady'||style==='cel'||style==='ink-and-brass'||failed||!supported()||renderer.getRenderTarget()!==null){
     direct(scene,camera,!enabled?'off':mode==='steady'?'steady':style==='cel'||style==='ink-and-brass'?'cel':failed?'GPU fallback':!supported()?'HDR unavailable':'offscreen caller');
     return;
   }
   renderer.getDrawingBufferSize(dimensions);
   const w=Math.floor(dimensions.x),h=Math.floor(dimensions.y);
   if(w<8||h<8)return direct(scene,camera,'surface unavailable');
   // Memory remains bounded on high DPR desktop/phone rendering; when a
   // framebuffer is unusually large, retain the direct antialiased path.
   if(w*h>(mode==='detail'?3600000:2600000))return direct(scene,camera,'framebuffer budget');
   const useDepth=mode==='detail'&&motionBlur&&!reduced;
   const old=renderer.getRenderTarget();
   const oldFace=renderer.getActiveCubeFace(),oldMip=renderer.getActiveMipmapLevel();
   const original=renderer.debug?.onShaderError;
   let shaderFailed=false;
   if(renderer.debug)renderer.debug.onShaderError=(...args)=>{shaderFailed=true;original?.(...args);};
   try{
     ensure(w,h,useDepth);
     const now=performance.now();
     const eligible=useDepth&&!hardCut&&validHistory&&lastScene===scene&&lastCamera===camera&&now-lastTime<85;
     // Renderer updates scene and camera matrices before submitting the scene.
     renderer.setRenderTarget(target);renderer.render(scene,camera);
     currentVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
     inverseVP.copy(currentVP).invert();previousClipFromCurrent.multiplyMatrices(previousVP,inverseVP);
     let difference=0;for(let i=0;i<16;i++)difference+=Math.abs(currentVP.elements[i]-previousVP.elements[i]);
     cameraBlur=eligible&&difference>.00008;
     output.uniforms.blurStrength.value=cameraBlur?.38:0;
     output.uniforms.orthographic.value=camera.isOrthographicCamera?1:0;
     output.uniforms.nearPlane.value=camera.near;output.uniforms.farPlane.value=camera.far;
     // Threshold compensates exposure so high exposure doesn't make every stone glow.
     bright.uniforms.threshold.value=Math.max(.9,1.35/Math.max(.55,renderer.toneMappingExposure||1));
     output.uniforms.bloomStrength.value=mode==='detail'?.205:.105;
     bright.uniforms.source.value=target.texture;
     quad.material=bright;renderer.setRenderTarget(bloomA);renderer.render(fullScreen,screenCamera);
     quad.material=filter;filter.uniforms.source.value=bloomA.texture;
     filter.uniforms.stride.value.set(1/bloomA.width,0);
     renderer.setRenderTarget(bloomB);renderer.render(fullScreen,screenCamera);
     filter.uniforms.source.value=bloomB.texture;
     filter.uniforms.stride.value.set(0,1/bloomA.height);
     renderer.setRenderTarget(bloomA);renderer.render(fullScreen,screenCamera);
     // The offscreen render uses linear radiance, due to Three's render
     // target semantics. The output material handles ACES/sRGB exactly once.
     quad.material=output;renderer.setRenderTarget(old,oldFace,oldMip);renderer.render(fullScreen,screenCamera);
     if(shaderFailed)throw new Error('Post shader unavailable');
     active=true;passes=4;reason='';previousVP.copy(currentVP);
     validHistory=useDepth&&!hardCut;lastScene=scene;lastCamera=camera;lastTime=now;
   }catch{
     failed=true;
     renderer.setRenderTarget(old,oldFace,oldMip);
     direct(scene,camera,'GPU fallback');
   }finally{
     if(renderer.debug)renderer.debug.onShaderError=original;
     renderer.setRenderTarget(old,oldFace,oldMip);
   }
 }
 return {
   render,
   isActive:()=>active,
   bypass(why='off'){active=false;passes=0;reason=why;cameraBlur=false;if(target)releaseTargets();else resetHistory();},
   resetHistory,
   invalidateGPU(){releaseTargets();failed=false;active=false;passes=0;cameraBlur=false;reason='restored';},
   dispose(){releaseTargets();triangleGeometry.dispose();bright.dispose();filter.dispose();output.dispose();},
   stats:()=>({active,passes,reason,resolution:[width,height],bloomResolution:bloomA?[bloomA.width,bloomA.height]:[0,0],
     cameraBlur,aa:active?'spatial edge smoothing':'direct',memoryMiB:Math.round((width*height*12+(bloomA?bloomA.width*bloomA.height*16:0))/1048576*10)/10})
 };
}
