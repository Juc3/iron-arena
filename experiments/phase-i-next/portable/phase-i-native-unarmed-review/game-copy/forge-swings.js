// Procedural pose layers for the Foundry's fictional armaments.
// These curves only drive park/load/contact/follow/recover presentation.
// They must never drive gameplay hit tests or animation-dependent input.
const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
const ramp=(x,power=1)=>smooth(Math.pow(clamp01(x),power));
const TAU=Math.PI*2;
const ZERO=Object.freeze([0,0,0,0,0,0,0]);
const pack=(label,load,release,settle,turn,stages)=>Object.freeze({
 label,load,release,settle,turn,stages:Object.freeze(stages.map(Object.freeze))
});

// Offset channels: lateral, rise, reach, pitch, yaw, roll, torso.
// These profiles are not random skins over the same generic path:
//  - Rivet rolls laterally across a compact recovery.
//  - Anvil stores vertical momentum and hangs on recoil.
//  - Survey holds the centerline and reads by differential extension.
//  - Weavers differ by hand, lead order and overlapping recovery.
//  - Aegis shows a vertical brace, compression and broad recoil.
export const FORGE_SWINGS=Object.freeze({
 rivet:Object.freeze([
  pack('Draw Across',.85,0,.90,1,[[.017,.010,-.010,-.044,-.047,-.027,-.055],[-.017,.014,.014,.025,.038,.050,.056],[-.011,-.010,.016,.022,.030,.044,.030]]),
  pack('High Return',1.20,-.035,1.18,-1,[[.005,.024,-.010,-.069,-.026,-.043,-.040],[-.021,.025,.010,-.026,.039,.032,.040],[.009,.013,.019,-.018,.051,.031,.010]]),
  pack('Foundry Hook',.74,.035,.78,-1,[[.026,-.013,.004,.042,-.043,.021,-.031],[-.020,-.015,.020,.051,.031,.057,.049],[-.015,-.009,.023,.042,.035,.042,.032]]),
 ]),
 anvil:Object.freeze([
  pack('Die Drop',1.49,.025,1.52,.5,[[.000,.015,-.013,-.048,.000,.004,-.009],[.007,-.012,.013,.040,-.004,-.006,.014],[.002,-.024,.012,.044,.001,.003,.012]]),
  pack('Rebound Stroke',1.13,-.024,.83,1,[[.005,.009,-.017,.010,.019,-.007,-.018],[.007,-.011,.017,.020,-.010,.007,.021],[.006,.018,-.006,-.047,-.012,.003,.016]]),
  pack('Shoulder Press',1.34,.002,1.20,-1,[[-.008,.006,-.019,.014,-.004,-.022,-.026],[.010,.012,.007,-.027,-.028,-.009,.034],[.004,-.016,-.010,.034,-.014,-.008,.009]]),
 ]),
 survey:Object.freeze([
  pack('Gauge Stroke',.81,-.008,1.08,.3,[[.003,.004,-.022,.017,-.008,-.005,.007],[-.003,.004,.027,.019,.004,.003,-.004],[-.006,.001,.019,.023,.012,.003,.005]]),
  pack('Long Measure',1.35,.030,1.36,.2,[[-.006,.006,-.030,.019,-.004,.002,.004],[-.014,.003,.035,.025,.019,.004,.005],[-.004,.006,.021,.022,.008,-.004,.010]]),
  pack('Short Reset',.70,-.032,.67,.6,[[.008,.008,-.017,-.008,-.019,-.006,.011],[-.010,-.008,.023,.033,.005,-.004,-.003],[.010,-.002,.007,-.012,-.006,.007,-.007]]),
 ]),
 weavers:Object.freeze([
  pack('Offset Shuttle',.80,-.016,.85,1,[[.007,.014,-.012,-.019,-.028,-.040,-.020],[-.011,.001,.020,.023,.013,.045,.025],[.007,-.007,.014,.031,.020,.014,.020]]),
  pack('Mirror Shuttle',1.17,.018,1.10,-1,[[.003,.019,-.023,-.036,-.026,-.019,-.025],[-.010,.012,.018,-.026,.035,.041,.028],[.012,.004,.011,-.012,.016,.016,.011]]),
  pack('Open Lattice',.66,.032,.65,0,[[.025,-.010,-.008,.031,-.050,.012,-.014],[.012,.009,.020,.024,.042,.029,.015],[.017,-.004,.013,.020,.035,.029,.015]]),
 ]),
 aegis:Object.freeze([
  pack('Gate Shove',1.23,.012,1.26,.6,[[-.006,.002,-.017,-.024,-.012,.017,.016],[-.004,-.009,.019,.024,.007,-.010,-.030],[-.002,-.017,.013,.035,.007,-.004,-.010]]),
  pack('Catch and Return',1.54,-.021,.83,-.6,[[.009,.012,-.008,-.032,.025,-.018,.019],[-.009,.009,.014,-.020,-.018,.015,-.028],[.008,.015,-.006,-.028,.013,.024,-.012]]),
  pack('High Gate',.99,.025,1.53,1,[[-.009,.022,-.016,.028,-.020,.012,.027],[-.011,.012,.016,-.018,.017,.019,-.028],[-.004,-.008,-.011,.019,.007,.013,-.014]]),
 ]),
});

function profile(id,variant){
 const rows=Object.hasOwn(FORGE_SWINGS,id)?FORGE_SWINGS[id]:null;
 if(!rows)return null;
 const n=Number.isFinite(variant)?Math.trunc(variant):0;
 return rows[((n%rows.length)+rows.length)%rows.length];
}
export function getForgeSwingId(id,variant=0){return profile(id,variant)?.label??null;}

function phasePosition(frame){
 if(Number.isFinite(frame.phaseProgress))return clamp01(frame.phaseProgress);
 if(Number.isFinite(frame.u))return clamp01(frame.u);
 const {move}=frame;
 const w=move.windup??0,a=move.active??0,r=move.recovery??0;
 const t=Number.isFinite(frame.t)?frame.t:(frame.progress??0)*(w+a+r);
 if(frame.phase==='windup')return clamp01(t/Math.max(.001,w));
 if(frame.phase==='active')return clamp01((t-w)/Math.max(.001,a));
 return clamp01((t-w-a)/Math.max(.001,r));
}
function splitAtContact(frame,id,q,offhand){
 const l=frame.move.contactFrom??0,h=frame.move.contactTo??1;
 const skew=id==='weavers'?q.turn*(offhand?.075:-.060):0;
 // A profile can vary the path timing, but can never fake contact before
 // the combat solver's damaging window or promise another hit after it.
 return Math.max(.10,Math.min(.90,l+(h-l)*Math.max(.16,Math.min(.84,.48+q.release*4+skew*4))));
}
export function forgeSwingBlend(id,frame,variant=0,offhand=false,out=null){
 if(!frame?.move||frame.move.id!==id)return null;
 const phase=frame.phase;
 if(phase!=='windup'&&phase!=='active'&&phase!=='recovery')return null;
 const q=profile(id,variant);if(!q)return null;
 const p=phasePosition(frame);
 out??=[0,0,0];
 const dual=id==='weavers'?(offhand?-.15:.15)*q.turn:0;
 if(frame.phase==='windup'){
  out[0]=0;out[1]=1;out[2]=ramp(p,q.load+dual);
 }else if(frame.phase==='recovery'){
  out[0]=3;out[1]=0;out[2]=ramp(p,q.settle-dual);
 }else{
  const split=splitAtContact(frame,id,q,offhand);
  if(p<split){out[0]=1;out[1]=2;out[2]=ramp(p/split,id==='anvil'?1.46:id==='survey'?1.16:id==='aegis'?.88:1.08);}
  else{out[0]=2;out[1]=3;out[2]=ramp((p-split)/(1-split),id==='anvil'?.76:id==='survey'?1.24:1);}
 }
 return out;
}

// Small inertia envelope around the authored/IK-compatible swept orbit.
// We intentionally do not move the prop separately from its grip;
// the caller applies this to its requested mount pose BEFORE solving IK.
export function applyForgeSwing(id,frame,pose,variant=0,first=false,offhand=false){
 if(!frame?.move||frame.move.id!==id)return pose;
 const q=profile(id,variant);if(!q)return pose;
 const p=phasePosition(frame);
 let delta=ZERO,gain=0,shim=0;
 switch(frame.phase){
  case 'windup':
   delta=q.stages[0];gain=smooth(clamp01(Math.pow(4*p*(1-p),id==='anvil'?1.02:.75)));
   break;
  case 'active': {
   delta=q.stages[1];
   const peak=splitAtContact(frame,id,q,offhand);
   const t=clamp01(p<=peak?p/peak:(1-p)/(1-peak));
   gain=smooth(t);
   break;
  }
  case 'recovery':
   delta=q.stages[2];gain=smooth(clamp01(4*p*(1-p)));
   // One signed recoil overshoot with C1 endpoints; no clock or jitter.
   shim=Math.sin(p*TAU)*gain*(id==='anvil'?.010:id==='survey'?.003:.005);
   break;
 }
 // Screen-space variant bounded more tightly to keep the sightline open.
 const xyz=first?.46:1,angular=first?.58:1;
 if(pose.length>0)pose[0]+=xyz*delta[0]*gain;
 if(pose.length>1)pose[1]+=xyz*(delta[1]*gain+shim);
 if(pose.length>2)pose[2]+=xyz*delta[2]*gain*(first?-1:1);
 if(pose.length>3)pose[3]+=angular*(delta[3]*gain+shim*.6)*(first?-1:1);
 if(pose.length>4)pose[4]+=angular*delta[4]*gain;
 if(pose.length>5)pose[5]+=angular*delta[5]*gain*(first?-1:1);
 if(pose.length>6)pose[6]+=delta[6]*gain;
 return pose;
}
