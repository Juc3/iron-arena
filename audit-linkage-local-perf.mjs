import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
async function fixture(root){
 const get=f=>import(pathToFileURL(resolve(root,'dist',f)).href);
 const [T,loader,roster,runtime,links,poseLib,props,moves,combos,charges,motion,dodge]=await Promise.all(['vendor/three.module.min.js','vendor/addons/loaders/GLTFLoader.js','roster-assets.js','roster-runtime.js','hero-linkages.js','combat-pose.js','combat-art.js','forge-moves.js','forge-combos.js','forge-charge.js','motion.js','forge-dodge-rig.js'].map(get));
 const reader=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const asset=await roster.readRosterAsset(new loader.GLTFLoader(),'praetor',reader,'standard'),hero=runtime.makeFoundryHero(T,asset),actor=new T.Group();actor.add(hero.group);
 const linked=links.makeHeroLinkages(T,hero),pose=poseLib.makeCombatPose(T,hero.rig,props.createArmament,props.poseArmamentDetail);
 const [cylinders,louvers]=linked.group.children,base=Object.values(moves.FORGE_MOVES).flat(),all=[...base,...base.map(m=>combos.forgeFollowupFor(m.action).move),...Object.keys(moves.FORGE_MOVES).map(k=>charges.forgeChargedMoveFor(k))],cases=[];
 for(let i=0;i<60;i++)cases.push({t:i/60,pace:i/59,heading:i*.22});
 for(const m of all)for(const variant of [0,1,2])for(const phase of ['windup','active','recovery'])for(let i=0;i<=8;i++)cases.push({m,variant,phase,p:i/8,t:i/60,pace:i%2*.6,heading:i*.36});
 for(const roll of Object.values(motion.DIRECTIONAL_ROLLS).flat())for(let i=0;i<=30;i++)cases.push({roll,p:i/30,t:i/60,pace:0,heading:1.1});
 let total=0,counting=false;const orig=T.Object3D.prototype.updateWorldMatrix;
 T.Object3D.prototype.updateWorldMatrix=function(...a){if(counting)total++;return orig.apply(this,a)};
 function update(c){
  actor.rotation.set(.12*Math.sin(c.t),c.heading,.045*Math.cos(c.t));actor.position.set(2+.07*c.pace,.05,-1);actor.scale.set(1.03,.98,1.02);
  hero.pose({time:c.t,phase:c.t*6,move:c.pace,roll:c.roll?.p});
  if(c.roll){const r=motion.rollPose(.68*c.p,c.roll);hero.pose({roll:r.u,time:c.t});dodge.applyForgeDodgeRig(hero.rig,r);actor.rotation.x=r.angle;actor.rotation.z=r.bank;pose.draw({visible:false});}
  else if(c.m){pose.equip(c.m.id);pose.draw({frame:{move:c.m,phase:c.phase,phaseProgress:c.p,presentationVariant:c.variant},time:c.t,move:c.pace});}
  else pose.draw({visible:false});
  const pre=performance.now();counting=true;linked.update();counting=false;return performance.now()-pre;
 }
 function test(){let wall=0;total=0;const result=[];for(const c of cases){wall+=update(c);result.push(...cylinders.instanceMatrix.array,...louvers.instanceMatrix.array);}return {calls:total,wall,result,poseCount:cases.length};}
 function bench(){
  // Pose exact same visible assembly repeatedly to isolate linkage update.
  const result=[],subset=cases.filter((_,i)=>i%41===0);
  for(let trial=0;trial<6;trial++){let n=0,wall=0,cpu=0;for(const c of subset){update(c);const before=process.cpuUsage(),t=performance.now();for(let i=0;i<40;i++){linked.update();n++;}const usage=process.cpuUsage(before);wall+=performance.now()-t;cpu+=(usage.user+usage.system)/1000;}result.push({n,wall,cpu});}
  return result;
 }
 return {test,bench,close(){T.Object3D.prototype.updateWorldMatrix=orig}};
}
const a=await fixture(process.argv[2]),b=await fixture('.'),x=a.test(),y=b.test();assert.equal(x.result.length,y.result.length);
let max=0,exact=0;for(let i=0;i<x.result.length;i++){max=Math.max(max,Math.abs(x.result[i]-y.result[i]));if(x.result[i]===y.result[i])exact++;}
assert(max<2e-6,'linkage matrix drift '+max);console.log(JSON.stringify({poses:x.poseCount,components:x.result.length,exact,max,callsBefore:x.calls,callsAfter:y.calls,baseline:a.bench(),candidate:b.bench()},null,2));a.close();b.close();
