// Visual resting offsets for the isometric rig, relative to each attack's
// matching neutral anchor. [lateral, height, reach, pitch, yaw, roll].
import {visualRecoveryProgress} from './forge-actions.js';
const carry=Object.freeze({
 rivet:Object.freeze({rest:[.030,-.145,.023,.29,.09,.10],mass:.94,beat:1.75}),
 anvil:Object.freeze({rest:[.015,-.115,.047,.31,-.08,.045],mass:1.82,beat:1.27}),
 survey:Object.freeze({rest:[.028,-.117,.029,.22,.08,.025],mass:1.34,beat:1.48}),
 weavers:Object.freeze({rest:[.026,-.171,.025,.24,.10,.11],mass:.68,beat:1.92}),
 aegis:Object.freeze({rest:[-.050,-.118,.017,.135,-.10,-.06],mass:1.46,beat:1.37}),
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
export function applyWeaponReady(out,id,frame,time,move,reduced=false,offhand=false,phase=null,support=0,plant=0){
 const p=carry[id], w=readyWeight(frame);
 if(!p||w<=0)return false;
 const t=finite(time),m=clamp(finite(move),0,1), mirror=offhand?-1:1;
 const gait=finite(phase,t*6.1), breathe=t*p.beat+(offhand?1.2:0);
 const mass=1/p.mass;
 const hover=reduced?0:Math.sin(breathe)*(.021-.006*m)*mass;
 const walk=reduced?0:Math.sin(gait+.32)*m*mass;
 const stride=reduced?0:Math.cos(gait+.67)*m*mass;
 const side=reduced||!Number.isFinite(phase)?0:clamp(finite(support),-1,1)*m*mass;
 const settle=reduced||!Number.isFinite(phase)?0:clamp(finite(plant),0,1)*m*mass;
 const v=p.rest;
 out[0]+=(v[0]+mirror*(.014*walk+.014*side))*w;
 out[1]+=(v[1]+hover+.021*stride-.009*settle)*w;
 out[2]+=(v[2]+hover*.7+mirror*.024*walk-.009*settle)*w;
 out[3]+=(v[3]+hover*2.2+.062*stride)*w;
 out[4]+=(v[4]+mirror*(.040*walk+.028*side))*w;
 out[5]+=(v[5]+mirror*(.034*walk+.021*side))*w;
 return true;
}
