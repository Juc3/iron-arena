// Original digitized poses in the Foundry's imaginary robot rig.
// Channels: grip lateral, height, reach, pitch, yaw, roll, torso twist.
// Physics and active hit windows remain authoritative in combat-core.
const neutral={
 rivet:[.42,1.42,.43,.55,.09,-.25,.04],
 anvil:[.19,1.44,.48,.60,-.16,-.17,.08],
 survey:[.40,1.42,.30,.84,-.86,-.10,.22],
 weavers:[.43,1.43,.42,.70,.08,-.40,.03],
 aegis:[-.29,1.39,.55,.08,.14,.09,.05]
};
const eyeNeutral={
 rivet:[.39,-.43,-1.07,-.22,2.86,.43],
 anvil:[.38,-.45,-1.10,-.38,2.86,.29],
 survey:[.38,-.43,-1.10,-.76,2.93,.27],
 weavers:[.39,-.44,-1.07,-.21,2.90,.50],
 aegis:[-.45,-.48,-1.17,-.10,2.71,-.16]
};
const action=(family,shape,load,contact,follow,settle,options=null)=>Object.freeze({
 family,shape,load:Object.freeze(load),contact:Object.freeze(contact),follow:Object.freeze(follow),settle:Object.freeze(settle),
 ...(options??{})
});
export const FORGE_ACTION_POSES=Object.freeze({
 'rivet-sweep':action('rivet','lateral traverse',
  [.64,1.46,.34,.55,-.33,-.63,-.31],[.11,1.55,.65,1.20,.20,.64,.34],
  [.01,1.47,.55,1.07,.29,.78,.36],[.21,1.39,.47,.74,.18,.42,.18]),
 'rivet-cleave':action('rivet','elevated fall',
  [.46,1.89,.37,-.16,.04,-.12,-.12],[.41,1.34,.65,1.61,.03,-.07,.13],
  [.40,1.22,.57,1.82,.06,-.03,.11],[.31,1.31,.51,1.08,.02,-.18,.08]),
 'rivet-return':action('rivet','reverse rising traverse',
  [.14,1.34,.52,1.05,.20,.54,.24],[.54,1.62,.63,.84,-.23,-.61,-.29],
  [.57,1.66,.49,.56,-.36,-.66,-.31],[.51,1.47,.46,.52,-.20,-.37,-.11]),

 'anvil-drop':action('anvil','vertical fall',
  [.18,1.84,.48,.16,-.17,-.12,-.04],[.25,1.54,.67,1.43,-.52,-.06,.23],
  [.23,1.40,.58,1.36,-.49,-.08,.20],[.21,1.47,.55,.83,-.38,-.10,.13]),
 'anvil-ram':action('anvil','level drive',
  [.24,1.45,.47,.73,-.33,-.08,.12],[.23,1.47,.73,1.19,-.46,-.08,.15],
  [.21,1.47,.69,1.16,-.54,-.10,.15],[.22,1.44,.58,.88,-.34,-.12,.11]),
 'anvil-upper':action('anvil','inverted rise',
  [.25,1.39,.52,1.26,-.42,-.12,.17],[.23,1.75,.60,.52,-.41,-.05,.12],
  [.22,1.80,.54,.28,-.26,-.11,.04],[.24,1.58,.57,.66,-.30,-.12,.11]),

 'survey-thrust':action('survey','line extension',
  [.53,1.50,.32,1.30,-.49,-.09,.29],[.45,1.54,.53,1.30,-.49,-.09,.23],
  [.45,1.54,.52,1.28,-.50,-.10,.22],[.44,1.47,.42,.89,-.84,-.11,.24]),
 'survey-rake':action('survey','wide cross lane',
  [.56,1.74,.34,.91,-1.22,-.43,.30],[.33,1.41,.615,1.31,-.34,.19,-.08],
  [.37,1.43,.64,1.23,-.26,.22,-.03],[.35,1.48,.41,.93,-.61,.04,.12],{holdLoad:.84}),
 'survey-jab':action('survey','short point check',
  [.48,1.48,.29,1.21,-.80,-.07,.28],[.39,1.50,.40,1.21,-.80,-.07,.09],
  [.39,1.50,.38,1.18,-.81,-.04,.06],[.39,1.48,.38,.72,-.89,-.02,.17]),

 'weavers-cross':action('weavers','simultaneous inward arcs',
  [.61,1.51,.29,.33,-.53,-.73,-.20],[.21,1.55,.65,1.16,.23,.42,.15],
  [.24,1.44,.54,1.04,.28,.56,.13],[.37,1.41,.50,.77,.11,.12,.06]),
 'weavers-shear':action('weavers','opposed diagonals',
  [.46,1.77,.407,.20,-.25,-.37,-.13],[.30,1.35,.58,1.38,.12,.40,.15],
  [.35,1.29,.52,1.29,.17,.43,.11],[.40,1.36,.47,.88,.07,.04,.04],{
   offLoad:Object.freeze([.57,1.42,.33,.89,-.37,-.42,.01]),
   offContact:Object.freeze([.30,1.68,.58,.86,.14,.29,.01]),
   offFollow:Object.freeze([.31,1.69,.48,.64,.20,.32,.01]),
   offSettle:Object.freeze([.40,1.55,.45,.70,.05,.08,.01])
  }),
 'weavers-double':action('weavers','left and right sequence',
  [.57,1.51,.31,.38,-.35,-.65,-.19],[.30,1.49,.65,1.18,.21,.46,.19],
  [.47,1.47,.42,.69,.06,-.16,-.13],[.39,1.46,.47,.77,.13,.00,.03],{
   paired:true,offLoad:Object.freeze([.52,1.57,.30,.25,-.21,-.56,.02]),
   offContact:Object.freeze([.24,1.58,.65,1.09,.20,.44,.05]),
   offFollow:Object.freeze([.35,1.49,.57,.94,.23,.36,.03]),
   offSettle:Object.freeze([.40,1.48,.48,.76,.06,.04,.03])
  }),

 'aegis-shove':action('aegis','straight piston',
  [-.38,1.46,.40,.11,.10,.07,.08],[-.36,1.44,.62,.11,.10,.07,-.20],
  [-.36,1.42,.58,.16,.10,.07,-.10],[-.27,1.40,.59,.13,.12,.05,-.02]),
 'aegis-swipe':action('aegis','shield edge fan',
  [-.48,1.48,.44,-.11,-.30,.29,.18],[-.14,1.52,.64,.18,.33,-.25,-.34],
  [-.16,1.42,.60,.22,.36,-.35,-.29],[-.25,1.39,.56,.15,.25,-.07,-.15]),
 'aegis-drop':action('aegis','upright drop',
  [-.27,1.71,.60,.00,.12,.07,.06],[-.24,1.24,.66,.32,.09,.05,-.10],
  [-.24,1.24,.61,.39,.09,.06,-.08],[-.27,1.34,.60,.20,.11,.08,-.02])
});

const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const ease=n=>{const u=clamp(n,0,1);return u*u*(3-2*u);};
const oneWindow=m=>Math.max(.15,Math.min(.85,((m.contactFrom??.40)+(m.contactTo??.78))*.5));
function beatCenter(move,n){
 const w=move.contacts?.[n]??move.hitWindows?.[n]??move.windows?.[n];
 if(Array.isArray(w)&&w.length>=2)return (w[0]+w[1])*.5;
 if(w)return ((w.from??w.start??w.contactFrom)+(w.to??w.end??w.contactTo))*.5;
 return n===0?.29:.72;
}
function unitPhase(frame){
 if(Number.isFinite(frame.phaseProgress))return clamp(frame.phaseProgress,0,1);
 if(Number.isFinite(frame.u))return clamp(frame.u,0,1);
 const m=frame.move,t=Number.isFinite(frame.t)?frame.t:(frame.progress??0)*(m.duration??1);
 if(frame.phase==='windup')return clamp(t/Math.max(.001,m.windup),0,1);
 if(frame.phase==='active')return clamp((t-m.windup)/Math.max(.001,m.active),0,1);
 return clamp((t-m.windup-m.active)/Math.max(.001,m.recovery),0,1);
}

export function getForgeActionPose(frame){
 const id=frame?.move?.action??frame?.move?.id;
 return Object.hasOwn(FORGE_ACTION_POSES,id)?FORGE_ACTION_POSES[id]:null;
}

export function sampleForgeAction(frame,pose,first=false,offhand=false){
 const s=getForgeActionPose(frame);
 if(!s)return false;
 const id=s.family,rest=neutral[id],eye=eyeNeutral[id],p=unitPhase(frame);
 let a,b,u;
 const load=offhand?s.offLoad??s.load:s.load;
 const contact=offhand?s.offContact??s.contact:s.contact;
 const follow=offhand?s.offFollow??s.follow:s.follow;
 const settle=offhand?s.offSettle??s.settle:s.settle;
 if(frame.phase==='windup'){
  a=rest;b=load;u=id==='anvil'?p*p:p/(s.holdLoad??1);
 }else if(frame.phase==='recovery'){
  if(p<=.42){a=follow;b=settle;u=p/.42;}
  else{a=settle;b=rest;u=(p-.42)/.58;}
 }else if(frame.phase==='active'){
  let peak=oneWindow(frame.move),wait=0,exit=1;
  if(s.paired){
   const firstBeat=beatCenter(frame.move,0),lastBeat=beatCenter(frame.move,1);
   peak=offhand?lastBeat:firstBeat;
   wait=offhand?Math.max(.05,firstBeat-.02):0;
   exit=offhand?1:Math.min(.91,lastBeat+.05);
  }
  if(p<=wait){a=b=load;u=0;}
  else if(p<=peak){a=load;b=contact;u=(p-wait)/Math.max(.001,peak-wait);}
  else{a=contact;b=follow;u=(p-peak)/Math.max(.001,exit-peak);}
 }else return false;
 u=ease(u);
 for(let i=0;i<pose.length;i++){
  const absolute=a[i]+(b[i]-a[i])*u;
  pose[i]=first?eye[i]+(absolute-rest[i])*eyeProjection[i]:absolute;
 }
 return true;
}
const eyeProjection=Object.freeze([.67,.43,-.85,-.83,.71,-1]);

// Contact-plane adjustment in radians around the visible prop's grip axis.
// Authored from each prop's mounted shape and incoming active arc. Do not
// change simulation hit windows. Paired arcs have separate hand envelopes.
const contactTwist=Object.freeze({
 'rivet-sweep':[.46], 'rivet-cleave':[.90],
 'weavers-cross':[.73,-.74], 'weavers-shear':[1.18,-.24],
 'weavers-double':[.42,-.84],
});
export function forgeContactTwist(frame,offhand=false){
 const s=contactTwist[frame?.move?.action];if(!s)return 0;
 const p=unitPhase(frame),peak=frame.move.hitWindows?(offhand?beatCenter(frame.move,1):beatCenter(frame.move,0)):oneWindow(frame.move);
 let envelope=0;
 const offShear=offhand&&frame.move.action==='weavers-shear',carry=offShear?0:.47;
 if(frame.phase==='active'){
  // Partial orientation on load, full indexing at the active contact,
  // and continuous through linked active/recovery boundaries.
  envelope=p<=peak?.22+.78*ease(p/peak):1-(1-carry)*ease((p-peak)/((offShear?.93:1)-peak));
 }else if(frame.phase==='windup')envelope=.22*ease(p);
 else if(frame.phase==='recovery')envelope=carry*(1-ease(p));
 return envelope*(offhand?s[1]??s[0]:s[0]);
}
