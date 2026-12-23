// Analytically constrained, fictional robot elbow arcs. These narrow,
// deterministic active-pose corrections were selected with real transformed
// GLB containment gates; they do not control prop station, root or damage.
const arc=(lo,hi,start,finish,a,b,strength=1)=>Object.freeze({lo,hi,start,finish,a,b,strength});
const POLES=Object.freeze({
 'rivet-sweep':Object.freeze({1:arc(0,.72,.02,.57,.45,-2.973)}),
 'rivet-cleave':Object.freeze({1:arc(.06,.66,.14,.51,.55,3.3)}),
 'weavers-cross':Object.freeze({1:arc(0,.56,.02,.41,.44,-2.35,.6),'-1':arc(.05,.60,.15,.44,-.40,2.01)}),
 'weavers-double':Object.freeze({1:arc(.06,.40,.14,.25,.34,2.76)})
});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
export function usesForgePole(frame,side){
 return frame?.phase==='active'&&Object.hasOwn(POLES,frame.move?.action)&&Object.hasOwn(POLES[frame.move.action],side);
}
export function sampleForgePole(frame,side,raw){
 if(!usesForgePole(frame,side))return raw;
 const cfg=POLES[frame.move.action][side],p=clamp(frame.phaseProgress??0);
 if(p<=cfg.lo||p>=cfg.hi)return raw;
 const q=clamp((p-cfg.start)/(cfg.finish-cfg.start));
 const w=cfg.strength*smooth((p-cfg.lo)/(cfg.start-cfg.lo))*smooth((cfg.hi-p)/(cfg.hi-cfg.finish));
 const desired=cfg.a+(cfg.b-cfg.a)*q;
 // Signed shortest angular delta, never a normalized sum of antipodal poles.
 return raw+w*Math.atan2(Math.sin(desired-raw),Math.cos(desired-raw));
}
// Cleave's rapidly rotating original grip sleeve intersected its own cuff
// under denser audit. A 12 mm palm-back clearance pulse preserves the handle
// station and authored prop working-face orientation while clearing the cuff.
export function forgeGripStandoff(frame){
 if(frame?.move?.action!=='rivet-cleave'||frame.phase!=='active')return 0;
 const p=clamp(frame.phaseProgress??0);
 return .012*smooth((p-.34)/.14)*smooth((.86-p)/.13);
}
