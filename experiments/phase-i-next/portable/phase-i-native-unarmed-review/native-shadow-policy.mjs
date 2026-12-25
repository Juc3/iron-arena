// Preserve source opaque/alpha-aware shadow intent for replacement visuals.
// Read source flags only; never change original source meshes.
export function applyNativeShadowPolicy(sourceRoot,adapter,mount,spec){
 const meshFor=name=>{const o=sourceRoot.getObjectByName(name);if(o?.isMesh)return o;let m=null;o?.traverse(n=>{if(!m&&n.isMesh)m=n;});return m;};
 const report=[];
 for(const m of mount.bookRoot.children){const old=meshFor(spec.parts[m.name].ranges[0].batch);if(!old)throw Error('Original book shadow authority absent '+m.name);m.castShadow=old.castShadow;m.receiveShadow=old.receiveShadow;report.push({mesh:m.name,source:old.name,cast:m.castShadow,receive:m.receiveShadow});}
 const harness=meshFor(spec.parts.Character_Historian_Tome_Harness_0.ranges[0].batch);if(!harness)throw Error('Original harness shadow authority absent');for(const m of mount.supportMeshes.values()){m.castShadow=harness.castShadow;m.receiveShadow=harness.receiveShadow;report.push({mesh:m.name,source:harness.name,cast:m.castShadow,receive:m.receiveShadow});}
 const hand=meshFor('MarshalBatch_07_07');if(!hand)throw Error('Original gauntlet shadow authority absent');for(const m of adapter.handMeshes){const d=m.parent.children.find(n=>n.name===m.name+'_8weightCPU');if(!d)throw Error('Native CPU hand drawable absent');d.castShadow=hand.castShadow;d.receiveShadow=hand.receiveShadow;d.frustumCulled=false;report.push({mesh:d.name,source:hand.name,cast:d.castShadow,receive:d.receiveShadow});}
 let retained=0,errors=[];adapter.native.traverse(n=>{if(n.isMesh&&!adapter.handMeshes.includes(n)&&!n.name.endsWith('_8weightCPU')){const s=sourceRoot.getObjectByName(n.name);if(s?.isMesh){retained++;if(n.castShadow!==s.castShadow||n.receiveShadow!==s.receiveShadow)errors.push(n.name);}}});if(errors.length)throw Error('Retained source shadow flags differ '+errors.join(','));
 return{retained,errors,report};
}
