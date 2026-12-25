/** Experimental independent pmndrs/postprocessing 6.39.6 backend.
 * Local upstream ESM build shares the game's exact Three r180 instance.
 * Linear HDR -> a single mip bloom/additive ACES pass -> FXAA -> sRGB.
 * No depth motion blur, temporal history, extra scene submission or legacy bloom.
 */
import {EffectComposer,RenderPass,EffectPass,BloomEffect,ToneMappingEffect,FXAAEffect,ToneMappingMode,BlendFunction,version} from './vendor/postprocessing-6.39.6/index.js';

/** Conservative allocation estimate: 2 full RGBA16F buffers, one depth
 * renderbuffer, half-resolution luminance, 3 down & 2 up mips plus headroom.
 * Dormant adaptive-tone / legacy blur material targets aren't submitted.
 */
export const PMNDRS_POST_LIMITS=Object.freeze({
 libraryVersion:version,
 mipLevels:3,
 extraDraws:8, // luminance 1 + down 3 + up 2 + bloom/ACES 1 + FXAA 1
 bytesPerPixel:29,
 budgetMiB:64,
 autoPixels:1600000,
 detailPixels:2200000
});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const pmndrsEstimateMiB=(w,h)=>Math.round((w*h*PMNDRS_POST_LIMITS.bytesPerPixel/1048576+2)*10)/10;

export function makePmndrsPost(T,renderer){
 const dimensions=new T.Vector2();
 let composer=null,bloom=null,renderPass=null,lastScene=null,lastCamera=null,w=0,h=0,failed=false,active=false,reason='not rendered',lastMs=0,passes=0;
 function supported(){
   return T.REVISION==='180'&&version==='6.39.6'&&renderer.isWebGLRenderer&&renderer.getRenderTarget&&renderer.getDrawingBufferSize&&
    (renderer.extensions?.has('EXT_color_buffer_float')||renderer.extensions?.has('EXT_color_buffer_half_float'));
 }
 function release(){
   composer?.dispose();composer=null;bloom=null;renderPass=null;lastScene=lastCamera=null;w=h=0;lastMs=0;
 }
 function bypass(why='off'){
   active=false;passes=0;reason=why;if(composer)release();
 }
 function resetHistory(){lastMs=0;} // crisp profile has no temporal samples
 function ensure(scene,camera,width,height){
   const gl=renderer.getContext();
   const fresh=!composer||w!==width||h!==height;
   if(!composer){
     composer=new EffectComposer(renderer,{frameBufferType:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,multisampling:0});
     // Only first pass is scene geometry. Second full color buffer serves a
     // depth-free combined effect; allocating its depth attachment is waste.
     composer.outputBuffer.depthBuffer=false;
     // Both ping-pong buffers use linear radiance through all internal passes.
     composer.inputBuffer.texture.colorSpace=T.LinearSRGBColorSpace;
     composer.outputBuffer.texture.colorSpace=T.LinearSRGBColorSpace;
     renderPass=new RenderPass(scene,camera);
     bloom=new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:1.1,luminanceSmoothing:.25,mipmapBlur:true,intensity:.145,radius:.65,levels:PMNDRS_POST_LIMITS.mipLevels,resolutionScale:.25});
     // Keep bright extraction at half resolution; real mip cascade provides
     // smooth multiple spatial scales without a full-size luminance pass.
     bloom.luminancePass.resolution.scale=.5;
     const tone=new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC});
     const fxaa=new FXAAEffect();
     fxaa.samples=8;fxaa.subpixelQuality=.56;
     composer.addPass(renderPass);
     // Composed in declared stable order (ADD bloom then ACES). FXAA samples
     // the already tone-mapped LDR buffer in a separate final pass.
     composer.addPass(new EffectPass(camera,bloom,tone));
     composer.addPass(new EffectPass(camera,fxaa));
     lastScene=scene;lastCamera=camera;
   }
   if(lastScene!==scene){composer.setMainScene(scene);lastScene=scene;}
   if(lastCamera!==camera){composer.setMainCamera(camera);lastCamera=camera;}
   if(fresh){
     // The game owns CSS size/DPR. Calling without dimensions refreshes
     // drawing-buffer targets without modifying the existing renderer size.
     composer.setSize();
     w=width;h=height;
     for(const target of [composer.inputBuffer,composer.outputBuffer,bloom.luminancePass.renderTarget,...bloom.mipmapBlurPass.downsamplingMipmaps,...bloom.mipmapBlurPass.upsamplingMipmaps]){
      if(target.width<1||target.height<1)throw Error('Invalid HDR target size');
      renderer.setRenderTarget(target);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete HDR target');
     }
   }
   return fresh;
 }
 function preflight({mode='auto',style='foundry',enabled=true}={}){
   if(!enabled||mode==='steady'||style==='cel'||style==='ink-and-brass'||failed||!supported()||renderer.getRenderTarget()!==null){
    return {ok:false,reason:!enabled?'off':mode==='steady'?'steady':style==='cel'||style==='ink-and-brass'?'cel':failed?(reason.startsWith('pmndrs GPU fallback')?reason:'pmndrs GPU fallback'):!supported()?'pmndrs HDR unavailable':'offscreen caller'};
   }
   renderer.getDrawingBufferSize(dimensions);const width=Math.floor(dimensions.x),height=Math.floor(dimensions.y);
   if(!Number.isFinite(width+height)||width<8||height<8)return {ok:false,reason:'surface unavailable'};
   if(width*height>(mode==='detail'?PMNDRS_POST_LIMITS.detailPixels:PMNDRS_POST_LIMITS.autoPixels)||pmndrsEstimateMiB(width,height)>PMNDRS_POST_LIMITS.budgetMiB)return {ok:false,reason:'pmndrs framebuffer budget'};
   return {ok:true,width,height};
 }
 function render(scene,camera,options={}){
   const {mode='auto'}=options,check=preflight(options);
   if(!check.ok){bypass(check.reason);return false;}
   const {width,height}=check;
   const oldTarget=renderer.getRenderTarget(),oldFace=renderer.getActiveCubeFace(),oldMip=renderer.getActiveMipmapLevel();
   const oldAutoClear=renderer.autoClear,oldTone=renderer.toneMapping,oldDebug=renderer.debug?.onShaderError;
   const oldShadowAuto=renderer.shadowMap?.autoUpdate,oldBackground=scene.background,oldMask=camera.layers.mask;
   let shaderFailed=false,fresh=false,error=null;
   if(renderer.debug)renderer.debug.onShaderError=(...args)=>{shaderFailed=true;oldDebug?.(...args);};
   try{
     // pmndrs own ACES effect executes after bloom. No renderer tonemap at
     // all in this branch; exposure remains the game's existing value.
     renderer.toneMapping=T.NoToneMapping;renderer.autoClear=false;
     fresh=ensure(scene,camera,width,height);
     bloom.luminanceMaterial.threshold=Math.max(.9,1.35/Math.max(.55,renderer.toneMappingExposure||1));
     bloom.intensity=mode==='detail'?.145:.085;
     const now=performance.now(),dt=lastMs?clamp((now-lastMs)/1000,0,.067):0;lastMs=now;
     composer.render(dt);
     if(shaderFailed)throw Error('pmndrs shader compile/link failure');
     // Allocation/first-render check only, not a per-frame GPU synchronization.
     if(fresh&&renderer.getContext().getError()!==renderer.getContext().NO_ERROR)throw Error('pmndrs initial graphics error');
     active=true;passes=PMNDRS_POST_LIMITS.extraDraws;reason='';return true;
   }catch(err){error=err;failed=true;active=false;passes=0;reason='pmndrs GPU fallback: '+String(err?.message||err).slice(0,96);return false;}
   finally{
     // Restore all shared renderer state before any classic/direct recovery.
     renderer.toneMapping=oldTone;renderer.autoClear=oldAutoClear;
     scene.background=oldBackground;camera.layers.mask=oldMask;
     if(renderer.shadowMap)renderer.shadowMap.autoUpdate=oldShadowAuto;
     if(renderer.debug)renderer.debug.onShaderError=oldDebug;
     renderer.setRenderTarget(oldTarget,oldFace,oldMip);
     if(error)release();
   }
 }
 return {
   render,preflight,bypass,resetHistory,
   isActive:()=>active,
   invalidateGPU(){bypass('restored');failed=false;},
   dispose(){bypass('disposed');},
   stats:()=>({active,passes,reason,resolution:[w,h],bloomResolution:bloom?[bloom.mipmapBlurPass.renderTarget.width,bloom.mipmapBlurPass.renderTarget.height]:[0,0],cameraBlur:false,aa:active?'pmndrs FXAA · crisp':'direct',memoryMiB:composer?pmndrsEstimateMiB(w,h):0,backend:'pmndrs',libraryVersion:version})
 };
}
