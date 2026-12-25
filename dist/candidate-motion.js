export const TOP_SPEED=2.85;
// Sprint changes locomotion target only; all roll curves/clocks are untouched.
export const SPRINT_SPEED=TOP_SPEED*1.25;
export const MAX_STAMINA=200;
export const ROLL = Object.freeze({duration:.68, activeStart:.07, activeEnd:.49, iframeStart:.13, iframeEnd:.31, distance:3.15})
const PI=Math.PI, TAU=PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
// Isolated user-approved natural-brake experiment. Opt-in state only.
function curveSample(curve,t){
 const r=curve.samples,first=r[0],last=r.at(-1);if(t<=first.t)return {d:first.distance,v:first.speed};if(t>=last.t)return {d:last.distance,v:last.speed};
 let a=0,b=r.length-1;while(b-a>1){const m=(a+b)>>1;if(r[m].t<=t)a=m;else b=m;}
 const A=r[a],B=r[b],u=t-A.t,dt=B.t-A.t,vel=A.speed+(B.speed-A.speed)*u/dt;return {d:A.distance+(A.speed+vel)*u*.5,v:vel};
}
function startBrake(s,curve,speed){
 const r=curve.samples,first=r[0],last=r.at(-1);let start=first.t;
 if(speed<=last.speed)return null;
 if(speed<first.speed){
  for(let i=1;i<r.length;i++)if(r[i].speed<=speed){const a=r[i-1],b=r[i],u=(a.speed-speed)/Math.max(1e-9,a.speed-b.speed);start=a.t+Math.max(0,Math.min(1,u))*(b.t-a.t);break;}
 }
 const selected=curveSample(curve,start);return {curve,time:start,startTime:start,scale:speed/Math.max(.001,selected.v),dx:s.vx/speed,dz:s.vz/speed};
}

// User-authorized isolated measured acceleration. Monotonic source-profile
// speed inversion makes reinput and analog target changes continuous.
function accelTime(curve,speed){
 const r=curve.samples;if(speed<=r[0].speed)return r[0].t;if(speed>=r.at(-1).speed)return r.at(-1).t;
 for(let i=1;i<r.length;i++)if(r[i].speed>=speed){const a=r[i-1],b=r[i],u=(speed-a.speed)/Math.max(1e-9,b.speed-a.speed);return a.t+clamp(u)*(b.t-a.t);}return r.at(-1).t;
}
function measuredAccel(s,input,norm,dt){
 if(!s.naturalAccelEnabled)return false;
 if(!s.naturalAccelCurve?.profiles||norm<=.09||input.commitRegular||input.roll){s.naturalAccel=null;return false;}
 const sprint=input.sprint===true&&norm>.13,top=sprint?SPRINT_SPEED:TOP_SPEED,target=top*norm,dx=input.x/norm,dz=input.z/norm,speed=Math.hypot(s.vx,s.vz),dirDot=speed>1e-5?(s.vx*dx+s.vz*dz)/speed:1;
 if(speed>target+1e-6||dirDot<.9999){s.naturalAccel=null;return false;}
 const kind=sprint?'sprint':target<=.855+1e-8&&s.naturalAccelCurve.profiles.walk?'walk':target<=1.5675+1e-8&&s.naturalAccelCurve.profiles.jog?'jog':'run';const curve=s.naturalAccelCurve.profiles[kind];if(!curve?.samples?.length)return false;
 const prior=s.naturalAccel,finish=accelTime(curve,target),same=prior&&prior.curve===curve&&Math.abs(prior.target-target)<1e-8&&prior.dx*dx+prior.dz*dz>.999999&&Math.abs(curveSample(curve,prior.time).v-speed)<1e-6,time=same?prior.time:accelTime(curve,Math.min(speed,target)),next=Math.min(finish,time+dt),a=curveSample(curve,time),b=curveSample(curve,next),remain=Math.max(0,dt-(next-time)),distance=Math.max(0,b.d-a.d)+remain*target,v=Math.min(target,b.v);
 s.x+=dx*distance;s.z+=dz*distance;s.vx=dx*v;s.vz=dz*v;s.sprinting=sprint;s.move=clamp(v/TOP_SPEED);s.phase+=distance*(TAU/1.72);s.stamina=Math.min(MAX_STAMINA,s.stamina+29*dt);s.iFrames=false;
 if(!Number.isFinite(input.faceYaw)&&norm>.13)s.heading+=angleDiff(s.heading,Math.atan2(dx,dz))*(1-Math.exp(-16*dt));
 s.naturalAccel=next<finish?{time:next,target,dx,dz,curve}:null;return true;
}
const angleDiff=(a,b)=>((b-a+PI)%TAU+TAU)%TAU-PI;
const eased=t=>t*t*(3-2*t);
// Four world-space roll profiles. Distances are meter units but the curves
// are authored game timing, not an imitation of real-world technique.
const makePlans=(direction,distance,start,end,bias,foldIn,foldOut,spinIn,spinEnd,lift,bank,twist)=>
 Object.freeze([-1,0,1].map((v,variant)=>Object.freeze({
  direction,variant,distance:distance+v*.024,activeStart:start+v*.004,
  activeEnd:end-v*.005,bias:bias+v*.040,foldIn:foldIn-v*.012,foldOut:foldOut+v*.013,
  spinIn:spinIn-v*.006,spinEnd:spinEnd+v*.012,lift:lift+v*.006,bank,twist,contour:v
 })));
export const DIRECTIONAL_ROLLS=Object.freeze({
 forward:makePlans('forward',3.35,.066,.498,.13,.19,.67,.056,.816,.108,0,.025),
 back:makePlans('back',2.45,.055,.423,.26,.15,.63,.056,.856,.078,0,-.018),
 left:makePlans('left',2.90,.060,.467,-.02,.17,.66,.063,.837,.091,.13,-.053),
 right:makePlans('right',2.90,.060,.467,-.02,.17,.66,.063,.837,.091,-.13,.053)
});
const rollShift=Object.freeze({forward:0,back:2,left:4,right:6});
export function classifyRollDirection(x,z,facingYaw=0){
 const yaw=Number.isFinite(facingYaw)?facingYaw:0, sin=Math.sin(yaw),cos=Math.cos(yaw);
 if(!Number.isFinite(x)||!Number.isFinite(z))return 'forward';
 const f=x*sin+z*cos, left=x*cos-z*sin;
 // The dominant axis names the animation; motion itself is not quantized.
 // An exact diagonal uses its fore/aft class without fp boundary flicker.
 return Math.abs(f)+1e-10>=Math.abs(left)?(f>=0?'forward':'back'):(left>0?'left':'right');
}
export function createState(){
 return {x:0,z:7,vx:0,vz:0,heading:0,phase:0,rollTime:null,rollX:0,rollZ:1,rolls:0,stamina:MAX_STAMINA,iFrames:false,move:0,
  rollDirection:null,rollVariant:0,rollSpec:null,rollPattern:0,sprinting:false};
}
export function rollPose(t,plan){
 const u=clamp(t/ROLL.duration);
 if(!plan){
  const tuck=eased(clamp((u-.025)/.23))*eased(clamp((.90-u)/.24));
  const spin=eased(clamp((u-.067)/.73));
  return {u,tuck,spin,angle:spin*TAU,lift:Math.sin(spin*PI)*.10};
 }
 const tuck=eased(clamp((u-.023)/plan.foldIn))*(1-eased(clamp((u-plan.foldOut)/(1-plan.foldOut))));
 const spin=eased(clamp((u-plan.spinIn)/(plan.spinEnd-plan.spinIn)));
 const accent=Math.sin(Math.PI*u)**2, coil=tuck*Math.sin(Math.PI*u);
 return {u,tuck,spin,angle:spin*TAU,lift:Math.sin(spin*PI)*plan.lift,
  direction:plan.direction,variant:plan.variant,
  bank:plan.bank*accent+plan.contour*.018*coil,twist:plan.twist*coil+plan.contour*.027*accent};
}
export function rollTravel(t,plan){
 if(!plan)return ROLL.distance*eased(clamp((t-ROLL.activeStart)/(ROLL.activeEnd-ROLL.activeStart)));
 const u=clamp((t-plan.activeStart)/(plan.activeEnd-plan.activeStart));
 // Bounded time warp, followed by the zero-end-velocity cubic. Never overshoots.
 return plan.distance*eased(u+plan.bias*u*(1-u));
}
export function step(s,input,dt,radius=17){
 dt=clamp(dt,0,1/15);
 let x=Number.isFinite(input.x)?input.x:0,z=Number.isFinite(input.z)?input.z:0;
 let norm=Math.hypot(x,z); if(norm>1){x/=norm;z/=norm;norm=1;}
 const brakeEnabled=s.naturalBrakeEnabled===true&&s.naturalBrakeCurve?.samples?.length>2;
 if(brakeEnabled&&(norm>.09||input.commitRegular||input.roll||s.rollTime!==null)){s.naturalBrake=null;s.naturalBrakeBlocked=false;}
 if(s.naturalAccelEnabled&&(norm<=.09||input.commitRegular||input.roll||s.rollTime!==null))s.naturalAccel=null;
 if(input.roll && s.rollTime===null && s.stamina>=25){
  const directional=input.directionalRoll===true, hasDirection=norm>.17;
  const ref=directional&&hasDirection&&Number.isFinite(input.rollReferenceYaw)?
   input.rollReferenceYaw:directional&&hasDirection&&Number.isFinite(input.faceYaw)?input.faceYaw:s.heading;
  if(hasDirection){s.rollX=x/norm;s.rollZ=z/norm;}
  else {s.rollX=Math.sin(s.heading);s.rollZ=Math.cos(s.heading);}
  if(directional){
   const direction=hasDirection?classifyRollDirection(s.rollX,s.rollZ,ref):'forward', shift=rollShift[direction];
   const pattern=s.rollPattern|0, variant=(pattern>>>shift)&3;
   s.rollPattern=(pattern&~(3<<shift))|(((variant+1)%3)<<shift);
   s.rollDirection=direction;s.rollVariant=variant%3;s.rollSpec=DIRECTIONAL_ROLLS[direction][s.rollVariant];
   s.heading=ref;
  }else{
   s.rollDirection=null;s.rollVariant=0;s.rollSpec=null;
   s.heading=Number.isFinite(input.faceYaw)?input.faceYaw:Math.atan2(s.rollX,s.rollZ);
  }
  s.rollTime=0;s.vx=0;s.vz=0;s.rolls++;s.stamina-=25;
 }
 if(s.rollTime!==null){
  const time=s.rollTime,plan=s.rollSpec;
  const next=Math.min(ROLL.duration,time+dt),d=rollTravel(next,plan)-rollTravel(time,plan);
  s.x+=d*s.rollX;s.z+=d*s.rollZ;s.rollTime=next>=ROLL.duration?null:next;
  s.iFrames=next>=ROLL.iframeStart&&next<ROLL.iframeEnd;
  s.move=0;s.sprinting=false;
 }else{
  const speedBefore=Math.hypot(s.vx,s.vz),neutral=norm<=.09,allowed=brakeEnabled&&neutral&&!input.commitRegular&&!input.roll;
  if(allowed&&!s.naturalBrake&&!s.naturalBrakeBlocked&&speedBefore>.0001)s.naturalBrake=startBrake(s,s.naturalBrakeCurve,speedBefore);
  if(allowed&&s.naturalBrake&&!s.naturalBrakeBlocked){
   const b=s.naturalBrake,last=b.curve.samples.at(-1),next=Math.min(last.t,b.time+dt),prev=curveSample(b.curve,b.time),cur=curveSample(b.curve,next),distance=Math.max(0,(cur.d-prev.d)*b.scale);
   s.x+=b.dx*distance;s.z+=b.dz*distance;s.vx=b.dx*b.scale*cur.v;s.vz=b.dz*b.scale*cur.v;s.sprinting=false;s.move=clamp(Math.hypot(s.vx,s.vz)/TOP_SPEED);s.phase+=distance*(TAU/1.72);s.stamina=Math.min(MAX_STAMINA,s.stamina+29*dt);s.iFrames=false;b.time=next;
   if(next>=last.t-1e-10){s.naturalBrake=null;s.naturalBrakeBlocked=true;s.vx=s.vz=0;s.move=0;}
  }else if(allowed&&!s.naturalBrake&&speedBefore<=s.naturalBrakeCurve.samples.at(-1).speed&&!s.naturalBrakeBlocked){
   // Terminal sub-source deadzone: no extrapolated motion tail. Exact
   // measured source ends at low drift; below it settle without reversal.
   s.vx=s.vz=0;s.move=0;s.sprinting=false;s.iFrames=false;s.stamina=Math.min(MAX_STAMINA,s.stamina+29*dt);s.naturalBrakeBlocked=true;
  }else if(measuredAccel(s,{...input,x,z},Math.min(norm,1),dt)){
   // Source measured forward acceleration; root from integrated profile.
  }else{
  const blend=1-Math.exp(-dt*(norm>.09?10:15));
  const sprint=input.sprint===true&&norm>.13,top=sprint?SPRINT_SPEED:TOP_SPEED;
  // After a boundary/terminal neutral brake, suppress dead-zone creep;
  // original path resumes immediately for meaningful input or actions.
  if(allowed&&s.naturalBrakeBlocked){x=z=0;norm=0;}
  // An action commitment never inherits above-run velocity from a sprint.
  if(input.commitRegular){const v=Math.hypot(s.vx,s.vz);if(v>TOP_SPEED){s.vx*=TOP_SPEED/v;s.vz*=TOP_SPEED/v;}}
  s.vx+=(x*top-s.vx)*blend;s.vz+=(z*top-s.vz)*blend;s.sprinting=sprint;
  let speed=Math.hypot(s.vx,s.vz);
  if(!Number.isFinite(input.faceYaw)&&norm>.13)s.heading+=angleDiff(s.heading,Math.atan2(x,z))*(1-Math.exp(-16*dt));
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.move=clamp(speed/TOP_SPEED);
  s.phase+=speed*dt*(TAU/1.72);s.stamina=Math.min(MAX_STAMINA,s.stamina+29*dt);s.iFrames=false;
 }
 }
 if(Number.isFinite(input.faceYaw))s.heading=input.faceYaw;
 let d=Math.hypot(s.x,s.z);
 if(d>radius){s.x*=radius/d;s.z*=radius/d;if(brakeEnabled&&s.naturalBrake){s.naturalBrake=null;s.naturalBrakeBlocked=true;}
 const dot=(s.x*s.vx+s.z*s.vz)/(radius*radius);
 if(dot>0){s.vx-=dot*s.x;s.vz-=dot*s.z;}}
 return s;
}
