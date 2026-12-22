import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import * as T from './dist/vendor/three.module.min.js';
import {createHeavyProp,decodeHeavyPacket,HEAVY_PROP_IDS} from './dist/arsenal-heavy.js';
const rows=[];
for(const id of HEAVY_PROP_IDS){
 const raw=createHeavyProp(T,id),file=await readFile(new URL('./dist/arsenal-models/heavy/'+id+'.iah',import.meta.url)),start=performance.now();
 const packed=decodeHeavyPacket(T,file,id),decodeMs=performance.now()-start;
 const get=o=>{const m=new Map();o.traverse(n=>{if(n.isMesh)m.set(n.name,n);});return m;};
 const a=get(raw),b=get(packed);assert.equal(a.size,b.size);let triangles=0,verts=0;const max={position:0,normal:0,uv:0,color:0};
 for(const [name,x] of a){const y=b.get(name);assert(y);assert.equal(x.parent.name,y.parent.name);assert.strictEqual(x.material,y.material);const p=x.geometry,q=y.geometry;
  assert.equal(p.index.count,q.index.count);
  triangles+=p.index.count/3;verts+=q.attributes.position.count;
  for(const attr of Object.keys(max)){
   const u=p.attributes[attr],v=q.attributes[attr];
   if(!v){assert(attr==='color'&&!y.material.vertexColors||attr==='uv'&&!y.material.map);continue;}
   assert.equal(u.itemSize,v.itemSize);
   for(let i=0;i<p.index.count;i++){
    const ai=p.index.array[i]*u.itemSize,bi=q.index.array[i]*v.itemSize;
    for(let k=0;k<u.itemSize;k++)max[attr]=Math.max(max[attr],Math.abs(u.array[ai+k]-v.array[bi+k]));
   }
  }

 }
 assert(max.position<.0000007&&max.normal<.000017&&max.uv<.000012&&max.color<.000009,JSON.stringify({id,max}));
 assert.deepEqual(raw.userData.arsenalIdleMotion??[],packed.userData.arsenalIdleMotion??[]);
 // Corrupt/truncated packets fail closed, not silently accepted.
 const bad=Buffer.from(file);bad[0]=0;assert.throws(()=>decodeHeavyPacket(T,bad,id));assert.throws(()=>decodeHeavyPacket(T,file.subarray(0,file.length-9),id));
 rows.push({id,triangles,verts,bytes:file.length,max,decodeMs});
}
console.log(JSON.stringify(rows,null,2));
