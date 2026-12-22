// Visual weight transfer for the authored fictional chassis. It never moves
// either recorded foot, the fighter root, contact clock or target direction.
import {FORGE_FOOTWORK} from './forge-footwork.js';
import {visualRecoveryProgress} from './forge-actions.js';
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function smooth(p){const u=clamp(p,0,1);return u*u*(3-2*u);}
export function applyForgeSupportBalance(stance,feet,rootX,rootZ,heading,frame,enabled=true){
 if(!enabled||!feet?.profile||feet.feet?.length!==2||frame?.move?.action!==feet.profile||
    (frame?.phase!=='windup'&&frame?.phase!=='recovery')||!Number.isFinite(frame.phaseProgress)||!Number.isFinite(rootX+rootZ+heading+stance.x+stance.z))return false;
 const plan=FORGE_FOOTWORK[feet.profile];
 if(!plan)return false;
 // The authored support assignment stays constant through the step. Lead
 // transfer begins *before* its visual lift, then returns to neutral between
 // landing and contact, so the chassis does not lurch sideways mid-air.
 const support=feet.feet[0].side===feet.lead?feet.feet[1]:feet.feet[0];
 if(!support||support.side===feet.lead||support.y>.008)return false;
 const raw=clamp(frame.phaseProgress??0,0,1),p=frame.phase==='recovery'?visualRecoveryProgress(frame,raw):raw;
 const liftAt=frame.phase==='windup'?plan.peel:plan.hold,landAt=frame.phase==='windup'?plan.plant:plan.close;
 const start=Math.max(0,liftAt-.15),rise=Math.min(landAt-.08,liftAt+.04),fall=Math.max(rise,landAt-.03),end=Math.min(1,landAt+.055);
 const moving=Number.isFinite(feet.move)?feet.move:0;
 const fadeToGait=1-smooth((moving-.025)/.100);
 const w=smooth((p-start)/Math.max(.001,rise-start))*(1-smooth((p-fall)/Math.max(.001,end-fall)))*fadeToGait;
 if(w<=0)return false;
 // Solve in chassis-local coordinates before the planted two-link leg IK.
 // Only the visual rig shifts toward its grounded support footprint.
 const dx=support.x-rootX,dz=support.z-rootZ,c=Math.cos(heading),s=Math.sin(heading);
 const localX=dx*c-dz*s,localZ=dx*s+dz*c;
 const targetX=clamp(localX*.69,-.120,.120),targetZ=clamp(localZ*.38,-.075,.075);
 stance.x+=clamp((targetX-stance.x)*.95,-.115,.115)*w;
 stance.z+=clamp((targetZ-stance.z)*.65,-.045,.045)*w;
 return true;
}
