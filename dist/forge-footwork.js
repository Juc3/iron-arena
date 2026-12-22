// Visual targets for two-link, world-space foot IK. Moving gait and the
// authoritative attack origin are never changed by this authored footwork.
import {visualRecoveryProgress} from './forge-actions.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const arc=u=>16*u*u*(1-u)*(1-u);
// side, longitudinal displacement, outward width, lift, lift start,
// last fraction of windup at landing, recovery hold, return by, toe yaw
const profile=(side,forward,out,lift,peel,plant,hold,close,toe)=>
 Object.freeze({side,forward,out,lift,peel,plant,hold,close,toe});
export const FORGE_FOOTWORK=Object.freeze({
 'rivet-sweep':   profile( 1,.254,.068,.112,.14,.92,.17,.90, .14),
 'rivet-cleave':  profile(-1,.303,.023,.142,.17,.95,.25,.93,-.07),
 'rivet-return':  profile( 1,.143,.116,.094,.045,.88,.13,.88, .22),
 'anvil-drop':    profile(-1,.264,.086,.169,.18,.96,.31,.95,-.08),
 'anvil-ram':     profile( 1,.345,.018,.123,.09,.89,.24,.91, .04),
 'anvil-upper':   profile(-1,.189,.095,.152,.14,.95,.26,.94,-.20),
 'survey-thrust': profile( 1,.322,.018,.118,.14,.92,.20,.89, .06),
 'survey-rake':   profile(-1,.194,.168,.132,.16,.96,.23,.92,-.27),
 'survey-jab':    profile( 1,-.133,.080,.092,.04,.86,.10,.86, .13),
 'weavers-cross': profile( 1,.179,.075,.115,.045,.90,.15,.90, .13),
 'weavers-shear': profile(-1,.168,.122,.120,.12,.91,.19,.90,-.23),
 'weavers-double':profile( 1,.205,.142,.146,.09,.92,.25,.91, .19),
 'aegis-shove':   profile(-1,.278,.047,.122,.11,.91,.21,.90,-.11),
 'aegis-swipe':   profile(-1,.166,.155,.109,.065,.88,.17,.87,-.26),
 'aegis-drop':    profile( 1,-.115,.132,.158,.175,.95,.30,.96, .21)
});
function copyFoot(to,from){to.side=from.side;to.x=from.x;to.y=from.y;to.z=from.z;to.yaw=from.yaw;to.plant=from.plant;to.pitch=Number.isFinite(from.pitch)?from.pitch:0;}
function targetFoot(gait,index,side){return gait.feet[index].side===side?gait.feet[index]:gait.feet[1-index];}
function displacement(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)+Math.abs(wrap(a.yaw-b.yaw))*.12;}
export function makeForgeFootwork(){
 const feet=[{side:-1,x:0,y:0,z:0,yaw:0,plant:0},{side:1,x:0,y:0,z:0,yaw:0,plant:0}];
 const release=[{side:-1,x:0,y:0,z:0,yaw:0,plant:0},{side:1,x:0,y:0,z:0,yaw:0,plant:0}];
 const seed=[{side:-1,x:0,y:0,z:0,yaw:0,plant:0},{side:1,x:0,y:0,z:0,yaw:0,plant:0}];
 const out={feet,valid:false,move:0,stride:0,active:null,contact:null,profile:null,lead:0};
 const end={x:0,z:0,yaw:0},returnTo={x:0,z:0,yaw:0};
 let move=null,actor=null,time=-1,action=null,plan=null,using=false,returning=false,handoff=-1,source=null,generation=null,handoffDuration=.145;
 function reset(){move=actor=action=plan=null;time=-1;using=returning=false;handoff=-1;source=generation=null;out.active=out.contact=out.profile=null;}
 function beginHandoff(gait,dt){
  let gap=0;
  for(let i=0;i<2;i++){
   copyFoot(release[i],feet[i]);gap=Math.max(gap,displacement(release[i],targetFoot(gait,i,feet[i].side)));
  }
  using=false;
  if(gap<.00001){handoff=-1;return gait;}
  // A longer visual displacement needs more settle time, without delaying
  // any attack, input or the simulator's authoritative movement.
  handoffDuration=clamp(gap*.63,.145,.235);
  handoff=0;return blendIntoGait(gait,dt);
 }
 function blendIntoGait(gait,dt){
  handoff+=clamp(Number.isFinite(dt)?dt:1/60,0,.067);
  const u=clamp(handoff/handoffDuration),w=smooth(u);
  if(u>=1){handoff=-1;return gait;}
  out.active=null;
  for(let i=0;i<2;i++){
   const f=feet[i],start=release[i],end=targetFoot(gait,i,f.side);
   f.x=start.x+(end.x-start.x)*w;f.z=start.z+(end.z-start.z)*w;f.y=start.y+(end.y-start.y)*w;
   f.y+=Math.min(.047,Math.hypot(end.x-start.x,end.z-start.z)*.26)*arc(u);
   f.yaw=start.yaw+wrap(end.yaw-start.yaw)*w;f.plant=end.plant;
   f.pitch=clamp(start.pitch+((end.pitch??0)-start.pitch)*w,-f.y/.34,f.y/.34);
   if(f.y>1e-5&&(!out.active||f.y>out.active.y))out.active=f;
  }
  out.valid=true;out.profile=null;out.contact='gait turnover';out.move=gait.move;out.stride=gait.stride;
  return out;
 }
 function sample(frame,gait,yaw=0,dt=1/60){
  const spec=frame?.move;
  if(!gait?.valid||gait.feet?.length!==2){reset();return gait;}
  if(source!==gait||generation!==gait.generation){reset();source=gait;generation=gait.generation;}
  if(handoff>=0){const gaitBlend=blendIntoGait(gait,dt);if(!spec&&handoff<0)reset();return gaitBlend;}
  if(!spec){if(using)return beginHandoff(gait,dt);reset();return gait;}
  const id=spec.action, pass=Object.hasOwn(FORGE_FOOTWORK,id)?FORGE_FOOTWORK[id]:null;
  if(!pass){if(using)return beginHandoff(gait,dt);reset();return gait;}
  const phase=frame.phase;
  const t=Number.isFinite(frame.t)?frame.t:(phase==='windup'?0:phase==='active'?spec.windup:spec.windup+spec.active)+
   clamp(frame.phaseProgress??0)*(phase==='windup'?spec.windup:phase==='active'?spec.active:spec.recovery);
  const rising=spec!==move||id!==action||frame.actor!==actor||t+1e-7<time;
  time=t;
  if(rising){
   // A confirmed link can enter during the preceding leg's return.
   // Preserve its current visual position rather than teleport to neutral.
   if(using&&feet.some((f,i)=>displacement(f,targetFoot(gait,i,f.side))>.00001)){
    move=actor=action=null;time=-1;
    return beginHandoff(gait,dt);
   }
   move=spec;action=id;actor=frame.actor;plan=pass;returning=false;
   // Never interrupt a step already planted by the running/strafe gait, or a
   // presentation that is first sampled halfway through its strike.
   using=!gait.active&&gait.move<=.115&&phase==='windup'&&t<=spec.windup*.38;
   if(using){
    const a=plan.side<0?0:1;
    for(let i=0;i<2;i++){const f=gait.feet[i].side===seed[i].side?gait.feet[i]:gait.feet[1-i];copyFoot(seed[i],f);}
    const base=Number.isFinite(frame.yaw)?frame.yaw:Number.isFinite(yaw)?yaw:seed[a].yaw;
    const s=Math.sin(base),c=Math.cos(base), side=plan.side*plan.out;
    end.x=seed[a].x+s*plan.forward+c*side;
    end.z=seed[a].z+c*plan.forward-s*side;
    end.yaw=base+plan.toe;
    returnTo.x=seed[a].x;returnTo.z=seed[a].z;returnTo.yaw=seed[a].yaw;
   }
  }
  if(!using)return gait;
  if(!rising&&(gait.active||gait.move>.135)){
   return beginHandoff(gait,dt);
  }
  for(let i=0;i<2;i++)copyFoot(feet[i],seed[i]);
  const i=plan.side<0?0:1,f=feet[i],from=seed[i];
  let u=0, lift=0,ax=from.x,az=from.z,ay=from.yaw,bx=end.x,bz=end.z,by=end.yaw;
  if(phase==='windup'){
   const blend=(clamp(t/spec.windup)-plan.peel)/(plan.plant-plan.peel);
   u=clamp(blend);lift=plan.lift;
   out.contact=u>=1?'lead':'lift';
  }else if(phase==='active'){
   u=1;out.contact='lead';
  }else{
   const elapsed=visualRecoveryProgress(frame,(t-spec.windup-spec.active)/spec.recovery);
   u=clamp((elapsed-plan.hold)/(plan.close-plan.hold));lift=plan.lift*.73;
   if(u>0&&!returning){
    // A newly moving gait may have reoriented underneath the attack. Sample
    // its current lead footprint only once at return lift-off; nothing slides.
    const g=gait.feet[i].side===f.side?gait.feet[i]:gait.feet[1-i];
    if(!gait.active&&gait.move>.07){returnTo.x=g.x;returnTo.z=g.z;returnTo.yaw=g.yaw;}
    returning=true;
   }
   ax=end.x;az=end.z;ay=end.yaw;bx=returnTo.x;bz=returnTo.z;by=returnTo.yaw;
   out.contact=u<=0?'lead':u>=1?'neutral':'lift';
  }
  const blend=smooth(u);
  f.x=ax+(bx-ax)*blend;f.z=az+(bz-az)*blend;f.y=lift*arc(u);f.yaw=ay+wrap(by-ay)*blend;
  // A raised boot carries a small heel/toe rocker, synchronized to its
  // path. It returns exactly level at contact; its lowest armor point
  // cannot extend more than the clearance allowed by the sole lift.
  const dir=Math.sign((bx-ax)*Math.sin(f.yaw)+(bz-az)*Math.cos(f.yaw));
  f.pitch=clamp(-Math.sin(2*Math.PI*u)*.18*dir,-f.y/.34,f.y/.34);
  if(out.contact==='lead')f.plant=from.plant+1;
  else if(out.contact==='neutral')f.plant=from.plant+2;
  out.valid=true;out.move=gait.move;out.stride=gait.stride;out.lead=plan.side;out.profile=action;
  out.active=f.y>1e-5?f:null;
  return out;
 }
 return {sample,reset};
}
