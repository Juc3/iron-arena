// Directional additive recoil for the fictional Praetor chassis. A confirmed
// game hit is the only trigger. This presentation layer has no authority over
// HP, root displacement, attack/roll state, lock-on, damage, reserve or input.
const LIFE=.29,RISE=.045,CHANNELS=9;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const ease=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
export function makePlayerHitArt(){
 const slots=Array.from({length:2},()=>({age:LIFE,side:0,forward:0,power:0,guarded:false}));
 const channels=new Float64Array(CHANNELS),out={active:false,channels};
 function reset(){for(const s of slots)s.age=LIFE;channels.fill(0);out.active=false;}
 function hit({yaw,heading,damage,mass=1,guarded=false,dodged=false,defeated=false}={}){
  if(dodged||defeated||!(damage>0)||!Number.isFinite(yaw)||!Number.isFinite(heading))return false;
  const local=yaw-heading;
  const s=slots[0].age>=slots[1].age?slots[0]:slots[1];
  s.side=Math.sin(local);s.forward=Math.cos(local);s.age=0;s.guarded=guarded;
  // Use actual post-guard damage and the existing fictional mass scalar.
  s.power=clamp(.27+damage/38,.27,1)*clamp(.74+(Number.isFinite(mass)?mass:1)*.22,.75,1.15)*(guarded?.78:1);
  return true;
 }
 function sample(dt,{enabled=true,reduced=false,paused=false,suppressed=false}={}){
  channels.fill(0);out.active=false;
  if(!enabled||reduced||suppressed){reset();return out;}
  if(!Number.isFinite(dt)||dt>.20){reset();return out;}
  const step=paused?0:clamp(dt,0,.067);
  for(const s of slots){
   if(s.age>=LIFE)continue;
   s.age=Math.min(LIFE,s.age+step);
   if(s.age>=LIFE)continue;
   const p=s.age/LIFE;
   const bump=ease(s.age/RISE)*(1-ease((s.age-RISE)/(LIFE-RISE)))*s.power;
   // Slight settling counter-motion returns to guard, not a second flinch.
   const settle=(p>.48?Math.sin(Math.PI*(p-.48)/.52):0)*s.power*.17;
   const v=bump-settle;
   channels[0]+=.15*s.forward*v; // torso pitch
   channels[1]-=.14*s.side*v;    // torso roll
   channels[2]-=.10*s.forward*v; // sensor/head contramotion
   channels[3]+=.085*s.side*v;
   channels[4]+=.080*s.side*v;
   channels[5]+=(s.guarded?.050:.065)*bump; // support brace via grounded IK
   channels[6]+=.20*(.45+.55*Math.abs(s.side))*v; // free shoulder pitch
   channels[7]+=.17*bump; // outward from armor
   channels[8]-=.27*bump; // brace flex
  }
  const limits=[.18,.17,.13,.11,.10,.075,.21,.19,.30];
  for(let i=0;i<CHANNELS;i++)channels[i]=clamp(channels[i],-limits[i],limits[i]);
  out.active=channels.some(x=>Math.abs(x)>1e-7);
  return out;
 }
 return {reset,hit,sample,peek:()=>out};
}
export function applyPlayerHitFreeArm(rig,id,art){
 if(!art?.active||!(id==='rivet'||id==='aegis'))return false;
 const arm=rig.legs.find(a=>a.s===(id==='aegis'?1:-1));if(!arm)return false;
 const c=art.channels;
 arm.shoulder.rotation.x+=c[6];
 arm.shoulder.rotation.z+=arm.s*c[7];
 arm.elbow.rotation.x+=c[8];
 return true;
}
