/** Exact Three.js visual prop buffer dump, editable Blender source pipeline.
 * Art coordinates are only game scene units, not real-world build data.
 * No runtime file, rig, input or gameplay changes.
 */
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import * as T from '../../dist/vendor/three.module.min.js';
import {createHeavyProp,HEAVY_PROP_IDS} from '../../dist/arsenal-heavy.js';
const out=resolve(process.argv[2]??'/tmp/arsenal-heavy-scene.json');
const scene={};
for(const id of HEAVY_PROP_IDS){
 const root=createHeavyProp(T,id),meshes=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),
   uv=g.getAttribute('uv'),c=g.getAttribute('color'),idx=g.index;
  const key=o.name.split('/').at(-1),m=o.material;
  const group=o.parent===root?'base':o.parent.name;
  meshes.push({key,name:o.name,group,position:[...p.array],normal:[...n.array],uv:uv?[...uv.array]:null,
   color:c?[...c.array]:null,index:idx?[...idx.array]:Array.from({length:p.count},(_,i)=>i),
   material:{vertexColors:m.vertexColors,metalness:m.metalness??0,roughness:m.roughness??1,color:m.color.toArray(),
    emissive:m.emissive?.toArray()??null,emissiveIntensity:m.emissiveIntensity??0,
    clearcoat:m.clearcoat??0,clearcoatRoughness:m.clearcoatRoughness??0,normalScale:m.normalScale?.toArray()??null,
    basic:m.isMeshBasicMaterial===true}});
 });
 scene[id]={name:root.name,motion:root.userData.arsenalIdleMotion??[],meshes};
}
await writeFile(out,JSON.stringify(scene));
console.log(JSON.stringify(Object.fromEntries(Object.entries(scene).map(([id,x])=>[id,{vertices:x.meshes.reduce((a,m)=>a+m.position.length/3,0),triangles:x.meshes.reduce((a,m)=>a+m.index.length/3,0),parts:x.meshes.length}])),null,2));
