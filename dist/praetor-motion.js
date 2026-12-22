// Iron Arena / Praetor motion: authored additive performance, not combat state.
// Channels: chest X / Z (rad), pelvis compression (m, positive = down),
// head X / Z (rad), visual center X / Z (meters).
// Keep the existing grip, damage timeline, collision, contact windows and leg IK.
import {visualRecoveryProgress} from './forge-actions.js';
const ZERO=Object.freeze([0,0,0,0,0,0,0]);
const key=(pitch,roll,hip,headP,headR,x,z)=>Object.freeze([pitch,roll,hip,headP,headR,x,z]);
const take=(load,contact,follow,release,options={})=>Object.freeze({load,contact,follow,release,...options});
export const PRAETOR_MOTION=Object.freeze({
 // Store on the right; let the planted hips carry the lateral sweep.
 'rivet-sweep':take(key(-.035,-.072,.030,.014,.047,.028,-.016),key(.044,.077,.010,-.018,-.055,-.025,.025),key(.029,.061,.029,-.012,-.041,-.021,.013),key(-.020,-.027,-.012,.008,.015,.012,-.005)),
 'rivet-cleave':take(key(-.113,-.021,.026,.073,.026,.006,-.016),key(.137,.022,.057,-.063,-.015,.013,.035),key(.092,.024,.045,-.034,-.010,.012,.025),key(-.041,-.009,-.012,.021,.004,-.002,-.009),{anticipation:.80}),
 'rivet-return':take(key(.077,.061,.065,-.032,-.041,-.025,-.009),key(-.079,-.075,-.024,.025,.049,.028,.019),key(-.059,-.056,-.012,.014,.036,.023,.009),key(.027,.023,.018,-.009,-.016,-.007,-.004)),
 // Weight comes from larger preparation and longer follow-through, not damage.
 'anvil-drop':take(key(-.096,-.017,.034,.061,.014,.008,-.027),key(.155,.012,.073,-.079,-.013,.005,.040),key(.118,.016,.067,-.053,-.009,.004,.026),key(-.026,-.005,-.008,.012,.002,-.002,-.006),{anticipation:.83,recoil:.55}),
 'anvil-ram':take(key(-.040,-.028,.062,.026,.018,.009,-.031),key(.118,.019,.049,-.061,-.008,.006,.047),key(.095,.012,.045,-.043,-.009,.005,.038),key(.047,-.010,.018,-.009,.005,-.003,.007),{recoil:.59}),
 'anvil-upper':take(key(.084,.038,.070,-.034,-.021,.010,-.012),key(-.132,-.022,-.021,.063,.018,.009,.035),key(-.093,-.010,-.016,.044,.009,.008,.024),key(.043,.006,.024,-.024,-.006,.002,-.004),{anticipation:.86,recoil:.62}),
 // A long line and a compact check should not appear to share the same staging.
 'survey-thrust':take(key(-.048,-.019,.035,.028,.019,.012,-.031),key(.103,.017,.024,-.040,-.014,-.005,.044),key(.069,.009,.014,-.025,-.009,-.002,.024),key(-.041,-.009,-.008,.020,.006,.005,-.011),{recoil:.32}),
 'survey-rake':take(key(-.066,-.058,.044,.032,.036,.025,-.014),key(.058,.071,.046,-.019,-.043,-.024,.019),key(.042,.085,.050,-.019,-.046,-.023,.016),key(-.030,-.033,-.010,.014,.021,.009,-.003),{anticipation:.81}),
 'survey-jab':take(key(.022,.016,.016,-.007,-.009,.003,.004),key(-.044,.034,.025,.020,-.020,-.018,-.018),key(-.026,.029,.012,.014,-.010,-.011,-.012),key(.019,-.013,-.012,-.005,.006,.005,.003),{recoil:.34}),
 // Twin paths lead differently; two hits are centered on the real hit windows.
 'weavers-cross':take(key(-.043,-.028,.034,.022,.017,.009,-.012),key(.071,.013,.023,-.035,-.011,-.003,.033),key(.041,.017,.014,-.022,-.009,-.007,.013),key(-.025,-.008,-.007,.011,.007,.004,-.005)),
 'weavers-shear':take(key(-.053,-.056,.031,.027,.037,.024,-.014),key(.056,.077,.040,-.027,-.046,-.026,.025),key(.029,.053,.026,-.013,-.026,-.019,.017),key(-.023,-.032,-.012,.017,.019,.008,-.001)),
 'weavers-double':take(key(-.035,-.062,.028,.022,.037,.019,-.017),key(.052,.070,.026,-.021,-.044,-.022,.027),key(.049,-.047,.038,-.020,.029,.019,.020),key(-.018,-.017,-.015,.013,.013,.005,-.004),{mid:key(-.027,.004,.009,.013,-.004,0,-.002),second:key(.081,-.083,.052,-.036,.052,.024,.036),recoil:.38}),
 'aegis-shove':take(key(-.025,.043,.057,.015,-.029,-.016,-.029),key(.104,-.036,.045,-.054,.023,-.011,.037),key(.072,-.023,.031,-.035,.018,-.009,.027),key(-.049,.017,.013,.019,-.012,.003,-.005)),
 'aegis-swipe':take(key(-.037,.066,.035,.016,-.040,-.025,-.009),key(.057,-.076,.029,-.026,.051,.026,.021),key(.032,-.063,.024,-.011,.036,.023,.017),key(-.023,.024,-.011,.011,-.016,-.008,-.003)),
 'aegis-drop':take(key(-.101,.030,.024,.062,-.017,-.007,-.014),key(.139,-.029,.073,-.066,.014,-.014,.035),key(.111,-.023,.065,-.045,.009,-.010,.027),key(-.033,.010,-.009,.016,-.003,.004,-.007),{anticipation:.84,recoil:.59}),
});
// Independent body-channel timing. The same game phases and exact authored
// key poses are used, but pelvis, chest and sensor do not mechanically ease
// in unison. Each row = windup [torso,pelvis,head,center], recovery [same].
// These bounded phase warps are C1 at the segment joins. Contact pose and
// phase duration stay exactly unchanged, and no extra key sampling is needed.
const timing=(windup,recovery,impactHead)=>Object.freeze({
 windup:Object.freeze(windup),recovery:Object.freeze(recovery),
 contact:Object.freeze([0,0,impactHead,0])
});
export const PRAETOR_TIMING=Object.freeze({
 'rivet-sweep':timing([.08,.32,-.32,.28],[-.20,.12,.38,-.16],.24),
 'rivet-cleave':timing([.11,.36,-.16,.20],[-.25,-.20,.42,-.08],.18),
 'rivet-return':timing([-.12,.48,.12,.26],[.14,-.23,.26,.07],-.22),
 'anvil-drop':timing([-.10,.54,-.25,-.06],[-.36,-.40,.44,-.32],.26),
 'anvil-ram':timing([-.12,.72,-.30,.34],[-.23,-.26,.35,-.18],.16),
 'anvil-upper':timing([-.16,.62,.22,.17],[-.32,.22,.36,-.28],-.20),
 'survey-thrust':timing([.15,.48,-.35,.37],[.19,.14,.40,-.03],.18),
 'survey-rake':timing([-.08,.31,-.29,.23],[-.20,.10,.45,-.16],.20),
 'survey-jab':timing([.29,.58,-.48,.04],[.32,.17,.42,.20],-.18),
 'weavers-cross':timing([.15,.49,-.24,.09],[.10,.12,.36,-.04],.26),
 'weavers-shear':timing([-.05,.33,-.38,.24],[-.09,.14,.41,-.09],-.22),
 'weavers-double':timing([.19,.32,-.19,.15],[-.12,-.12,.47,-.06],.28),
 'aegis-shove':timing([.04,.69,-.29,.27],[-.22,-.28,.39,-.22],.22),
 'aegis-swipe':timing([-.14,.29,-.25,.28],[-.06,.18,.38,-.04],.20),
 'aegis-drop':timing([-.12,.45,-.38,.11],[-.34,-.37,.45,-.29],.24)
});
// Mid-phase acting accents deform the whole visual silhouette rather than
// shifting the actual collision root. They have zero position and velocity
// at the phase boundaries, so the audited contact/guard landmarks survive.
// [windup accent, recovery accent]; same seven channels as the pose keys.
const accent=(windup,recovery)=>Object.freeze([Object.freeze(windup),Object.freeze(recovery)]);
export const PRAETOR_ACCENTS=Object.freeze({
 'rivet-sweep':accent([-0.04463,-0.03104,0.0291,0.0262,0.01844,0.00815,-0.0097],[0.02426,0.03202,0.00582,-0.01456,-0.02328,-0.0097,0.0068]),
 'rivet-cleave':accent([-0.04463,-0.01456,0.03396,0.01213,0.01456,0.00388,-0.0097],[0.0524,0.00776,0.02522,-0.0262,-0.0097,0.00582,0.0097]),
 'rivet-return':accent([0.04269,0.03104,0.0226,-0.02038,-0.02134,-0.0097,-0.0097],[-0.05046,-0.02426,-0.02038,0.02134,0.01746,0.0068,0.00388]),
 'anvil-drop':accent([-0.06112,-0.01456,0.0388,0.02232,0.01164,0.00292,-0.01164],[0.0524,0.01164,0.0291,-0.02522,-0.01456,0.00388,0.0097]),
 'anvil-ram':accent([-0.05046,-0.02232,0.02609,0.02426,0.01262,0.00388,-0.01746],[0.04754,0.01164,0.03104,-0.02328,-0.01262,0.00582,0.01068]),
 'anvil-upper':accent([0.04754,0.0291,0.0104,-0.01844,-0.01746,0.00582,-0.01262],[-0.04657,-0.01456,-0.02038,0.02522,0.01164,0.0068,0.00874]),
 'survey-thrust':accent([-0.04948,-0.01068,0.03008,0.02814,0.01164,0.00292,-0.0165],[0.03298,0.01456,0.00776,-0.01746,-0.01164,-0.00194,0.0097]),
 'survey-rake':accent([-0.03686,-0.03202,0.02522,0.01844,0.0194,0.00773,-0.00874],[0.02716,0.03396,0.02232,-0.0165,-0.02134,-0.0068,0.00582]),
 'survey-jab':accent([0.01844,0.01552,0.01746,-0.01164,-0.01456,0.00388,0.00486],[-0.02232,0.01746,0.01164,0.01844,-0.01068,-0.0097,-0.00486]),
 'weavers-cross':accent([-0.0359,-0.02328,0.0262,0.01456,0.01552,0.0068,-0.00874],[0.0262,0.02038,0.01262,-0.01552,-0.01552,-0.00388,0.00776]),
 'weavers-shear':accent([-0.03008,-0.03978,0.02814,0.02038,0.02426,0.0097,-0.0097],[0.03008,0.0291,0.0165,-0.01746,-0.02232,-0.0068,0.0068]),
 'weavers-double':accent([-0.03202,-0.03686,0.02426,0.0194,0.02038,0.00874,-0.00776],[0.0291,-0.03202,0.02232,-0.01844,0.02134,0.0097,0.00776]),
 'aegis-shove':accent([-0.04172,0.02426,0.02814,0.02038,-0.01552,-0.00874,-0.01164],[0.03202,-0.02328,0.02426,-0.02522,0.0194,-0.0068,0.0097]),
 'aegis-swipe':accent([-0.03686,0.03202,0.02134,0.01552,-0.0194,-0.00874,-0.00776],[0.02814,-0.03008,0.01552,-0.01456,0.02134,0.00874,0.00776]),
 'aegis-drop':accent([-0.04948,0.02038,0.03784,0.0262,-0.01358,-0.00388,-0.01164],[0.05142,-0.01746,0.03008,-0.02232,0.0165,-0.00776,0.0097])
});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const phaseU=frame=>clamp(Number.isFinite(frame.phaseProgress)?frame.phaseProgress:Number.isFinite(frame.u)?frame.u:0,0,1);
const center=(w, fallback)=>Array.isArray(w)&&Number.isFinite(w[0])&&Number.isFinite(w[1])?clamp((w[0]+w[1])*.5,.06,.94):fallback;
function blend(out,a,b,t,lead=null){
 const p=clamp(t,0,1);
 if(p===0||p===1){const v=p===0?a:b;for(let i=0;i<7;i++)out[i]=v[i];return;}
 for(let i=0;i<7;i++){
  const group=i<2?0:i===2?1:i<5?2:3;
  const u=p+(lead?.[group]??0)*p*(1-p);
  const k=u*u*(3-2*u);
  out[i]=a[i]+(b[i]-a[i])*k;
 }
}
export function samplePraetorMotion(frame,out){
 const name=frame?.move?.action;
 const clip=Object.hasOwn(PRAETOR_MOTION,name)?PRAETOR_MOTION[name]:null;
 if(!clip||(frame.phase!=='windup'&&frame.phase!=='active'&&frame.phase!=='recovery')){blend(out,ZERO,ZERO,0);return false;}
 const p=frame.phase==='recovery'?visualRecoveryProgress(frame,phaseU(frame)):phaseU(frame),timing=PRAETOR_TIMING[name];
 if(frame.phase==='windup'){
  // Early arrival holds anticipation beats for the three heavier falls.
  blend(out,ZERO,clip.load,p/(clip.anticipation??1),timing.windup);
 }else if(frame.phase==='recovery'){
  const r=clip.recoil??.47;
  if(p<r)blend(out,clip.follow,clip.release,p/r,timing.recovery);
  else blend(out,clip.release,ZERO,(p-r)/(1-r),timing.recovery);
 }else{
  const w=frame.move.hitWindows;
  const correct=Number.isFinite(frame.move.contactFrom)&&Number.isFinite(frame.move.contactTo);
  const c1=center(w?.[0],correct?clamp((frame.move.contactFrom+frame.move.contactTo)*.5,.06,.94):.59);
  if(clip.second){
   const c2=Math.max(c1+.02,center(w?.[1],.73));
   const mid=(c1+c2)*.5;
   if(p<=c1)blend(out,clip.load,clip.contact,p/c1,timing.contact);
   else if(p<=mid)blend(out,clip.contact,clip.mid,(p-c1)/(mid-c1),timing.contact);
   else if(p<=c2)blend(out,clip.mid,clip.second,(p-mid)/(c2-mid),timing.contact);
   else blend(out,clip.second,clip.follow,(p-c2)/(1-c2),timing.contact);
  }else if(p<=c1)blend(out,clip.load,clip.contact,p/c1,timing.contact);
  else blend(out,clip.contact,clip.follow,(p-c1)/(1-c1),timing.contact);
 }
 // A separate low-frequency acting beat, not an impact clock. At p=0
 // and p=1 both offset and slope vanish, including early valid links.
 if(frame.phase==='windup'||frame.phase==='recovery'){
  const d=PRAETOR_ACCENTS[name][frame.phase==='windup'?0:1];
  const lead=timing[frame.phase];
  for(let i=0;i<7;i++){
   const group=i<2?0:i===2?1:i<5?2:3;
   const u=p+lead[group]*p*(1-p),w=16*u*u*(1-u)*(1-u);
   out[i]+=d[i]*w;
  }
 }
 return true;
}

// Contact-preserving visual acting. These counter accents are applied only to
// the visible torso after the original prop transform has been determined;
// hands are solved back to the original requested mount, not the new body yaw.
// [chest pitch, yaw, bank] are fictional rig art channels, not game reach.
const activeAccent=(a,b=null)=>Object.freeze([Object.freeze(a),b?Object.freeze(b):null]);
export const ACTIVE_BODY_ACCENTS=Object.freeze({
 'rivet-sweep':activeAccent([.025,.14,-.040]),
 'rivet-cleave':activeAccent([.068,-.035,.014]),
 'rivet-return':activeAccent([-.044,-.12,.035]),
 'anvil-drop':activeAccent([.080,.025,.016]),
 'anvil-ram':activeAccent([.049,.075,.014]),
 'anvil-upper':activeAccent([-.073,.055,-.014]),
 'survey-thrust':activeAccent([.032,-.065,.012]),
 'survey-rake':activeAccent([.010,-.095,.020]),
 'survey-jab':activeAccent([-.022,.055,.016]),
 'weavers-cross':activeAccent([.016,.060,.016]),
 'weavers-shear':activeAccent([.014,.065,-.018]),
 'weavers-double':activeAccent([.035,.118,-.040],[.049,-.118,.037]),
 'aegis-shove':activeAccent([.047,-.075,.018]),
 'aegis-swipe':activeAccent([.030,-.14,.036]),
 'aegis-drop':activeAccent([.072,-.05,.016])
});
function beatWeight(p,start,peak,end){
 const q=p<=peak?(p-start)/Math.max(.001,peak-start):(end-p)/Math.max(.001,end-peak);
 const u=clamp(q,0,1);return u*u*(3-2*u);
}
export function sampleActiveBody(frame,out){
 out[0]=out[1]=out[2]=0;
 const id=frame?.move?.action;
 if(frame?.phase!=='active'||!Object.hasOwn(ACTIVE_BODY_ACCENTS,id))return false;
 const row=ACTIVE_BODY_ACCENTS[id],m=frame.move,p=phaseU(frame);
 const first=center(m.hitWindows?.[0],clamp(((m.contactFrom??.40)+(m.contactTo??.80))*.5,.06,.94));
 let w=0,a=row[0];
 if(row[1]&&m.hitWindows?.length>1){
  const second=center(m.hitWindows[1],.73),mid=(first+second)*.5;
  if(p<=mid)w=beatWeight(p,0,first,mid);
  else{a=row[1];w=beatWeight(p,mid,second,1);}
 }else w=beatWeight(p,0,first,1);
 for(let i=0;i<3;i++)out[i]=a[i]*w;
 return true;
}
