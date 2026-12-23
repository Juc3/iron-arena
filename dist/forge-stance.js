import {sampleArsenalStance} from './arsenal-motion.js';
import {samplePraetorMotion} from './praetor-motion.js';
import {visualRecoveryProgress} from './forge-actions.js';
const authoredCenter=new Float32Array(7);
// Planted center-of-mass silhouettes for the fictional rig. All offsets live
// inside the rendered chassis; movement, damage origin and camera stay put.
const pose=(x=0,crouch=0,z=0)=>Object.freeze([x,crouch,z]);
const map=(load,hit,carry)=>Object.freeze([load,hit,carry]);
const zero=pose(), profiles=Object.freeze({
 'rivet-sweep':map(pose(.042,.034,-.029),pose(-.033,.056,.045),pose(-.040,.046,.021)),
 'rivet-cleave':map(pose(.009,.015,-.025),pose(.015,.096,.051),pose(.010,.084,.036)),
 'rivet-return':map(pose(-.044,.084,-.010),pose(.046,.014,.047),pose(.037,.010,.027)),
 'anvil-drop':map(pose(.013,.026,-.023),pose(.013,.104,.051),pose(.012,.091,.037)),
 'anvil-ram':map(pose(.012,.058,-.047),pose(.010,.076,.052),pose(.009,.072,.043)),
 'anvil-upper':map(pose(.020,.101,-.008),pose(.015,.016,.043),pose(.013,.011,.024)),
 'survey-thrust':map(pose(.026,.053,-.049),pose(-.005,.056,.053),pose(-.004,.048,.034)),
 'survey-rake':map(pose(.045,.038,-.022),pose(-.039,.081,.031),pose(-.044,.070,.023)),
 'survey-jab':map(pose(.013,.033,.010),pose(-.043,.043,-.024),pose(-.029,.037,-.010)),
 'weavers-cross':map(pose(.024,.040,-.022),pose(-.012,.065,.047),pose(-.015,.053,.029)),
 'weavers-shear':map(pose(.042,.032,-.014),pose(-.037,.088,.025),pose(-.030,.071,.019)),
 'weavers-double':map(pose(.025,.049,-.023),pose(.041,.057,.041),pose(-.045,.067,.048)),
 'aegis-shove':map(pose(-.026,.073,-.043),pose(-.014,.073,.052),pose(-.012,.058,.040)),
 'aegis-swipe':map(pose(-.046,.033,-.009),pose(.043,.057,.031),pose(.039,.046,.020)),
 'aegis-drop':map(pose(-.014,.012,-.014),pose(-.021,.105,.043),pose(-.018,.092,.030)),
});
// Articulated pelvis yaw accent in preparation and recovery. Degrees are
// intentionally modest: the shoulders still carry the larger authored twist.
// The actual fighter heading, target bearing, foot anchors and hit footprint
// remain authoritative. The same visual delta must reach the held prop.
const bodyTurn=Object.freeze({
 'rivet-sweep':[-.20,.14], 'rivet-cleave':[-.11,.08], 'rivet-return':[.17,-.13],
 'anvil-drop':[-.06,.08], 'anvil-ram':[.12,.10], 'anvil-upper':[.15,-.07],
 'survey-thrust':[.18,.10], 'survey-rake':[-.18,.13], 'survey-jab':[.08,-.06],
 'weavers-cross':[-.16,.11], 'weavers-shear':[-.13,.15], 'weavers-double':[-.16,.10],
 'aegis-shove':[.12,-.08], 'aegis-swipe':[.19,-.15], 'aegis-drop':[.08,-.07]
});
const clip=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function sampleForgeStance(frame,out,authoredMotion=true){
 if(sampleArsenalStance(frame,out))return true;
 const id=frame?.move?.action,spec=Object.hasOwn(profiles,id)?profiles[id]:null;
 out.turn=0;
 if(!spec){out.x=out.crouch=out.z=0;return false;}
 const raw=clip(frame.phaseProgress),p=frame.phase==='recovery'?visualRecoveryProgress(frame,raw):raw;
 let a=zero,b=zero,n=0;
 if(frame.phase==='windup'){b=spec[0];n=p;}
 else if(frame.phase==='active'){
  const first=frame.move.hitWindows?.[0],second=frame.move.hitWindows?.[1];
  const center=first?(first[0]+first[1])*.5:((frame.move.contactFrom??.40)+(frame.move.contactTo??.80))*.5;
  const follow=second?(second[0]+second[1])*.5:1;
  if(p<center){a=spec[0];b=spec[1];n=p/center;}
  else{a=spec[1];b=spec[2];n=(p-center)/(follow-center);}
 }else if(frame.phase==='recovery'){a=spec[2];n=p;}
 n=clip(n);const t=n*n*(3-2*n);
 out.x=a[0]+(b[0]-a[0])*t;out.crouch=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;
 if(authoredMotion&&samplePraetorMotion(frame,authoredCenter)){
  // Adjust the weight center inside the existing planted IK, never the
  // fighter position, collision capsule or attack origin.
  out.x+=authoredCenter[5]*.42;out.z+=authoredCenter[6]*.34;
  // The authored compression channel adds a small pelvis drop or lift.
  // The two-link solve seats both soles after this; clamp to its existing
  // maximum and never apply the compression directly to fighter position.
  // Leave the previously audited rigid working-face path unchanged during
  // active contact. Compression develops in preparation and settling,
  // where the planted rig has room to articulate.
  const compressionEnvelope=frame.phase==='active'?0:16*p*p*(1-p)*(1-p);
  out.x+=authoredCenter[5]*.45*compressionEnvelope;out.z+=authoredCenter[6]*.45*compressionEnvelope;
  const turn=bodyTurn[id];if(turn)out.turn=turn[frame.phase==='windup'?0:1]*compressionEnvelope;
  out.crouch=Math.max(0,Math.min(.108,out.crouch+Math.max(0,authoredCenter[0])*.078+authoredCenter[2]*.50*compressionEnvelope));
  // Paired prop families use three distinctly spaced visual body levels
  // during preparation and settling, returning to their existing active key.
  const twinLevels=id==='weavers-cross'?[-.032,-.020]:id==='weavers-shear'?[.027,.021]:id==='weavers-double'?[.054,.040]:null;
  if(twinLevels&&frame.phase!=='active')out.crouch=Math.max(0,Math.min(.108,out.crouch+twinLevels[frame.phase==='windup'?0:1]*compressionEnvelope));
  const heavyLevels=id==='anvil-drop'?[-.030,.060]:id==='anvil-ram'?[.041,.031]:id==='anvil-upper'?[.051,-.026]:null;
  if(heavyLevels&&frame.phase!=='active')out.crouch=Math.max(0,Math.min(.108,out.crouch+heavyLevels[frame.phase==='windup'?0:1]*compressionEnvelope));


 }
 return true;
}
