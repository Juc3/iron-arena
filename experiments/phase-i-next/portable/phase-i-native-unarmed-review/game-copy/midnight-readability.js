// Character separation, not a new light or outline pass. Use the geometric
// normal so fine normal maps cannot make the edge crawl at a mobile pixel pitch.
const hook='#include <opaque_fragment>';
const relief=`
 if ( ironSubjectRim > 0.5 ) {
   vec3 rimNormal = normalize(nonPerturbedNormal);
   vec3 rimEye = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(vViewPosition);
   float rimFacing = clamp(dot(rimNormal,rimEye),0.0,1.0);
   // Lift curved shoulder/helmet planes rather than drawing an emissive
   // outline around every part. Preserve Ink & Brass's near-black boundary.
   float rimBevel = smoothstep(0.14,0.38,rimFacing) * (1.0 - smoothstep(0.52,0.95,rimFacing));
   float rimSide = 0.38 + 0.62 * smoothstep(-0.52,0.65,dot(rimNormal,vec3(-0.68,0.55,0.49)));
   float rimLuma = dot(outgoingLight,vec3(0.2126,0.7152,0.0722));
   float rimNeed = 1.0 - smoothstep(0.08,0.30,rimLuma);
   float rimInk = ironCelEnabled > 0.5 ? smoothstep(0.30,0.49,rimFacing) * smoothstep(0.012,0.033,rimLuma) : 1.0;
   // Tint a small diffuse lift by the armor, with the larger separation
   // coming from the cool rim on one side. Emissive cue materials are excluded.
   outgoingLight += rimNeed * rimInk *
       (diffuseColor.rgb * vec3(0.020,0.025,0.039) + vec3(0.059,0.088,0.142) * rimBevel * rimSide);
 }
`;
function materialsIn(roots){
 const set=new Set();
 for(const root of roots)root?.traverse?.(object=>{
  if(!object.isMesh)return;
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   if(material)set.add(material);
  }
 });
 return set;
}
export function makeMidnightReadability(subject,otherRoots=[]){
 const enabled={value:0};
 const shared=materialsIn(otherRoots);
 let affected=0;
 for(const material of materialsIn([subject])){
  // Do not write to shared fragments in opponents, arena, or unlit cues.
  if(shared.has(material)||!material.isMeshStandardMaterial||material.transparent||material.emissive?.getHex()&&material.emissiveIntensity>0)continue;
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|iron-midnight-rim1';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   // Registered after the comic material hook; no-op if a future renderer
   // removes that contract, rather than declaring incompatible shader state.
   if(!shader.uniforms.ironCelEnabled||!shader.fragmentShader.includes(hook))return;
   shader.uniforms.ironSubjectRim=enabled;
   shader.fragmentShader='uniform float ironSubjectRim;\n'+shader.fragmentShader.replace(hook,relief+hook);
  };
  material.needsUpdate=true;affected++;
 }
 return Object.freeze({set:active=>{enabled.value=active?1:0;},affected});
}
