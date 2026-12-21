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
 varying vec3 vIronInkLocal;
 vec3 ironInkLight = vec3(0.0);`;
const vertexInk=`#include <project_vertex>
 vIronInkLocal = transformed;
 #ifdef USE_INSTANCING
   vIronInkLocal = (instanceMatrix * vec4(transformed, 1.0)).xyz;
 #endif`;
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
   vec3 toner = (baseInk * 0.76 + sqrt(max(baseInk, vec3(0.0))) * 0.32) * printLight;
   float spec = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
   toner += spec > 0.23 ? vec3(0.28, 0.23, 0.17) : spec > 0.085 ? vec3(0.08, 0.068, 0.054) : vec3(0.0);

   // Use the geometric normal, not the high-frequency tangent normal. No
   // screen-locked crosshatch crawl; size fades smoothly at a subpixel pitch.
   vec3 nInk = normalize(nonPerturbedNormal);
   vec3 toCamera = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
   float facing = abs(dot(nInk, toCamera));
   float feather = clamp(fwidth(facing), 0.025, 0.095);
   float ink = smoothstep(0.31 - feather, 0.31 + feather, facing);
   float crease = smoothstep(0.16, 0.48, length(fwidth(nInk)));
   float h1 = dot(vIronInkLocal, vec3(5.8, 8.4, 8.2));
   float h2 = dot(vIronInkLocal, vec3(-10.4, 4.9, 5.7));
   float pitch = fwidth(h1);
   float hatch = (1.0 - smoothstep(0.06, 0.20 + min(pitch, 0.16), abs(fract(h1) - 0.5)))
       * (1.0 - smoothstep(0.15, 0.60, pitch));
   float crossPitch = fwidth(h2);
   float crossInk = (1.0 - smoothstep(0.035, 0.14 + min(crossPitch, 0.13), abs(fract(h2) - 0.5)))
       * (1.0 - smoothstep(0.13, 0.52, crossPitch));
   float inShade = 1.0 - smoothstep(0.21, 0.69, strength);
   float scratches = crossInk * step(0.74, fract(h1 * 0.238)) * 0.29;
   toner *= (1.0 - (hatch * 0.53 + crossInk * 0.27) * inShade - scratches);
   vec3 lineInk = vec3(0.003, 0.0045, 0.009) + toner * 0.045;
   outgoingLight = mix(toner, lineInk, max(1.0 - ink, crease * 0.82)) + totalEmissiveRadiance;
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
  material.customProgramCacheKey=()=>key+'|iron-cel-v2-art';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   const pars='#include <lights_physical_pars_fragment>',out='#include <opaque_fragment>';
   const pos='#include <project_vertex>';
   if(!shader.fragmentShader.includes(pars)||!shader.fragmentShader.includes(out)||!shader.vertexShader.includes(pos))return;
   shader.uniforms.ironCelEnabled=enabled;
   shader.vertexShader='varying vec3 vIronInkLocal;\n'+shader.vertexShader.replace(pos,vertexInk);
   shader.fragmentShader=declarations+'\n'+shader.fragmentShader.replace(pars,physical).replace(out,shade+out);
  };
  registered.add(material);material.needsUpdate=true;return true;
 }
 return {add,set:value=>{enabled.value=value?1:0;},compatible};
}
