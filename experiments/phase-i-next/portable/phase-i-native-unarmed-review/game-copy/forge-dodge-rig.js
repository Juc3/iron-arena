// Additive presentation on top of the base rolling GLB pose. The motion
// module owns input, distance, yaw, body spin, danger, and invulnerability.
const clamp01=x=>Math.max(0,Math.min(1,x));
const ramp=x=>{x=clamp01(x);return x*x*(3-2*x);};
const lobe=(u,begin,crest,end)=>u<crest?ramp((u-begin)/(crest-begin)):1-ramp((u-crest)/(end-crest));
const mod3=x=>Number.isFinite(x)?((Math.trunc(x)%3)+3)%3:0;

// Returns no pose object or temporary vectors on the render path. Sign is
// anatomical: lateral directions are exact mirrors, independent of camera yaw.
export function applyForgeDodgeRig(rig,pose){
 if(!rig||!pose||!Number.isFinite(pose.u))return false;
 const u=pose.u,id=pose.direction??'forward',variant=pose.direction?mod3(pose.variant):2;
 if(u<=0||u>=1||(id!=='forward'&&id!=='back'&&id!=='left'&&id!=='right'))return false;
 const lateral=id==='left'||id==='right',back=id==='back';
 const side=lateral?(id==='left'?1:-1):variant===0?-1:variant===1?1:0;
 const power=variant===0?1:variant===1?.89:1.12;
 // Keep the recovery additives clear of the fixed standing endpoints. Shoulder
 // details are most readable as the chassis gathers and before the feet land.
 const tuck=lobe(u,.05,lateral?.41:back?.49:.35,.81);
 const gather=lobe(u,.008,lateral?.18:back?.24:.15,.43);
 const trail=lobe(u,.47,lateral?.70:back?.77:.64,.965);
 const signed=side*power;
 // Leg and boot motion follows the silhouette rather than the camera. The
 // late catch has its own lobe and settles before the standing endpoint.
 const catchStep=lobe(u,.64,lateral?.82:back?.86:.79,.976);
 const coil=lobe(u,.024,back?.33:.27,.59);
 // Human-readable dive -> shoulder/back tuck -> feet-under-body recovery.
 // Stronger fold is limited to the unheld/stowed interval; exact standing
 // endpoints and the roll travel/commitment curve remain unmodified.
 const compact=ramp((u-.095)/.27)*(1-ramp((u-.59)/.235));
 const shoulderLead=lobe(u,.065,.205,.425);
 if(rig.hips){
  rig.hips.rotation.x+=power*(back?-.065:.047)*coil-power*.029*catchStep+(back?-.075:.095)*compact;
  rig.hips.rotation.y+=signed*.086*(coil-.47*catchStep);
  rig.hips.rotation.z-=signed*(lateral?.082:.028)*coil;
 }
 {
  const neck=rig.head?.rotation;
  if(neck)neck.x-=power*.051*catchStep;
 }
 const torso=rig.torso.rotation,head=rig.head.rotation;
 if(lateral){
  torso.x+=.080*gather-.037*trail+.14*compact;
  torso.y+=signed*(.17*tuck-.038*trail);
  torso.z+=signed*(-.20*gather-.094*tuck+.092*trail)-side*.16*shoulderLead;
  head.y-=signed*.072*tuck;
  head.z+=signed*.13*gather;
 }else if(back){
  torso.x-=power*(.15*gather+.065*tuck-.092*trail)+.10*compact;
  torso.y+=signed*.10*tuck;
  torso.z-=signed*.072*gather;
  head.x+=power*(.13*gather-.041*trail);
  head.y-=signed*.057*tuck;
 }else{
  torso.x+=power*(.10*gather+.067*tuck-.060*trail)+.20*compact;
  torso.y+=signed*.135*tuck;
  torso.z+=signed*(-.105*gather+.046*trail)-side*.10*shoulderLead;
  head.x+=.083*tuck-.053*trail;
  head.y-=signed*.073*tuck;
 }
 for(let j=0;j<rig.legs.length;j++){
  const limb=rig.legs[j];
  const s=limb.s,favored=side===0?0:s===side?1:-1;
  const upper=limb.shoulder.rotation,lower=limb.elbow.rotation;
  if(limb.ankle){
   limb.ankle.rotation.x+=power*((back?.106:.081)*coil-.121*catchStep+favored*.043*coil);
   limb.ankle.rotation.z+=s*(.045*coil+favored*.037*catchStep);
  }
  // Gather knees toward the core, heel toward the seat, and forearms
  // protect the head instead of extending away from a rotating straight body.
  // Keep lateral separation of armor pieces; the wrist bore remains solved
  // by the normal weapon-stow/hold adapter at the edges.
  limb.thigh.rotation.x-=compact*(.48+favored*.045);
  limb.knee.rotation.x+=compact*(.54-favored*.04);
  limb.thigh.rotation.z+=s*compact*.04;
  limb.ankle.rotation.x-=compact*.10;
  upper.x+=compact*(.10-favored*.08);
  upper.z-=s*compact*.14;
  lower.x-=compact*.36;
  if(lateral){
   upper.x+=power*(-.13*tuck+favored*(.19*gather-.097*trail));
   upper.z+=s*(.076*gather+.062*tuck+favored*.078*trail);
   lower.x-=power*(.153*tuck+favored*.105*gather);
   limb.thigh.rotation.z+=s*.048*tuck;
   limb.knee.rotation.x+=power*(.105*tuck+favored*.051*gather);
  }else if(back){
   upper.x+=power*(.18*gather-.11*tuck+.09*trail+favored*.073*tuck);
   upper.z+=s*.056*tuck;
   lower.x-=power*.136*tuck;
   limb.thigh.rotation.x-=power*(.089*tuck+favored*.041*gather);
   limb.knee.rotation.x+=power*(.159*tuck-favored*.046*gather);
  }else{
   upper.x-=power*(.109*gather+.072*tuck+favored*.126*gather);
   upper.z+=s*(.047*tuck+favored*.062*gather);
   lower.x-=power*(.123*tuck+favored*.070*gather);
   limb.thigh.rotation.x-=power*(.091*tuck+favored*.049*gather);
   limb.knee.rotation.x+=power*(.147*tuck+favored*.072*gather);
  }
 }
 return true;
}

// Inversion clearance from the actual visible-GLB sweep: bridge the narrow
// chassis/floor seam only near upside-down. No change to feet at takeoff,
// landing, world movement, collision, or the roll simulator's vertical state.
export function forgeDodgeLift(pose){
 if(!pose||!pose.direction||!Number.isFinite(pose.angle))return 0;
 return .151*ramp((pose.angle-1.96)/.82)*(1-ramp((pose.angle-3.41)/1.15));
}
