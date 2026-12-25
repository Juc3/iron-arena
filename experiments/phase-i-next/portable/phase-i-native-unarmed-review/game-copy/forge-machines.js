// Kinematic choreography for the ten fictional machine attacks. The visible
// mechanism trails its own chassis, while the hazard stencil stays authoritative.
// Cues are continuous across windup/active/recovery and never change hit windows.
import {chassisPhysics} from './forge-physics.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const q=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10);};
// [windup hold, release peak, return bias, load, follow-through, lateral bias]
const profile=Object.freeze({
 'rook-nod': [.19,.46,.12,.90,.88,.025],
 'rook-sweep': [.10,.52,.16,.97,.73,.055],
 'kilnback-stamp': [.23,.54,.24,1,.99,.00],
 'kilnback-vent': [.12,.44,.20,.83,.66,.019],
 'loomstalker-snip': [.04,.39,.05,.87,.73,.059],
 'loomstalker-thread': [.14,.46,.08,.72,.90,.018],
 'trunnion-rail': [.19,.46,.00,.92,.85,.00],
 'trunnion-spade': [.15,.49,.18,.90,.76,.026],
 'ray-sweep': [.09,.54,.12,.83,.75,.073],
 'ray-fold': [.06,.42,.10,.93,.87,.038],
});
export function sampleMachineMotion(id,frame,out){
 const c=chassisPhysics(id),p=profile[frame.move.id]??profile['trunnion-rail'];
 const [hold,peak,bias,loadGain,followGain,bank]=p;
 const u=clamp(Number.isFinite(frame.phaseProgress)?frame.phaseProgress:0);
 const wind=frame.phase==='windup',hit=frame.phase==='active',recovery=frame.phase==='recovery';
 const follow=recovery?1-q(u*(1-bias)+u*u*bias):1;
 const settle=recovery?follow:1;
 const drive=hit?q(u/peak):recovery?1:0;
 // One coherent gather/release/return. No movement beyond the calibrated
 // mechanism pose envelope, and no random/per-frame authored clocks.
 out.load=loadGain*(wind?q((u-hold)/(1-hold)):hit?1-q(u/Math.max(.15,peak*.79)):0);
 out.drive=drive*followGain;
 out.settle=settle;
 out.power=drive*settle;
 out.body=out.power*bank*(c.mass>.95?1:.88);
 return out;
}
