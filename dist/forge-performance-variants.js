// Stable, original display-only variation for accepted fictional game attacks.
// The sequence is per action, not frame time or RNG; each family still owns
// one consistent active silhouette and hit clock.
import {visualRecoveryProgress} from './forge-actions.js';
export const PERFORMANCE_VARIANTS=3;
export function makePerformanceSelector(){
 const next=new Map();
 return {
  take(action){
   if(typeof action!=='string'||!action)return 0;
   const n=next.get(action)??0;next.set(action,(n+1)%PERFORMANCE_VARIANTS);return n;
  },
  reset(){next.clear();}
 };
}
const VARIANTS=Object.freeze({
 rivet:Object.freeze([.022,.021,.017,.047]),
 anvil:Object.freeze([.012,.017,.018,.032]),
 survey:Object.freeze([.010,.015,.016,.028]),
 weavers:Object.freeze([.020,.016,.019,.041]),
 aegis:Object.freeze([.017,.020,.014,.030])
});
const ramp=x=>Math.max(0,Math.min(1,x));
const envelope=(p,k)=>{const u=ramp(p),v=1-u;return 16*u*u*v*v*(1+k*(u-.5));};
function variantFrame(frame){
 const variant=frame?.presentationVariant;
 if(!(variant===1||variant===2)||!Object.hasOwn(VARIANTS,frame.move?.id))return null;
 if(!(frame.phase==='windup'||frame.phase==='recovery'))return null;
 return variant;
}
const gain=(frame,variant)=>{
 const p=frame.phase==='recovery'?visualRecoveryProgress(frame):ramp(frame.phaseProgress??0);
 return envelope(p,variant===1?-.55:.55);
};
// Apply to requested mount before constrained hand IK; no drift at contact.
export function applyPerformanceGrip(out,frame,first=false,offhand=false){
 const n=variantFrame(frame);if(!n)return false;
 if(first)return false; // Archived first-person uses its separate camera-staged tracks.
 const [baseX,y,z,rot]=VARIANTS[frame.move.id],g=gain(frame,n),s=n===1?1:-1;
 const x=frame.move.action==='aegis-drop'&&frame.phase==='windup'&&n===2?-.060:baseX;
 const recover=frame.phase==='recovery'?-1:1;
 const pair=frame.move.id==='weavers'&&offhand?.72:1;
 out[0]+=x*g*s*(frame.move.id==='aegis'?-1:1);
 out[1]+=y*g*s*pair;
 out[2]+=z*g*s*recover*pair;
 out[3]+=rot*g*s*recover;
 out[4]+=rot*g*.35*s;
 out[5]+=rot*g*.56*s*pair;
 return true;
}
// Compensating actions are confined to unoccupied arm + sensor/head. The
// support leg and attack torso's anchored active pose remain untouched.
export function applyPerformanceCounterarm(out,frame){
 const n=variantFrame(frame);if(!n)return false;
 const s=n===1?1:-1,g=gain(frame,n);
 out[0]+=.095*s*g;out[1]+=.038*g;out[2]+=.045*s*g;out[3]-=.066*s*g;
 return true;
}
export function applyPerformanceHead(head,frame){
 const n=variantFrame(frame);if(!n)return false;
 const s=n===1?1:-1,g=gain(frame,n);
 head.rotation.x+=.055*s*g;
 head.rotation.y+=.065*s*g;
 head.rotation.z-=.033*s*g;
 return true;
}
