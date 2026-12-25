// Optional visual sub-tick sampling experiment. Only deterministic authored
// windup/recovery tracks; never predicts root, contact, damage or action state.
// The edge taper returns to exact authoritative keys near every phase boundary.
import {visualRecoveryEnd} from './forge-actions.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
export function makeForgePresentationClock(){
 const art={};
 return function sample(frame,remainder,step=1/60,enabled=true){
  if(!enabled||!frame?.move||!(remainder>0)||!Number.isFinite(remainder)||!(step>0)||frame.phase==='active')return frame;
  const p=frame.phaseProgress,d=frame.move[frame.phase],end=frame.phase==='recovery'?visualRecoveryEnd(frame):1;
  if(!Number.isFinite(p)||!(d>0)||frame.canHit||p<=0||p>=end)return frame;
  const edge=2*step/d,weight=ease(p/edge)*ease((end-p)/edge);
  const extra=Math.min(remainder,step)*weight;
  if(extra<1e-7)return frame;
  art.move=frame.move;art.phase=frame.phase;art.actor=frame.actor;art.generation=frame.generation;
  art.yaw=frame.yaw;art.canHit=frame.canHit;art.strikeIndex=frame.strikeIndex;art.observed=frame.observed;art.presentationVariant=frame.presentationVariant;
  art.phaseProgress=clamp(p+extra/d,p,end);
  art.t=frame.t+(art.phaseProgress-p)*d;
  art.progress=clamp(art.t/frame.move.duration,0,1);
  return art;
 };
}
