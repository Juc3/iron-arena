// Original comic-ink output for the vendored Three.js r180 Standard shader.
// Keeps scene lights, shadows, maps and fog; no target, added pass, or texture.
const marker='float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
const replacement=`${marker}
 if ( ironCelEnabled > 0.5 ) {
   // Shadow multiplication is already present in directLight.color.
   float tone = dotNL < 0.12 ? 0.0 : dotNL < 0.36 ? 0.24 : dotNL < 0.69 ? 0.56 : 0.97;
   ironInkLight += directLight.color * tone;
   dotNL = tone;
 }`;
const declarations=`uniform float ironCelEnabled;
 uniform float ironConceptReadable;
 vec3 ironInkLight = vec3(0.0);`;
const shade=`
 if ( ironCelEnabled > 0.5 ) {
   // Flatten the BRDF into printed tones. The directional and fixture light
   // colors survive; very low light stays dark instead of becoming unlit.
   vec3 baseInk = diffuseColor.rgb;
   vec3 inkIrradiance = ironInkLight * 0.53;
   float strength = dot(inkIrradiance, vec3(0.2126, 0.7152, 0.0722));
   float ambient = clamp(dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722))
       / max(dot(baseInk, vec3(0.2126, 0.7152, 0.0722)), 0.09), 0.01, 0.42);
   vec3 printLight = vec3(0.63, 0.74, 0.99) * (0.045 + ambient * 0.82)
       + inkIrradiance / (1.0 + strength * 0.56);
   vec3 tonalInk=baseInk*0.76+sqrt(max(baseInk,vec3(0.0)))*0.32;
   if (ironConceptReadable > 0.5) {
     // Retain material-palette ratios, not channel-wise shadow gamma.
     // Keep quantized direct-light strength and some environment chroma.
     const vec3 luminance=vec3(0.2126,0.7152,0.0722);
     float rawTone=dot(baseInk,luminance);
     float targetTone=rawTone*.76+sqrt(max(rawTone,0.0))*.32;
     tonalInk=baseInk*targetTone/max(rawTone,.018);
     float printTone=dot(printLight,luminance);
     printLight=mix(printLight,vec3(printTone),.68);
     float shadow=1.0-smoothstep(.12,1.25,strength);
     printLight*=1.0+shadow*.72;
   }
   vec3 toner = tonalInk * printLight;
   float spec = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
   toner += spec > 0.23 ? vec3(0.28, 0.23, 0.17) : spec > 0.085 ? vec3(0.08, 0.068, 0.054) : vec3(0.0);

   // Coverage ink is applied outside the assembled silhouette by the
   // stencil/hull pair, never by normals, creases, or hatching on the surface.
   outgoingLight = toner + totalEmissiveRadiance;
 }
`;
export function makeCelMaterials(T){
 const direct=T.ShaderChunk?.lights_physical_pars_fragment;
 const compatible=typeof direct==='string'&&direct.includes(marker);
 const physical=compatible?direct.replace(marker,replacement):null;
 const enabled={value:0};
 const registered=new WeakSet();
 function add(material){
  if(!compatible||!material?.isMeshStandardMaterial||registered.has(material)||material.transparent)return false;
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|iron-cel-v5-chroma';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   const pars='#include <lights_physical_pars_fragment>',out='#include <opaque_fragment>';
   if(!shader.fragmentShader.includes(pars)||!shader.fragmentShader.includes(out))return;
   shader.uniforms.ironCelEnabled=enabled;
   shader.uniforms.ironConceptReadable={value:material.userData?.arsenalConceptColor===true&&material.map?1:0};
   shader.fragmentShader=declarations+'\n'+shader.fragmentShader.replace(pars,physical).replace(out,shade+out);
  };
  registered.add(material);material.needsUpdate=true;return true;
 }
 return {add,set:value=>{enabled.value=value?1:0;},compatible};
}
