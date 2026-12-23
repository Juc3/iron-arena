// Original Foundry protocol performance. Presentation only: the fixed-step
// combat-spells state remains the authority for cast cost, duration, hit,
// cancel, projectile path, and guard. No meshes or materials allocated here.
import {SPELLS} from './combat-spells.js';
const N=17;
const ZERO=Object.freeze(Array(N).fill(0));
// Chest XYZ, head XYZ, grounded crouch, grip XYZ, grip Euler XYZ,
// unoccupied arm shoulder pitch / yaw / outward bank / elbow flex.
// Both endpoints share the normal guard, and the cast gesture peaks well
// before release so a successful cast never leaves a sticky residual pose.
const pose=(chest,head,crouch,grip,free)=>Object.freeze([...chest,...head,crouch,...grip,...free]);
const keys=(...segments)=>Object.freeze([[0,ZERO],...segments,[1,ZERO]].map(Object.freeze));
export const FORGE_CAST_POSES=Object.freeze({
 arc:keys(
  [.23,pose([-.042,-.029,.022],[-.019,.035,-.012],.012,[.032,.031,-.019,.026,-.031,.021],[-.19,.025,.12,-.22])],
  [.67,pose([.103,.084,-.041],[-.079,-.045,.025],.034,[.072,.075,.096,-.156,.039,.045],[-1.04,.075,.29,-.08])],
  [.84,pose([.043,.029,-.017],[-.034,-.017,.010],.018,[.026,.035,.043,-.057,.014,.019],[-.45,.030,.12,-.07])]
 ),
 flux:keys(
  [.28,pose([.026,.036,.044],[.085,-.084,-.027],.014,[.039,.054,.012,.067,.028,-.039],[-.29,-.028,.15,-.39])],
  [.62,pose([.019,-.103,.058],[.125,.168,-.058],.023,[.060,.145,-.018,.179,-.086,-.071],[-.34,.135,.34,-1.16])],
  [.84,pose([.014,-.037,.016],[.064,.069,-.024],.010,[.025,.057,-.007,.067,-.028,-.025],[-.14,.055,.12,-.52])]
 ),
 shell:keys(
  [.25,pose([-.033,0,0],[-.043,0,.005],.026,[.018,.041,.029,.042,0,.017],[-.22,0,.15,-.36])],
  [.68,pose([-.094,.012,.008],[.103,-.008,-.005],.103,[.018,-.041,.060,.169,.014,.026],[.08,.032,.40,-.52])],
  [.87,pose([-.041,.004,.003],[.045,-.004,-.002],.050,[.009,-.012,.029,.062,.006,.011],[.035,.015,.20,-.23])]
 )
});
const clamp01=x=>Math.max(0,Math.min(1,x));
// Quintic ease prevents a jerk at each authored stationary landmark.
const ease=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10);};
export function sampleForgeCast(id,progress,out){
 const table=Object.hasOwn(FORGE_CAST_POSES,id)?FORGE_CAST_POSES[id]:null;
 if(!table||!Number.isFinite(progress)){out.fill(0);return false;}
 const p=clamp01(progress);
 for(let i=1;i<table.length;i++){
  const [a,from]=table[i-1],[b,to]=table[i];
  if(p>b)continue;
  const q=ease((p-a)/(b-a));
  for(let n=0;n<N;n++)out[n]=from[n]+(to[n]-from[n])*q;
  return true;
 }
 out.fill(0);return false;
}
// Reuse one output buffer. During a lost target/explicit cancel, the
// outstanding gesture yields into guard over 110 ms of display time. Roll,
// death, new attacks, debug views and Reduce Motion hard-disable this layer.
export function makeForgeCastArt(){
 const channels=new Float64Array(N),release=new Float64Array(N);
 const out={active:false,id:null,channels};
 let wasPending=false,age=0;
 const reset=()=>{channels.fill(0);release.fill(0);out.active=false;out.id=null;wasPending=false;age=0;};
 function sample(pending,{dt=0,enabled=true,reduced=false,paused=false}={}){
  if(!enabled||reduced){reset();return out;}
  if(paused)return out;
  const spec=pending&&Object.hasOwn(SPELLS,pending.id)?SPELLS[pending.id]:null;
  if(spec&&Number.isFinite(pending.left)){
   sampleForgeCast(pending.id,1-pending.left/spec.windup,channels);
   out.id=pending.id;out.active=true;wasPending=true;age=0;return out;
  }
  if(wasPending){
   release.set(channels);wasPending=false;age=0;
  }
  if(!out.active)return out;
  age+=Math.max(0,Math.min(.062,Number.isFinite(dt)?dt:0));
  const scale=1-ease(age/.11);
  if(scale<=1e-8){reset();return out;}
  for(let n=0;n<N;n++)channels[n]=release[n]*scale;
  return out;
 }
 return {sample,reset};
}
// Long/heavy and two-hand props retain tighter presentation excursions.
// Positive grip X means outboard for right/pair paths; shield is mirrored.
const GRIP_SCALE=Object.freeze({
 rivet:Object.freeze([.95,1,1,1]),
 anvil:Object.freeze([.52,.55,.58,.65]),
 survey:Object.freeze([.60,.64,.62,.65]),
 weavers:Object.freeze([.82,.9,.76,.85]),
 aegis:Object.freeze([-.78,.80,.72,.78])
});
export function applyForgeCastGrip(out,id,cast,offhand=false){
 const scale=Object.hasOwn(GRIP_SCALE,id)?GRIP_SCALE[id]:null;
 if(!cast?.active||!scale)return false;
 const c=cast.channels,pair=id==='weavers'&&offhand?.72:1;
 out[0]+=c[7]*scale[0];out[1]+=c[8]*scale[1]*pair;out[2]+=c[9]*scale[2]*pair;
 out[3]+=c[10]*scale[3]*pair;out[4]+=c[11]*scale[3];out[5]+=c[12]*scale[3]*pair;
 return true;
}
export function applyForgeCastFreeArm(rig,id,cast){
 if(!cast?.active||!(id==='rivet'||id==='aegis'))return false;
 const arm=rig.legs.find(a=>a.s===(id==='aegis'?1:-1));
 if(!arm)return false;
 const c=cast.channels,s=arm.s;
 arm.shoulder.rotation.x+=c[13];
 arm.shoulder.rotation.y+=s*c[14];
 arm.shoulder.rotation.z+=s*c[15];
 arm.elbow.rotation.x+=c[16];
 return true;
}
