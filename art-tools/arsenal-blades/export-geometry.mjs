/** Offline exact model-art geometry dump and compact synchronous asset encoding.
 * Source module is a staged model candidate, not generated runtime loader.
 * Positions quantized to 1 micro game-scene unit, normals to signed int16,
 * UVs to 16-bit normalized units; no runtime geometry authoring or downloads.
 */
import {writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import * as T from '../../dist/vendor/three.module.min.js';
if(!process.argv[2]||!process.argv[3])throw new Error('Usage: node export-geometry.mjs source-module output-module [raw-scene.json]');
const source=resolve(process.argv[2]),out=resolve(process.argv[3]),dump=process.argv[4]&&resolve(process.argv[4]);
const {createBladeProp,BLADE_PROP_IDS}=await import(pathToFileURL(source));
function pack(values,scale,stride){
 const bytes=[],last=Array(stride).fill(0);
 for(let i=0;i<values.length;i++){
  const j=i%stride,n=Math.round(values[i]*scale),d=n-last[j];last[j]=n;
  let v=(d<0?-d*2-1:d*2);
  while(v>=128){bytes.push((v%128)|128);v=Math.floor(v/128);}bytes.push(v);
 }
 return Buffer.from(bytes).toString('base64');
}
const encoded={},scene={};
for(const id of BLADE_PROP_IDS){
 const prop=createBladeProp(T,id),meshes=[],raw=[];
 for(const o of prop.children){
  if(!o.isMesh)continue;const g=o.geometry,position=g.attributes.position.array,normal=g.attributes.normal.array,uv=g.attributes.uv?.array??null,index=g.index?.array??Uint32Array.from({length:g.attributes.position.count},(_,i)=>i);
  const key=o.name==='oathglass-faceted-star'?'star':o.name.endsWith('raised-medallion-rims')?'rims':o.name.split('-').at(-1);
  meshes.push({key,count:position.length/3,indexCount:index.length,p:pack(position,1e6,3),n:pack(normal,32767,3),u:uv?pack(uv,65535,2):null,i:pack(index,1,1)});
  raw.push({key,name:o.name,position:Array.from(position),normal:Array.from(normal),uv:uv?Array.from(uv):null,index:Array.from(index)});
 }
 encoded[id]={id,schema:1,info:prop.userData.artMetrics,meshes};
 scene[id]={info:prop.userData.artMetrics,meshes:raw};
}
await writeFile(out,'// Quantized original visual-prop geometry, generated offline from the traced art models.\nexport const BAKED_BLADE_MESHES='+JSON.stringify(encoded)+';\n');
if(process.env.IRON_BLADE_RECORD_DIR){
 const dir=resolve(process.env.IRON_BLADE_RECORD_DIR);await mkdir(dir,{recursive:true});
 for(const [id,data] of Object.entries(encoded))await writeFile(resolve(dir,id+'.json'),JSON.stringify(data));
}

if(dump)await writeFile(dump,JSON.stringify(scene));
console.log(JSON.stringify(Object.fromEntries(Object.entries(encoded).map(([k,v])=>[k,{vertices:v.meshes.reduce((a,m)=>a+m.count,0),triangles:v.meshes.reduce((a,m)=>a+m.indexCount/3,0),encodedBytes:v.meshes.reduce((a,m)=>a+m.p.length+m.n.length+(m.u?.length??0)+m.i.length,0)}])),null,2));
