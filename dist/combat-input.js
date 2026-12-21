// A single late input can carry through recovery. Early button spam and
// repeated keydown do not produce a delayed surprise action.
export const BUFFER_SECONDS=.12;
// Gameplay and the HUD use one calculation: attacks and dodges have
// distinct gates in normal combat, but the calibrated Rail drill does not.
export function combatInputGates(combatant,rail=false){
 const swing=combatant.attack;
 const animation=swing?Math.max(1e-7,swing.spec.duration-swing.elapsed):0;
 const offensive=swing?animation+swing.spec.cooldown:combatant.cooldown;
 const attack=offensive<1e-5?0:offensive;
 return {attack,roll:rail?attack:animation};
}
export function combatRollCue(base,combatant,rail,buffer){
 if(!combatant.hp)return 'Down';
 if(base!=='Ready')return base;
 const {roll}=combatInputGates(combatant,rail);
 if(buffer.action==='roll')return 'Queued';
 return roll<=0?'Ready':roll<=BUFFER_SECONDS?'Can queue':'Committed';
}
export function makeInputBuffer(){return {action:null,ttl:0,slot:0,consumedSlot:0};}
export function clearBuffer(buffer){buffer.action=null;buffer.ttl=0;buffer.slot=0;buffer.consumedSlot=0;}
export function bufferTick(buffer,{attack=false,slot=0,roll=false,swing=0,rollSwing=swing,rolling=0,dt=1/60}={}){
 buffer.consumedSlot=0;
 const requested=roll?'roll':attack?'attack':null;
 const leftFor=action=>Math.max(0,action==='roll'?rollSwing:swing,rolling);
 const qualifies=(action)=>!(action==='roll'&&rolling>0);
 if(buffer.action){
  buffer.ttl-=dt;
  if(buffer.ttl<=0)clearBuffer(buffer);
 }
 if(requested&&qualifies(requested)){
  const left=leftFor(requested);
  if(left<=0){clearBuffer(buffer);if(requested==='attack')buffer.consumedSlot=slot;return requested;}
  if(left<=BUFFER_SECONDS&&(!buffer.action||requested==='roll')){
   buffer.action=requested;buffer.slot=requested==='attack'?slot:0;buffer.ttl=BUFFER_SECONDS+dt*1.5;
  }
 }
 if(buffer.action&&leftFor(buffer.action)<=0){
  const action=buffer.action,queuedSlot=buffer.slot;clearBuffer(buffer);buffer.consumedSlot=queuedSlot;return action;
 }
 return null;
}
