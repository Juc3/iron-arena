// Original machine loading poses for the existing hold-to-qualify command.
// This is presentation only. The existing wall-clock charge cue and attack
// state remain authoritative; no input, reserve, timing, damage, reach,
// collision, or activation conditions are altered by this layer.
import {readyWeight} from './weapon-ready.js';
const pose=(chest,head,crouch,grip,free)=>Object.freeze([...chest,...head,crouch,...grip,...free]);
// Chest XYZ / head XYZ / solved crouch / held goal XYZ and Euler XYZ /
// genuinely unoccupied arm shoulder pitch,yaw,bank and elbow flex.
export const FORGE_CHARGE_ART=Object.freeze({
 rivet:pose([.022,-.045,.025],[.036,.085,-.022],.023,[.035,.070,.065,-.17,.16,.065],[-.19,.10,.18,-.40]),
 anvil:pose([-.048,.018,.020],[.090,-.018,-.009],.043,[.020,-.038,.079,.095,-.045,.050],[0,0,0,0]),
 survey:pose([.037,.038,-.022],[.020,-.04,.026],.025,[.027,.037,.091,-.074,.065,-.045],[0,0,0,0]),
 weavers:pose([.026,-.042,.028],[-.020,.055,-.038],.026,[.049,.078,.034,-.118,.090,.120],[0,0,0,0]),
 aegis:pose([-.022,.026,.025],[.065,-.042,-.020],.037,[-.044,.041,.081,.080,-.065,-.035],[-.10,.07,.19,-.34])
});
const clamp01=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp01(v);return v*v*v*(v*(v*6-15)+10);};
export function makeForgeChargeArt(){
 const channels=new Float64Array(17),release=new Float64Array(17);
 const out={channels,active:false,id:null};
 let display=0,wasHeld=false,releaseAge=0,lastId=null;
 const reset=()=>{channels.fill(0);release.fill(0);display=0;wasHeld=false;releaseAge=0;lastId=null;out.active=false;out.id=null;};
 function sample(cue,id,{dt=0,enabled=true,reduced=false,paused=false,frame=null}={}){
  if(!enabled||reduced||!Object.hasOwn(FORGE_CHARGE_ART,id)||lastId&&lastId!==id||frame&&frame.phase!=='windup'){reset();return out;}
  if(paused)return out;
  const step=clamp01(Math.min(.062,Number.isFinite(dt)?dt:0));
  const gate=readyWeight(frame);
  if(cue&&Number.isFinite(cue.progress)&&!frame){
   // Authoritative cue selects target, a display filter prevents snapping
   // if a ready hold was initially hidden behind a previous busy action.
   display+=(ease(cue.progress)-display)*(1-Math.exp(-step*20));
   lastId=id;out.id=id;out.active=display>1e-5;wasHeld=true;releaseAge=0;
   const spec=FORGE_CHARGE_ART[id];
   for(let i=0;i<channels.length;i++)channels[i]=spec[i]*display;
   return out;
  }
  if(wasHeld){release.set(channels);wasHeld=false;releaseAge=0;}
  if(!out.active)return out;
  releaseAge+=step;
  // Cancel or release yields into the existing ready/windup at the
  // original phase endpoints. No change to the authored active path.
  const amount=(1-ease(releaseAge/.135))*gate;
  if(amount<=1e-7){reset();return out;}
  for(let i=0;i<channels.length;i++)channels[i]=release[i]*amount;
  return out;
 }
 return {sample,reset};
}
export function applyForgeChargeGrip(out,id,charge,offhand=false){
 if(!charge?.active)return false;
 const c=charge.channels,pair=id==='weavers'&&offhand?.68:1,mirror=id==='weavers'&&offhand?-1:1;
 out[0]+=c[7]*pair;out[1]+=c[8]*pair;out[2]+=c[9]*pair;
 out[3]+=c[10]*pair;out[4]+=c[11]*mirror;out[5]+=c[12]*pair*mirror;
 return true;
}
export function applyForgeChargeFreeArm(rig,id,charge){
 if(!charge?.active||id!=='rivet'&&id!=='aegis')return false;
 const arm=rig.legs.find(a=>a.s===(id==='rivet'?-1:1));if(!arm)return false;
 const c=charge.channels,s=arm.s;
 arm.shoulder.rotation.x+=c[13];arm.shoulder.rotation.y+=s*c[14];arm.shoulder.rotation.z+=s*c[15];arm.elbow.rotation.x+=c[16];
 return true;
}
