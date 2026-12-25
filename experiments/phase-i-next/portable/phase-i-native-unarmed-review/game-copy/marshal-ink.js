/** Exact unexpanded skinned + alpha-tested union mask, ink applied inside
 * the actual material fragment. No duplicate surface draw or floating shell.
 * All other world cel shading remains unchanged. */
export function makeMarshalInk(T,meshes){
 const maskScene=new T.Scene(),pairs=[],uniforms={marshalCoverage:{value:null},marshalDrawSize:{value:new T.Vector2()},marshalCssSize:{value:new T.Vector2()},marshalInkEnabled:{value:0}};
 const savedColor=new T.Color();
 let target=null,enabled=false;
 for(const original of meshes){
  const mat=original.material;
  if(!mat||Array.isArray(mat))continue;
  if(mat.transparent&&!mat.alphaTest)continue; // translucent effects are not opaque silhouette
  const stamp=original.clone(false);
  stamp.name='Marshal exact alpha-coverage: '+original.name;stamp.matrixAutoUpdate=false;stamp.frustumCulled=false;
  stamp.material=new T.MeshBasicMaterial({color:0xffffff,map:mat.map??null,alphaMap:mat.alphaMap??null,alphaTest:mat.alphaTest??0,side:mat.side,
   depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  // Mask uses texture alpha only; normalize the output RGB to coverage.
  const prior=stamp.material.onBeforeCompile;
  stamp.material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=vec3(1.0); diffuseColor.a=1.0;\n#include <opaque_fragment>');
  };
  stamp.material.customProgramCacheKey=()=> 'marshal-alpha-union-v1';
  maskScene.add(stamp);pairs.push({original,stamp});
 }
 const materials=new Set(pairs.map(x=>x.original.material));
 for(const mat of materials){
  const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|marshal-ink-v1';
  mat.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader='uniform sampler2D marshalCoverage; uniform vec2 marshalDrawSize; uniform vec2 marshalCssSize; uniform float marshalInkEnabled;\n'+shader.fragmentShader;
   // After lighting/tonemapping but before output conversion, only the
   // original surviving alpha-tested fragment receives inward edge ink.
   shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
    if(marshalInkEnabled>0.5){
     vec2 uv=gl_FragCoord.xy/marshalDrawSize;
     vec2 d=vec2(.85)/marshalCssSize;
     float a=texture2D(marshalCoverage,uv+vec2(d.x,0.)).r;
     float b=texture2D(marshalCoverage,uv-vec2(d.x,0.)).r;
     float c=texture2D(marshalCoverage,uv+vec2(0.,d.y)).r;
     float d0=texture2D(marshalCoverage,uv-vec2(0.,d.y)).r;
     if(max(max(a,b),max(c,d0))>.12&&min(min(a,b),min(c,d0))<.6)
       gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.012,.008,.016),.88);
    }
    #include <colorspace_fragment>`);
  };mat.needsUpdate=true;
 }
 function update(on,width,height,stroke,detail){enabled=!!on&&Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0;uniforms.marshalInkEnabled.value=0;uniforms.marshalCssSize.value.set(width,height);}
 function renderMask(renderer,camera){
  if(!enabled||!renderer.isWebGLRenderer||renderer.getContext().isContextLost())return;
  const css=uniforms.marshalCssSize.value,draw=renderer.getDrawingBufferSize(uniforms.marshalDrawSize.value),scale=Math.min(1.5,1536/Math.max(css.x,css.y),draw.x/css.x,draw.y/css.y);
  const w=Math.max(1,Math.round(css.x*scale)),h=Math.max(1,Math.round(css.y*scale));
  if(!target)target=new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  else if(target.width!==w||target.height!==h)target.setSize(w,h);
  for(const {original,stamp} of pairs){stamp.visible=true;for(let p=original;p;p=p.parent)if(!p.visible){stamp.visible=false;break;}original.updateWorldMatrix(true,false);if(stamp.morphTargetInfluences&&original.morphTargetInfluences)for(let i=0;i<stamp.morphTargetInfluences.length;i++)stamp.morphTargetInfluences[i]=original.morphTargetInfluences[i];stamp.matrix.copy(original.matrixWorld);stamp.matrixWorldNeedsUpdate=true;}
  const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();renderer.getClearColor(savedColor);
  try{renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear(true,false,false);renderer.render(maskScene,camera);uniforms.marshalCoverage.value=target.texture;uniforms.marshalInkEnabled.value=1;}
  finally{renderer.setRenderTarget(previous);renderer.setClearColor(savedColor,alpha);}
 }
 return {update,renderMask,stats:()=>({parts:pairs.length,triangles:pairs.reduce((n,{original:m})=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0),active:!!uniforms.marshalInkEnabled.value,extraPasses:enabled?1:0})};
}
