// Optional hold-and-release variant of each weapon's third move. Charge
// is an input qualification, not simulated damage or a queued free attack.
import {forgeMoveFor} from './forge-moves.js';

const profiles={
 rivet:{hold:.42,damage:7,cost:8,windup:1.12,recovery:1.20,name:'Furnace Return'},
 anvil:{hold:.66,damage:17,cost:15,windup:1.24,recovery:1.26,name:'Full Load Lift'},
 survey:{hold:.38,damage:7,cost:7,windup:1.12,recovery:1.19,name:'Deep Gauge'},
 weavers:{hold:.48,damage:4,cost:10,windup:1.13,recovery:1.20,name:'Overlock'},
 aegis:{hold:.55,damage:13,cost:12,windup:1.18,recovery:1.21,name:'Foundry Quake'},
};
export const CHARGE_SLOT=2;
const variants=new Map(Object.entries(profiles).map(([weapon,p])=>{
 const base=forgeMoveFor(weapon,CHARGE_SLOT);
 const windup=base.windup*p.windup,recovery=base.recovery*p.recovery;
 return [weapon,Object.freeze({...base,name:p.name,windup,recovery,
  duration:windup+base.active+recovery,damage:base.damage+p.damage,cost:base.cost+p.cost,
  charged:true,combo:true})]; // Counts as a finisher and never chains into a free link.
}));
export function forgeChargedMoveFor(weapon,slot=CHARGE_SLOT){
 return slot===CHARGE_SLOT?(variants.get(weapon)??null):null;
}
export function makeForgeCharge(){return {hold:null};}
export function clearForgeCharge(state){state.hold=null;}
export function beginForgeCharge(state,pointerId,weapon,now){
 if(state.hold||!Number.isFinite(now)||!Object.hasOwn(profiles,weapon))return false;
 state.hold={pointerId,weapon,started:now};
 return true;
}
export function forgeChargeCue(state,now){
 const h=state.hold;
 if(!h||!Number.isFinite(now)||now<h.started)return null;
 const p=profiles[h.weapon],progress=Math.min(1,(now-h.started)/p.hold);
 return {progress,ready:progress===1};
}
export function releaseForgeCharge(state,pointerId,weapon,now){
 const h=state.hold;
 if(!h||h.pointerId!==pointerId)return null;
 const cue=forgeChargeCue(state,now);
 clearForgeCharge(state);
 return h.weapon===weapon&&cue?{charged:cue.ready}:null;
}
