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
export function makeInputBuffer(){return {action:null,ttl:0,slot:0,charged:false,consumedSlot:0,consumedCharged:false};}
export function clearBuffer(buffer){buffer.action=null;buffer.ttl=0;buffer.slot=0;buffer.charged=false;buffer.consumedSlot=0;buffer.consumedCharged=false;}
export function bufferTick(buffer,{attack=false,slot=0,charged=false,roll=false,swing=0,rollSwing=swing,attackSwingForSlot=null,rolling=0,dt=1/60}={}){
 buffer.consumedSlot=0;buffer.consumedCharged=false;
 const requested=roll?'roll':attack?'attack':null;
 const leftFor=(action,attackSlot,isCharged)=>Math.max(0,action==='roll'?rollSwing:(attackSwingForSlot?.(attackSlot,isCharged)??swing),rolling);
 const qualifies=(action)=>!(action==='roll'&&rolling>0);
 if(buffer.action){
  buffer.ttl-=dt;
  if(buffer.ttl<=0)clearBuffer(buffer);
 }
 if(requested&&qualifies(requested)){
  const left=leftFor(requested,slot,charged);
  if(left<=0){clearBuffer(buffer);if(requested==='attack'){buffer.consumedSlot=slot;buffer.consumedCharged=!!charged;}return requested;}
  if(left<=BUFFER_SECONDS&&(!buffer.action||requested==='roll')){
   buffer.action=requested;buffer.slot=requested==='attack'?slot:0;buffer.charged=requested==='attack'&&!!charged;buffer.ttl=BUFFER_SECONDS+dt*1.5;
  }
 }
 if(buffer.action&&leftFor(buffer.action,buffer.slot,buffer.charged)<=0){
  const action=buffer.action,queuedSlot=buffer.slot,queuedCharged=buffer.charged;clearBuffer(buffer);buffer.consumedSlot=queuedSlot;buffer.consumedCharged=queuedCharged;return action;
 }
 return null;
}
