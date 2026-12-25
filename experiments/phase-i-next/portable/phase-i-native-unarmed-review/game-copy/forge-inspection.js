// Stable envelope for an ACTUAL move preview, not the closer idle inspection.
// Damped framing never chases a moving tip or changes combat's camera scale.
const sweep=Object.freeze({rivet:1.48,anvil:1.58,survey:2.16,weavers:1.48,aegis:1.24});
export function forgePreviewRange(id,aspect,fov){
 const span=Object.hasOwn(sweep,id)?sweep[id]:1.5;
 const t=Math.tan(fov*Math.PI/360)*Math.min(1,Math.max(.25,aspect))*.93;
 return Math.max(3.7,Math.hypot(span,span/t)+.42);
}
