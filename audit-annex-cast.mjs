import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {ANNEX_CAST,createAnnexCast,requestAnnexCast,stepAnnexCast,resetAnnexCast,cancelAnnexCast,annexCastStatus,makeAnnexMarker} from './dist/annex-cast.js';

const {windup,lifetime}=ANNEX_CAST, s=createAnnexCast();
assert(requestAnnexCast(s));assert(!requestAnnexCast(s));
assert.equal(s.charges,2);
stepAnnexCast(s,{x:0,z:0});
for(let i=1;i<windup-1;i++)stepAnnexCast(s,{x:i,z:2});
assert.equal(s.phase,'windup');assert.equal(s.charges,2);assert.equal(s.x,windup-2);
assert.equal(stepAnnexCast(s,{x:.7,z:-.4,rolling:true}),'canceled');
assert.equal(s.charges,2);assert.equal(s.phase,'ready');assert.match(annexCastStatus(s),/no charge spent/);
assert(requestAnnexCast(s));
for(let i=0;i<windup-1;i++)assert.equal(stepAnnexCast(s,{x:i,z:1}),'');
assert.equal(stepAnnexCast(s,{x:5,z:6}),'committed');assert.equal(s.charges,1);
assert.equal(s.phase,'marked');assert(!requestAnnexCast(s));
for(let i=0;i<lifetime-1;i++)stepAnnexCast(s,{x:9,z:10,rolling:true});
assert.deepEqual([s.x,s.z,s.phase],[5,6,'marked']);
stepAnnexCast(s,{x:9,z:10});assert.equal(s.phase,'ready');
assert(requestAnnexCast(s));for(let i=0;i<windup;i++)stepAnnexCast(s,{x:0,z:0});
assert.equal(s.charges,0);
assert(!cancelAnnexCast(s));stepAnnexCast(s,{active:false});assert.equal(s.phase,'spent');assert(!requestAnnexCast(s));
resetAnnexCast(s);assert.equal(s.charges,2);assert.equal(s.phase,'ready');
assert(requestAnnexCast(s));stepAnnexCast(s,{active:false});stepAnnexCast(s,{x:0,z:0});assert.equal(s.phase,'ready');

function replay(fps){
 const f=createAnnexCast(), out=[];let tick=0,accum=0;
 for(let frame=0;frame<fps*4;frame++){
  // Replay determinism: inputs belong to simulation ticks, not draw cadence.
  accum+=60;
  while(accum>=fps){
   accum-=fps;
   if([3,16,140].includes(tick))requestAnnexCast(f);
   const event=stepAnnexCast(f,{x:tick*.05,z:-tick*.02,rolling:tick===8});
   if(event)out.push([tick,event,f.charges,f.x,f.z]);
   tick++;
  }
 }
 return {out,tick,f};
}
assert.deepEqual(replay(30),replay(60));assert.deepEqual(replay(120),replay(60));
assert.equal(replay(60).out.filter(e=>e[1]==='committed').length,2);
const scene=new T.Scene(),marker=makeAnnexMarker(T,scene),mesh=scene.getObjectByName('Annex harmless cast stamp');
assert.equal(scene.children.length,1);assert(!mesh.visible);
for(let i=0;i<360;i++){
 marker.draw({phase:'marked',x:1,z:-2,ticks:i%lifetime},{reduced:true});
 assert.equal(mesh.material.opacity,.86);assert.deepEqual(mesh.position.toArray(),[1,0,-2]);assert.equal(mesh.scale.x,1);
}
marker.draw({phase:'marked',x:1,z:0,ticks:4},{visible:false});assert(!mesh.visible);
marker.clear();assert(!mesh.visible);
console.log('PASS harmless Annex CAST: two charges, move-to-commit anchoring, Roll arbitration, stale-state clear, 30/60/120 frame replay and one static Reduce Motion marker.');
