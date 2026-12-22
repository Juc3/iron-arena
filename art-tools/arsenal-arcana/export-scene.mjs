// Offline editable asset exchange: exact authored meshes, local node hierarchy,
// material role and linear vertex colors. No runtime changes.
import {writeFile} from 'node:fs/promises';
import * as T from '../../dist/vendor/three.module.min.js';
import {createArcanaProp,ARCANA_PROP_IDS,ARCANA_BAKE_REVISION} from '../../dist/arsenal-arcana.js';
const scene={revision:ARCANA_BAKE_REVISION,props:{},grain:null};
function serialize(o){
 const row={name:o.name,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),userData:o.userData,children:o.children.map(serialize)};
 if(o.isMesh){
  const g=o.geometry,m=o.material,attrs={};for(const n of ['position','normal','color','uv'])attrs[n]=Array.from(g.attributes[n].array);
  row.mesh={attrs,indices:Array.from(g.index.array),role:o.name.split('-').at(-1)};
  if(!scene.grain&&m.bumpMap?.image?.data)scene.grain={width:m.bumpMap.image.width,height:m.bumpMap.image.height,bump:Array.from(m.bumpMap.image.data),albedo:Array.from(m.map.image.data)};
 }
 return row;
}
for(const id of ARCANA_PROP_IDS)scene.props[id]=(id==='thunder-reliquary'?[false,true]:[false]).map(mirror=>({mirror,tree:serialize(createArcanaProp(T,id,{mirror}))}));
await writeFile(process.argv[2]||'/tmp/arcana-export.json',JSON.stringify(scene));
