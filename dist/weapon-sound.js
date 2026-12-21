// Small opt-in synthesized gameplay chinks. No asset transfers or background sound.
const VOICE=Object.freeze({
 rivet:[835,1320,.10],anvil:[318,710,.17],survey:[1066,1625,.09],weavers:[930,1760,.085],aegis:[445,886,.14],impact:[390,755,.11]
});
export function makeWeaponSound(host){
 let ctx=null,enabled=false,serial=0;
 const AudioClass=host?.AudioContext??host?.webkitAudioContext;
 async function setEnabled(value){
  const attempt=++serial;enabled=false;
  if(!value)return false;
  if(!AudioClass)return false;
  try{
   ctx??=new AudioClass();
   if(ctx.state!=='running')await ctx.resume();
   if(attempt===serial)enabled=ctx.state==='running';
  }catch{}
  return enabled;
 }
 function hit(id){
  if(!enabled||ctx.state!=='running')return;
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
 return {setEnabled,hit,get enabled(){return enabled;},supported:!!AudioClass};
}
