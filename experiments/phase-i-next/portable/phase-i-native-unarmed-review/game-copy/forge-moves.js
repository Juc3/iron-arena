// Original fictional game actions. The action id selects a silhouette and a
// footprint; the weapon id keeps armory, FX, animation fallback and saves stable.
import {WEAPONS} from './combat-core.js';

const shape=(id,action,name,short,pose,windup,active,recovery,range,degrees,damage,cost,cooldown,width=0,contactFrom=.43,contactTo=.79,hitWindows=null)=>{
 const move={id,action,name,short,pose,windup,active,recovery,range,angle:degrees*Math.PI/180,
  minRange:0,width,damage,cost,cooldown,contactFrom,contactTo,duration:windup+active+recovery};
 if(hitWindows)move.hitWindows=Object.freeze(hitWindows.map(w=>Object.freeze(w)));
 return Object.freeze(move);
};
const original=(id,action,name,short)=>Object.freeze({...WEAPONS[id],action,name,short});
export const FORGE_MOVES=Object.freeze({
 rivet:Object.freeze([
  original('rivet','rivet-sweep','Draw Sweep','Sweep'),
  shape('rivet','rivet-cleave','Vertical Cleave','Cleave','slash',.39,.14,.34,2.18,36,32,22,.06,0,.42,.76),
  shape('rivet','rivet-return','Rising Return','Rising','lift',.22,.16,.34,1.98,67,22,17,.05,0,.46,.78),
 ]),
 anvil:Object.freeze([
  original('anvil','anvil-drop','Die Drop','Drop'),
  shape('anvil','anvil-ram','Piston Ram','Ram','ram',.44,.16,.42,2.54,31,34,26,.07,.58,.52,.79),
  shape('anvil','anvil-upper','Foundry Lift','Lift','lift',.49,.17,.48,2.12,56,40,29,.08,0,.51,.80),
 ]),
 survey:Object.freeze([
  original('survey','survey-thrust','Gauge Thrust','Thrust'),
  shape('survey','survey-rake','Wide Rake','Rake','sweep',.46,.17,.35,2.55,71,25,23,.06,0,.41,.80),
  shape('survey','survey-jab','Counter Check','Check','check',.20,.13,.29,1.87,53,18,14,.04,.77,.49,.81),
 ]),
 weavers:Object.freeze([
  original('weavers','weavers-cross','Cross Cut','Cross'),
  shape('weavers','weavers-shear','Scissor Shear','Shear','paired',.31,.15,.32,1.83,48,28,20,.06,0,.51,.82),
  shape('weavers','weavers-double','Double Sweep','Double','paired',.24,.43,.32,1.73,61,12,22,.06,0,.13,.83,[[.13,.29],[.64,.83]]),
 ]),
 aegis:Object.freeze([
  original('aegis','aegis-shove','Gate Shove','Shove'),
  shape('aegis','aegis-swipe','Rim Swipe','Swipe','sweep',.27,.16,.32,1.94,74,22,17,.05,0,.44,.78),
  shape('aegis','aegis-drop','Bulwark Drop','Drop','slam',.52,.16,.48,2.03,45,38,28,.08,0,.55,.83),
 ]),
});
export const forgeMoveFor=(id,slot=0)=>(FORGE_MOVES[id]??FORGE_MOVES.rivet)[slot]??(FORGE_MOVES[id]??FORGE_MOVES.rivet)[0];
