// Export the exact procedural art meshes to compact immutable binary
// packets. This is offline authoring; no runtime fetch on base game startup.
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../../dist/vendor/three.module.min.js';
import {createArcanaProp,ARCANA_PROP_IDS,ARCANA_BAKE_REVISION} from '../../dist/arsenal-arcana.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),out=resolve(root,'dist/arsenal-models/arcana'),research=resolve(root,'research/arsenal-arcana');
await mkdir(out,{recursive:true});await mkdir(research,{recursive:true});
const stats=[];
for(const id of ARCANA_PROP_IDS){
 const chunks=[],entries=[];let offset=0,totalVertices=0,totalTris=0,meshCount=0;
 function attr(a){const arr=a.array;const align=(offset+3)&~3;if(align>offset)chunks.push(Buffer.alloc(align-offset));offset=align;
  const buf=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);chunks.push(buf);
  const type=arr instanceof Float32Array?'f32':arr instanceof Uint16Array?'u16':arr instanceof Uint32Array?'u32':null;
  if(!type)throw Error('Unexpected array type '+arr.constructor.name);
  const spec={offset,length:arr.length,type,itemSize:a.itemSize};offset+=buf.byteLength;return spec;
 }
 function serialize(n){
  const node={name:n.name,position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),visible:n.visible,userData:n.userData,children:n.children.map(serialize)};
  if(n.isMesh){
   const g=n.geometry,attrs={};for(const name of ['position','normal','color','uv'])attrs[name]=attr(g.getAttribute(name));
   const index=attr(g.index);
   node.mesh={role:n.name.split('-').at(-1),attrs,index,receiveShadow:n.receiveShadow,castShadow:n.castShadow,
    bounds:{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()},sphere:{center:g.boundingSphere.center.toArray(),radius:g.boundingSphere.radius}};
   totalVertices+=g.attributes.position.count;totalTris+=g.index.count/3;meshCount++;
  }
  return node;
 }
 for(const mirror of id==='thunder-reliquary'?[false,true]:[false])entries.push({mirror,tree:serialize(createArcanaProp(T,id,{mirror}))});
 const header=Buffer.from(JSON.stringify({schema:1,revision:ARCANA_BAKE_REVISION,id,templates:entries})),start=Buffer.alloc((12+header.length+3)&~3);
 start.write('IARCAV01');start.writeUInt32LE(header.length,8);header.copy(start,12);
 const raw=Buffer.concat([start,...chunks]),packed=gzipSync(raw,{level:9});
 if(!gunzipSync(packed).equals(raw))throw Error('Geometry compression parity');
 const sha=createHash('sha256').update(raw).digest('hex'),gzipSha=createHash('sha256').update(packed).digest('hex');
 await writeFile(resolve(out,id+'.'+ARCANA_BAKE_REVISION+'.arcana'),packed);
 stats.push({id,packedBytes:packed.length,rawBytes:raw.length,meshCount,totalVertices,totalTris,sha256Raw:sha,sha256Packed:gzipSha});
}
await writeFile(resolve(research,'geometry-bake-stats.json'),JSON.stringify({format:'IARCAV01 gzip packets, exact Float32 position/normal/color/uv and typed index arrays',revision:ARCANA_BAKE_REVISION,rows:stats},null,2)+'\n');
console.log(JSON.stringify(stats,null,2));
