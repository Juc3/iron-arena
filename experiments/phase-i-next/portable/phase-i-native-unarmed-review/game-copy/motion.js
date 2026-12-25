export const TOP_SPEED=2.85;
// Sprint changes locomotion target only; all roll curves/clocks are untouched.
export const SPRINT_SPEED=TOP_SPEED*1.25;
export const MAX_STAMINA=200;
export const ROLL = Object.freeze({duration:.68, activeStart:.07, activeEnd:.49, iframeStart:.13, iframeEnd:.31, distance:3.15})
const PI=Math.PI, TAU=PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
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
  const blend=1-Math.exp(-dt*(norm>.09?10:15));
  const sprint=input.sprint===true&&norm>.13,top=sprint?SPRINT_SPEED:TOP_SPEED;
  // An action commitment never inherits above-run velocity from a sprint.
  if(input.commitRegular){const v=Math.hypot(s.vx,s.vz);if(v>TOP_SPEED){s.vx*=TOP_SPEED/v;s.vz*=TOP_SPEED/v;}}
  s.vx+=(x*top-s.vx)*blend;s.vz+=(z*top-s.vz)*blend;s.sprinting=sprint;
  let speed=Math.hypot(s.vx,s.vz);
  if(!Number.isFinite(input.faceYaw)&&norm>.13)s.heading+=angleDiff(s.heading,Math.atan2(x,z))*(1-Math.exp(-16*dt));
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.move=clamp(speed/TOP_SPEED);
  s.phase+=speed*dt*(TAU/1.72);s.stamina=Math.min(MAX_STAMINA,s.stamina+29*dt);s.iFrames=false;
 }
 if(Number.isFinite(input.faceYaw))s.heading=input.faceYaw;
 let d=Math.hypot(s.x,s.z);
 if(d>radius){s.x*=radius/d;s.z*=radius/d;
 const dot=(s.x*s.vx+s.z*s.vz)/(radius*radius);
 if(dot>0){s.vx-=dot*s.x;s.vz-=dot*s.z;}}
 return s;
}
