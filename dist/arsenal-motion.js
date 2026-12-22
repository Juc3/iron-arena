// Original fictional machine presentation. Only marked new equipment opts in;
// existing action clocks and all other authored poses remain untouched.
import {visualRecoveryProgress,sampleForgeAction} from './forge-actions.js';
const clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
const ease=n=>{const u=clamp(n);return u*u*(3-2*u);};
const rest=[.42,1.42,.43,.55,.09,-.25,.04],
 load=[.48,1.45,.51,1.05,-.13,.32,-.07],
 peak=[.34,1.50,.70,1.42,.03,.32,.08],
 follow=[.34,1.47,.67,1.42,.04,.32,.07],
 settle=[.36,1.43,.48,1.03,.08,-.12,.04];
const eye=[.39,-.43,-1.07,-.22,2.86,.43],projection=[.67,.43,-.85,-.83,.71,-1];
// Non-contact accents, bounded to preparation and settling. The base
// active pose is sampled exactly, including each old contact landmark.
const accents=Object.freeze({
 'crown-rise':[[.015,.085,-.025,-.18,.05,-.09,-.07],[.010,.05,.00,.13,-.05,.03,.05]],
 'ash-orbit':[[.075,.018,-.015,-.03,-.16,-.10,-.08],[-.03,.04,.02,.08,.12,.09,.04]],
 'eclipse-open':[[.055,.045,-.016,-.10,-.11,-.13,-.045],[.045,-.025,.015,.08,.09,.12,.03]],
 'thorn-wheel':[[.012,.030,-.010,.035,-.07,.03,.045],[-.008,.025,.010,-.04,.07,-.04,-.045]],
 'carillon-toll':[[.005,.045,-.012,-.065,-.04,.03,-.03],[.005,-.040,.010,.06,.03,-.025,.02]],
 'caldera-bloom':[[.007,.036,.012,-.05,.06,-.035,.035],[.008,.035,-.012,-.04,.05,.035,-.025]],
 'lantern-guide':[[.005,.050,-.009,-.045,.03,.025,.03],[-.008,.03,.009,.05,-.035,-.02,-.03]],
 'gateward-seal':[[-.028,.085,-.020,-.12,.07,-.07,.055],[.02,.025,.015,.12,-.10,.06,-.055]],
 'rift-glimmer':[[.060,.040,.020,-.07,-.095,-.11,-.06],[.040,.015,-.010,.045,.09,.11,.040]]
});
export const ARSENAL_ACCENTS=Object.freeze(Object.keys(accents));
const contactCenter=m=>Math.max(.15,Math.min(.85,((m.contactFrom??.4)+(m.contactTo??.78))/2));
export function sampleArsenalPose(frame,out,first=false,offhand=false){
 const mark=frame?.move?.arsenalGesture;
 if(mark!=='oath-point'){
  const profile=accents[mark];if(!profile||!sampleForgeAction(frame,out,first,offhand))return false;
  if(frame.phase==='active')return true;
  const p=frame.phase==='recovery'?visualRecoveryProgress(frame,clamp(frame.phaseProgress)):clamp(frame.phaseProgress);
  const envelope=64*p**3*(1-p)**3;
  const delta=profile[frame.phase==='windup'?0:1];
  for(let i=0;i<out.length;i++){const pair=offhand?(i===1||i===3?-.65:.77):1;out[i]+=delta[i]*envelope*pair*(first?projection[i]:1);}
  return true;
 }
 if(offhand)return false;
 const p=frame.phase==='recovery'?visualRecoveryProgress(frame,clamp(frame.phaseProgress)):clamp(frame.phaseProgress);
 let a,b,u;
 if(frame.phase==='windup'){a=rest;b=load;u=p;}
 else if(frame.phase==='active'){const c=contactCenter(frame.move);if(p<=c){a=load;b=peak;u=p/c;}else{a=peak;b=follow;u=(p-c)/(1-c);}}
 else if(frame.phase==='recovery'){if(p<=.42){a=follow;b=settle;u=p/.42;}else{a=settle;b=rest;u=(p-.42)/.58;}}
 else return false;
 const t=ease(u);for(let i=0;i<out.length;i++){const v=a[i]+(b[i]-a[i])*t;out[i]=first?eye[i]+(v-rest[i])*projection[i]:v;}return true;
}
export function sampleArsenalStance(frame,out){
 if(frame?.move?.arsenalGesture!=='oath-point')return false;
 const p=frame.phase==='recovery'?visualRecoveryProgress(frame,clamp(frame.phaseProgress)):clamp(frame.phaseProgress);
 const c=contactCenter(frame.move);const rest=[0,0,0],load=[.013,.035,-.021],peak=[.011,.042,.034],carry=[.016,.029,.024];
 let a=rest,b=rest,u=0;
 if(frame.phase==='windup'){b=load;u=p;}
 else if(frame.phase==='active'){if(p<=c){a=load;b=peak;u=p/c;}else{a=peak;b=carry;u=(p-c)/(1-c);}}
 else if(frame.phase==='recovery'){a=carry;u=p;}
 const t=ease(u);out.x=a[0]+(b[0]-a[0])*t;out.crouch=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;out.turn=0;
 return true;
}
