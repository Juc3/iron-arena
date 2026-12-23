/* Offline supplemental diagnostic only: rigid mesh surface intersections in
 * the original fictional game. Does not modify geometry or gameplay.
 * Usage: node audit-surface-crossing.mjs /absolute/checkout /absolute/three-mesh-bvh/src/index.js [standard|ultra]
 * The optional MIT test dependency must be installed separately and resolve a
 * compatible Three.js release (tested r180, mesh-bvh 0.9.1). No network in run.
 * Existing acceptance gate qa-mesh-containment.mjs remains authoritative,
 * including its intended grasp exceptions. This records relative diagnostic
 * counts, including superficial contacts that are allowed in the artwork. */
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
const [checkout,dependency,tier='standard']=process.argv.slice(2);
if(!checkout||!dependency)throw new Error('Supply checkout and separately installed BVH module');
const mod=file=>import(pathToFileURL(path.join(checkout,'dist',file)).href);
const T=await mod('vendor/three.module.min.js');
const {MeshBVH}=await import(pathToFileURL(dependency).href);
assert.equal(T.REVISION,'180');
const {GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js');
const {readRosterAsset}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
const {createArmament,poseArmamentDetail}=await mod('combat-art.js');
const {makeCombatPose}=await mod('combat-pose.js'),{makeHeroLinkages}=await mod('hero-linkages.js');
const {buildFootIK,makeGait}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js'),{sampleForgeStance}=await mod('forge-stance.js');
const {FORGE_MOVES}=await mod('forge-moves.js'),{forgeFollowupFor}=await mod('forge-combos.js'),{forgeChargedMoveFor}=await mod('forge-charge.js');
const read=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const hero=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',read,tier)),world=new T.Group();world.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),links=makeHeroLinkages(T,hero),solve=buildFootIK(T,hero.rig),gait=makeGait(),foot=makeForgeFootwork(),stance={x:0,z:0,crouch:0};
const treeCache=new WeakMap(),tree=(geometry)=>{if(!treeCache.has(geometry)){const copy=geometry.clone();treeCache.set(geometry,{geometry:copy,bvh:new MeshBVH(copy,{indirect:true})});}return treeCache.get(geometry)};
const holdNode=(o,predicate)=>{for(let n=o;n&&n!==hero.group;n=n.parent){if(predicate(n))return n;}return null};
const instance=new T.Matrix4(),scale=new T.Vector3(),matrixToLocal=new T.Matrix4(),inv=new T.Matrix4();
const metrics={broadPairs:0,intersectionQueries:0,treeBuilds:0};
function checkSurfaces(){
 world.updateMatrixWorld(true);
 const parts=[];
 hero.group.traverseVisible(n=>{
   if(!n.isMesh)return;
   const prop=holdNode(n,o=>o.userData.armamentId),hand=holdNode(n,o=>o.name.startsWith('combat-grip-'));
   // Hand contacts intentionally excluded as entire pieces for supplemental
   // screen. The original gate still checks precise grasp station exceptions.
   if(hand)return;
   if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
   const add=(name,matrix)=>parts.push({name,prop,matrix,geometry:n.geometry,box:n.geometry.boundingBox.clone().applyMatrix4(matrix)});
   if(n.isInstancedMesh){for(let i=0;i<n.count;i++){
     n.getMatrixAt(i,instance);scale.setFromMatrixScale(instance);
     if(Math.min(scale.x,scale.y,scale.z)>=.006)add(n.name+'/instance-'+i,new T.Matrix4().multiplyMatrices(n.matrixWorld,instance));
   }}else add(n.name,n.matrixWorld);
 });
 const overlaps=[];
 for(const a of parts.filter(p=>p.prop))for(const b of parts){
  if(a.prop===b.prop)continue;
  // Opposing props only once. Do not count same-prop authored mesh seams.
  if(b.prop&&parts.indexOf(a)>parts.indexOf(b))continue;
  if(!a.box.intersectsBox(b.box))continue;
  metrics.broadPairs++;
  matrixToLocal.multiplyMatrices(inv.copy(a.matrix).invert(),b.matrix);
  metrics.intersectionQueries++;
  if(!treeCache.has(a.geometry))metrics.treeBuilds++;
  const A=tree(a.geometry);
  // Also build the B acceleration structure for repeated part-pair queries.
  if(!treeCache.has(b.geometry))metrics.treeBuilds++;
  const B=tree(b.geometry);
  const hit=A.bvh.bvhcast(B.bvh,matrixToLocal,{intersectsTriangles:(aTri,bTri)=>aTri.intersectsTriangle(bTri)});
  if(hit)overlaps.push(a.name+' ↔ '+b.name);
 }
 return [...new Set(overlaps)].sort();
}

const {makeIdleDirector,applyIdleArt,IDLE_FAMILIES}=await mod('hero-idles.js');
const {applyGroundedArt}=await mod('foot-gait.js');
const limbNodes=[hero.rig.head,hero.rig.torso,...hero.rig.legs.flatMap(l=>[l.shoulder,l.elbow])];
const rows=[];
for(const id of Object.keys(FORGE_MOVES)){
 pose.equip(id);
 const director=makeIdleDirector(8);
 gait.reset({x:0,z:0,heading:0});foot.reset();
 const maxFrames=60*70;
 const stats=Object.fromEntries(IDLE_FAMILIES.map(a=>[a,{poses:0,overlapIdle:0,overlapBaseline:0,newOverlap:0,maxShoulderBefore:0,maxShoulderAfter:0,maxElbowBefore:0,maxElbowAfter:0,maxHead:0,maxTorso:0,newRows:[]}]));
 function render(p,time){
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:0,time,grounded:true,strideBalance:true});
  if(p)applyIdleArt(hero.rig,p);
  const crouch=applyGroundedArt(hero.rig,gait.data,p??{weight:0,channel:new Float32Array(14)});
  const before=limbNodes.map(n=>n.quaternion.clone());
  const stanceY=solve(gait.data,0,crouch)??0;
  pose.draw({frame:null,visible:true,time,move:0,stanceY,carryPhase:gait.data.stride,carrySupport:gait.data.support,carryLoad:gait.data.load});
  links.update();world.updateMatrixWorld(true);
  return {before,after:limbNodes.map(n=>n.quaternion.clone()),overlaps:checkSurfaces()};
 }
 for(let f=0;f<maxFrames;f++){
  const p=director.update({dt:1/60,active:true});
  if(f%9||p.action==='idle')continue;
  const time=f/60,b=render(null,time),v=render(p,time),r=stats[p.action];r.poses++;
  const added=v.overlaps.filter(x=>!b.overlaps.includes(x));
  if(v.overlaps.length)r.overlapIdle++;
  if(b.overlaps.length)r.overlapBaseline++;
  if(added.length){r.newOverlap++;r.newRows.push({time,variant:p.variant,pairs:added})}
  const occupied=id==='aegis'?[-1]:id==='rivet'?[1]:[-1,1];
  for(let i=0;i<hero.rig.legs.length;i++){
   if(!occupied.includes(hero.rig.legs[i].s))continue;
   const j=2+i*2;
   r.maxShoulderBefore=Math.max(r.maxShoulderBefore,b.before[j].angleTo(v.before[j]));
   r.maxShoulderAfter=Math.max(r.maxShoulderAfter,b.after[j].angleTo(v.after[j]));
   r.maxElbowBefore=Math.max(r.maxElbowBefore,b.before[j+1].angleTo(v.before[j+1]));
   r.maxElbowAfter=Math.max(r.maxElbowAfter,b.after[j+1].angleTo(v.after[j+1]));
  }
  r.maxHead=Math.max(r.maxHead,b.after[0].angleTo(v.after[0]));
  r.maxTorso=Math.max(r.maxTorso,b.after[1].angleTo(v.after[1]));
 }
 rows.push({id,stats});
}
console.log(JSON.stringify({revision:T.REVISION,tier,rows},null,2));
