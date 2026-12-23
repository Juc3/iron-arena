// Export actual runtime articulated poses and original geometry for offline
// Blender visual review. This is not a runtime animation asset/engine.
// No third-party model or motion data. Exact contacts remain enforced by
// the browser's live post-blend IK, not by interpolating this reference.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from '../../dist/vendor/three.module.min.js';
import {GLTFLoader} from '../../dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from '../../dist/roster-assets.js';
import {makeFoundryHero} from '../../dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from '../../dist/combat-art.js';
import {makeCombatPose} from '../../dist/combat-pose.js';
import {makeHeroLinkages} from '../../dist/hero-linkages.js';
import {makeGait,buildFootIK} from '../../dist/foot-gait.js';
import {makeForgeFootwork} from '../../dist/forge-footwork.js';
import {sampleForgeStance} from '../../dist/forge-stance.js';
import {FORGE_MOVES} from '../../dist/forge-moves.js';
import {forgeFollowupFor} from '../../dist/forge-combos.js';
import {forgeChargedMoveFor} from '../../dist/forge-charge.js';
import {createCombatant,startAttack,advanceCombat} from '../../dist/combat-core.js';
import {applyForgeSupportBalance} from '../../dist/forge-support-balance.js';
const folder=resolve(process.argv[2]??'/tmp/iron-motion-review');
const options=process.argv.slice(3),selected=options.filter(x=>!x.startsWith('--'));
const fixed=options.includes('--fixed'),allSpecs=options.includes('--all-specs');
const variant=Number(options.find(x=>x.startsWith('--variant='))?.split('=')[1]??0);
if(![0,1,2].includes(variant))throw Error('Variant must be 0, 1 or 2');
const fps=60,dt=1/fps,reader=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
await mkdir(folder,{recursive:true});
const asset=await readRosterAsset(new GLTFLoader(),'praetor',reader,'standard');
const hero=makeFoundryHero(T,asset),world=new T.Group();world.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),linkages=makeHeroLinkages(T,hero),solve=buildFootIK(T,hero.rig);
const geometries=[],materials=[],geoMap=new Map(),matMap=new Map(),families=[];
const vec=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),instance=new T.Matrix4(),color=new T.Color();
const round=n=>Math.round(n*1e7)/1e7;
const array=a=>Array.from(a,round);
function material(m,instanceColor=null){
 const key=m.uuid+(instanceColor?':'+instanceColor.getHexString():'');
 if(matMap.has(key))return matMap.get(key);
 const id=materials.length,base=m.color?m.color.clone():new T.Color(0xffffff);
 if(instanceColor)base.multiply(instanceColor);
 materials.push({id,name:m.name||m.type,color:array(base.toArray()),roughness:m.roughness??.5,
  metalness:m.metalness??0,emissive:m.emissive?array(m.emissive.toArray()):[0,0,0],emissiveIntensity:m.emissiveIntensity??0});
 matMap.set(key,id);return id;
}
function geometry(g){
 if(geoMap.has(g.uuid))return geoMap.get(g.uuid);
 const id=geometries.length,p=g.getAttribute('position'),n=g.getAttribute('normal'),positions=[],normals=[];
 for(let i=0;i<p.count;i++){
  positions.push(round(p.getX(i)),round(p.getY(i)),round(p.getZ(i)));
  if(n)normals.push(round(n.getX(i)),round(n.getY(i)),round(n.getZ(i)));
 }
 const index=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
 geometries.push({id,positions,normals,index,groups:g.groups.map(x=>({...x}))});
 geoMap.set(g.uuid,id);return id;
}
function frameAt(move,t,variant){
 if(t<0||t>=move.duration)return null;
 const end=move.windup+move.active,phase=t<move.windup?'windup':t<end?'active':'recovery';
 const phaseProgress=phase==='windup'?t/move.windup:phase==='active'?(t-move.windup)/move.active:(t-end)/move.recovery;
 return {move,t,phase,phaseProgress,yaw:0,presentationVariant:variant};
}
function capturePose(t,move,gait,foot,stance,override=undefined){
 const f=override===undefined?frameAt(move,t,variant):override;
 hero.rig.hips.position.x=hero.rig.hips.position.z=0;
 hero.pose({grounded:true,time:.6+Math.max(0,t),move:0,strideBalance:!f});
 const authored=hero.rig.hips.position.y,brace=sampleForgeStance(f,stance,true),turn=brace?(stance.turn??0):0;
 if(brace){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;}
 const g=foot.sample(brace?f:null,gait.data,0,dt);
 if(brace&&f.phase!=='active'&&applyForgeSupportBalance(stance,g,0,0,0,f)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
 let y=solve(g,0,stance.crouch)??0;
 if(brace){const p=f.phaseProgress,k=p*p*(3-2*p);const env=f.phase==='windup'?k:f.phase==='active'?1:1-k;y+=(hero.rig.hips.position.y-authored-y)*env;}
 pose.draw({frame:f,time:.6+Math.max(0,t),move:0,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn,authoredMotion:true,carryPhase:0,carrySupport:0,carryLoad:0});
 linkages.update();world.updateMatrixWorld(true);
 return f;
}
function buildNodes(){
 const nodes=[],sources=[];
 function walk(o,parent){
  const id=nodes.length,mat=Array.isArray(o.material)?o.material:o.material?[o.material]:[];
  const entry={id,parent,name:o.name||o.type,geometry:o.isMesh&&!o.isInstancedMesh?geometry(o.geometry):null,
   materials:o.isMesh&&!o.isInstancedMesh?mat.map(m=>material(m)):[]};
  nodes.push(entry);sources.push({object:o});
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){
    const tint=o.instanceColor?(o.getColorAt(i,color),color):null;
    nodes.push({id:nodes.length,parent:id,name:entry.name+' '+(i+1),geometry:geometry(o.geometry),materials:mat.map(m=>material(m,tint))});
    sources.push({object:o,instance:i});
   }
  }
  for(const c of o.children)walk(c,id);
 }
 walk(hero.group,null);return {nodes,sources};
}
function nodeState(source){
 const o=source.object;
 let visible=true;for(let p=o;p;p=p.parent)visible=visible&&p.visible;
 if(source.instance!==undefined){
  o.getMatrixAt(source.instance,instance);instance.decompose(vec,q,scale);
  return {matrix:array(instance.elements),visible:visible&&Math.min(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z))>.006};
 }
 return {matrix:array(o.matrix.elements),visible};
}
for(const [id,moves] of Object.entries(FORGE_MOVES)){
 const entries=moves.map(move=>({move,key:move.action}));
 if(allSpecs){
  for(const opener of moves){const move=forgeFollowupFor(opener.action)?.move;if(move)entries.push({move,key:move.action+'-from-'+opener.action});}
  const charge=forgeChargedMoveFor(id);if(charge)entries.push({move:charge,key:charge.action+'-charge'});
 }
 const chosen=entries.filter(e=>!selected.length||selected.includes(e.key)||selected.includes(e.move.action));if(!chosen.length)continue;
 pose.equip(id);const initialGait=makeGait();initialGait.reset({x:0,z:0,heading:0});capturePose(-dt,chosen[0].move,initialGait,makeForgeFootwork(),{x:0,z:0,crouch:0},null);
 const {nodes,sources}=buildNodes(),actions=[];
 for(const {move,key} of chosen){
  const gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0};
  gait.reset({x:0,z:0,heading:0});const frames=[];
  function collect(t,override=undefined){
   const f=capturePose(t,move,gait,foot,stance,override);
   frames.push({t:round(t),phase:f?.phase??'ready',canHit:!!f?.canHit,strikeIndex:f?.strikeIndex??-1,nodes:sources.map(nodeState)});
  }
  if(fixed){
   collect(-dt,null);collect(0,null);
   const actor=createCombatant('praetor');if(!startAttack(actor,move,0))throw Error('Cannot start '+key);
   for(let tick=1;actor.attack;tick++){
    const f=advanceCombat(actor,dt);if(f)f.presentationVariant=variant;
    collect(tick*dt,f);
   }
   collect(frames.length*dt-dt,null);
  }else for(let i=-1;i<=Math.ceil(move.duration*fps)+1;i++)collect(i*dt);
  const tracks=nodes.map((n,i)=>{
   const keys=frames.map(f=>f.nodes[i]),base=keys[0];
   const animated=keys.some(k=>k.visible!==base.visible||k.matrix.some((v,j)=>v!==base.matrix[j]));
   return {node:n.id,keys:animated?keys:[base]};
  });
  actions.push({action:key,referenceAction:move.action,name:move.name,variant,times:frames.map(f=>f.t),phases:frames.map(f=>f.phase),
   durations:[move.windup,move.active,move.recovery],hitWindows:move.hitWindows??[[move.contactFrom,move.contactTo]],...(fixed?{contactTicks:frames.map((f,i)=>f.canHit?{frame:i+1,strikeIndex:f.strikeIndex}:null).filter(Boolean)}:{}),tracks});
  console.log(key,frames.length,'actual runtime pose keys',tracks.filter(x=>x.keys.length>1).length,'animated objects');
 }
 families.push({weapon:id,nodes,actions});
}
const files=['combat-pose.js','forge-actions.js','forge-footwork.js','forge-stance.js','foot-gait.js','praetor-motion.js','weapon-ready.js','forge-pole-art.js','forge-performance-variants.js','forge-support-balance.js','forge-counterarm.js','combat-core.js','forge-moves.js','forge-combos.js','forge-charge.js','hero-linkages.js','roster-runtime.js','forge-physics.js','game.js'];
const hashes={};for(const f of files){const b=await readFile(new URL('../../dist/'+f,import.meta.url));hashes[f]=createHash('sha256').update(b).digest('hex');}
const model=await readFile(new URL('../../dist/roster/detail/praetor.glb',import.meta.url));hashes['roster/detail/praetor.glb']=createHash('sha256').update(model).digest('hex');
const output={schema:1,sourceRevision:process.env.IRON_SOURCE_REVISION??'working source (hashes below)',fps,sampling:fixed?'fixed actual game tick':'normalized authored phase',axis:'Three.js Y-up Z-forward; Blender converter uses X-axis +90°',hashes,geometries,materials,families};
const file=resolve(folder,'motion-review.json');await writeFile(file,JSON.stringify(output));console.log(file,geometries.length,'geometries',materials.length,'materials',families.flatMap(x=>x.actions).length,'actions');
