// Private visual presentation only. Original gameplay simulation scene, trace roots,
// original effects and source body bones are never mutated. No public release.
import {installValveEightInfluences,makeValveEightCpuPresentation} from '../../valve-native-glove/target-interface/full-character/eight-influence-skin.mjs';
import {relicPivotSpec} from '../../digital-prop-pivots/relic-pivot-schema.js';
import {authoredStationFrame} from '../../digital-prop-pivots/visual-prop-pivot.js';
import {buildDiagnosticGripVisual as sunken} from '../proportion-fit/remesh/apply-diagnostic-visual-patch.mjs';
import {buildDiagnosticGripVisual as eclipse} from '../eclipse-proportion/apply-diagnostic-visual-patch.mjs';
import {buildDiagnosticGripVisual as oathglass} from '../oathglass-proportion/apply-diagnostic-visual-patch.mjs';
import {buildDiagnosticGripVisual as ashglass} from '../ashglass-proportion/apply-diagnostic-visual-patch.mjs';
import {buildDiagnosticGripVisual as glass} from '../glass-choir-proportion/apply-diagnostic-visual-patch.mjs';
import {buildDiagnosticGripVisual as cinder} from '../cinder-orrery-proportion/apply-diagnostic-visual-patch.mjs';
const immutable={
 'sunken-crown':['proportion-fit/remesh','d9814e1aafca9ac2bd829a8226aa9a1719790dca458c0f1940dc2551361e6680',sunken],
 'eclipse-talon':['eclipse-proportion','630866b5a4bd0adb60c28d84dee2dc45088f2d62a8da833ad052a2bfe2b50f32',eclipse],
 'oathglass-rapier':['oathglass-proportion','7cad8a8dc607ecf97238602e251990ccb9f536d6dbc0aa18df041cc95026216b',oathglass],
 'ashglass-crescent':['ashglass-proportion','1d04947f60436fa2fd5b26a52d7a8d7d4e18d0f1943d37276bdafbd121cb7532',ashglass],
 'glass-choir':['glass-choir-proportion','432165584d26cb899449d756368c43337851096629c49fe5875c69bdcb81a293',glass],
 'cinder-orrery':['cinder-orrery-proportion','21bcafb4cd56fc27a59fc99f7b479ac209902a990fa9fa8de8ddd662dcaf9af2',cinder]
},hover=new Set(['sable-codex','thunder-reliquary']),midroll=new Set(['ashglass-crescent','eclipse-talon']);
const pinned={
 model:'71db5b58636482f80a3fbc73e1bd5ba088b9fb69c16d684049e723270a8b13a7',
 original:'c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9',
 bank:'d4c8851d525339c6e4e75980b2b93a0a3195a90dd4a4daf1c244e8d875e3d10e',
 seam:'9b28103a595392f061ff161d93510cacfa0686dbb4070bab6dbb649f32cd4d01',
 sunken:'7ca6064d44a4d9aa3292caa0d50eefdcd5be32c795a8313b324a6aede8e5a5d3',
 eclipse:'a26f43a0d416bafdc99cbde4e93030762a3983243168f2d54015f811874f6361',
 broad:'f15fa65495ef2da671b90b455534cc3c19ed322fae5c182c9283a0faac0a3eb6'};
const toBytes=a=>a instanceof ArrayBuffer?new Uint8Array(a):new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
async function verified(a,sha){const b=toBytes(a),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),i=>i.toString(16).padStart(2,'0')).join('');if(h!==sha)throw Error('Frozen diagnostic SHA mismatch');return b;}
async function checkedJSON(bytes,sha){return JSON.parse(new TextDecoder().decode(await verified(bytes,sha)));}
const ancestor=(a,b)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false},sceneOf=o=>{let n=o;while(n?.parent)n=n.parent;return n};
const copyTRS=(a,b)=>{a.position.copy(b.position);a.quaternion.copy(b.quaternion);a.scale.copy(b.scale);a.matrixAutoUpdate=b.matrixAutoUpdate;if(!b.matrixAutoUpdate)a.matrix.copy(b.matrix);else a.updateMatrix();a.matrixWorldNeedsUpdate=true;};
export const APPROVED_STATIC_RELICS=Object.freeze([...Object.keys(immutable),...hover]);
export async function makeNativeVisualIntegration(T,{sourceRoot,originalBindRoot,originalBytes,gltf,nativeBytes,assets,renderParent,readBytes,mode='cpu',visualPose=null}){
 if(!sourceRoot||!originalBindRoot||!gltf?.scene||!renderParent||sceneOf(sourceRoot)===sceneOf(renderParent)||ancestor(sourceRoot,renderParent))throw Error('Separate private source simulation and visual scene required');
 await verified(originalBytes,pinned.original);const model=await verified(nativeBytes,pinned.model);
 const bank=await checkedJSON(assets.bank,pinned.bank),seam=await checkedJSON(assets.seam,pinned.seam),a=await checkedJSON(assets.sunken,pinned.sunken),b=await checkedJSON(assets.eclipse,pinned.eclipse),all=await checkedJSON(assets.broad,pinned.broad);
 const gripRows={'sunken-crown':a.rows,'eclipse-talon':b.rows};for(const [id] of Object.entries(immutable))if(!gripRows[id])gripRows[id]=all.rows.find(x=>x.id===id).stations.map(x=>({s:x.side,gripFrame:x.gripFrame}));
 const raw=model.buffer.slice(model.byteOffset,model.byteOffset+model.byteLength),handMeshes=installValveEightInfluences(gltf,raw);if(handMeshes.length!==2)throw Error('Actual bilateral native primitives missing');
 const native=gltf.scene;native.matrixAutoUpdate=false;renderParent.add(native);
 native.traverse(n=>{if(n.name.includes('Body_Inspection'))n.visible=false});
 const oldBones=[],newBones=new Set();sourceRoot.traverse(o=>{if(o.isBone){const n=native.getObjectByName(o.name);if(!n?.isBone)throw Error('Original body bone absent '+o.name);oldBones.push([o,n]);}});
 native.traverse(n=>{if(n.isBone&&n.name.startsWith('ValveNative_'))newBones.add(n.name);});
 if(oldBones.length!==53||newBones.size!==62)throw Error('Unexpected original/native body bone counts');
 for(const side of ['l','r'])for(const key of Object.keys(bank[side]))for(const n of Object.keys(bank[side][key]))if(!newBones.has(n))throw Error('Source bank may only write independent native hand bones');
 const cpu=mode==='cpu'?makeValveEightCpuPresentation(handMeshes):null;if(mode!=='cpu'&&mode!=='gpu-diagnostic')throw Error('Unsupported presentation mode');
 originalBindRoot.updateMatrixWorld(true);const bind={};for(const s of ['l','r']){const o=originalBindRoot.getObjectByName('hand_'+s);if(!o)throw Error('Missing original bind wrist');bind[s]=o.matrixWorld.clone().invert();}
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),M=()=>new T.Matrix4();
 function anatomical(s){const B=seam[s].targetBasis,m=M().makeBasis(...[0,1,2].map(i=>V().fromArray(B.map(r=>r[i]))));m.setPosition(V().fromArray(seam[s].targetWrist));return native.getObjectByName('hand_'+s).matrixWorld.clone().multiply(bind[s]).multiply(m);}
 const props=[],packets=new Map(),sourceMeshRows=[];native.traverse(n=>{if(!n.isMesh||handMeshes.includes(n)||n.name.endsWith('_8weightCPU'))return;const s=sourceRoot.getObjectByName(n.name);if(!s?.isMesh)return;
 n.castShadow=s.castShadow;n.receiveShadow=s.receiveShadow;n.frustumCulled=s.frustumCulled;
 const map=[],srcDict=s.morphTargetDictionary??{},dstDict={...n.morphTargetDictionary},prior=Array.from(n.morphTargetInfluences??[]),sourceSlots=new Map();
 // Numeric and authored aliases can describe the SAME actual runtime shape.
 // Match one unique source slot and keep all alias names, never duplicate data.
 for(const [name,i]of Object.entries(srcDict)){if(!sourceSlots.has(i))sourceSlots.set(i,[]);sourceSlots.get(i).push(name);}
 const srcPos=s.geometry.attributes.position,dstPos=n.geometry.attributes.position;
 if(sourceSlots.size&&(!srcPos||!dstPos||srcPos.count!==dstPos.count||srcPos.array.some((x,i)=>x!==dstPos.array[i])))throw Error('Retained source morph topology mismatch '+n.name);
 for(const [i,names]of [...sourceSlots].sort((a,b)=>a[0]-b[0])){const found=new Set(names.map(name=>dstDict[name]).filter(Number.isInteger));if(found.size>1)throw Error('Conflicting source target morph aliases '+n.name);let j=[...found][0];
  if(j===undefined){j=n.geometry.morphAttributes.position?.length;if(!Number.isInteger(j)||!s.geometry.morphAttributes.position?.[i])throw Error('Missing actual generated source morph '+names.join('/'));
   for(const [role,attrs]of Object.entries(s.geometry.morphAttributes)){if(attrs[i]){const ar=n.geometry.morphAttributes[role];if(!ar||ar.length!==j)throw Error('Source morph attribute count mismatch '+role);ar.push(attrs[i].clone());ar[j].name=names.find(x=>!/^\d+$/.test(x))??names[0];}}
  }else{for(const [role,attrs]of Object.entries(s.geometry.morphAttributes)){if(!attrs[i])continue;const x=attrs[i],y=n.geometry.morphAttributes[role]?.[j];if(!y||x.itemSize!==y.itemSize||x.count!==y.count||x.array.some((v,k)=>v!==y.array[k]))throw Error('Existing source morph slot bytes differ '+n.name+'/'+names.join('/'));}}
  for(const name of names)dstDict[name]=j;map.push([i,j]);
 }
 if(map.length){n.updateMorphTargets();Object.assign(n.morphTargetDictionary,dstDict);if(n.morphTargetInfluences.length!==sourceSlots.size||new Set(map.map(z=>z[1])).size!==sourceSlots.size)throw Error('Duplicate or missing actual source morph slots '+n.name);for(let i=0;i<prior.length;i++)n.morphTargetInfluences[i]=prior[i];}
 sourceMeshRows.push([s,n,map]);
 }); let entry=null,pose=null,lastTick=-1,disposed=false;
 function clearProps(){for(const p of props)p.holder.removeFromParent();props.length=0;entry=null;pose=null;}
 function pair(a,b,rows){if(a.name!==b.name||a.children.length!==b.children.length)throw Error('Original prop hierarchy changed');rows.push([a,b]);for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i],rows);}
 async function equip(id,weaponPose){if(disposed)throw Error('Disposed');if(!APPROVED_STATIC_RELICS.includes(id))throw Error('Unqualified relic withheld '+id);clearProps();
  let packet=null;if(immutable[id]){if(!packets.has(id))packets.set(id,await checkedJSON(await readBytes(immutable[id][0]+'/exact-stitch-runtime-patch.json'),immutable[id][1]));packet=packets.get(id);}
  const spec=relicPivotSpec(id);for(const st of spec.stations){const source=weaponPose.assetRoot(st.lane);if(!source?.parent||sceneOf(source)===sceneOf(renderParent))throw Error('Exact original source prop absent or not isolated');const clone=packet?await immutable[id][2](T,source,packet):source.clone(true),holder=new T.Group();holder.name='private-native-visual-grip:'+id+':'+st.lane;holder.matrixAutoUpdate=false;renderParent.add(holder);holder.add(clone);const nodes=[];pair(source,clone,nodes);props.push({st,source,clone,holder,nodes});}
  entry=id;pose=weaponPose;}
 function handState(s,rollArt){
  if(!entry||hover.has(entry)||!props.some(p=>p.st.marshalBoneSide===s))return 'open';
  if(!rollArt||!Number.isFinite(rollArt.u))return 'hold';
  const u=Math.max(0,Math.min(1,rollArt.u)),duration=.68,begin=midroll.has(entry)?0:.09*duration,end=midroll.has(entry)?duration:.91*duration,t=u*duration;let close=1;
  if(t>begin&&t<end)close=Math.max(0,1-Math.min((t-begin)/.1,(end-t)/.1));
  return close>=1?'hold':close<=0?'open':'close-'+Math.round(close*30);
 }
 function setWorld(n,world){renderParent.updateMatrixWorld(true);n.matrix.copy(renderParent.matrixWorld.clone().invert().multiply(world));n.matrixWorldNeedsUpdate=true;n.updateMatrixWorld(true);}
 function syncAfterBody({tick,rollArt=null,carryContext=null}){
  if(disposed||!Number.isSafeInteger(tick)||tick<=lastTick)throw Error('One fixed-tick native visual owner, monotonic tick required');lastTick=tick;
  sourceRoot.updateWorldMatrix(true,true);setWorld(native,sourceRoot.matrixWorld);
  for(const[s,n]of oldBones)copyTRS(n,s);
  for(const[s,n,map]of sourceMeshRows){n.visible=s.visible&&!n.name.includes('Body_Inspection');for(const[i,j]of map)n.morphTargetInfluences[j]=s.morphTargetInfluences[i];}
  const poseProof=visualPose&&!rollArt?visualPose({native,entry,tick,carryContext}):null;
  const states={};for(const side of ['l','r']){const st=handState(side,rollArt);states[side]=st;for(const[n,p]of Object.entries(bank[side][st])){const o=native.getObjectByName(n);o.position.fromArray(p.translation);o.quaternion.fromArray(p.rotation);o.scale.fromArray(p.scale);o.updateMatrix();}}
  native.updateMatrixWorld(true);cpu?.update();
  const rows=[];for(const p of props){if(pose.assetRoot(p.st.lane)!==p.source)throw Error('Source relic changed; explicit equip required');for(const[s,n]of p.nodes){n.visible=s.visible;copyTRS(n,s);}
   const visible=!!pose.traceProp(p.st.lane)&&p.source.visible,pOld=p.source.parent.matrixWorld.clone();p.holder.visible=visible;let world=pOld,phase='hover-or-dock',residual=null;
   const hasRoll=!!rollArt&&Number.isFinite(rollArt.u),held=!hover.has(entry)&&(!hasRoll||(!midroll.has(entry)&&Math.min(rollArt.u,1-rollArt.u)<=.09));
   if(held&&visible){const s=p.st.marshalBoneSide,hg=anatomical(s).multiply(M().fromArray(gripRows[entry].find(r=>r.s===s).gripFrame.g)),hp=V(),hq=Q(),hs=V(),op=V(),oq=Q(),os=V(),sp=V(),sq=Q(),ss=V();hg.decompose(hp,hq,hs);pOld.decompose(op,oq,os);authoredStationFrame(T,p.st).decompose(sp,sq,ss);
    const rotation=hq.multiply(sq.invert()).normalize(),station=sp.clone(),origin=hp.clone().sub(sp.multiply(os).applyQuaternion(rotation));world=M().compose(origin,rotation,os);residual=station.applyMatrix4(world).distanceTo(hp);phase='held';}
   setWorld(p.holder,world);rows.push({lane:p.st.lane,visible,phase,residual,sourceMountScale:V().setFromMatrixScale(pOld).toArray(),visualMountScale:V().setFromMatrixScale(world).toArray()});}
  return {tick,entry,states,rows,poseProof,mode,bodyBones:oldBones.length,nativeBones:newBones.size};}
 function dispose(){if(disposed)return;clearProps();cpu?.dispose();native.removeFromParent();disposed=true;}
 // Renderer-only accessor for the existing Forge trace/visual focus code. Do not use for simulation, hit tests, damage or authoritative prop transforms.
 function visualTraceProp(lane=0){const p=props.find(p=>p.st.lane===lane);return p?.holder.visible?p.clone:null;}
 return {equip,syncAfterBody,dispose,props,native,handMeshes,visualTraceProp,bodyBones:oldBones.length,nativeBones:newBones.size,mode};
}
