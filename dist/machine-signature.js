// Art-only relative positioning of the fantasy training machinery.
// Values are normalized phase poses, not collision or hit-timing data.
// [rx, ry, rz, x, y, z], each part's bind-pose axes.
const ZERO=Object.freeze([0,0,0,0,0,0]);
const P={
 // primary = pinned clapper, secondary = resonant skirt
 'rook-nod':{
  primary:[[-.89,.04,-.11,0,.035,-.026],[.83,-.05,.09,.001,-.062,.087],[.58,0,.024,0,-.060,.069],[-.32,.016,-.09,0,.015,-.016]],
  secondary:[[.10,0,-.06,0,0,-.008],[-.14,0,.07,0,-.006,.009],[-.085,0,.039,0,-.004,.005],[.06,0,-.025,0,.003,0]],snap:.35,
 },
 'rook-sweep':{
  primary:[[-.12,-.14,.69,-.027,.016,-.02],[.14,.15,-.75,.020,-.038,.039],[.082,.11,-.51,.015,-.024,.026],[-.075,-.054,.26,-.015,.014,-.011]],
  secondary:[[.06,-.40,.28,-.02,.024,-.03],[-.12,.49,-.35,.025,-.049,.035],[-.08,.41,-.22,.018,-.027,.027],[.05,-.16,.10,-.017,.015,-.024]],snap:.57,
 },
 // The press loads the gait before slamming; a separate two-tray vent opens
 // above and below the central ceramic channel rather than tipping the stamp.
 'kilnback-stamp':{
  primary:[[-.32,0,0,0,.074,-.04],[.33,0,0,0,-.11,.055],[.24,0,0,0,-.071,.036],[-.11,0,.015,0,.027,-.018]],
  secondary:[[-.38,0,0,0,.083,-.036],[.43,0,0,0,-.142,.061],[.31,0,0,0,-.105,.046],[-.15,0,-.016,0,.027,-.020]],snap:.32,
  feet:[.21,.153,.071,.46],
 },
 'kilnback-vent':{
  primary:[[-.13,0,.025,0,.02,-.022],[-.72,0,.04,0,.082,.029],[-.62,0,.021,0,.07,.020],[.13,0,-.014,0,-.021,0]],
  secondary:[[.11,0,-.022,0,-.010,-.014],[.77,0,-.039,0,-.098,.036],[.61,0,-.027,0,-.081,.024],[-.16,0,.013,0,.028,-.01]],snap:.46,
 },
 // Independent opposing hinge bases; first jaw reaches early, second closes
 // later. Thread keeps the two jaws narrowly aligned on an advancing carriage.
 'loomstalker-snip':{
  primary:[[.12,-.67,-.19,-.036,.04,-.075],[-.16,.35,.28,.046,-.04,.109],[-.081,.26,.185,.036,-.025,.072],[.07,-.17,-.14,-.018,.012,-.02]],
  secondary:[[.16,.74,.25,.043,.06,-.073],[-.17,-.40,-.23,-.043,-.038,.104],[-.09,-.29,-.16,-.032,-.024,.073],[.069,.24,.11,.016,.007,-.028]],snap:.31,delay:.18,
  feet:[.124,.094,.055,.41],
 },
 'loomstalker-thread':{
  primary:[[-.14,.18,0,.027,.052,-.19],[.08,.19,.034,.046,-.02,.28],[.045,.158,.020,.033,-.013,.19],[-.042,-.058,0,-.013,.007,-.086]],
  secondary:[[-.12,-.18,0,-.023,.049,-.178],[.082,-.19,-.033,-.046,-.018,.278],[.045,-.158,-.020,-.031,-.013,.19],[-.041,.054,0,.012,.006,-.084]],snap:.37,delay:.045,
  feet:[.10,.06,.066,.60],
 },
 // Trunnion's guide rail is translational; the spade explicitly drops and scoops
 // on its hinge, with the broad blade lagging behind independent twin pistons.
 'trunnion-rail':{
  primary:[[0,0,0,0,0,-.214],[0,0,0,0,0,.37],[0,0,0,0,0,.298],[0,0,0,0,0,-.09]],
  secondary:[[0,0,0,0,0,-.214],[0,0,0,0,0,.37],[0,0,0,0,0,.298],[0,0,0,0,0,-.09]],snap:.35,
 },
 'trunnion-spade':{
  primary:[[-.12,0,0,0,.019,-.082],[.27,0,0,0,-.018,.102],[.17,0,0,0,-.01,.070],[-.061,0,0,0,.006,-.022]],
  secondary:[[-.38,0,.033,0,.074,-.075],[.79,0,-.026,0,-.065,.17],[.53,0,-.017,0,-.046,.117],[-.16,0,.014,0,.011,-.05]],snap:.52,delay:.09,
 },
 // The central prism twists; six individually hinged iris leaves open in a
 // coordinated chase and then snap down together on Lens Fold.
 'ray-sweep':{
  primary:[[.042,-.105,-.51,0,.018,-.041],[-.052,.103,.83,0,-.021,.09],[-.031,.067,.63,0,-.012,.071],[.022,-.031,-.26,0,.008,-.014]],snap:.59,
  iris:[-.22,.64,.47,-.18],
 },
 'ray-fold':{
  primary:[[-.19,.025,.17,0,.009,-.094],[.28,-.031,-.22,0,-.026,.118],[.19,-.023,-.143,0,-.018,.082],[-.065,.012,.085,0,.007,-.029]],snap:.30,
  iris:[.39,-.54,-.34,.21],
 },
};
const clamp=n=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
const ease=t=>t*t*(3-2*t);
const tau=Math.PI*2;
function blend(out,a,b,t,amount){
 for(let j=0;j<6;j++)out[j]=(a[j]+(b[j]-a[j])*t)*amount;
 return out;
}
function weights(phase,u,snap){
 if(phase==='windup')return [0,1,ease(clamp((u-.085)/.915))];
 if(phase==='active')return u<snap?[1,2,ease(clamp(u/snap))]:[2,3,ease(clamp((u-snap)/(1-snap)))];
 if(phase==='recovery'){
  if(u<.39)return [3,4,ease(clamp(u/.39))];
  return [4,0,ease(clamp((u-.39)/.61))];
 }
 return [0,0,0];
}
const ROOK_PRE_RELEASE=Object.freeze(P['rook-nod'].primary[0].map((x,i)=>x+(P['rook-nod'].primary[1][i]-x)*.55));
export const SIGNATURE_MOVES=Object.freeze(Object.keys(P));
export function sampleSignature(frame,joint,out,reduced=false){
 const p=P[frame?.move?.id],phase=frame?.phase;
 if(!p)return blend(out,ZERO,ZERO,0,1);
 const u=clamp(frame.phaseProgress);
 const leaf=joint.startsWith('iris-')?Number(joint.slice(5)):-1;
 const secondary=joint==='actuator-secondary';
 const delayed=secondary?p.delay??0:leaf>=0&&frame.move.id==='ray-sweep'?leaf*.036:0;
 const snap=Math.min(.86,p.snap+delayed);
 const [a,b,g]=weights(phase,u,snap),strength=reduced?.74:1;
 // The heavy original clapper gathers during the warning, then begins
 // a controlled preparation release. Its actual active peak remains exact.
 if(frame.move.id==='rook-nod'&&joint==='actuator'){
  const load=p.primary[0],contact=p.primary[1];
  if(phase==='windup'){
   if(u<=.72)return blend(out,ZERO,load,ease(clamp((u-.085)/(.72-.085))),strength);
   if(u<=.78)return blend(out,load,load,0,strength);
   return blend(out,load,ROOK_PRE_RELEASE,ease(clamp((u-.78)/.22)),strength);
  }
  if(phase==='active'&&u<snap)return blend(out,ROOK_PRE_RELEASE,contact,ease(clamp(u/snap)),strength);
 }
 if(leaf>=0){
  const curve=p.iris;if(!curve)return blend(out,ZERO,ZERO,0,1);
  const k=(a?curve[a-1]:0)*(1-g)+(b?curve[b-1]:0)*g;
  const angle=leaf*tau/6;
  out[0]=Math.sin(angle)*k*.74*strength;out[1]=-Math.cos(angle)*k*.74*strength;
  out[2]=.19*k*strength;out[3]=Math.cos(angle)*k*.065*strength;out[4]=Math.sin(angle)*k*.065*strength;
  out[5]=-.036*k*strength;return out;
 }
 const keys=(secondary?p.secondary:p.primary)??p.primary;
 return blend(out,a?keys[a-1]:ZERO,b?keys[b-1]:ZERO,g,strength);
}
export function sampleSignatureFeet(frame,out,reduced=false){
 const p=P[frame?.move?.id],t=clamp(frame?.phaseProgress);
 const q=p?.feet;
 if(!q){out.lift=0;out.reach=0;return out;}
 if(frame.phase==='windup'){
  const u=ease(clamp((t-.16)/.78));out.lift=q[0]*u;out.reach=q[2]*u;
 }else if(frame.phase==='active'){
  const u=ease(clamp(t/q[3]));out.lift=q[0]*(1-u);out.reach=q[2]+q[1]*u;
 }else if(frame.phase==='recovery'){
  const u=ease(t);out.lift=(t<=0||t>=1?0:q[0]*.32*Math.sin(Math.PI*t));out.reach=(q[2]+q[1])*(1-u);
 }else {out.lift=0;out.reach=0;}
 if(reduced){out.lift*=.71;out.reach*=.75;}
 return out;
}
