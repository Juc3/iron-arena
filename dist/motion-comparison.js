import {forgeMoveFor} from './forge-moves.js';
export const COMPARE_MOVE=forgeMoveFor('anvil',0);
export const COMPARE_ANCHOR=Object.freeze({x:0,z:0,heading:-.62});
export const COMPARE_RANGE=1.36;
export const COMPARE_STEP=1/60;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function compareFrame(value,out={}) {
 const move=COMPARE_MOVE,t=clamp(Number.isFinite(value)?value:0,0,move.duration);
 out.move=move;out.t=t;out.yaw=COMPARE_ANCHOR.heading;
 if(t<move.windup){out.phase='windup';out.phaseProgress=t/move.windup;}
 else if(t<move.windup+move.active){out.phase='active';out.phaseProgress=(t-move.windup)/move.active;}
 else{out.phase='recovery';out.phaseProgress=clamp((t-move.windup-move.active)/move.recovery,0,1);}
 return out;
}
// Blender authored key landmarks: frame 17 load apex, frame 22 strike,
// frame 25 end of follow-through. Match the live representative hit instant
// (the center of its actual contact window), not just a duration ratio.
export function candidateClipTime(value,duration){
 const {windup,active,recovery,contactFrom,contactTo}=COMPARE_MOVE;
 const t=clamp(Number.isFinite(value)?value:0,0,COMPARE_MOVE.duration);
 const impact=(contactFrom+contactTo)/2;
 let f;
 if(t<=windup)f=(1+16*t/windup)/30;
 else if(t<windup+active){
  const u=(t-windup)/active;
  f=u<=impact?(17+5*u/impact)/30:(22+3*(u-impact)/(1-impact))/30;
 }else f=25/30+Math.max(0,duration-25/30)*clamp((t-windup-active)/recovery,0,1);
 return clamp(f,0,duration);
}
export function replayComparisonSamples(value,step,visit) {
 const t=compareFrame(value).t;
 const frame=compareFrame(0);
 visit(frame,0);
 if(t===0)return;
 for(let at=step;at<t-1e-8;at+=step)visit(compareFrame(at,frame),step);
 visit(compareFrame(t,frame),t-Math.floor((t-1e-8)/step)*step);
}
export function comparisonView(aspect,yaw,pitch=.12) {
 const x=COMPARE_ANCHOR.x+Math.sin(COMPARE_ANCHOR.heading)*COMPARE_RANGE*.38;
 const z=COMPARE_ANCHOR.z+Math.cos(COMPARE_ANCHOR.heading)*COMPARE_RANGE*.38;
 const center=1.23, r=12, rise=clamp(.58+(pitch-.12)*.7,.34,.8),run=Math.sqrt(1-rise*rise);
 const halfHeight=Math.max(2.36,1.60/Math.max(.23,aspect));
 return {camera:[x-Math.sin(yaw)*run*r,center+rise*r,z-Math.cos(yaw)*run*r],
  aim:[x,center,z],halfHeight,halfWidth:halfHeight*aspect};
}
export function compareTargetPoint(){
 return {
  x:COMPARE_ANCHOR.x+Math.sin(COMPARE_ANCHOR.heading)*COMPARE_RANGE,
  z:COMPARE_ANCHOR.z+Math.cos(COMPARE_ANCHOR.heading)*COMPARE_RANGE
 };
}

export async function loadCompareAsset(){
 const {GLTFLoader}=await import('./vendor/addons/loaders/GLTFLoader.js');
 return new GLTFLoader().loadAsync(new URL('./motion-lab/die-drop-motion-ab.glb',import.meta.url).href);
}
