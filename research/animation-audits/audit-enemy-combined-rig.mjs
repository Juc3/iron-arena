/* Original fictional enemies: actual roster + live presentation + signature
 * mechanism + planted gait, sampled at the fixed combat clock.
 * Checks rendered mesh floor, non-signature supports and temporal continuity;
 * measured values are diagnostic, not a claim all machinery is a solid model.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const checkout=process.argv[2],tier=process.argv[3]??'standard';
if(!checkout)throw Error('supply checkout');
const mod=async file=>import(pathToFileURL(path.join(checkout,'dist',file)).href);
const T=await mod('vendor/three.module.min.js'),{loadRoster}=await mod('roster-assets.js'),{makeFoundryMobs}=await mod('roster-runtime.js'),{makeCombatMobs}=await mod('combat-mobs.js'),{createArmament}=await mod('combat-art.js');
const {ENEMY_MOVES,createCombatant,startAttack,advanceCombat}=await mod('combat-core.js'),{sampleSignatureFeet}=await mod('machine-signature.js'),{chassisPhysics}=await mod('forge-physics.js');
const read=async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const roster=await loadRoster(()=>{},read,tier),scene=new T.Scene(),mobs=makeFoundryMobs(T,scene,roster),combat=makeCombatMobs(T,scene,mobs,createArmament);
const idMap={bellrook:'rook',lanternray:'ray'},rows=[],footKeys={'kilnback-stamp':[0,1],'loomstalker-snip':[0,3],'loomstalker-thread':[1]};
const targetVec=new T.Vector3(),tmpMat=new T.Matrix4(),matrix=new T.Matrix4();
function floor(group){
 let y=Infinity,vertex=0,name='';
 group.traverseVisible(n=>{
  if(!n.isMesh)return;
  const p=n.geometry.getAttribute('position');
  if(!p)return;
  const check=(m,label)=>{const e=m.elements;for(let i=0;i<p.count;i++){
   const py=e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13];
   if(py<y){y=py;name=label;}vertex++;
  }};
  if(n.isInstancedMesh){for(let i=0;i<n.count;i++){n.getMatrixAt(i,tmpMat);matrix.multiplyMatrices(n.matrixWorld,tmpMat);check(matrix,n.name+' instance '+i)}}else check(n.matrixWorld,n.name);
 });
 return {y,name,vertex};
}
function collect(group){const nodes=[];group.traverseVisible(n=>{if(n.isGroup||n.name.startsWith('actuator')||n.name.startsWith('iris-'))nodes.push(n)});return nodes}
for(const rt of mobs.rigs)for(const move of ENEMY_MOVES[idMap[rt.t.id]??rt.t.id])for(const heading of [0,Math.PI*.61])for(const reduced of [false,true])for(const perturb of (process.env.IRON_ENEMY_STRESS==='1'?[-1,0,1]:[0])){
 const target=rt.t;
 if(process.env.IRON_ENEMY_FILTER&&!process.env.IRON_ENEMY_FILTER.includes(target.id))continue;
 combat.setTarget(null);mobs.presentCombat(null,0,0,0,0,null,0,0);
 target.x=0;target.z=0;
 // Let the actual combat gait establish stable rest feet before beginning.
 for(let i=0;i<90;i++)mobs.presentCombat(target,heading,0,0,100,null,i/60,1/60);
 combat.setTarget(target);scene.updateMatrixWorld(true);
 const baseFloor=floor(target.group),actor=createCombatant('enemy');
 assert(startAttack(actor,move,heading));
 let t=0,frames=0,vertices=0,minFloor=Infinity,minFrame=null,maxSupportDelta=0,maxStep=0,maxAngular=0,maxAngularNode=null,maxRoot=0;
 const nodes=collect(target.group),prevNodes=nodes.map(n=>n.getWorldPosition(new T.Vector3())),prevQ=nodes.map(n=>n.getWorldQuaternion(new T.Quaternion()));
 const lean=chassisPhysics(idMap[target.id]??target.id).maxLean;
 const weight={forward:{value:perturb*lean},side:{value:perturb*lean},impact:{value:perturb?-.038:0}};
 while(actor.attack){
  const frame=advanceCombat(actor,1/60);t+=1/60;
  if(perturb){weight.forward.value=perturb*lean*Math.sin(t*3);weight.side.value=perturb*lean*Math.cos(t*3);}
  // Current gameplay uses actual frozen enemy heading while attack is active.
  mobs.presentCombat(target,heading,0,rt.m.type==='air'?.11*Math.sin(t*2.1):0,actor.hp,null,t,1/60);
  scene.updateMatrixWorld(true);
  const before=rt.chains.map(l=>l.foot.getWorldPosition(new T.Vector3()));
  combat.draw({target,frame,bodyId:idMap[target.id]??target.id,time:t,weight,reduced});
  scene.updateMatrixWorld(true);
  const low=floor(target.group);vertices+=low.vertex;
  if(low.y<minFloor){minFloor=low.y;minFrame={phase:frame.phase,p:frame.phaseProgress,part:low.name};}
  const art=sampleSignatureFeet(frame,{},reduced),chosen=art.lift||art.reach?footKeys[move.id]??[]:[];
  rt.chains.forEach((l,i)=>{if(!chosen.includes(i))maxSupportDelta=Math.max(maxSupportDelta,l.foot.getWorldPosition(targetVec).distanceTo(before[i]));});
  maxRoot=Math.max(maxRoot,Math.hypot(target.group.position.x-target.x,target.group.position.z-target.z));
  nodes.forEach((n,i)=>{
    const v=n.getWorldPosition(new T.Vector3()),q=n.getWorldQuaternion(new T.Quaternion());
    if(frames>0){const d=v.distanceTo(prevNodes[i]),a=q.angleTo(prevQ[i]);maxStep=Math.max(maxStep,d);if(a>maxAngular){maxAngular=a;maxAngularNode={name:n.name,phase:frame.phase,p:frame.phaseProgress}}}
    prevNodes[i].copy(v);prevQ[i].copy(q);
  });
  frames++;
 }
 rows.push({id:target.id,move:move.id,heading,reduced,perturb,frames,vertices,baseFloor:baseFloor.y,minFloor,minFrame,maxSupportDelta,maxRoot,maxStep,maxAngular,maxAngularNode});
}
console.log(JSON.stringify({revision:T.REVISION,tier,rows},null,2));
if(process.env.IRON_EXPECT_RAY_CLEARANCE==='1'){
 const ray=rows.filter(r=>r.id==='lanternray');
 assert(ray.length>0,'Ray clearance fixture must include Ray');
 assert(ray.every(r=>r.minFloor>=.1199),'visible Ray falls below +.12m support margin');
}
assert(rows.every(r=>r.maxRoot<1e-9),'display animation altered authoritative root');
assert(rows.every(r=>r.maxSupportDelta<1e-9),'non-signature anchored support moved');
