// Scale wall time admitted into the existing fixed-step simulation, never its
// step size. The rendering clock, touch gestures and guided drill cues stay unscaled.
const options=new Set([100,115,125]);
const timedModes=new Set(['free','combat','endless']);
export const normalizeGameTempo=value=>options.has(Number(value))?Number(value):125;
export const gameTempoForMode=(mode,value)=>timedModes.has(mode)?normalizeGameTempo(value)/100:1;
