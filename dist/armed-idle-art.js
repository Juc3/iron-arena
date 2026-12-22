// Armament-aware presentation of the already selected idle performance.
// No new timer, random choices, animation clock or grip stations. The original
// seeded channel drives each gesture, and the rigid prop is solved before palms.
import {readyWeight} from './weapon-ready.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const scale=Object.freeze({rivet:.92,anvil:.48,survey:.55,weavers:.78,aegis:.72});
export function makeArmedIdleArt(){
 const channel=new Float32Array(14),grip=new Float64Array(6),otherGrip=new Float64Array(6);
 const view={channel,action:'idle',variant:null,side:1,weight:0,breath:0};
 const out={active:false,view,grip,otherGrip,leanX:0,leanY:0,leanZ:0};
 function sample(pose,id,{enabled=true,reduced=false,frame=null,suppressed=false,cast=null}={}){
  // A cast starts from its authored zero pose. Permit the departing idle
  // a short, bounded crossfade instead of teleporting a free wrist down.
  // As soon as the casting silhouette takes over, its mask reaches zero.
  const c=cast?.active?cast.channels:null;
  const occupied=c?clamp(Math.max(Math.abs(c[0])*8,Math.abs(c[7])*12,Math.abs(c[8])*8,Math.abs(c[10])*5,Math.abs(c[13])*1.8,Math.abs(c[16])*1.4),0,1):0;
  const ready=readyWeight(frame),valid=Object.hasOwn(scale,id)&&Number.isFinite(pose?.weight)&&pose?.channel?.length>=14;
  const w=enabled&&valid&&!reduced&&!suppressed?clamp(pose.weight,0,1)*ready*(1-occupied):0;
  channel.fill(0);grip.fill(0);otherGrip.fill(0);
  view.weight=w;view.action=pose?.action??'idle';view.variant=pose?.variant??null;view.side=pose?.side??1;view.breath=pose?.breath??0;
  out.active=w>1e-6;out.leanX=out.leanY=out.leanZ=0;
  if(!out.active)return out;
  const a=pose.channel,s=view.side,b=view.breath*w,free=id==='rivet'?-1:id==='aegis'?1:0;
  const chest=.72;
  // Preserve the original chosen gaze and body acting, but damp chest
  // travel because two hands share the fixed station assembly.
  channel[0]=a[0];channel[1]=a[1];channel[2]=a[2];
  channel[3]=a[3]*chest;channel[4]=a[4]*chest;channel[5]=a[5]*chest;
  if(free){
   const chooseFree=s===free,i=chooseFree?6:10;
   // Route diagnostic/collar actions to the actually free hand rather than
   // pretending an occupied palm can abandon its grip.
   const manipulate=view.action==='wrist-diagnostic'||view.action==='collar-check'||view.action==='shoulder-reseat';
   const read=manipulate?6:i;
   channel[i]=a[read]*(manipulate?.80:1);
   channel[i+1]=a[read+1]*(manipulate?.46:1)*(chooseFree?1:-1);
   channel[i+2]=a[read+2]*(chooseFree?1:-1);
   if(manipulate)channel[i+2]=free*s*(Math.abs(a[read+2])*.6+Math.abs(a[read+3])*.22);
   channel[i+3]=a[read+3]*(manipulate?.78:1);
  }
  // When both hands are occupied, the intent of a wrist or collar check
  // reads through a small coherent inspection of the held assembly. Keep
  // movement in the armament goal, never independently rotate a gripped arm.
  let lift=0,reach=0,pitch=0,yaw=0,roll=0,lateral=0;
  const flex=Math.abs(a[9]),opFlex=Math.abs(a[13]);
  switch(view.action){
   case 'wrist-diagnostic':lift=.096*flex;reach=.072*flex;pitch=.22*flex;yaw=.118*flex*s;roll=.16*flex*s;lateral=.022*flex;break;
   case 'collar-check':lift=.077*flex;reach=.066*flex;pitch=-.20*flex;yaw=-.11*flex*s;roll=-.13*flex*s;lateral=.021*flex;break;
   case 'shoulder-reseat':lift=.090*Math.abs(a[8]);reach=.034*flex;pitch=-.19*a[6];yaw=.14*a[7]*s;roll=.22*a[8]*s;lateral=.11*Math.abs(a[8]);break;
   case 'hydraulic-brace':lift=-.105*(flex+opFlex)*.5;reach=.048*flex;pitch=.17*flex;yaw=.03*a[1]*s;break;
   case 'vent-purge':lift=-.39*a[3];reach=.27*Math.abs(a[3]);pitch=-.43*a[3];roll=.11*a[2]*s;break;
   case 'rear-sensor-listen':yaw=.18*a[4]*s;reach=.09*Math.abs(a[4]);roll=.15*a[5]*s;break;
   case 'sensor-sweep':yaw=.20*a[4]*s;pitch=.13*a[0];reach=.075*Math.abs(a[4]);break;
   case 'curious-glance':yaw=.15*a[4]*s;roll=.19*a[2]*s;pitch=.12*a[0];break;
  }
  const p=scale[id]??.5,m=id==='aegis'?-1:1;
  const fill=(o,k,direction)=>{o[0]=lateral*p*m*k*w;o[1]=lift*p*k*w;o[2]=reach*p*k*w;o[3]=pitch*p*k*w;o[4]=yaw*p*direction*w;o[5]=roll*p*direction*w;};
  // Single exposed free hand does the actual diagnostic work. Paired props
  // show the chosen side most strongly, with the partner reacting quietly.
  const single=free ? .40 : 1;
  fill(grip,single*(id==='weavers'&&s<0?.55:1),1);
  if(id==='weavers')fill(otherGrip,s<0?1:.55,-1);
  out.leanX=channel[3]*w+.009*b;
  out.leanY=channel[4]*s*w;
  out.leanZ=channel[5]*s*w+.0025*b;
  return out;
 }
 return {sample};
}
export function applyArmedIdleGrip(out,idle,offhand=false){
 if(!idle?.active)return false;
 const g=offhand?idle.otherGrip:idle.grip;
 for(let i=0;i<6;i++)out[i]+=g[i];
 return true;
}
