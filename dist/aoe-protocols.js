import {SPELLS,spellId,makeSpellState,requestSpell,stepSpell} from './combat-spells.js';
export const AOE_SPELLS=Object.freeze({
 sparks:Object.freeze({name:'Arc Moths',cost:28,windup:.42,cooldown:4.6,reach:0,duration:1.8,damage:12,maxHits:2,rearm:.72,gesture:'arc',description:'Release eight roaming electrical glyphs that spread through nearby space. No lock required; up to two contacts.'}),
 waltz:Object.freeze({name:'Furnace Waltz',cost:27,windup:.40,cooldown:4.2,reach:0,duration:1.5,damage:9,maxHits:3,rearm:.44,gesture:'flux',description:'Weapon ability: molten sectors orbit you twice as you move. Up to three contacts; not a physical spin or a guard.'}),
 halo:Object.freeze({name:'Kiln Halo',cost:30,windup:.38,cooldown:4.0,reach:0,duration:1.05,damage:18,maxHits:1,rearm:Infinity,gesture:'shell',description:'An expanding forge-light ring pulses out from your casting point. One contact as its rim reaches a machine.'})
});
export const ALL_SPELLS=Object.freeze({...SPELLS,...AOE_SPELLS});
export const allSpellId=id=>Object.hasOwn(ALL_SPELLS,id)?id:'arc';
export const AOE_SPARKS=8,SPARK_RADIUS=.22,WALTZ_RADIUS=2.45,WALTZ_HALF_ARC=Math.PI*.31;
export const AOE_BOUND=17.35;
const PI2=2*Math.PI,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const live=m=>!!m?.actor?.hp;
const isAoe=id=>Object.hasOwn(AOE_SPELLS,id);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const makeAllSpellState=()=>({...makeSpellState(),aoe:null,aoeSerial:0,legacyVisual:{pending:null,bolt:null,mark:null,shell:0}});
export function visualSpellPending(pending){
 if(!pending||!isAoe(pending.id))return pending;
 const a=AOE_SPELLS[pending.id],v=pending.visual??{id:a.gesture,left:0};
 v.left=SPELLS[a.gesture].windup*clamp(pending.left/a.windup,0,1);return v;
}
export function legacyVisualState(s){const v=s.legacyVisual;v.bolt=s.bolt;v.mark=s.mark;v.shell=s.shell;v.pending=visualSpellPending(s.pending);return v;}
export function cancelAoe(s){s.aoe=null;if(isAoe(s.pending?.id))s.pending=null;}
export function requestAllSpell(s,id,p,m,locked,busy,options=null){
 id=allSpellId(id);
 if(!isAoe(id))return requestSpell(s,spellId(id),p,m,locked,busy);
 const spec=AOE_SPELLS[id];
 if(busy||s.pending)return 'Wait for the current action';
 if(s.cooldown>0||s.aoe)return 'Protocol recharging';
 if(p.stamina<spec.cost)return 'Not enough reserve';
 s.pending={id,target:null,left:spec.windup,palette:typeof options?.equipment==='string'?options.equipment:null,...(Number.isFinite(options?.arenaBound)&&options.arenaBound>0?{bound:options.arenaBound}:{}),visual:{id:spec.gesture,left:SPELLS[spec.gesture].windup}};return null;
}
// Deterministic virtual glyph tracks: same path in simulation and rendering.
// Mirror any beyond-ring sample radially at the arena visual boundary.
export function sparkAt(a,i,t,out){
 const r=.24+clamp(t,0,a.duration)*3.3;
 const angle=a.phase+i*PI2/AOE_SPARKS+(i%2?-1:1)*.29*Math.sin(t*6+i*1.4);
 let x=a.x+r*Math.sin(angle),z=a.z+r*Math.cos(angle);
 const bound=Number.isFinite(a.bound)&&a.bound>0?a.bound:AOE_BOUND;
 const d=Math.hypot(x,z);if(d>bound){const q=Math.max(0,2*bound-d)/d;x*=q;z*=q;}
 out.x=x;out.z=z;return out;
}
export const waltzAngle=(a,t)=>a.phase+PI2*2*clamp(t/a.duration,0,1);
export const haloRadius=(a,t)=>.24+4.05*clamp(t/a.duration,0,1);
export const haloWidth=r=>r*.14;
const nearSegment=(x,z,a,b,r)=>{
 const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz,u=dd?clamp(((x-a.x)*dx+(z-a.z)*dz)/dd,0,1):0;
 return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)<=r;
};
const pointA={x:0,z:0},pointB={x:0,z:0};
function mayHit(a,p,m,old,age){
 if(!live(m)||m!==a.target)return false;
 const x=m.target.x,z=m.target.z,r=m.collider?.radius??.55;
 if(a.id==='sparks'){
  for(let i=0;i<AOE_SPARKS;i++)if(nearSegment(x,z,sparkAt(a,i,old,pointA),sparkAt(a,i,age,pointB),r+SPARK_RADIUS))return true;
  return false;
 }
 const dx=x-(a.id==='waltz'?p.x:a.x),dz=z-(a.id==='waltz'?p.z:a.z),d=Math.hypot(dx,dz);
 if(a.id==='halo'){
  const r0=haloRadius(a,old),r1=haloRadius(a,age);
  return d+r>=r0-haloWidth(r0)&&d-r<=r1+haloWidth(r1);
 }
 if(d-r>WALTZ_RADIUS)return false;
 const midpoint=(waltzAngle(a,old)+waltzAngle(a,age))/2,delta=(waltzAngle(a,age)-waltzAngle(a,old))/2;
 const allowance=d<=r?Math.PI:Math.asin(Math.min(1,r/d));
 return Math.abs(wrap(Math.atan2(dx,dz)-midpoint))<=WALTZ_HALF_ARC+delta+allowance;
}
function stepAoe(s,p,m,dt){
 const a=s.aoe;if(!a)return null;
 if((a.target&&m!==a.target)||(a.target&&!live(m))||(!a.target&&live(m))){s.aoe=null;return null;}
 const spec=AOE_SPELLS[a.id],old=a.age,age=Math.min(a.duration,old+dt);a.age=age;
 if(a.id==='waltz'){a.x=p.x;a.z=p.z;}
 let hit=null;
 if(a.hits<spec.maxHits&&age+a.epsilon>=a.nextHit&&mayHit(a,p,m,old,age)){
  a.hits++;a.nextHit=age+spec.rearm;hit={kind:'hit',id:a.id,damage:spec.damage};
 }
 if(age>=a.duration-a.epsilon)s.aoe=null;
 return hit;
}
export function stepAllSpell(s,p,m,dt,locked=m?.target){
 const c=s.pending;
 if(!c||!isAoe(c.id)){
  // Run existing spells exactly, retaining their original event shape.
  return stepSpell(s,p,m,dt,locked)??stepAoe(s,p,m,dt);
 }
 // Old cooldown, shell and marker clocks still advance while a new
 // protocol winds up; a new id must never enter the legacy spell table.
 s.pending=null;const legacy=stepSpell(s,p,m,dt,locked);s.pending=c;
 if(legacy)return legacy;
 c.left-=dt;if(c.left>1e-9)return null;
 s.pending=null;const spec=AOE_SPELLS[c.id];
 if(p.stamina<spec.cost)return {kind:'lost'};
 p.stamina-=spec.cost;s.cooldown=spec.cooldown;s.aoeSerial++;
 s.aoe={id:c.id,palette:c.palette,target:live(m)?m:null,age:0,duration:spec.duration,x:p.x,z:p.z,...(Number.isFinite(c.bound)?{bound:c.bound}:{}),phase:(Number.isFinite(p.heading)?p.heading:0)+s.aoeSerial*.381966,hits:0,nextHit:0,epsilon:1e-9};
 return {kind:'cast',id:c.id};
}
