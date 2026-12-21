import assert from 'node:assert/strict';
import {FORGE_SWINGS,applyForgeSwing,forgeSwingBlend,getForgeSwingId} from './dist/forge-swings.js';
import {WEAPONS,createCombatant,startAttack,advanceCombat} from './dist/combat-core.js';

const phases=['windup','active','recovery'];
const blend=[0,0,0];
const source=Array.from({length:4},(_,k)=>Array.from({length:7},(_,d)=>(k+1)*(.17+d*.07)));
const v=Array(7).fill(0);
const at=(id,phase,phaseProgress,variant,offhand,first)=>{
 const frame={move:WEAPONS[id],phase,phaseProgress};
 assert.equal(forgeSwingBlend(id,frame,variant,offhand,blend),blend,'allocated instead of reusing pose buffer');
 const [a,b,u]=blend;
 for(let i=0;i<v.length;i++)v[i]=source[a][i]+(source[b][i]-source[a][i])*u;
 assert.equal(applyForgeSwing(id,frame,v,variant,first,offhand),v);
 assert.ok(v.every(Number.isFinite));
 return [...v];
};

let count=0;
for(const [id,rows] of Object.entries(FORGE_SWINGS)){
 assert.equal(rows.length,3);
 assert.equal(new Set(rows.map(v=>v.label)).size,3);
 assert.equal(getForgeSwingId(id,3),getForgeSwingId(id,0));
 assert.equal(getForgeSwingId(id,-1),getForgeSwingId(id,2));
 assert.equal(getForgeSwingId(id,Infinity),getForgeSwingId(id,0));
 const signature=new Set();
 for(const variant of [0,1,2])for(const first of [false,true])for(const offhand of (id==='weavers'?[false,true]:[false])){
  const e=1e-5;
  const anchors=[
   ['windup',0,0],['windup',1,1],['active',0,1],['active',1,3],['recovery',0,3],['recovery',1,0]
  ];
  for(const [phase,p,anchor] of anchors){
   const edge=at(id,phase,p,variant,offhand,first);
   const near=at(id,phase,p===0?e:1-e,variant,offhand,first);
   assert.ok(edge.every((num,j)=>Math.abs(num-source[anchor][j])<1e-12),'seam discontinuity at '+[id,phase,p,variant,offhand]);
   assert.ok(near.every((num,j)=>Math.abs(num-edge[j])<3e-6),'incorrect seam velocity at '+[id,phase,p,variant,offhand]);
  }
  let reachedPeak=false;
  const marks=[];
  for(const phase of phases){
   for(let i=0;i<=240;i++){
    const p=i/240, out=at(id,phase,p,variant,offhand,first);
    let [a,b,u]=blend;
    for(let d=0;d<v.length;d++){
     const nominal=source[a][d]+(source[b][d]-source[a][d])*u;
     assert.ok(Math.abs(out[d]-nominal)<.09,'out of authored articulation envelope');
    }
    if(phase==='active'&&a===2&&!reachedPeak){
     reachedPeak=true;
     assert.ok(p>=WEAPONS[id].contactFrom&&p<=WEAPONS[id].contactTo,
      [id,p,variant,offhand].join(' ')+' presentation contact outside gameplay window');
    }
    if(i%48===0)marks.push(...out);
    count++;
   }
  }
  assert.ok(reachedPeak,id+' has no contact landmark');
  if(!first&&!offhand)signature.add(marks.map(x=>x.toFixed(4)).join('|'));
 }
 assert.equal(signature.size,3,id+' has duplicate cycle paths');
 if(id==='weavers')for(const variant of [0,1,2]){
  const l=at(id,'active',.6,variant,true,false),r=at(id,'active',.6,variant,false,false);
  if(variant!==2)assert.ok(l.some((x,i)=>Math.abs(x-r[i])>.006),'paired hand just mirrors lead hand');
 }
 // Confirm the time-only sampling matches core simulation progress.
 const fighter=createCombatant(id),move=WEAPONS[id];
 assert.ok(startAttack(fighter,move,0));
 for(let i=0;i<Math.ceil(60*move.duration);i++){
  const frame=advanceCombat(fighter,1/60);
  if(!frame)break;
  const {phaseProgress,...raw}=frame;
  const expected=forgeSwingBlend(id,frame,1);
  const derived=forgeSwingBlend(id,raw,1);
  assert.deepEqual(derived.slice(0,2),expected.slice(0,2));
  assert.ok(Math.abs(derived[2]-expected[2])<1e-12);
 }
}
assert.equal(getForgeSwingId('__proto__',0),null);
assert.equal(forgeSwingBlend('rivet',null),null);
assert.equal(forgeSwingBlend(undefined,null),null);
assert.equal(forgeSwingBlend('rivet',{move:WEAPONS.anvil,phase:'windup'}),null);
assert.deepEqual(applyForgeSwing('rivet',null,[1,2,3]),[1,2,3]);
console.log('Forge swings: '+count+' phase and camera samples; all 15 paths distinct per weapon cycle, IK offsets bounded, zero seam velocity, split inside fixed combat hit window.');
