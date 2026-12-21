// Scoped extension of the vendored Three.js Standard shader. The ordinary
// PBR path is unchanged with the shared flag at 0. No textures or new passes.
const marker='float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
const replacement=`${marker}
 if ( ironCelEnabled > 0.5 ) {
   dotNL = dotNL < 0.12 ? 0.0 : dotNL < 0.36 ? 0.19 : dotNL < 0.66 ? 0.48 : 0.92;
 }`;
export function makeCelMaterials(T){
 const direct=T.ShaderChunk?.lights_physical_pars_fragment;
 const compatible=typeof direct==='string'&&direct.includes(marker);
 const physical=compatible?direct.replace(marker,replacement):null;
 const enabled={value:0};
 const registered=new WeakSet();
 function add(material){
  if(!compatible||!material?.isMeshStandardMaterial||registered.has(material)||material.transparent)return false;
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|iron-cel-v1';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   const pars='#include <lights_physical_pars_fragment>',out='#include <opaque_fragment>';
   if(!shader.fragmentShader.includes(pars)||!shader.fragmentShader.includes(out))return;
   shader.uniforms.ironCelEnabled=enabled;
   shader.fragmentShader='uniform float ironCelEnabled;\n'+shader.fragmentShader
    .replace(pars,physical)
    .replace(out,`
     if ( ironCelEnabled > 0.5 ) {
       // Ink only on the grazing surface; avoid a second outline render.
       float facing = abs( dot( normal, normalize( vViewPosition ) ) );
       float ink = smoothstep( 0.045, 0.205, facing );
       outgoingLight *= mix( vec3( 0.54, 0.56, 0.69 ), vec3( 1.0 ), ink );
     }
     ${out}`);
  };
  registered.add(material);material.needsUpdate=true;return true;
 }
 return {add,set:value=>{enabled.value=value?1:0;},compatible};
}
