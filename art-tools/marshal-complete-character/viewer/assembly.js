/** Strict visibility/rig gate: no untrusted toggles, no visibility of body/eye layers changed. */
const diff=(a,b)=>Math.max(...a.elements.map((x,i)=>Math.abs(x-b.elements[i])));
function descendants(node){const meshes=[];node.traverse(o=>{if(o.isMesh)meshes.push(o)});return meshes}
export function validateAssembly(root,info,rig,expected){
 const named=new Map();root.traverse(o=>{if(!named.has(o.name))named.set(o.name,[]);named.get(o.name).push(o)});
 const find=name=>{const eligible=named.get(name);if(!eligible||eligible.length!==1)throw Error('Missing or ambiguous named layer: '+name);return eligible[0]};
 const bodyNames=info.bodyNodes??[];
 if(!bodyNames.length)throw Error('No explicitly protected body nodes');
 const protectedMeshes=new Set(),clothedMeshes=new Set(),alwaysVisibleMeshes=new Set(),opaqueAdditional=new Set();
 for(const name of bodyNames) for(const o of descendants(find(name)))protectedMeshes.add(o);
 for(const name of info.eyeNodes??[])for(const o of descendants(find(name)))alwaysVisibleMeshes.add(o);
 for(const name of info.alwaysVisibleNodes??[])for(const o of descendants(find(name))){alwaysVisibleMeshes.add(o);opaqueAdditional.add(o);}
 for(const name of info.clothedBodyNodes??[])for(const o of descendants(find(name)))clothedMeshes.add(o);
 if(![...protectedMeshes].some(o=>o.isSkinnedMesh))throw Error('Protected body review layer has no skinned mesh');
 const bodySkin=[...protectedMeshes].find(o=>o.isSkinnedMesh),bodySkeleton=bodySkin.skeleton;
 const skeletonBones=new Set(bodySkeleton.bones),bodyNamesRig=new Set(bodySkeleton.bones.map(b=>b.name));
 if(skeletonBones.size!==bodyNamesRig.size||skeletonBones.size!==rig.rest.size)throw Error('Assembly has duplicate or disconnected bones');
 let skeletonCount=0,maxInverseDiff=0;
 const byBone=new Map(bodySkeleton.bones.map((b,i)=>[b,bodySkeleton.boneInverses[i]]));
 if(!expected?.bones||Object.keys(expected.bones).length!==skeletonBones.size)throw Error('Selected B2 rig signature missing');
 let maxRestDiff=0,maxBaselineInverseDiff=0;
 const arrDiff=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
 for(const b of skeletonBones){
  const e=expected.bones[b.name];if(!e)throw Error('Not a selected B2 joint: '+b.name);
  const parent=b.parent?.isBone?b.parent.name:null;if(parent!==e.parent)throw Error('Joint hierarchy differs from selected B2: '+b.name);
  const q=b.quaternion.toArray();const qActual=Math.min(arrDiff(q,e.q),arrDiff(q,e.q.map(x=>-x)));
  const rest=Math.max(arrDiff(b.position.toArray(),e.p),arrDiff(b.scale.toArray(),e.s),qActual);
  const inv=arrDiff(byBone.get(b).elements,e.inverse);
  if(!Number.isFinite(rest)||rest>2e-5||!Number.isFinite(inv)||inv>2e-5)throw Error('Bind transform differs from selected B2: '+b.name);
  maxRestDiff=Math.max(maxRestDiff,rest);maxBaselineInverseDiff=Math.max(maxBaselineInverseDiff,inv);
 }
 for(const skin of rig.skins){
  const s=skin.skeleton;if(s.bones.length!==s.boneInverses.length||!s.bones.length)throw Error('Invalid skin matrices: '+skin.name);
  for(let i=0;i<s.bones.length;i++){
   const b=s.bones[i],ref=byBone.get(b);if(!ref)throw Error('Independent skeleton or bone not shared: '+skin.name+' / '+b.name);
   const d=diff(s.boneInverses[i],ref);if(!Number.isFinite(d)||d>1e-5)throw Error('Incompatible inverse bind: '+skin.name+' / '+b.name);maxInverseDiff=Math.max(maxInverseDiff,d);
  }
  const ji=skin.geometry.attributes.skinIndex,jw=skin.geometry.attributes.skinWeight;
  if(!ji||!jw||ji.count!==jw.count||ji.itemSize!==4||jw.itemSize!==4)throw Error('Malformed skin attributes: '+skin.name);
  for(let i=0;i<ji.count;i++){
   const ix=[ji.getX(i),ji.getY(i),ji.getZ(i),ji.getW(i)],w=[jw.getX(i),jw.getY(i),jw.getZ(i),jw.getW(i)];
   if(ix.some(x=>!Number.isInteger(x)||x<0||x>=s.bones.length)||w.some(x=>!Number.isFinite(x)||x<0)||Math.abs(w.reduce((a,b)=>a+b,0)-1)>.002)throw Error('Invalid skin vertex influences: '+skin.name+' / '+i);
  }
  skeletonCount++;
 }
 const claimed=new Set(),ids=new Set(),modules=new Map();
 for(const def of info.modules??[]){
  if(!/^[a-z0-9-]+$/.test(def.id)||ids.has(def.id)||!def.label||!['armor','clothing','appearance'].includes(def.kind??'clothing')||!Array.isArray(def.nodes)||!def.nodes.length)throw Error('Invalid module manifest');ids.add(def.id);
  const meshes=new Set();for(const name of def.nodes){for(const obj of descendants(find(name)))meshes.add(obj)}
  if(!meshes.size)throw Error('Layer has no geometry: '+def.label);
  for(const m of meshes){if(protectedMeshes.has(m)||clothedMeshes.has(m)||alwaysVisibleMeshes.has(m)||claimed.has(m))throw Error('Layer overlaps protected or duplicate geometry: '+m.name);if(!m.isSkinnedMesh)throw Error('Module is not independently skin-bound: '+m.name);claimed.add(m)}
  modules.set(def.id,{...def,kind:def.kind??'clothing',meshes,visible:true});
 }
 for(const skin of rig.skins)if(!claimed.has(skin)&&!protectedMeshes.has(skin)&&!clothedMeshes.has(skin)&&!alwaysVisibleMeshes.has(skin))throw Error('Unassigned skinned layer: '+skin.name);
 // Explicit protected meshes may use vertex-color opaque review material. Reject transparent or hidden body geometry.
 for(const m of [...protectedMeshes,...clothedMeshes,...opaqueAdditional]){if(protectedMeshes.has(m)&&clothedMeshes.has(m))throw Error('Body coverage layers overlap');for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat.transparent||mat.opacity<.999||mat.alphaTest>0)throw Error('Protected body review layer is not opaque')}
 const maskRequired=info.maskRequiredModules??[...modules.keys()];
 if(clothedMeshes.size&&(!maskRequired.length||maskRequired.some(id=>!modules.has(id)||modules.get(id).kind!=='clothing')))throw Error('Masked coverage lacks explicit garment dependency');
 let mantleFit=null;
 if(info.mantleFitMorph){
  const def=info.mantleFitMorph,moduleId=def.moduleId??'mantle',mantle=modules.get(moduleId);
  if(!mantle||!['mantle','character-cloak'].includes(moduleId)||!(/^(ArmorFit_V[89]|CloakFit_V9)$/.test(def.name))||!Array.isArray(def.meshNodes)||!def.meshNodes.length||!Array.isArray(def.activeWhenAnyModules)||def.activeWhenAnyModules.length!==2||!def.activeWhenAnyModules.includes('armor-torso')||!def.activeWhenAnyModules.includes('armor-shoulders')||def.defaultWeight!==1)throw Error('Invalid mantle fit contract');
  const targets=[],fitMeshes=new Set();let maxDelta=0;
  for(const name of def.meshNodes)for(const mesh of descendants(find(name))){
   if(!mantle.meshes.has(mesh)||fitMeshes.has(mesh))throw Error('Mantle morph target not uniquely within mantle: '+mesh.name);
   const index=mesh.morphTargetDictionary?.[def.name],influence=mesh.morphTargetInfluences?.[index],attr=mesh.geometry.morphAttributes.position?.[index];
   if(!Number.isInteger(index)||!Number.isFinite(influence)||!attr||attr.count!==mesh.geometry.attributes.position.count||!mesh.geometry.morphTargetsRelative)throw Error('Missing or invalid mantle morph primitive: '+mesh.name);
   if(Math.abs(influence-def.defaultWeight)>1e-5)throw Error('Unexpected default mantle morph weight: '+mesh.name);
   for(let i=0;i<attr.count;i++){const d=Math.hypot(attr.getX(i),attr.getY(i),attr.getZ(i));if(!Number.isFinite(d))throw Error('Nonfinite mantle morph');maxDelta=Math.max(maxDelta,d);}
   fitMeshes.add(mesh);targets.push({mesh,index});
  }
  if(!fitMeshes.size||maxDelta<.001||[...mantle.meshes].some(m=>Number.isInteger(m.morphTargetDictionary?.[def.name])&&!fitMeshes.has(m)))throw Error('Incomplete or ineffective mantle morph contract');
  mantleFit={...def,moduleId,targets,maxDelta,weight:def.defaultWeight};
 }
 let cloakPoseMorphs=null;
 if(info.cloakPoseMorphs){
  const def=info.cloakPoseMorphs,cloak=modules.get(def.moduleId??'character-cloak'),allowed=/^(CloakStride_[RL]|CloakCrouch)$/;
  if(!cloak||!Array.isArray(def.meshNodes)||!def.meshNodes.length||!def.targets||def.defaultWeight!==0)throw Error('Invalid cloak pose corrective contract');
  const poseMap=Object.entries(def.targets);if(!poseMap.length||poseMap.some(([pose,name])=>!['stride','crouch','relaxed','guard','raise','elbow'].includes(pose)||!allowed.test(name)))throw Error('Invalid cloak pose/target mapping');
  const primitives=new Set(),targets=[],seenNames=new Set(),maxDelta={};
  for(const name of def.meshNodes)for(const mesh of descendants(find(name))){
   if(!cloak.meshes.has(mesh)||primitives.has(mesh))throw Error('Cloak corrective target outside unique cloak mesh: '+mesh.name);primitives.add(mesh);
   if(def.nodeTargets){const declared=def.nodeTargets[name];const actual=Object.keys(mesh.morphTargetDictionary??{}).filter(n=>allowed.test(n));if(!Array.isArray(declared)||declared.length!==actual.length||declared.some(n=>!actual.includes(n)))throw Error('Cloak primitive corrective names differ from manifest: '+mesh.name);}
   for(const [target,index] of Object.entries(mesh.morphTargetDictionary??{})){
    if(!allowed.test(target))continue;
    const attr=mesh.geometry.morphAttributes.position?.[index],influence=mesh.morphTargetInfluences?.[index];
    if(!attr||attr.count!==mesh.geometry.attributes.position.count||!mesh.geometry.morphTargetsRelative||!Number.isFinite(influence)||Math.abs(influence)>1e-6)throw Error('Invalid default cloak corrective: '+mesh.name+' / '+target);
    let peak=0;for(let i=0;i<attr.count;i++){const d=Math.hypot(attr.getX(i),attr.getY(i),attr.getZ(i));if(!Number.isFinite(d))throw Error('Nonfinite cloak corrective');peak=Math.max(peak,d)}
    maxDelta[target]=Math.max(maxDelta[target]??0,peak);seenNames.add(target);targets.push({mesh,index,target});
   }
  }
  const noOps=new Set(def.noOpTargets??[]);if([...noOps].some(name=>!poseMap.some(([,target])=>target===name)||name!=='CloakCrouch'||!seenNames.has(name)||maxDelta[name]>1e-7))throw Error('Invalid declared zero-delta cloak preset');
  if((def.unusedTargets??[]).some(name=>!allowed.test(name)||!seenNames.has(name))||poseMap.some(([,name])=>!seenNames.has(name)||(!noOps.has(name)&&maxDelta[name]<.001))||[...cloak.meshes].some(m=>Object.keys(m.morphTargetDictionary??{}).some(n=>allowed.test(n))&&!primitives.has(m)))throw Error('Incomplete/ineffective cloak corrective targets');
  cloakPoseMorphs={...def,moduleId:def.moduleId??'character-cloak',targets:poseMap,primitives:targets,maxDelta,active:null};
 }
 const assembly={modules,protectedMeshes,clothedMeshes,alwaysVisibleMeshes,maskRequired,mantleFit,cloakPoseMorphs,sharedBoneCount:skeletonBones.size,skinnedMeshesChecked:skeletonCount,maxInverseDiff,maxRestDiff,maxBaselineInverseDiff};
 restoreFullBody(assembly);return assembly;
}
export function restoreFullBody(a){if(!a)return;for(const m of a.protectedMeshes)m.visible=true;for(const m of a.alwaysVisibleMeshes)m.visible=true;for(const m of a.clothedMeshes)m.visible=false;a.coverage='full-opaque-review'}
export function syncCoverage(a){
 if(!a)return;restoreFullBody(a);
 if(a.mantleFit){const fit=a.mantleFit,w=fit.activeWhenAnyModules.some(id=>a.modules.get(id)?.visible)?1:0;for(const t of fit.targets)t.mesh.morphTargetInfluences[t.index]=w;fit.weight=w;}
 if(a.clothedMeshes.size&&a.maskRequired.length&&a.maskRequired.every(id=>a.modules.get(id).visible)){
  for(const m of a.clothedMeshes)m.visible=true;for(const m of a.protectedMeshes)m.visible=false;a.coverage='clothed-opaque-exposed-skin';
 }
}
export function setModule(assembly,id,visible){const m=assembly?.modules.get(id);if(!m)return false;restoreFullBody(assembly);for(const mesh of m.meshes)mesh.visible=visible;m.visible=visible;syncCoverage(assembly);return true;}
export function moduleStatus(assembly){return [...(assembly?.modules??new Map()).values()].map(m=>({id:m.id,label:m.label,kind:m.kind,visible:m.visible,meshes:[...m.meshes].map(o=>({name:o.name,visible:o.visible,skinned:o.isSkinnedMesh,vertices:o.geometry.attributes.position.count}))}));}

export function mantleFitStatus(a){const f=a?.mantleFit;return f?{name:f.name,moduleId:f.moduleId,weight:f.weight,maxDelta:f.maxDelta,activeWhenAnyModules:f.activeWhenAnyModules,targets:f.targets.map(x=>({name:x.mesh.name,weight:x.mesh.morphTargetInfluences[x.index]}))}:null;}

export function applyCloakPoseMorph(a,pose){const f=a?.cloakPoseMorphs;if(!f)return;const target=f.targets.find(([id])=>id===pose)?.[1]??null;for(const p of f.primitives)p.mesh.morphTargetInfluences[p.index]=p.target===target?1:0;f.active=target;}
export function cloakPoseMorphStatus(a){const f=a?.cloakPoseMorphs;return f?{moduleId:f.moduleId,targets:Object.fromEntries(f.targets),active:f.active,noOpTargets:f.noOpTargets??[],activeNoOp:(f.noOpTargets??[]).includes(f.active),maxDelta:f.maxDelta,weights:f.primitives.map(p=>({mesh:p.mesh.name,target:p.target,weight:p.mesh.morphTargetInfluences[p.index]}))}:null;}
