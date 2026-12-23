/* Alternative OFFLINE exact 2× aggregate triangulation. Split half of each
 * even-count material primitive by inserting one in-plane centroid (1→3).
 * No boundary edges are cut, so conforming topology and all original shared
 * edges remain. Not uniform per-face refinement, no visual detail increase.
 * Run: node audit-conforming-centroid-double.mjs /checkout
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const checkout=process.argv[2];if(!checkout)throw Error('Pass checkout');
const files=['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray'];
const ATTR={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},MODES={5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
const eps=1e-6,key=p=>p.map(v=>Math.round(v/eps)).join(','),edge=(a,b)=>a<b?a+'|'+b:b+'|'+a,sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),area=(a,b,c)=>.5*len(cross(sub(b,a),sub(c,a))),center=t=>t[0].map((x,i)=>Math.fround((x+t[1][i]+t[2][i])/3)),quality=(a,b,c)=>4*Math.sqrt(3)*area(a,b,c)/[sub(a,b),sub(b,c),sub(c,a)].reduce((s,d)=>s+dot(d,d),0);
function load(file){const b=readFileSync(file),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));return {g,bin:b.subarray(28+n)};}
function read(g,bin,i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=ATTR[a.type],[bytes,get]=MODES[a.componentType],arr=new (a.componentType===5126?Float32Array:Uint32Array)(a.count*n),off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||bytes*n;assert(n&&bytes&&!a.sparse&&!a.normalized);
 for(let j=0;j<a.count;j++)for(let k=0;k<n;k++)arr[j*n+k]=bin[get](off+j*stride+k*bytes);return{n,arr,count:a.count,get:i=>Array.from(arr.subarray(i*n,(i+1)*n))};}
function topology(tris){
 const edges=new Map();let degenerate=0;
 for(const t of tris){const k=t.map(key);if(new Set(k).size!==3||area(...t)<=1e-12)degenerate++;for(let j=0;j<3;j++){const x=k[j],y=k[(j+1)%3],e=edge(x,y),z=edges.get(e)??{count:0,direction:0};z.count++;z.direction+=x<y?1:-1;edges.set(e,z);}}
 let boundary=0,nonmanifold=0,wrongOrientation=0;for(const z of edges.values()){if(z.count===1)boundary++;else if(z.count>2)nonmanifold++;else if(z.direction!==0)wrongOrientation++;}
 return{triangles:tris.length,boundary,nonmanifold,wrongOrientation,degenerate};
}
function distribute(q){q.sort((a,b)=>a-b);return {n:q.length,min:q[0],p01:q[Math.floor(q.length*.01)],median:q[Math.floor(q.length*.5)],mean:q.reduce((n,x)=>n+x,0)/q.length,below001:q.filter(x=>x<.001).length,below01:q.filter(x=>x<.01).length,below1:q.filter(x=>x<.1).length};}
function primitive(attrs,idx,label){
 const t=[],ii=[];for(let f=0;f<idx.length;f+=3){ii.push(idx.slice(f,f+3));t.push(ii.at(-1).map(v=>attrs.POSITION.get(v)));}
 const old=topology(t);if(t.length%2)return{label,old,possible:false,reason:'Odd primitive needs aggregate budget allocation outside this proof'};
 const keys=new Set(t.flatMap(t=>t.map(key))),rows=[];
 for(let f=0;f<t.length;f++){
  const p=t[f],m=center(p),k=key(m),c=[[p[0],p[1],m],[p[1],p[2],m],[p[2],p[0],m]],n=cross(sub(p[1],p[0]),sub(p[2],p[0]));
  if(keys.has(k)||c.some(z=>new Set(z.map(key)).size!==3||area(...z)<=1e-12||dot(n,cross(sub(z[1],z[0]),sub(z[2],z[0])))<=0))continue;
  const q=c.map(z=>quality(...z));rows.push({f,k,c,score:q.reduce((n,v)=>n+v,0)-quality(...p),min:Math.min(...q)});
 }
 rows.sort((a,b)=>b.score-a.score||b.min-a.min||a.f-b.f);
 const selected=new Map(),newKeys=new Set();for(const row of rows){if(newKeys.has(row.k))continue;selected.set(row.f,row);newKeys.add(row.k);if(selected.size===t.length/2)break;}
 if(selected.size!==t.length/2)return{label,old,possible:false,reason:'Insufficient safe unique centroid faces',eligible:rows.length};
 const out=[],q=[];let maxAreaError=0,maxRelativeAreaError=0;
 for(let f=0;f<t.length;f++){const chosen=selected.get(f),p=t[f],children=chosen?chosen.c:[p];out.push(...children);q.push(...children.map(z=>quality(...z)));if(chosen){
  const a=area(...p),err=Math.abs(children.reduce((n,c)=>n+area(...c),0)-a);maxAreaError=Math.max(maxAreaError,err);maxRelativeAreaError=Math.max(maxRelativeAreaError,err/a);
  for(const [name,attr] of Object.entries(attrs)){let v=center(ii[f].map(i=>attr.get(i)));if(name==='NORMAL'){const d=len(v);assert(d>1e-8);v=v.map(x=>Math.fround(x/d));}assert(v.every(Number.isFinite));}
 }}
 const neo=topology(out),possible=neo.boundary===old.boundary&&neo.nonmanifold===old.nonmanifold&&neo.wrongOrientation===old.wrongOrientation&&neo.degenerate===0;
 assert.equal(neo.triangles,old.triangles*2);return{label,old,neo,possible,eligible:rows.length,inserted:selected.size,maxAreaError,maxRelativeAreaError,quality:distribute(q)};
}
const reports=[];
for(const id of files.filter(id=>!process.env.QA_MODEL||id===process.env.QA_MODEL)){
 const {g,bin}=load(join(checkout,'dist/roster/detail',id+'.glb')),rows=[];
 for(const m of g.meshes)for(let i=0;i<m.primitives.length;i++){const p=m.primitives[i],idx=Array.from(read(g,bin,p.indices).arr),attrs=Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,read(g,bin,v)]));rows.push(primitive(attrs,idx,m.name+'/'+i));}
 const total=(pre,key)=>rows.reduce((n,r)=>n+(r[pre]?.[key]??0),0),N=total('neo','triangles'),good=rows.filter(r=>r.possible);
 reports.push({id,slots:rows.length,matched:good.length,failed:rows.filter(r=>!r.possible).map(r=>({label:r.label,reason:r.reason,old:r.old,neo:r.neo})),originalTriangles:total('old','triangles'),newTriangles:N,oldBoundary:total('old','boundary'),newBoundary:total('neo','boundary'),degenerate:total('neo','degenerate'),nonmanifold:total('neo','nonmanifold'),newVertices:rows.reduce((n,r)=>n+(r.inserted??0),0),meanQuality:good.reduce((n,r)=>n+r.quality.mean*r.quality.n,0)/N,slivers001:good.reduce((n,r)=>n+r.quality.below001,0),slivers01:good.reduce((n,r)=>n+r.quality.below01,0),maxAreaError:Math.max(0,...rows.map(r=>r.maxAreaError??0)),maxRelativeAreaError:Math.max(0,...rows.map(r=>r.maxRelativeAreaError??0)),rows});
}
console.log(JSON.stringify({reports},null,2));
