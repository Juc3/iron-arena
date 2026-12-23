import {AOE_SPELLS} from './aoe-protocols.js';
import {FORGE_CAST_POSES,sampleForgeCast,makeForgeCastArt} from './forge-cast-art.js';
const N=17,ZERO=Object.freeze(Array(N).fill(0));
const pose=(chest,head,crouch,grip,free)=>Object.freeze([...chest,...head,crouch,...grip,...free]);
const keys=(...segments)=>Object.freeze([[0,ZERO],...segments,[1,ZERO]].map(Object.freeze));
// Fan-release, counter-turn weapon aura and compression/press. Presentation
// only. Existing cast authority and original three pose tables stay intact.
export const AOE_CAST_POSES=Object.freeze({
 sparks:keys(
  [.18,pose([-.034,-.061,.028],[-.014,.071,-.025],.012,[.025,.035,-.015,.020,-.035,.025],[-.24,.05,.16,-.22])],
  [.56,pose([.065,.112,-.058],[-.061,-.095,.041],.030,[.079,.096,.073,-.118,.076,.072],[-.88,.14,.36,-.20])],
  [.80,pose([.020,.042,-.022],[-.022,.025,.010],.017,[.034,.047,.026,-.040,.022,.021],[-.34,.09,.20,-.08])]
 ),
 waltz:keys(
  [.22,pose([-.018,-.095,.045],[.031,.092,-.035],.024,[.020,.030,-.012,.076,-.070,-.050],[-.16,-.12,.17,-.32])],
  [.64,pose([.041,.112,-.045],[-.020,-.102,.030],.046,[.082,.085,.050,.120,.080,.065],[-.58,.20,.40,-.44])],
  [.82,pose([.015,-.045,.014],[.010,.030,-.010],.022,[.025,.035,.012,.035,-.028,.011],[-.19,.020,.15,-.16])]
 ),
 halo:keys(
  [.18,pose([-.044,.015,-.016],[-.042,-.020,.020],.035,[.014,.044,.006,.045,-.030,.014],[-.23,.02,.13,-.31])],
  [.58,pose([-.072,.035,.012],[.091,-.034,-.017],.088,[.046,-.018,.074,.140,.035,-.012],[-.11,.022,.34,-.47])],
  [.81,pose([-.020,-.010,.004],[.069,.020,.006],.060,[.020,.090,.040,.055,-.018,.022],[-.32,-.05,.22,-.29])]
 )
});
export const ALL_CAST_POSES=Object.freeze({...FORGE_CAST_POSES,...AOE_CAST_POSES});
const clamp01=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10);};
export function sampleAllForgeCast(id,progress,out){
 const table=Object.hasOwn(AOE_CAST_POSES,id)?AOE_CAST_POSES[id]:null;
 if(!table)return sampleForgeCast(id,progress,out);
 if(!Number.isFinite(progress)){out.fill(0);return false;}
 const p=clamp01(progress);
 for(let i=1;i<table.length;i++){
  const [a,from]=table[i-1],[b,to]=table[i];if(p>b)continue;
  const q=ease((p-a)/(b-a));for(let n=0;n<N;n++)out[n]=from[n]+(to[n]-from[n])*q;return true;
 }
 out.fill(0);return false;
}
function makeAoeCastArt(){
 const channels=new Float64Array(N),release=new Float64Array(N),out={active:false,id:null,channels};
 let wasPending=false,age=0;
 const reset=()=>{channels.fill(0);release.fill(0);out.active=false;out.id=null;wasPending=false;age=0;};
 function sample(pending,{dt=0,enabled=true,reduced=false,paused=false}={}){
  if(!enabled||reduced){reset();return out;}if(paused)return out;
  const spec=pending&&Object.hasOwn(AOE_SPELLS,pending.id)?AOE_SPELLS[pending.id]:null;
  if(spec&&Number.isFinite(pending.left)){sampleAllForgeCast(pending.id,1-pending.left/spec.windup,channels);out.id=pending.id;out.active=true;wasPending=true;age=0;return out;}
  if(wasPending){release.set(channels);wasPending=false;age=0;}if(!out.active)return out;
  age+=Math.max(0,Math.min(.062,Number.isFinite(dt)?dt:0));
  const scale=1-ease(age/.11);if(scale<=1e-8){reset();return out;}
  for(let n=0;n<N;n++)channels[n]=release[n]*scale;return out;
 }
 return {sample,reset};
}
export function makeAllCastArt(){
 const legacy=makeForgeCastArt(),area=makeAoeCastArt();let current=null;
 function reset(){legacy.reset();area.reset();current=null;}
 function sample(pending,opts){
  const next=pending?(Object.hasOwn(AOE_SPELLS,pending.id)?area:legacy):(current??legacy);
  if(pending&&next!==current){current?.reset();current=next;}
  const result=next.sample(pending,opts);if(!result.active&&current===next)current=null;return result;
 }
 return {sample,reset};
}
