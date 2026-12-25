// Hit-confirmed follow-ups for the existing three buttons. One link per
// opener; the second technique needs its full recovery regardless of a hit.
import {forgeMoveFor} from './forge-moves.js';

const routes={
 rivet:[[2,'Reverse Draw'],[0,'Cross the Seam'],[1,'Falling Rivet']],
 anvil:[[1,'Drive the Die'],[2,'Lift the Load'],[0,'Seat the Die']],
 survey:[[1,'Sweep the Line'],[2,'Close the Gauge'],[0,'Reset the Point']],
 weavers:[[2,'Unspool'],[0,'Cross Thread'],[1,'Lock Stitch']],
 aegis:[[1,'Turn the Rim'],[2,'Drop the Gate'],[0,'Brace and Drive']],
};
const finishes={rivet:.87,anvil:.94,survey:.87,weavers:.83,aegis:.92};
// Keep contact phases identical to the inspected mesh paths. The links
// change what the player commits to, not where the weapon visibly hits.
// Sword: short window to re-angle. Hammer: extra reserve, slow to reset.
// Pike: brief commitment for a spacing check, not free damage.
// Weavers: fastest continuation but visibly committed to the second beat.
// Plate: affords a stable windup, followed by a longer settle.
const feel={
 rivet:{windup:.86,recovery:1,cost:2},anvil:{windup:.96,recovery:1.12,cost:4},
 survey:{windup:.87,recovery:.96,cost:2},weavers:{windup:.82,recovery:1.05,cost:3},
 aegis:{windup:.94,recovery:1.10,cost:3},
};
const byAction=new Map();
for(const [weapon,rows] of Object.entries(routes)){
 rows.forEach(([slot,name],opener)=>{
  const base=forgeMoveFor(weapon,slot), profile=feel[weapon];
  const windup=base.windup*profile.windup,recovery=base.recovery*profile.recovery;
  byAction.set(forgeMoveFor(weapon,opener).action,Object.freeze({
   slot, finish:finishes[weapon],
   move:Object.freeze({...base, name, windup, recovery, duration:windup+base.active+recovery,
    cost:base.cost+profile.cost, combo:true}),
  }));
 });
}

export function forgeLink(actor,weapon,slot){
 const swing=actor.attack;
 if(!swing?.confirmedHit||swing.spec.combo||swing.spec.id!==weapon)return null;
 const route=byAction.get(swing.spec.action);
 return route?.slot===slot?route:null;
}
export function forgeLinkWait(actor,weapon,slot){
 const link=forgeLink(actor,weapon,slot);
 if(!link)return Infinity;
 const {spec,elapsed}=actor.attack;
 return Math.max(0,spec.windup+spec.active+spec.recovery*link.finish-elapsed);
}
export const forgeFollowupFor=action=>byAction.get(action)??null;
