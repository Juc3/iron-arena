// Reproducible 2x geometry pass for the six Blender-authored Iron Arena GLBs.
// No runtime dependency. Base nodes, material properties and primitive slots are untouched.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../../dist/roster/',import.meta.url));
const ULTRA=process.argv.includes('--ultra');
const INPUT=ULTRA?join(ROOT,'detail'):ROOT;
const DEST=join(ROOT,ULTRA?'ultra':'detail');
const IDS=['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray'];
const TYPES={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const MODES={5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
const add=(a,b)=>a.map((x,j)=>x+b[j]), sub=(a,b)=>a.map((x,j)=>x-b[j]);
const mul=(a,n)=>a.map(x=>x*n), avg=(a,b,c)=>mul(add(add(a,b),c),1/3);
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0);
const norm=a=>Math.hypot(...a);
const direction=(a,otherwise=[0,1,0])=>norm(a)>1e-12?mul(a,1/norm(a)):otherwise;
const point=(a,i)=>Array.from(a.array.subarray(i*a.components,(i+1)*a.components));
const sha=d=>createHash('sha256').update(d).digest('hex');
const glbJSON=0x4e4f534a,glbBIN=0x004e4942,magic=0x46546c67;

function load(data,id){
 assert.equal(data.readUInt32LE(0),magic,`${id} invalid GLB`);
 assert.equal(data.readUInt32LE(4),2);assert.equal(data.readUInt32LE(8),data.length);
 const jsonSize=data.readUInt32LE(12);assert.equal(data.readUInt32LE(16),glbJSON);
 const source=JSON.parse(data.subarray(20,20+jsonSize).toString());
 const binSize=data.readUInt32LE(20+jsonSize);assert.equal(data.readUInt32LE(24+jsonSize),glbBIN);
 const bin=data.subarray(28+jsonSize,28+jsonSize+binSize);
 assert.equal(source.buffers.length,1);assert.ok(!source.buffers[0].uri);
 // Reject unsupported linked or compressed schemas, rather than silently changing their accessors.
 assert.ok(!source.animations?.length&&!source.skins?.length&&!source.images?.length,
   `${id} adds linked data; update the geometry rewriter before extending it`);
 assert.ok(!source.extensionsRequired?.length);
 assert.ok(source.meshes.every(m=>m.primitives.every(p=>!p.targets?.length&&!p.extensions&&(!p.mode||p.mode===4))));
 return {source,bin};
}
function writeGLB(json,blob){
 const textBuffer=Buffer.from(JSON.stringify(json));
 const pad=(4-textBuffer.length%4)%4;
 const js=Buffer.concat([textBuffer,Buffer.alloc(pad,0x20)]);
 const bin=Buffer.concat([blob,Buffer.alloc((4-blob.length%4)%4)]);
 const h=Buffer.alloc(20),bh=Buffer.alloc(8);
 h.writeUInt32LE(magic,0);h.writeUInt32LE(2,4);
 h.writeUInt32LE(20+js.length+8+bin.length,8);h.writeUInt32LE(js.length,12);h.writeUInt32LE(glbJSON,16);
 bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(glbBIN,4);
 return Buffer.concat([h,js,bh,bin]);
}
function read(g,bin,index){
 const a=g.accessors[index],view=g.bufferViews[a.bufferView];
 assert.ok(!a.normalized&&!a.sparse);assert.equal(view.buffer,0);
 const [bytes,get]=MODES[a.componentType],components=TYPES[a.type];
 assert.ok(components===1||a.componentType===5126);
 const base=(view.byteOffset||0)+(a.byteOffset||0), stride=view.byteStride||bytes*components;
 const C=a.componentType===5126?Float32Array:Uint32Array;
 const array=new C(a.count*components);
 for(let i=0;i<a.count;i++)for(let j=0;j<components;j++)array[i*components+j]=bin[get](base+i*stride+j*bytes);
 assert.ok(array.every(Number.isFinite));
 return {a,components,array};
}
function createWriter(g){
 const buffers=[];let offset=0;
 g.accessors=[];g.bufferViews=[];g.buffers=[{byteLength:0}];
 function write(data,type,componentType,target,measure=false){
  assert.ok(data.every(Number.isFinite));
  const pad=(4-offset%4)%4;if(pad){buffers.push(Buffer.alloc(pad));offset+=pad;}
  const bytes=componentType===5123?2:4;
  const put=componentType===5123?'writeUInt16LE':componentType===5125?'writeUInt32LE':'writeFloatLE';
  const block=Buffer.alloc(data.length*bytes);
  for(let i=0;i<data.length;i++)block[put](data[i],i*bytes);
  const v=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:block.length,target})-1;
  const componentCount=TYPES[type];const a={bufferView:v,componentType,count:data.length/componentCount,type};
  if(measure){
   const min=Array(componentCount).fill(Infinity),max=Array(componentCount).fill(-Infinity);
   for(let i=0;i<data.length;i++){const v=data[i],j=i%componentCount;min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);}
   a.min=min;a.max=max;
  }
  const num=g.accessors.push(a)-1;buffers.push(block);offset+=block.length;return num;
 }
 function finish(){g.buffers[0].byteLength=offset;return Buffer.concat(buffers);}
 return {write,finish};
}

const plateMaterial=/ceramic|metal|iron|oxide|cast|titanium|vitreous|anodized|aged ivory|bronze/i;
const coreSection=/plate|thorax|carapace|chest|cuirass|shell|upper|lower|hull|mask|torso|pylon|flar|spine|keel|crown|shoulder|differential|armou?r/i;
const thinSection=/cable|spring|seam|rubber|seal|wire|optic|axial|vent|fin edge|greeble|collar|strut|track|guard|truss|wheel|foot|soles?|gasket/i;
const rank=(a,b)=>b.score-a.score||a.order-b.order;
function planGeometry(g,bin){
 const pieces=[],plateCandidates=[],tessellation=[];let baseTris=0;
 for(const [mi,mesh] of g.meshes.entries())for(const [pi,p] of mesh.primitives.entries()){
  const attrs=Object.fromEntries(Object.entries(p.attributes).map(([name,i])=>[name,read(g,bin,i)]));
  assert.ok(attrs.POSITION&&attrs.NORMAL);
  assert.ok(Object.keys(attrs).every(k=>['POSITION','NORMAL','TEXCOORD_0','TEXCOORD_1','COLOR_0'].includes(k)),
   `Unsupported vertex field on ${mesh.name}`);
  for(const a of Object.values(attrs))assert.equal(a.a.count,attrs.POSITION.a.count);
  const idx=p.indices===undefined?Uint32Array.from({length:attrs.POSITION.a.count},(_,i)=>i):read(g,bin,p.indices).array;
  assert.equal(idx.length%3,0);
  const name=mesh.name||'';
  const mat=g.materials[p.material]?.name||'';
  const piece={mi,pi,p,name,mat,attrs,idx,choices:new Map()};pieces.push(piece);
  for(let i=0;i<idx.length;i+=3){
   const vertices=[idx[i],idx[i+1],idx[i+2]];
   const [a,b,c]=vertices.map(n=>point(attrs.POSITION,n));
   const raw=cross(sub(b,a),sub(c,a)),area=norm(raw)/2,normal=direction(raw);
   assert.ok(area>1e-12,`${mesh.name}: degenerate source face ${i/3}`);
   const long=Math.max(norm(sub(b,a)),norm(sub(c,b)),norm(sub(a,c)));
   const altitude=2*area/long;
   const flat=Math.min(...vertices.map(n=>dot(normal,point(attrs.NORMAL,n))));
   const opt={piece,face:i/3,vertices,area,normal,altitude,order:baseTris++,score:area};
   tessellation.push(opt);
   // Preserve load-bearing joints, wires and emissive covers. Larger, planar shell pieces
   // get raised clipped mesas with real sloping faces that catch the existing PBR lighting.
   if(plateMaterial.test(mat)&&!thinSection.test(name)&&flat>.975&&altitude>.066&&area>.006){
    opt.score=area*(coreSection.test(name)?1.35:1);
    plateCandidates.push(opt);
   }
  }
 }
 plateCandidates.sort(rank);
 const desired=Math.max(6,Math.min(14,Math.round(Math.sqrt(baseTris)/11)));
 if(ULTRA){
  for(const face of tessellation)face.piece.choices.set(face.face,{mode:'edge',face});
  return {pieces,baseTris,extra:baseTris,selected:[]};
 }
 const selected=[];
 const perSlot=new Map();
 for(const option of plateCandidates){
  const key=`${option.piece.mi}/${option.piece.pi}`, count=perSlot.get(key)||0;
  if(count>=2)continue;
  if(selected.some(s=>s.piece===option.piece&&s.vertices.some(i=>option.vertices.includes(i))))continue;
  selected.push(option);perSlot.set(key,count+1);
  if(selected.length>=desired)break;
 }
 for(const c of selected)c.piece.choices.set(c.face,{mode:'plate',face:c});
 let extra=selected.length*24;
 tessellation.sort((a,b)=>b.area-a.area||a.order-b.order);
 for(const face of tessellation){
  if(extra+2>baseTris)break;
  if(face.piece.choices.has(face.face))continue;
  face.piece.choices.set(face.face,{mode:'split',face});extra+=2;
 }
 assert.ok(selected.length>0,'No permitted faces for shaped detail, refusing a subdivision-only build');
 assert.ok(Math.abs(extra-baseTris)<=1,'Geometry budget did not reach 2×');
 return {pieces,baseTris,extra,selected};
}
function makePiece(part,w,g){
 const prop=Object.fromEntries(Object.entries(part.attrs).map(([k,a])=>[k,Array.from(a.array)]));
 const target=g.meshes[part.mi].primitives[part.pi],idx=[];
 const attr=(i)=>Object.fromEntries(Object.entries(part.attrs).map(([n,a])=>[n,point(a,i)]));
 const blend=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));
 function vertex(v,n=null){
  const i=prop.POSITION.length/3;
  v={...v,NORMAL:direction(n||v.NORMAL)};
  for(const [k,a] of Object.entries(prop)) a.push(...v[k]);
  return i;
 }
 function quad(a,b,c,d){idx.push(a,b,c,a,c,d);}
 const splitEdges=new Map();
 for(let i=0;i<part.idx.length;i+=3){
  const ii=[part.idx[i],part.idx[i+1],part.idx[i+2]],entry=part.choices.get(i/3);
  if(!entry){idx.push(...ii);continue;}
  const v=ii.map(attr);
  if(entry.mode==='edge'){
   // One in-plane bisect per triangle; cache shared edge vertices per primitive.
   // No displacement, new silhouette, materials or skeletal changes.
   let best=0,longest=-1;
   for(let n=0;n<3;n++){const d=sub(v[n].POSITION,v[(n+1)%3].POSITION),len=dot(d,d);if(len>longest){longest=len;best=n;}}
   const next=(best+1)%3,other=(best+2)%3,a=ii[best],b=ii[next],edge=a<b?a+'/'+b:b+'/'+a;
   let mid=splitEdges.get(edge);
   if(mid===undefined){mid=vertex(blend(v[best],v[next],.5));splitEdges.set(edge,mid);}
   idx.push(a,mid,ii[other],mid,b,ii[other]);
   continue;
  }
  const center=Object.fromEntries(Object.keys(v[0]).map(k=>[k,avg(v[0][k],v[1][k],v[2][k])]));
  if(entry.mode==='split'){
   const j=vertex(center, direction(center.NORMAL,entry.face.normal));
   idx.push(ii[0],ii[1],j,ii[1],ii[2],j,ii[2],ii[0],j);
   continue;
  }
  const {normal,altitude}=entry.face;
  const lift=Math.min(.023,Math.max(.0055,altitude*.125));
  const ring=[];
  for(let j=0;j<3;j++){
   const v0=v[j],prev=v[(j+2)%3],next=v[(j+1)%3];
   ring.push(blend(center,blend(v0,prev,.18),.78),blend(center,blend(v0,next,.18),.78));
  }
  const tops=ring.map(b=>{
   // Cap is inset from both bevel root and outer triangle boundary; all mapped attributes are interpolated.
   const up=blend(center,b,.78);return {...up,POSITION:add(up.POSITION,mul(normal,lift))};
  });
  const low=ring.map(v=>vertex(v)),top=tops.map(v=>vertex(v,normal));
  for(let j=0;j<3;j++){
   const next=(j+1)%3;
   idx.push(ii[j],low[j*2+1],low[j*2]);
   quad(ii[j],ii[next],low[next*2],low[j*2+1]);
  }
  for(let j=0;j<6;j++){
   const k=(j+1)%6;
   const n=direction(cross(sub(ring[k].POSITION,ring[j].POSITION),sub(tops[k].POSITION,ring[j].POSITION)),normal);
   quad(vertex(ring[j],n),vertex(ring[k],n),vertex(tops[k],n),vertex(tops[j],n));
  }
  for(let j=1;j<5;j++)idx.push(top[0],top[j],top[j+1]);
 }
 // Original attribute values are retained at the start of each array; generated attributes observe the same UV seams.
 for(const [name,list] of Object.entries(prop)){
  target.attributes[name]=w.write(Float32Array.from(list),part.attrs[name].a.type,5126,34962,name==='POSITION');
 }
 const vertexCount=prop.POSITION.length/3;
 target.indices=w.write(idx,'SCALAR',vertexCount>65536?5125:5123,34963);
}
function go(id){
 const original=readFileSync(join(INPUT,id+'.glb')), {source,bin}=load(original,id);
 const g=structuredClone(source),plan=planGeometry(source,bin),writer=createWriter(g);
 for(const p of plan.pieces)makePiece(p,writer,g);
 const out=writeGLB(g,writer.finish());
 for(const name of ['nodes','scenes','materials'])assert.deepEqual(g[name],source[name]);
 assert.deepEqual(g.meshes.map(m=>[m.name,m.primitives.map(p=>p.material)]),source.meshes.map(m=>[m.name,m.primitives.map(p=>p.material)]));
 const triangles=g.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+g.accessors[p.indices].count/3,0);
 assert.equal(triangles,plan.baseTris+plan.extra);
 writeFileSync(join(DEST,id+'.glb'),out);
 return {id,baseTriangles:plan.baseTris,detailTriangles:triangles,ratio:triangles/plan.baseTris,plates:plan.selected.length,primitiveSlots:plan.pieces.length,baseBytes:original.length,bytes:out.length,sha256:sha(out)};
}
mkdirSync(DEST,{recursive:true});
for(const id of IDS)console.log(JSON.stringify(go(id)));
