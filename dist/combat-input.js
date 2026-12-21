// A single late input can carry through recovery. Early button spam and
// repeated keydown do not produce a delayed surprise action.
export const BUFFER_SECONDS=.12;
export function makeInputBuffer(){return {action:null,ttl:0};}
export function clearBuffer(buffer){buffer.action=null;buffer.ttl=0;}
export function bufferTick(buffer,{attack=false,roll=false,swing=0,rolling=0,dt=1/60}={}){
 const requested=roll?'roll':attack?'attack':null;
 const left=Math.max(0,swing,rolling);
 const qualifies=(action)=>!(action==='roll'&&rolling>0);
 if(buffer.action){
  buffer.ttl-=dt;
  if(buffer.ttl<=0)clearBuffer(buffer);
 }
 if(requested&&qualifies(requested)){
  if(left<=0){clearBuffer(buffer);return requested;}
  if(left<=BUFFER_SECONDS&&(!buffer.action||requested==='roll')){
   buffer.action=requested;buffer.ttl=BUFFER_SECONDS+dt*1.5;
  }
 }
 if(left<=0&&buffer.action){
  const action=buffer.action;clearBuffer(buffer);return action;
 }
 return null;
}
