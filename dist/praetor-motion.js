// Iron Arena / Praetor motion: authored additive performance, not combat state.
// Channels: chest X / Z, pelvis Y, head X / Z (radians), visual X / Z (meters).
// Keep the existing grip, damage timeline, collision, contact windows and leg IK.
const ZERO=Object.freeze([0,0,0,0,0,0,0]);
const key=(pitch,roll,hip,headP,headR,x,z)=>Object.freeze([pitch,roll,hip,headP,headR,x,z]);
const take=(load,contact,follow,release,options={})=>Object.freeze({load,contact,follow,release,...options});
export const PRAETOR_MOTION=Object.freeze({
 // Store on the right; let the planted hips carry the lateral sweep.
 'rivet-sweep':take(key(-.035,-.072,-.073,.014,.047,.028,-.016),key(.044,.077,.054,-.018,-.055,-.025,.025),key(.029,.061,.071,-.012,-.041,-.021,.013),key(-.020,-.027,-.030,.008,.015,.012,-.005)),
 'rivet-cleave':take(key(-.113,-.021,-.033,.073,.026,.006,-.016),key(.137,.022,.038,-.063,-.015,.013,.035),key(.092,.024,.036,-.034,-.010,.012,.025),key(-.041,-.009,-.012,.021,.004,-.002,-.009),{anticipation:.80}),
 'rivet-return':take(key(.077,.061,.064,-.032,-.041,-.025,-.009),key(-.079,-.075,-.054,.025,.049,.028,.019),key(-.059,-.056,-.067,.014,.036,.023,.009),key(.027,.023,.015,-.009,-.016,-.007,-.004)),
 // Weight comes from larger preparation and longer follow-through, not damage.
 'anvil-drop':take(key(-.096,-.017,-.024,.061,.014,.008,-.027),key(.155,.012,.021,-.079,-.013,.005,.040),key(.118,.016,.028,-.053,-.009,.004,.026),key(-.026,-.005,-.004,.012,.002,-.002,-.006),{anticipation:.83,recoil:.55}),
 'anvil-ram':take(key(-.040,-.028,-.035,.026,.018,.009,-.031),key(.118,.019,.029,-.061,-.008,.006,.047),key(.095,.012,.026,-.043,-.009,.005,.038),key(.047,-.010,-.020,-.009,.005,-.003,.007),{recoil:.59}),
 'anvil-upper':take(key(.084,.038,.031,-.034,-.021,.010,-.012),key(-.132,-.022,-.032,.063,.018,.009,.035),key(-.093,-.010,-.020,.044,.009,.008,.024),key(.043,.006,.010,-.024,-.006,.002,-.004),{anticipation:.86,recoil:.62}),
 // A long line and a compact check should not appear to share the same staging.
 'survey-thrust':take(key(-.048,-.019,-.022,.028,.019,.012,-.031),key(.103,.017,.024,-.040,-.014,-.005,.044),key(.069,.009,.022,-.025,-.009,-.002,.024),key(-.041,-.009,-.013,.020,.006,.005,-.011),{recoil:.32}),
 'survey-rake':take(key(-.066,-.058,-.066,.032,.036,.025,-.014),key(.058,.071,.052,-.019,-.043,-.024,.019),key(.042,.085,.064,-.019,-.046,-.023,.016),key(-.030,-.033,-.024,.014,.021,.009,-.003),{anticipation:.81}),
 'survey-jab':take(key(.022,.016,.018,-.007,-.009,.003,.004),key(-.044,.034,-.037,.020,-.020,-.018,-.018),key(-.026,.029,-.026,.014,-.010,-.011,-.012),key(.019,-.013,.014,-.005,.006,.005,.003),{recoil:.34}),
 // Twin paths lead differently; two hits are centered on the real hit windows.
 'weavers-cross':take(key(-.043,-.028,-.029,.022,.017,.009,-.012),key(.071,.013,.009,-.035,-.011,-.003,.033),key(.041,.017,.011,-.022,-.009,-.007,.013),key(-.025,-.008,-.003,.011,.007,.004,-.005)),
 'weavers-shear':take(key(-.053,-.056,-.048,.027,.037,.024,-.014),key(.056,.077,.036,-.027,-.046,-.026,.025),key(.029,.053,.047,-.013,-.026,-.019,.017),key(-.023,-.032,-.027,.017,.019,.008,-.001)),
 'weavers-double':take(key(-.035,-.062,-.053,.022,.037,.019,-.017),key(.052,.070,.051,-.021,-.044,-.022,.027),key(.049,-.047,-.043,-.020,.029,.019,.020),key(-.018,-.017,-.010,.013,.013,.005,-.004),{mid:key(-.027,.004,.002,.013,-.004,0,-.002),second:key(.081,-.083,-.061,-.036,.052,.024,.036),recoil:.38}),
 'aegis-shove':take(key(-.025,.043,.048,.015,-.029,-.016,-.029),key(.104,-.036,-.052,-.054,.023,-.011,.037),key(.072,-.023,-.036,-.035,.018,-.009,.027),key(-.049,.017,.018,.019,-.012,.003,-.005)),
 'aegis-swipe':take(key(-.037,.066,.071,.016,-.040,-.025,-.009),key(.057,-.076,-.065,-.026,.051,.026,.021),key(.032,-.063,-.057,-.011,.036,.023,.017),key(-.023,.024,.026,.011,-.016,-.008,-.003)),
 'aegis-drop':take(key(-.101,.030,.024,.062,-.017,-.007,-.014),key(.139,-.029,-.029,-.066,.014,-.014,.035),key(.111,-.023,-.024,-.045,.009,-.010,.027),key(-.033,.010,.009,.016,-.003,.004,-.007),{anticipation:.84,recoil:.59}),
});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const phaseU=frame=>clamp(Number.isFinite(frame.phaseProgress)?frame.phaseProgress:Number.isFinite(frame.u)?frame.u:0,0,1);
const center=(w, fallback)=>Array.isArray(w)&&Number.isFinite(w[0])&&Number.isFinite(w[1])?clamp((w[0]+w[1])*.5,.06,.94):fallback;
function blend(out,a,b,t){
 const p=clamp(t,0,1);
 if(p===0||p===1){const v=p===0?a:b;for(let i=0;i<7;i++)out[i]=v[i];return;}
 const k=p*p*(3-2*p);for(let i=0;i<7;i++)out[i]=a[i]+(b[i]-a[i])*k;
}
export function samplePraetorMotion(frame,out){
 const name=frame?.move?.action;
 const clip=Object.hasOwn(PRAETOR_MOTION,name)?PRAETOR_MOTION[name]:null;
 if(!clip||(frame.phase!=='windup'&&frame.phase!=='active'&&frame.phase!=='recovery')){blend(out,ZERO,ZERO,0);return false;}
 const p=phaseU(frame);
 if(frame.phase==='windup'){
  // Early arrival holds anticipation beats for the three heavier falls.
  blend(out,ZERO,clip.load,p/(clip.anticipation??1));
 }else if(frame.phase==='recovery'){
  const r=clip.recoil??.47;
  if(p<r)blend(out,clip.follow,clip.release,p/r);
  else blend(out,clip.release,ZERO,(p-r)/(1-r));
 }else{
  const w=frame.move.hitWindows;
  const correct=Number.isFinite(frame.move.contactFrom)&&Number.isFinite(frame.move.contactTo);
  const c1=center(w?.[0],correct?clamp((frame.move.contactFrom+frame.move.contactTo)*.5,.06,.94):.59);
  if(clip.second){
   const c2=Math.max(c1+.02,center(w?.[1],.73));
   const mid=(c1+c2)*.5;
   if(p<=c1)blend(out,clip.load,clip.contact,p/c1);
   else if(p<=mid)blend(out,clip.contact,clip.mid,(p-c1)/(mid-c1));
   else if(p<=c2)blend(out,clip.mid,clip.second,(p-mid)/(c2-mid));
   else blend(out,clip.second,clip.follow,(p-c2)/(1-c2));
  }else if(p<=c1)blend(out,clip.load,clip.contact,p/c1);
  else blend(out,clip.contact,clip.follow,(p-c1)/(1-c1));
 }
 return true;
}
