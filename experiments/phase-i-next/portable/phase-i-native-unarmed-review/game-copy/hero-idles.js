// Hand-authored additive motion beats; all deltas are radians and upper-body only.
// Beat channels: head xyz, torso xyz, lead shoulder xyz + elbow, support xyz + elbow.
const F=Math.fround, N=14, TAU=2*Math.PI;
const ZERO=Object.freeze(Array(N).fill(0));
const K=(at,head,torso,lead,other)=>[at,[...head,...torso,...lead,...other]];
const a=[0,0,0], b=[0,0,0,0];
const end=[1,ZERO];
const ACTIONS=[
 {id:'sensor-sweep',seconds:3.5,keys:[
   K(.13,[-.035,.29,-.035],[.0,.046,-.01],b,b),
   K(.34,[-.061,.57,-.040],[-.021,.16,-.031],[-.028,0,-.028,-.052],[.018,0,0,-.021]),
   K(.52,[-.065,.57,-.043],[-.023,.158,-.033],[-.028,0,-.028,-.052],[.02,0,0,-.021]),
   K(.68,[.017,-.21,.018],[.017,-.032,.017],[.054,0,.014,.022],[-.032,0,-.013,-.038]),
   K(.82,[.007,-.17,.010],[.006,-.041,.012],b,b),end]},
 {id:'wrist-diagnostic',seconds:3.8,keys:[
   K(.20,[.14,.19,-.052],[.046,.058,-.026],[-.18,-.12,-.08,-.32],[-.046,.026,.012,-.06]),
   K(.40,[.28,.25,-.055],[.086,.12,-.016],[-.44,-.16,-.12,-.82],[-.13,.055,.024,-.15]),
   K(.53,[.29,.22,-.054],[.09,.108,-.018],[-.43,-.10,-.112,-.89],[-.145,.055,.019,-.165]),
   K(.64,[.27,.24,-.055],[.085,.11,-.02],[-.44,-.15,-.12,-.82],[-.13,.055,.022,-.15]),
   K(.83,[.094,.09,-.018],[.047,.063,-.012],[-.19,-.045,-.049,-.23],b),end]},
 {id:'vent-purge',seconds:3.1,keys:[
   K(.29,[-.083,0,.01],[-.087,.013,0],[.046,0,-.052,-.045],[.047,0,.051,-.043]),
   K(.46,[-.105,.02,-.013],[-.103,.017,-.005],[.073,0,-.082,-.071],[.072,0,.086,-.075]),
   K(.55,[.039,-.01,.018],[.047,-.014,.006],[-.017,0,-.04,-.02],[-.019,0,.047,-.02]),
   K(.70,[.017,0,.009],[.023,-.006,0],[-.024,0,-.017,-.029],[-.017,0,.013,-.027]),end]},
 {id:'shoulder-reseat',seconds:3.2,keys:[
   K(.16,[.022,-.05,.045],[-.012,-.073,.035],[-.09,-.018,-.116,-.086],[.04,.0,-.01,-.03]),
   K(.34,[-.035,-.087,.107],[-.023,-.14,.075],[-.18,-.065,-.195,-.18],[.025,0,-.025,-.045]),
   K(.52,[.056,-.037,.074],[.034,-.05,.043],[.11,.039,-.12,-.14],[-.023,-.02,.023,-.04]),
   K(.70,[.008,.05,-.019],[.018,.045,-.018],[.079,.025,.015,-.07],[-.04,-.024,.027,-.055]),end]},
 {id:'hydraulic-brace',seconds:3.65,keys:[
   K(.22,[.10,.028,-.009],[.051,-.018,.013],[-.096,-.051,-.069,-.27],[-.10,.048,.067,-.25]),
   K(.41,[.12,.014,0],[.065,0,0],[-.19,-.082,-.097,-.52],[-.18,.067,.09,-.48]),
   K(.53,[.082,.006,0],[.043,.005,0],[-.20,-.079,-.097,-.50],[-.19,.064,.095,-.49]),
   K(.69,[-.047,-.01,.009],[-.017,-.009,.01],[-.07,-.021,-.061,-.15],[-.07,.022,.060,-.15]),end]},
 {id:'curious-glance',seconds:2.75,keys:[
   K(.15,[-.035,.25,-.02],[0,.037,-.012],b,b),
   K(.33,[-.107,.405,-.163],[-.034,.071,-.035],[-.042,-.029,-.025,-.075],[.025,0,.010,-.024]),
   K(.53,[-.103,.395,-.172],[-.036,.063,-.036],[-.039,-.035,-.021,-.069],[.027,0,.013,-.024]),
   K(.69,[.027,.28,-.077],[.014,.057,-.018],[-.017,-.011,-.01,-.043],b),
   K(.82,[.009,.085,-.017],a,b,b),end]},
 {id:'collar-check',seconds:4.35,keys:[
   K(.22,[.082,-.14,.071],[.025,-.034,.033],[-.30,-.005,-.045,-.29],b),
   K(.45,[.11,-.22,.11],[.045,-.088,.05],[-.57,.13,.06,-.78],[.026,.009,.015,-.07]),
   K(.53,[.105,-.20,.105],[.046,-.086,.048],[-.58,.137,.055,-.76],[.026,.010,.014,-.069]),
   K(.66,[.078,-.11,.074],[.033,-.054,.029],[-.39,.080,.024,-.50],b),
   K(.83,[.02,-.055,.023],[.018,-.032,.014],[-.14,.039,-.02,-.22],b),end]},
 {id:'rear-sensor-listen',seconds:3.3,keys:[
   K(.20,[-.043,.33,-.01],[-.008,.095,-.009],[.013,-.022,-.015,-.031],[-.051,.022,.019,-.052]),
   K(.40,[-.059,.67,.048],[-.024,.29,-.032],[.041,-.038,-.019,-.048],[-.083,.028,.025,-.093]),
   K(.57,[-.056,.66,.052],[-.023,.28,-.030],[.039,-.038,-.018,-.045],[-.084,.027,.021,-.089]),
   K(.76,[-.018,.32,.014],[-.001,.097,-.014],[.016,-.010,-.008,-.025],[-.042,.017,.018,-.055]),end]}
];
export const IDLE_FAMILIES=Object.freeze(ACTIONS.map(v=>v.id));
const PACE=Object.freeze([.83,.95,1.06,1.19]), INTENSITY=Object.freeze([.73,.86,1,1.11]);
const VARIANTS_PER_FAMILY=2*PACE.length*INTENSITY.length;
export const IDLE_VARIANTS=IDLE_FAMILIES.length*VARIANTS_PER_FAMILY;
const smooth=x=>x*x*(3-2*x);
const clamp=x=>Math.max(0,Math.min(1,x));
function sample(out,id,t){
 const keys=ACTIONS[id].keys;
 let lastAt=0,last=ZERO;
 for(const seg of keys){
  if(t<=seg[0]){
   const v=smooth(clamp((t-lastAt)/(seg[0]-lastAt)));
   for(let i=0;i<N;i++)out[i]=last[i]+(seg[1][i]-last[i])*v;
   return;
  }
  lastAt=seg[0];last=seg[1];
 }
 out.fill(0);
}
/**
 * Seeded action shuffle + a per-action shuffle bag of all 32 tuned combinations.
 * The same seed/input series produces the same timeline. Out is reused each tick.
 */
export function makeIdleDirector(seed=0x3a05341){
 let rng=(Number(seed)>>>0)||0x5ad04e11;
 const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296;};
 const shuffled=n=>{
  const out=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
 };
 const history=[],bags=Array.from({length:ACTIONS.length},()=>[]);
 let families=[],id=-1,choice=-1,lastChoice=-1,age=0,gap=1.58+rand()*.75,duration=1,duty=0,clock=rand()*12,side=1,amplitude=1;
 const channels=new Float32Array(N);
 const out={channel:channels,action:'idle',variant:null,side:1,weight:0,breath:0};
 function choose(){
  if(!families.length)families=shuffled(ACTIONS.length);
  const spot=families.findIndex(i=>!history.includes(i));
  id=families.splice(Math.max(0,spot),1)[0];history.push(id);if(history.length>3)history.shift();
  if(!bags[id].length)bags[id]=shuffled(VARIANTS_PER_FAMILY);
  choice=bags[id].pop();
  // Encode the chosen lead side, pace, and amplitude.
  side=(choice&1)?-1:1;duration=ACTIONS[id].seconds/PACE[(choice>>1)&3];
  amplitude=INTENSITY[(choice>>3)&3];age=0;lastChoice=choice+id*VARIANTS_PER_FAMILY;
 }
 function update({dt=0,active=false}={}){
  const s=Number.isFinite(dt)?Math.max(0,Math.min(.10,dt)):0;
  duty+=((active?1:0)-duty)*(1-Math.exp(-(active?7:24)*s));
  if(!active&&duty<.0005)duty=0;
  if(active){
   clock+=s;
   if(id<0){gap-=s;if(gap<=0)choose();}
   else {
    age+=s;if(age>=duration){id=-1;choice=-1;gap=1.5+rand()*2.4;age=0;}
   }
  }else if(!duty){
   if(id>=0)gap=1.45+rand()*.7;
   id=-1;choice=-1;age=0;
  }
  if(id<0){channels.fill(0);out.action='idle';out.variant=null;}
  else{
   sample(channels,id,age/duration);
   for(let i=0;i<N;i++)channels[i]=F(channels[i]*amplitude);
   out.action=ACTIONS[id].id;out.variant=lastChoice;
  }
  out.side=side;out.weight=duty;
  const phase=clock*(TAU/3.38);
  out.breath=Math.sin(phase)*.82+.18*Math.sin(phase*2+.4);
  return out;
 }
 function reset(){
  id=-1;choice=-1;age=0;duty=0;gap=1.65+rand()*.65;
  channels.fill(0);out.action='idle';out.variant=null;out.weight=0;out.breath=0;
 }
 return {update,reset};
}
/** Call after base pose and before rendering. Never changes pelvis, legs, root or foot anchors. */
export function applyIdleArt(rig,pose){
 if(!rig||!pose||!pose.weight||!pose.channel)return;
 const v=pose.channel,w=pose.weight,s=pose.side,breath=pose.breath*w;
 const h=rig.head?.rotation,t=rig.torso?.rotation;
 // Let the movement propagate through the shoulder and elbows before the
 // head returns to neutral. The grounded overlay handles pelvis/foot IK.
 const load=pose.action==='vent-purge'?Math.abs(v[3])*w:Math.abs(v[5])*w;
 if(h){h.x+=v[0]*w-.004*breath;h.y+=v[1]*s*w;h.z+=v[2]*s*w;}
 if(t){t.x+=v[3]*w+.009*breath;t.y+=v[4]*s*w;t.z+=v[5]*s*w+.0025*breath;}
 for(const limb of rig.legs??[]){
  const lead=limb.s===s,i=lead?6:10;
  const shoulder=limb.shoulder?.rotation,elbow=limb.elbow?.rotation;
  if(shoulder){
   shoulder.x+=v[i]*w-.0035*breath;
   shoulder.y+=v[i+1]*s*w;
   shoulder.z+=v[i+2]*s*w-limb.s*.008*breath;
  }
  if(elbow){elbow.x+=v[i+3]*w-.008*breath-.043*load;elbow.z+=limb.s*.09*load;}
 }
}
