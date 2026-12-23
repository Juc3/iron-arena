import {writeFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {createArcanaProp,ARCANA_PROP_IDS} from './dist/arsenal-arcana.js';
const roles={};
for(const id of ARCANA_PROP_IDS){for(const mirror of id==='thunder-reliquary'?[false,true]:[false]){createArcanaProp(T,id,{mirror}).traverse(o=>{if(!o.isMesh)return;const role=o.name.split('-').at(-1),m=o.material;roles[role]={metalness:m.metalness??0,roughness:m.roughness??1,normalScale:m.normalScale?.x??0,emissiveFactor:m.emissive?.toArray().map(x=>x*m.emissiveIntensity)??[0,0,0],clearcoat:m.clearcoat??0,clearcoatRoughness:m.clearcoatRoughness??0,ior:m.ior??null,envMapIntensity:m.envMapIntensity??null,type:m.type,baseColor:m.color.toArray(),vertexColors:m.vertexColors};});}}
await writeFile('runtime-materials.json', JSON.stringify(roles,null,2));
