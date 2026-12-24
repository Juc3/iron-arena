import fs from 'node:fs';import assert from 'node:assert/strict';import * as T from '../marshal-body-v12-game/dist/vendor/three.module.min.js';import {makeMarshalArmorSizing} from '../marshal-body-v12-game/dist/marshal-armor-size.js';
const p=new URL('../marshal-body-v12-game/dist/marshal/',import.meta.url),man=JSON.parse(fs.readFileSync(new URL('manifest.json',p))),meta=JSON.parse(fs.readFileSync(new URL('armor-controls.json',p))),buf=Buffer.concat(man.parts.map(n=>fs.readFileSync(new URL(n.file,p))));const n=buf.readUInt32LE(12),j=JSON.parse(buf.subarray(20,20+n)),binary=28+n;
const dtype={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},arity={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};const root=new T.Group(),base=new Map(),untouched=[];
function attr(i){let a=j.accessors[i],v=j.bufferViews[a.bufferView],Ctor=dtype[a.componentType],x=new Ctor(buf.buffer,buf.byteOffset+binary+(v.byteOffset??0)+(a.byteOffset??0),a.count*arity[a.type]);return new T.BufferAttribute(Ctor.from(x),arity[a.type],!!a.normalized);}
for(const o of j.nodes){if(o.mesh===undefined)continue;const pp=j.meshes[o.mesh].primitives;if(pp.length!==1)continue;const q=pp[0],geo=new T.BufferGeometry();for(const [k,v]of Object.entries(q.attributes))geo.setAttribute(k==='POSITION'?'position':k,attr(v));geo.setIndex(attr(q.indices));const m=new T.SkinnedMesh(geo,new T.MeshStandardMaterial());m.name=o.name;root.add(m);base.set(o.name,Float32Array.from(geo.attributes.position.array));for(const [k,a]of Object.entries(geo.attributes))if(k!=='position')untouched.push([a,Buffer.from(a.array.buffer.slice(0))]);untouched.push([geo.index,Buffer.from(geo.index.array.buffer.slice(0))]);}
const size=makeMarshalArmorSizing(root,meta);const pos=name=>root.getObjectByName(name).geometry.attributes.position.array;
const gp=new Map(),pp=new Map();for(const g of size.groups())gp.set(g,1);for(const p of size.pieces())pp.set(p,1);
let checks=0,nonTarget=0;
function check(names){
 const map=new Map();for(const [name,p]of Object.entries(meta.pieces))for(const r of p.ranges){let a=map.get(r.batch);if(!a)map.set(r.batch,a=[]);a.push({...r,piece:name});}
 for(const [name,b]of base){const a=pos(name);const expected=Float32Array.from(b);
  for(const r of map.get(name)??[]){const p=meta.pieces[r.piece],g=meta.groups[p.group],gs=gp.get(p.group),ps=pp.get(r.piece);
   for(let x=r.vertexStart*3;x<(r.vertexStart+r.vertexCount)*3;x+=3)for(let k=0;k<3;k++){
    const idx=x+k;expected[idx]=gs===1&&ps===1?b[idx]:g.groupPivot[k]+gs*(p.piecePivot[k]+ps*(b[idx]-p.piecePivot[k])-g.groupPivot[k]);checks++;
   }
  }
  assert.deepEqual(Buffer.from(a.buffer),Buffer.from(expected.buffer),name);nonTarget+=a.length;
 }
}
for(const g of size.groups()){
 for(const v of [.85,1.15]){assert.equal(size.setGroup(g,v).value,v);gp.set(g,v);check();}size.setGroup(g,1);gp.set(g,1);
}
for(const p of size.pieces()){
 const g=meta.pieces[p].group;size.setGroup(g,1.15);gp.set(g,1.15);size.setPiece(p,.85);pp.set(p,.85);check();size.setPiece(p,1);pp.set(p,1);size.setGroup(g,1);gp.set(g,1);
}
for(const g of size.groups()){size.setGroup(g,1.02);gp.set(g,1.02);}for(const p of size.pieces()){size.setPiece(p,.98);pp.set(p,.98);}check();
size.reset();for(const k of gp.keys())gp.set(k,1);for(const k of pp.keys())pp.set(k,1);check();for(const [a,b]of untouched)assert.deepEqual(Buffer.from(a.array.buffer),b);assert.throws(()=>size.setPiece('nonexistent',1.2));assert.throws(()=>size.setGroup(size.groups()[0],NaN));console.log(JSON.stringify({stats:size.stats(),checks,allVertexComparisons:nonTarget,nonPositionBuffersUnchanged:untouched.length,resetByteExact:true,source:'actual shipped chunk binary loaded into Three.BufferGeometry/SkinnedMesh; not browser or full GLTFLoader'},null,2));
