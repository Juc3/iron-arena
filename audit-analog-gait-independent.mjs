// Independent measured analog joystick → movement → animation pipeline.
// Import a temporary candidate optionally, otherwise exercise exact runtime.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createState,step,TOP_SPEED} from './dist/motion.js';
import {isoAxes} from './dist/isometric.js';
const {locomotionBlend,makeGait,buildFootIK,applyGroundedArt}=await import(process.argv[2]||'./dist/foot-gait.js');
assert(typeof locomotionBlend==='function');
const game=await readFile('./dist/game.js','utf8'),start=game.indexOf('function stickAxis('),end=game.indexOf('function dragStick',start);
assert(start>=0&&end>start);
const stickAxis=new Function(game.slice(start,end)+'\nreturn stickAxis;')();
const axis=radial=>{const s=stickAxis(0,-radial*36,36);return isoAxes(s.x,s.z,0);};
const near=(a,b,t)=>Math.abs(a-b)<t,dt=1/60,p=new T.Vector3(),q=new T.Quaternion(),wanted=new T.Vector3();
const tiers=['standard','ultra'],radii=[0,.1,.13,.2,.3,.45,.55,.65,.75,.85,.9,1,1.2],rows=[];
const med=a=>{const s=[...a].sort((a,b)=>a-b);return s[Math.floor(s.length/2)]??0;};
for(const tier of tiers){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,asset),solve=buildFootIK(T,hero.rig);
 const apply=(s,g)=>{hero.group.position.set(s.x,0,s.z);hero.group.rotation.y=s.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:g.contactPhase,move:g.move,grounded:true,strideBalance:true});solve(g,s.heading,applyGroundedArt(hero.rig,g));};
 for(const radial of radii){
  const a=axis(radial),expected=TOP_SPEED*Math.max(0,Math.min(1,(radial-.13)/.87));
  const s=createState(),control=createState(),gait=makeGait(),g=gait.data;s.x=s.z=s.heading=control.x=control.z=control.heading=0;gait.reset(s);
  const landings=[],rootSamples=[];let prevLanding=0,lastZ,peakLift=0,error=0;
  for(let i=0;i<480;i++){
   const oldX=s.x,oldZ=s.z,before=g.landings;
   step(s,a,dt,Infinity);step(control,a,dt,Infinity);gait.step(s,dt,s.x-oldX,s.z-oldZ,false,false,Infinity);assert.deepEqual(s,control);apply(s,g);
   if(i<180)continue;
   rootSamples.push(Math.hypot(s.x-oldX,s.z-oldZ)/dt);
   if(g.landings!==before){prevLanding++;if(lastZ!==undefined)landings.push(s.z-lastZ);lastZ=s.z;}
   for(const leg of hero.rig.legs){const f=g.feet.find(x=>x.side===leg.s);leg.ankle.getWorldPosition(p);error=Math.max(error,p.distanceTo(wanted.set(f.x,.163+f.y,f.z)));peakLift=Math.max(peakLift,p.y-.163);}
  }
  const observed=med(rootSamples),blend=locomotionBlend(g.carryPace??g.move);
  assert(near(expected,observed,1e-9));assert(error<.005);assert(near(blend.walk+blend.jog+blend.run,1,1e-12));
  if(radial<=.13)assert.equal(prevLanding,0);
  rows.push({tier,radial,expected,observed,pace:g.move,blend,step:med(landings),landings:prevLanding,peakLift,error});
 }
 const s=createState(),gait=makeGait(),g=gait.data;s.x=s.z=s.heading=0;gait.reset(s);
 let maxWeightStep=0,maxRampWeightStep=0,peakWeightTick=0,maxAnkleStep=0,maxJointStep=0,maxError=0,oldBlend=null,prevP=new Map(),prevQ=new Map(),blockedBefore;
 for(let i=0;i<1080;i++){
  const radial=i<240?i/240:i<480?(480-i)/240:i<960?1:0;
  const a=axis(radial),oldX=s.x,oldZ=s.z;
  step(s,a,dt,12);gait.step(s,dt,s.x-oldX,s.z-oldZ,false,false,12);apply(s,g);
  const blend=locomotionBlend(g.carryPace??g.move);
  if(oldBlend){const delta=Math.max(...Object.keys(blend).map(k=>Math.abs(blend[k]-oldBlend[k])));if(delta>maxWeightStep){maxWeightStep=delta;peakWeightTick=i;}if(i<480)maxRampWeightStep=Math.max(maxRampWeightStep,delta);}
  oldBlend=blend;
  for(const leg of hero.rig.legs){
   const f=g.feet.find(x=>x.side===leg.s);leg.ankle.getWorldPosition(p);maxError=Math.max(maxError,p.distanceTo(wanted.set(f.x,.163+f.y,f.z)));
   if(prevP.has(leg.s))maxAnkleStep=Math.max(maxAnkleStep,p.distanceTo(prevP.get(leg.s)));prevP.set(leg.s,p.clone());
   for(const k of ['thigh','knee','ankle']){leg[k].getWorldQuaternion(q);const id=leg.s+k;if(prevQ.has(id))maxJointStep=Math.max(maxJointStep,q.angleTo(prevQ.get(id)));prevQ.set(id,q.clone());}
  }
  if(i===920)blockedBefore=g.landings;
  if(i===959){assert.equal(g.landings,blockedBefore,'footsteps while joystick held at perimeter');assert(g.move<1e-6&&g.active===null,'wall keeps running animation');}
 }
 assert(maxRampWeightStep<.15&&maxAnkleStep<.18&&maxJointStep<.32&&maxError<.005,'analog transition error '+JSON.stringify({tier,maxWeightStep,maxRampWeightStep,peakWeightTick,maxError,maxAnkleStep,maxJointStep}));
 console.log(JSON.stringify({tier,transition:{maxWeightStep,maxRampWeightStep,peakWeightTick,maxAnkleStep,maxJointStep,maxError,blockedLandings:g.landings-blockedBefore}}));
}
for(const tier of tiers){const a=rows.filter(r=>r.tier===tier),pick=(r)=>a.find(x=>x.radial===r);
 assert(pick(.3).blend.walk>.9&&pick(.55).blend.jog>.75&&pick(1).blend.run>.99);
 assert(pick(.3).step<pick(.55).step&&pick(.55).step<pick(1).step);
}
console.log(JSON.stringify({rows},null,2));
