// Small opt-in synthesized gameplay chinks. No asset transfers or background sound.
const VOICE=Object.freeze({
 rivet:[835,1320,.10],anvil:[318,710,.17],survey:[1066,1625,.09],weavers:[930,1760,.085],aegis:[445,886,.14],impact:[390,755,.11],
 // Original fantasy protocol cues, distinct musical pitch/rhythm, optional.
 'sparks-cast':[1046,1568,.13],'sparks-hit':[880,1320,.08],
 'waltz-cast':[392,588,.17],'waltz-hit':[294,441,.11],
 'halo-cast':[523,784,.18],'halo-hit':[659,988,.12]
});
export function makeWeaponSound(host,onChange=()=>{}){
 let ctx=null,desired=false,serial=0;
 const state=()=>!desired?'off':ctx?.state==='running'?'on':'resume';
 const AudioClass=host?.AudioContext??host?.webkitAudioContext;
 async function setEnabled(value){
  const attempt=++serial;desired=!!value&&!!AudioClass;
  if(!desired){onChange(state());return false;}
  try{
   if(!ctx){ctx=new AudioClass();ctx.addEventListener?.('statechange',()=>onChange(state()));}
   if(ctx.state!=='running')await ctx.resume();
  }catch{}
  if(attempt===serial)onChange(state());
  return state()==='on';
 }
 function hit(id){
  if(state()!=='on')return;
  const [base,upper,hold]=VOICE[id]??VOICE.impact,t=ctx.currentTime;
  try{
   for(const [freq,shape,volume] of [[base,'triangle',.035],[upper,'sine',.030]]){
    const tone=ctx.createOscillator(),gain=ctx.createGain();
    tone.type=shape;tone.frequency.setValueAtTime(freq,t);tone.frequency.exponentialRampToValueAtTime(freq*.69,t+hold);
    gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(volume,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+hold);
    tone.connect(gain);gain.connect(ctx.destination);tone.start(t);tone.stop(t+hold+.005);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
   }
  }catch{}
 }
 return {setEnabled,hit,get state(){return state();},get enabled(){return state()==='on';},supported:!!AudioClass};
}
