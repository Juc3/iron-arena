/** Strict visibility/rig gate: no untrusted toggles, no visibility of body/eye layers changed. */
const diff=(a,b)=>Math.max(...a.elements.map((x,i)=>Math.abs(x-b.elements[i])));
function descendants(node){const meshes=[];node.traverse(o=>{if(o.isMesh)meshes.push(o)});return meshes}
export function validateAssembly(root,info,rig,expected){
 const named=new Map();root.traverse(o=>{if(!named.has(o.name))named.set(o.name,[]);named.get(o.name).push(o)});
 const find=name=>{const eligible=named.get(name);if(!eligible||eligible.length!==1)throw Error('Missing or ambiguous named layer: '+name);return eligible[0]};
 const bodyNames=info.bodyNodes??[];
 if(!bodyNames.length)throw Error('No explicitly protected body nodes');
 const protectedMeshes=new Set(),clothedMeshes=new Set(),alwaysVisibleMeshes=new Set();
 for(const name of bodyNames) for(const o of descendants(find(name)))protectedMeshes.add(o);
 for(const name of info.eyeNodes??[])for(const o of descendants(find(name)))alwaysVisibleMeshes.add(o);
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
  if(!/^[a-z0-9-]+$/.test(def.id)||ids.has(def.id)||!def.label||!Array.isArray(def.nodes)||!def.nodes.length)throw Error('Invalid module manifest');ids.add(def.id);
  const meshes=new Set();for(const name of def.nodes){for(const obj of descendants(find(name)))meshes.add(obj)}
  if(!meshes.size)throw Error('Layer has no geometry: '+def.label);
  for(const m of meshes){if(protectedMeshes.has(m)||clothedMeshes.has(m)||alwaysVisibleMeshes.has(m)||claimed.has(m))throw Error('Layer overlaps protected or duplicate geometry: '+m.name);if(!m.isSkinnedMesh)throw Error('Module is not independently skin-bound: '+m.name);claimed.add(m)}
  modules.set(def.id,{...def,meshes,visible:true});
 }
 // Explicit protected meshes may use vertex-color opaque review material. Reject transparent or hidden body geometry.
 for(const m of [...protectedMeshes,...clothedMeshes]){if(protectedMeshes.has(m)&&clothedMeshes.has(m))throw Error('Body coverage layers overlap');for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat.transparent||mat.opacity<.999||mat.alphaTest>0)throw Error('Protected body review layer is not opaque')}
 const maskRequired=info.maskRequiredModules??[...modules.keys()];
 if(clothedMeshes.size&&(!maskRequired.length||maskRequired.some(id=>!modules.has(id))))throw Error('Masked coverage lacks explicit garment dependency');
 const assembly={modules,protectedMeshes,clothedMeshes,alwaysVisibleMeshes,maskRequired,sharedBoneCount:skeletonBones.size,skinnedMeshesChecked:skeletonCount,maxInverseDiff,maxRestDiff,maxBaselineInverseDiff};
 restoreFullBody(assembly);return assembly;
}
export function restoreFullBody(a){if(!a)return;for(const m of a.protectedMeshes)m.visible=true;for(const m of a.alwaysVisibleMeshes)m.visible=true;for(const m of a.clothedMeshes)m.visible=false;a.coverage='full-opaque-review'}
export function syncCoverage(a){
 if(!a)return;restoreFullBody(a);
 if(a.clothedMeshes.size&&a.maskRequired.length&&a.maskRequired.every(id=>a.modules.get(id).visible)){
  for(const m of a.clothedMeshes)m.visible=true;for(const m of a.protectedMeshes)m.visible=false;a.coverage='clothed-opaque-exposed-skin';
 }
}
export function setModule(assembly,id,visible){const m=assembly?.modules.get(id);if(!m)return false;restoreFullBody(assembly);for(const mesh of m.meshes)mesh.visible=visible;m.visible=visible;syncCoverage(assembly);return true;}
export function moduleStatus(assembly){return [...(assembly?.modules??new Map()).values()].map(m=>({id:m.id,label:m.label,visible:m.visible,meshes:[...m.meshes].map(o=>({name:o.name,visible:o.visible,skinned:o.isSkinnedMesh,vertices:o.geometry.attributes.position.count}))}));}
