export const TOP_SPEED=2.85;
export const ROLL = Object.freeze({duration:.68, activeStart:.07, activeEnd:.49, iframeStart:.13, iframeEnd:.31, distance:3.15})
const PI=Math.PI, TAU=PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const angleDiff=(a,b)=>((b-a+PI)%TAU+TAU)%TAU-PI;
const eased=t=>t*t*(3-2*t);
export function createState(){
 return {x:0,z:7,vx:0,vz:0,heading:0,phase:0,rollTime:null,rollX:0,rollZ:1,rolls:0,stamina:100,iFrames:false,move:0};
}
export function rollPose(t){
 const u=clamp(t/ROLL.duration),tuck=eased(clamp((u-.025)/.23))*eased(clamp((.90-u)/.24));
 const spin=eased(clamp((u-.067)/.73));
 return {u,tuck,spin,angle:spin*TAU,lift:Math.sin(spin*PI)*.10};
}
const rollTravel=t=>ROLL.distance*eased(clamp((t-ROLL.activeStart)/(ROLL.activeEnd-ROLL.activeStart)));
export function step(s,input,dt,radius=17){
 dt=clamp(dt,0,1/15);
 let x=Number.isFinite(input.x)?input.x:0,z=Number.isFinite(input.z)?input.z:0;
 let norm=Math.hypot(x,z); if(norm>1){x/=norm;z/=norm;norm=1;}
 if(input.roll && s.rollTime===null && s.stamina>=25){
  if(norm>.17){s.rollX=x/norm;s.rollZ=z/norm;}
  else {s.rollX=Math.sin(s.heading);s.rollZ=Math.cos(s.heading);}
  s.heading=Number.isFinite(input.faceYaw)?input.faceYaw:Math.atan2(s.rollX,s.rollZ); s.rollTime=0;s.vx=0;s.vz=0;s.rolls++;s.stamina-=25;
 }
 if(s.rollTime!==null){
  const next=Math.min(ROLL.duration,s.rollTime+dt),d=rollTravel(next)-rollTravel(s.rollTime);
  s.x+=d*s.rollX;s.z+=d*s.rollZ;s.rollTime=next>=ROLL.duration?null:next;
  s.iFrames=next>=ROLL.iframeStart&&next<ROLL.iframeEnd;
  s.move=0;
 }else{
  const blend=1-Math.exp(-dt*(norm>.09?10:15));
  s.vx+=(x*TOP_SPEED-s.vx)*blend;s.vz+=(z*TOP_SPEED-s.vz)*blend;
  let speed=Math.hypot(s.vx,s.vz);
  if(!Number.isFinite(input.faceYaw)&&norm>.13)s.heading+=angleDiff(s.heading,Math.atan2(x,z))*(1-Math.exp(-16*dt));
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.move=clamp(speed/TOP_SPEED);
  s.phase+=speed*dt*(TAU/1.72);s.stamina=Math.min(100,s.stamina+29*dt);s.iFrames=false;
 }
 if(Number.isFinite(input.faceYaw))s.heading=input.faceYaw;
 let d=Math.hypot(s.x,s.z);
 if(d>radius){s.x*=radius/d;s.z*=radius/d;
 const dot=(s.x*s.vx+s.z*s.vz)/(radius*radius);
 if(dot>0){s.vx-=dot*s.x;s.vz-=dot*s.z;}}
 return s;
}
