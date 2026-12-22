import {visualRecoveryProgress} from './forge-actions.js';
// Secondary arm acting for Iron Arena's fictional silhouette; no collision,
// target, damage or timing state is owned here. Left/right signs are supplied
// by the existing visual rig, and all poses are relative to its grounded base.
const pose=(pitch,outward,yaw,bend)=>Object.freeze([pitch,outward,yaw,bend]);
const clip=(load,contact,follow,release)=>Object.freeze({load,contact,follow,release});
const zero=pose(0,0,0,0);
export const COUNTERARM_CLIPS=Object.freeze({
 // A trailing counterweight, a high chest recovery, and a compact release
 // read differently even when the weapon path is outside the phone viewport.
 'rivet-sweep':clip(pose(.22,.39,.12,-.31),pose(-.13,.51,-.09,-.43),pose(.08,.54,-.13,-.26),pose(.18,.28,-.04,-.17)),
 'rivet-cleave':clip(pose(-.28,.32,.07,-.52),pose(.20,.49,.12,-.27),pose(.29,.44,.14,-.20),pose(.14,.23,.05,-.10)),
 'rivet-return':clip(pose(.27,.49,-.08,-.36),pose(-.31,.56,.07,-.50),pose(-.20,.50,.10,-.38),pose(.10,.25,.02,-.21)),
 // Plate mechanisms have a bracing counter-arm with three clearly separate
 // gestures: compact compression, delayed lateral release, and vertical tuck.
 'aegis-shove':clip(pose(.25,.36,.10,-.52),pose(.38,.52,.15,-.44),pose(.29,.42,.14,-.28),pose(.12,.20,.07,-.15)),
 'aegis-swipe':clip(pose(.31,.54,-.14,-.32),pose(-.16,.57,.11,-.42),pose(-.11,.50,.12,-.29),pose(.12,.26,.05,-.18)),
 'aegis-drop':clip(pose(-.29,.40,.13,-.61),pose(.32,.56,-.08,-.36),pose(.39,.46,.05,-.29),pose(.17,.26,.02,-.16)),
});
const clamp=x=>Math.max(0,Math.min(1,x));
function blend(out,a,b,p){
 const u=clamp(p),t=u*u*(3-2*u);
 if(u===0||u===1){const v=u===0?a:b;for(let i=0;i<4;i++)out[i]=v[i];return;}
 for(let i=0;i<4;i++)out[i]=a[i]+(b[i]-a[i])*t;
}
export function sampleCounterarm(frame,out){
 const action=frame?.move?.action;
 const c=Object.hasOwn(COUNTERARM_CLIPS,action)?COUNTERARM_CLIPS[action]:null;
 if(!c){blend(out,zero,zero,0);return false;}
 const u=clamp(Number.isFinite(frame.phaseProgress)?frame.phaseProgress:Number.isFinite(frame.u)?frame.u:0);
 if(frame.phase==='windup')blend(out,zero,c.load,u);
 else if(frame.phase==='active'){
  const w=frame.move.hitWindows?.[0]??[frame.move.contactFrom??.4,frame.move.contactTo??.8];
  const peak=Math.max(.1,Math.min(.9,(w[0]+w[1])*.5));
  if(u<=peak)blend(out,c.load,c.contact,u/peak);
  else blend(out,c.contact,c.follow,(u-peak)/(1-peak));
 }else if(frame.phase==='recovery'){
  const p=visualRecoveryProgress(frame,u),release=.48;
  if(p<release)blend(out,c.follow,c.release,p/release);
  else blend(out,c.release,zero,(p-release)/(1-release));
 }else{blend(out,zero,zero,0);return false;}
 return true;
}
