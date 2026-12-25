// Original Foundry protocols, intentionally separate from target selection.
import {MAX_STAMINA} from './motion.js';
export const SPELLS=Object.freeze({
 arc:Object.freeze({name:'Arc Lance',cost:31,windup:.36,cooldown:3.3,reach:7.2,damage:15,description:'Launch a straight bolt at the locked machine. It can miss.'}),
 flux:Object.freeze({name:'Flux Pin',cost:13,windup:.28,cooldown:4.2,reach:5,description:'Slow the locked machine’s approach. Your next melee hit clears the mark and returns reserve.'}),
 shell:Object.freeze({name:'Temper Shell',cost:23,windup:.32,cooldown:5.5,reach:0,description:'Brace for one hit. Reduces damage for 2.8 seconds; does not block or heal.'})
});
export const spellId=id=>Object.hasOwn(SPELLS,id)?id:'arc';
export const makeSpellState=()=>({pending:null,bolt:null,mark:null,shell:0,cooldown:0});
export const spellMode=mode=>mode==='combat'||mode==='endless';
const live=m=>!!m?.actor.hp;
const within=(p,m,range)=>Math.hypot(m.target.x-p.x,m.target.z-p.z)<=range;
export function requestSpell(s,id,p,m,locked,busy){
 const spec=SPELLS[id],target=spec.reach?m:null;
 if(busy||s.pending)return 'Wait for the current action';
 if(s.cooldown>0)return 'Protocol recharging';
 if(p.stamina<spec.cost)return 'Not enough reserve';
 if(spec.reach&&(!live(m)||locked!==m.target))return 'Lock a live machine first';
 if(spec.reach&&!within(p,m,spec.reach))return 'Target is out of cast range';
 s.pending={id,target,left:spec.windup};return null;
}
export function stepSpell(s,p,m,dt,locked=m?.target){
 s.cooldown=Math.max(0,s.cooldown-dt);s.shell=Math.max(0,s.shell-dt);
 if(s.mark&&(!live(m)||s.mark.target!==m||(s.mark.left-=dt)<=0))s.mark=null;
 if(s.bolt){
  const b=s.bolt,span=Math.min(b.left,18*dt);
  if(!live(m)||m!==b.target)s.bolt=null;
  else{
   const x=m.target.x-b.x,z=m.target.z-b.z;
   const r=Math.max(0,Math.min(span,x*b.dx+z*b.dz));
   b.x+=b.dx*span;b.z+=b.dz*span;b.left-=span;
   if(Math.hypot(x-b.dx*r,z-b.dz*r)<=(m.collider?.radius??.55)){
    s.bolt=null;return {kind:'hit',damage:SPELLS.arc.damage};
   }
   if(b.left<=0)s.bolt=null;
  }
 }
 const c=s.pending;if(!c)return null;
 const spec=SPELLS[c.id];
 if(c.target&&(!live(m)||m!==c.target||locked!==m.target||!within(p,m,spec.reach))){s.pending=null;return {kind:'lost'};}
 c.left-=dt;if(c.left>0)return null;
 s.pending=null;if(p.stamina<spec.cost)return {kind:'lost'};
 p.stamina-=spec.cost;s.cooldown=spec.cooldown;
 if(c.id==='shell')s.shell=2.8;
 if(c.id==='flux')s.mark={target:m,left:3.8};
 if(c.id==='arc'){
  const x=m.target.x-p.x,z=m.target.z-p.z,d=Math.max(.001,Math.hypot(x,z));
  s.bolt={x:p.x,z:p.z,dx:x/d,dz:z/d,left:spec.reach+.2,target:m};
 }
 return {kind:'cast',id:c.id};
}
export function redeemFlux(s,m,p,cost){
 if(!s.mark||s.mark.target!==m)return 0;
 s.mark=null;
 const refund=Math.min(8,Math.ceil(cost*.35),Math.max(0,MAX_STAMINA-p.stamina));p.stamina+=refund;return refund;
}
export function guardedHit(s,frame){
 return s.shell>0&&frame?.canHit?{...frame,move:{...frame.move,damage:Math.ceil(frame.move.damage*.5)}}:frame;
}
