import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail,ARMAMENT_ART} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {makeIdleDirector,applyIdleArt} from './dist/hero-idles.js';
import {makeArmedIdleArt} from './dist/armed-idle-art.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {SPELLS} from './dist/combat-spells.js';
import {makeForgeChargeArt} from './dist/forge-charge-art.js';
import {checkSpatial} from './qa-mesh-containment.mjs';
import {checkArmBodyFull} from './qa-arm-body-full.mjs';
const id=process.env.READY_WEAPON??'anvil',tier=process.env.READY_TIER==='ultra'?'ultra':'standard',dt=1/60;
const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
const h=makeFoundryHero(T,asset),world=new T.Group();world.add(h.group);
const factory=process.env.SUPPORT_FACTORY?(await import(pathToFileURL(resolve(process.env.SUPPORT_FACTORY,'dist/combat-pose.js')))).makeCombatPose:makeCombatPose;
const pose=factory(T,h.rig,createArmament,poseArmamentDetail),mounts=h.group.children.slice(-2),links=makeHeroLinkages(T,h),solve=buildFootIK(T,h.rig),gait=makeGait();
const idleArt=makeArmedIdleArt(),castArt=makeForgeCastArt(),chargeArt=makeForgeChargeArt(),vec=()=>new T.Vector3();
pose.equip(id);
const dir=makeIdleDirector(0x137a73),peaks=new Map(),quiet={channel:new Float32Array(14),weight:0,action:'idle',side:1,breath:0,variant:null};
for(let i=0;i<16000;i++){
 const p=dir.update({dt:.10,active:true});if(p.variant===null)continue;
 const amp=(p.variant%32)>>3;if(amp!==0&&amp!==3)continue;
 const k=p.action+':'+p.side+':'+amp,n=Math.hypot(...p.channel);if(n>(peaks.get(k)?.norm??0))peaks.set(k,{...p,norm:n,channel:Float32Array.from(p.channel)});
}
assert.equal(peaks.size,32);
const specs=[];
for(const p of peaks.values())for(const pace of [0,.65])specs.push({kind:'idle',label:p.action+'/'+p.side+'/'+p.variant,pace,p:{...p,weight:pace?.45:1}});
for(const spell of Object.keys(SPELLS))for(const progress of [.11,.25,.40,.55,.68,.78,.9,1])for(const pace of [0,.65])specs.push({kind:'cast',label:spell+'/'+progress,spell,progress,pace});
for(const progress of [.15,.33,.55,.8,1])for(const pace of [0,.65])specs.push({kind:'charge',label:'hold/'+progress,progress,pace});
let maxGrip=0,maxPlant=0,mesh=0;const readyTrace=[];const result={old:{arm:0,prop:0},next:{arm:0,prop:0},addedArm:0,addedProp:0,byKind:{},details:[]};
function capture(spec){
 const state={x:0,z:0,heading:0};gait.reset(state);
 for(let i=0;i<62;i++){const dx=spec.pace*.013*Math.sin(i*.23),dz=spec.pace*.043;state.x+=dx;state.z+=dz;gait.step(state,dt,dx,dz,false,spec.kind!=='idle');}
 h.group.position.set(state.x,0,state.z);h.rig.hips.position.x=h.rig.hips.position.z=0;
 const g=gait.data;h.pose({phase:g.contactPhase??g.stride,move:g.move,time:.61,grounded:true,strideBalance:true});
 castArt.reset();chargeArt.reset();const cast=spec.kind==='cast'?castArt.sample({id:spec.spell,left:SPELLS[spec.spell].windup*(1-spec.progress)},{dt}):null;
 let charge=null;if(spec.kind==='charge')for(let i=0;i<45;i++)charge=chargeArt.sample({progress:spec.progress,ready:spec.progress===1},id,{dt});
 const idle=idleArt.sample(spec.p??quiet,id,{cast:cast?.active?cast:charge}),view=idle.view;
 applyIdleArt(h.rig,view);const crouch=applyGroundedArt(h.rig,g,view);
 const c=cast?.active?cast.channels:charge?.active?charge.channels:new Float64Array(17),sy=solve(g,state.heading,crouch+c[6])??0;
 h.rig.torso.rotation.x+=c[0];h.rig.torso.rotation.y+=c[1];h.rig.torso.rotation.z+=c[2];h.rig.head.rotation.x+=c[3];h.rig.head.rotation.y+=c[4];h.rig.head.rotation.z+=c[5];
 pose.draw({time:.61,move:g.move,stanceY:sy,leanX:idle.leanX+c[0],leanZ:idle.leanZ+c[2],idleLeanY:idle.leanY+(charge?.active?c[1]:0),armedIdle:idle,castArt:cast,chargeArt:charge,carryPhase:g.contactPhase??g.stride,carrySupport:g.support,carryLoad:g.load,carryLateral:g.lateral,carryForward:g.forward,carryPace:g.carryPace,carryThreat:g.carryThreat});
 links.update();h.group.updateWorldMatrix(true,true);
 const values=[];for(const node of [mounts[0],...h.rig.legs.flatMap(a=>[a.shoulder,a.elbow])])node.traverseVisible(m=>{if(m.isMesh||m===node){values.push(m.name,...m.matrixWorld.elements.map(v=>Math.round(v*1e9)/1e9));}});
 readyTrace.push({key:spec.kind+'/'+spec.label+'/'+spec.pace,digest:createHash('sha256').update(JSON.stringify(values)).digest('hex')});
 for(const side of [-1,1]){
  const a=h.rig.legs.find(v=>v.s===side),w=a.elbow.getObjectByName('combat-grip-'+(side===1?'R':'L')),station=side===1?0:ARMAMENT_ART[id].support[1],e=w.getWorldPosition(vec()).distanceTo(mounts[0].localToWorld(vec().set(0,station,0)));assert(e<.003);maxGrip=Math.max(maxGrip,e);
  const f=g.feet.find(f=>f.side===side);if(f!==g.active&&f.y<.005){const e=a.ankle.getWorldPosition(vec()).distanceTo(vec().set(f.x,.163+f.y,f.z));maxPlant=Math.max(maxPlant,e);assert(e<.04);}
 }
 const fails={arm:[],prop:null};
 for(const side of [-1,1])try{checkArmBodyFull(h.rig,side,id+' '+spec.kind+' '+spec.label+'/'+spec.pace);}catch(e){fails.arm.push({side,error:e.message});}
 try{checkSpatial(h.group,false,id,{pace:g.move,step:{phase:spec.kind,phaseProgress:spec.label},variant:0,weight:0,reaction:0,action:id+' '+spec.kind});}catch(e){fails.prop=e.message;}
 mesh++;return fails;
}

for(const spec of specs){
 const b=capture(spec),k=result.byKind[spec.kind]??{n:0,arm:0,prop:0};k.n++;
 k.arm+=b.arm.length;k.prop+=b.prop?1:0;result.byKind[spec.kind]=k;
 if(b.prop&&result.details.length<20)result.details.push({spec:spec.label,pace:spec.pace,prop:b.prop});
 if(b.arm.length&&result.details.length<20)result.details.push({spec:spec.label,pace:spec.pace,arms:b.arm});
}
console.log(JSON.stringify({id,tier,specs:specs.length,mesh,maxGrip,maxPlant,byKind:result.byKind,details:result.details,readyTrace},null,2));
// Existing overlap is reported; parity, not zero clipping, is the fallback goal.
