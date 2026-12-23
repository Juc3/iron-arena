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
const base=Object.values(FORGE_MOVES).flat(),specs=[...base,...base.map(m=>forgeFollowupFor(m.action).move),...Object.keys(FORGE_MOVES).map(id=>forgeChargedMoveFor(id))],rows=[];
const start=performance.now();
for(const move of specs){
 if(process.env.IRON_SURFACE_FILTER&&!process.env.IRON_SURFACE_FILTER.includes(move.action))continue;
 pose.equip(move.id);
 for(const phase of ['windup','active','recovery'])
 for(const p of (process.env.IRON_SURFACE_STRESS==='1'?[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95]:[.20,.5,.75]))
 for(const variant of (process.env.IRON_SURFACE_VARIANTS==='1'?[0,1,2]:[0]))
 for(const pace of [0,.8]){
  const weight=Math.cos(p*6.6)*.8,reaction=phase==='recovery'?-.4:0;
  const frame={move,phase,phaseProgress:p,presentationVariant:variant,yaw:0};
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:pace,phase:2.4,time:.61,grounded:true,strideBalance:false});
  gait.reset({x:0,z:0,heading:0});gait.data.move=pace;foot.reset();
  sampleForgeStance(frame,stance);
  hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
  const stanceTurn=(stance.turn??0)*(1-.5*pace);hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
  const g=foot.sample(frame,gait.data,0),authored=hero.rig.hips.position.y,crouch=solve(g,0,stance.crouch)??0;
  const ease=p*p*(3-2*p),blend=phase==='active'?1:phase==='windup'?ease:1-ease;
  const stanceY=crouch+(hero.rig.hips.position.y-authored-crouch)*blend;
  const leanX=weight*.052-Math.min(0,reaction)*.025,leanZ=reaction*.055;
  hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
  pose.draw({frame,move:pace,time:.61,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn});
  links.update();
  rows.push({action:move.action,name:move.name,kind:move.charged?'charge':move.combo?'link':'base',phase,p,variant,pace,overlaps:checkSurfaces()});
 }
}
console.log(JSON.stringify({revision:T.REVISION,tier,runtimeMs:performance.now()-start,metrics,rows},null,2));
