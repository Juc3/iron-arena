// One scripted, non-damaging exchange. The duel owns actual contact.
import {ENEMY_MOVES} from './combat-core.js';

const rail=ENEMY_MOVES.trunnion.find(m=>m.id==='trunnion-rail'), cue=.65;
export const RAIL_DRILL=Object.freeze({
  move:rail,enemy:'trunnion',weapon:'survey',equipment:'lantern-glaive',gap:3,cue,clear:rail.width+.02,
  limit:cue+rail.duration+.15
});
const EPS=1e-8;

export function createRailDrill(){
  return {phase:'ready',result:null,elapsed:0,attack:false,recoverySeen:false,
    sampled:false,side:0,unsafe:false,wouldHit:false,timingDodge:false};
}

function finish(state,result){
  state.phase='done';state.result=result;return state;
}

// Tick once at the fixed simulation rate, after collision. active is the
// scripted rail frame's canHit; offset is signed perpendicular distance. Hit
// must be a confirmed Lantern Glaive contact on this Trunnion, not button input.
export function stepRailDrill(state,{dt,offset=0,active=false,threat=null,hit=false,recovering=false}={}){
  if(!Number.isFinite(dt)||dt<0)throw new RangeError('Expected a finite nonnegative timestep');
  state.attack=false;
  if(state.phase==='done')return state;
  state.elapsed+=dt;
  if(state.phase==='ready'&&state.elapsed+EPS>=RAIL_DRILL.cue){
    state.phase='cue';state.attack=true;
  }
  if(state.phase==='ready')return state;
  if(active){
    const side=Number.isFinite(offset)&&Math.abs(offset)+EPS>=RAIL_DRILL.clear?Math.sign(offset):0;
    state.sampled=true;
    if(!side||(state.side&&side!==state.side))state.unsafe=true;
    if(side&&!state.side)state.side=side;
    if(threat==='would-hit')state.wouldHit=true;
    if(threat==='dodged')state.timingDodge=true;
  }
  if(recovering){
    state.recoverySeen=true;state.phase='return';
    if(state.wouldHit)return finish(state,'would-hit');
    if(!state.sampled||state.unsafe||state.timingDodge)
      return finish(state,state.timingDodge?'timing-dodge':'not-a-sidestep');
    if(hit)return finish(state,'pass');
  }else if(state.recoverySeen){
    return finish(state,'no-return-hit');
  }
  if(state.elapsed+EPS>=RAIL_DRILL.limit)
    return finish(state,state.wouldHit?'would-hit':state.recoverySeen?'no-return-hit':'interrupted');
  return state;
}

export function railDrillText(state){
  if(state.phase==='done')return ({
    pass:'Clean sidestep and Glaive hit in recovery. Try again?',
    'would-hit':'Guide Rail would have hit. No health lost. Try again?',
    'timing-dodge':'Timing dodge. Try clearing the rail with a sidestep.',
    'not-a-sidestep':'No hit, but you did not clear the side of the rail. Try again?',
    'no-return-hit':'Clean sidestep. The Glaive did not connect before recovery ended. Try again?',
    interrupted:'Drill interrupted. Try again?'
  })[state.result];
  if(state.phase==='return')return 'Rail clear. Land the Glaive before Trunnion recovers.';
  return state.phase==='cue'?'Guide Rail winding up. Step left or right, then return with the Glaive.':'Guide Rail vs Lantern Glaive · 3 m · Practice: no health loss.';
}
