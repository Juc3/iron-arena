// Visual resting offsets for the isometric rig, relative to each attack's
// matching neutral anchor. [lateral, height, reach, pitch, yaw, roll].
import {visualRecoveryProgress} from './forge-actions.js';
// Gait response coefficients act only on the armament goal before the
// shared prop/grip IK. This is presentation, not combat mass simulation.
// phaseLag, pairedLag, idle beat; dynamic amplitudes and settling bias.
const style=(rest,mass,beat,lag,pairLag,motion,travelPose)=>Object.freeze({
 rest:Object.freeze(rest),mass,beat,lag,pairLag,motion:Object.freeze(motion),travelPose:Object.freeze(travelPose)
});
export const WEAPON_READY_ART=Object.freeze({
 // Lighter single carry follows the step with a broad, reversible float.
 rivet:style([.030,-.145,.023,.29,.09,.10],.94,1.75,.12,0,
  [.023,.026,.036,.087,.055,.045,.022,.012,.012,.014,.023,.024,.024],[-.045,.180,.012]),
 // Heavy paired handle resists the step; landing settles lower.
 anvil:style([.015,-.115,.047,.31,-.08,.045],1.82,1.27,.78,0,
  [.009,.014,.024,.050,.021,.017,.018,.024,.016,.008,.010,.008,.018],[-.025,.060,.022]),
 // Long prop damps rotation; more motion reads along the carried assembly.
 survey:style([.028,-.117,.029,.22,.08,.025],1.34,1.48,.42,0,
  [.012,.016,.039,.038,.026,.020,.016,.011,.012,.011,.024,.011,.018],[-.020,.050,.012]),
 // Lightweight paired props have staggered non-contact pendulums.
 weavers:style([.026,-.171,.025,.24,.10,.11],.68,1.92,.16,1.36,
  [.023,.026,.031,.086,.056,.046,.019,.009,.009,.014,.015,.020,.021],[-.050,.140,.012]),
 // Shield stays compact while its offset stabilizes lateral travel.
 aegis:style([-.050,-.118,.017,.135,-.10,-.06],1.46,1.37,.57,0,
  [.018,.013,.022,.054,.034,.037,.021,.018,.014,.023,.011,.022,.023],[-.035,.035,.012]),
});
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const smooth=x=>{const p=clamp(x,0,1);return p*p*(3-2*p);};
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
export function readyWeight(frame){
 if(!frame)return 1;
 if(!frame.move?.action||!Number.isFinite(frame.phaseProgress))return 0;
 const p=frame.phaseProgress;
 if(frame.phase==='windup')return 1-smooth(p/.43);
 if(frame.phase==='recovery')return smooth((visualRecoveryProgress(frame,p)-.61)/.39);
 return 0;
}
/**
 * Add bounded carry to an already-sampled pose before hand/prop IK, not after.
 * No allocation; active windows and strike orientation remain exactly original.
 * When gait phase is supplied, arm counter-motion follows physical step distance.
 */
export function applyWeaponReady(out,id,frame,time,move,reduced=false,offhand=false,phase=null,support=0,plant=0,lateral=null,forward=null,carryPace=null,carryThreat=null,carrySprint=0){
 const p=Object.hasOwn(WEAPON_READY_ART,id)?WEAPON_READY_ART[id]:null,w=readyWeight(frame);
 if(!p||w<=0)return false;
 const t=finite(time),m=clamp(finite(move),0,1), mirror=offhand?-1:1;
 const gait=finite(phase,t*6.1)-p.lag-(offhand?p.pairLag:0),breathe=t*p.beat+(offhand?1.2:0);
 const mass=1/p.mass,threat=Number.isFinite(carryThreat)?clamp(carryThreat,0,1):0;
 const travel=reduced?0:m*mass*(1-.22*threat);
 const dirX=clamp(finite(lateral),-1,1),dirZ=clamp(finite(forward),-1,1);
 // Actual gait direction channels are already pace-weighted. Normalize
 // only for weighting the sinusoid; do not multiply their static bias
 // by pace again. Fallback omits direction bias for old archived callers.
 const measured=Number.isFinite(phase)&&Number.isFinite(lateral)&&Number.isFinite(forward);
 const along=measured?clamp(dirZ/Math.max(m,.10),-1,1):1,cross=measured?clamp(dirX/Math.max(m,.10),-1,1):0;
 const hover=reduced?0:Math.sin(breathe)*(.021-.006*m)*mass;
 const swing=Math.sin(gait+.32)*travel;
 const stride=Math.cos(gait+.67)*travel;
 const side=reduced||!Number.isFinite(phase)?0:clamp(finite(support),-1,1)*travel;
 // The filtered landing impulse decays through a stop instead of losing
 // all weight the instant the stick returns to center.
 const settle=reduced||!Number.isFinite(phase)?0:clamp(finite(plant),0,1)*Math.max(.28,m)*mass;
 const foreWave=swing*(along+.34*(1-Math.abs(along)));
 const sideWave=swing*(.72+.28*Math.abs(cross));
 const sideBias=reduced||!measured?0:dirX*mass,foreBias=reduced||!measured?0:dirZ*mass;
 const v=p.rest,a=p.motion,park=p.travelPose;
 // Unlock permits the most relaxed moving carry. Lock raises a deliberate
 // ready guard again; the fixed-step pace/threat envelopes prevent a tap
 // or abrupt stick reversal from snapping the held assembly.
 const travelGuard=reduced?0:smooth(finite(carryPace,m))*(1-.58*threat);
 // amplitudes: lateral, bob, reach, pitch, yaw, roll, support,
 // landing dip / draw-back, strafe shelf, forward shelf, strafe yaw/roll.
 out[0]+=(v[0]+mirror*(a[0]*sideWave+a[6]*side-a[9]*sideBias))*w;
 out[1]+=(v[1]+hover+a[1]*stride-a[7]*settle+park[0]*travelGuard)*w;
 // Heavy two-hand visual carry needs a little chassis clearance during
 // backward gait; keep the resting guard unchanged and fade before attack.
 const shellClearance=id==='anvil'&&!reduced&&measured ? .055*Math.max(0,-dirZ) : 0;
 out[2]+=(v[2]+hover*.7+mirror*a[2]*foreWave-a[8]*settle+a[10]*foreBias+shellClearance+park[2]*travelGuard)*w;
 out[3]+=(v[3]+hover*2.2+a[3]*stride+a[7]*settle+park[1]*travelGuard)*w;
 out[4]+=(v[4]+mirror*(a[4]*sideWave+a[6]*side*.80+a[11]*sideBias))*w;
 out[5]+=(v[5]+mirror*(a[5]*sideWave+a[6]*side*.60+a[12]*sideBias))*w;
 // Sprint holds the prop just behind the regular carry, tighter to the
 // flank. Modify the grip target BEFORE the ordinary solver so the hand
 // remains attached. No active/idle/roll/reduced-motion pose is changed.
 const sprint=!frame&&!reduced?clamp(finite(carrySprint),0,1)*Math.max(0,along):0;
 if(sprint>0){
  const paired=id==='anvil'||id==='survey',shield=id==='aegis';
  out[0]-=(paired?.010:shield?.012:.025)*sprint;
  out[1]-=(paired?.025:.045)*sprint;
  out[2]-=(id==='survey'?.100:paired?.030:shield?.035:.075)*sprint;
  out[3]-=(id==='survey'?0:paired?.055:shield?.060:.155)*sprint;
  out[5]+=mirror*(paired?.018:.055)*sprint;
 }
 return true;
}
