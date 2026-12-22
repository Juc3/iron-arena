/* Offline proof of exact 2× in-plane conforming triangulation. No GLB writes,
 * no runtime dependency. Run: node audit-conforming-double.mjs /checkout
 * Face-dual matching for closed manifold or simple-loop boundary components;
 * nonmanifold/invalid source is reported as a blocker, not silently repaired.
 * References: NIST Mitchell newest-vertex bisection, MIT Goemans matching.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
const checkout=process.argv[2];if(!checkout)throw Error('Pass checkout');
const files=['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray'];
const ATTR={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const MODES={5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
const eps=1e-6,key=p=>p.map(v=>Math.round(v/eps)).join(','),edge=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
const area=(a,b,c)=>.5*len(cross(sub(b,a),sub(c,a))),mid=(a,b)=>a.map((x,i)=>Math.fround((x+b[i])*.5));
const quality=(a,b,c)=>4*Math.sqrt(3)*area(a,b,c)/[sub(a,b),sub(b,c),sub(c,a)].reduce((s,d)=>s+dot(d,d),0);
function load(file){const b=readFileSync(file),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);return {g,bin};}
function read(g,bin,i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=ATTR[a.type],[bytes,get]=MODES[a.componentType];
 assert(n&&bytes&&!a.sparse&&!a.normalized);const arr=new (a.componentType===5126?Float32Array:Uint32Array)(a.count*n),off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||bytes*n;
 for(let j=0;j<a.count;j++)for(let k=0;k<n;k++)arr[j*n+k]=bin[get](off+j*stride+k*bytes);
 return {n,arr,count:a.count,get:i=>Array.from(arr.subarray(i*n,(i+1)*n))};}
function maximumMatching(adj){
 const n=adj.length,mate=new Int32Array(n).fill(-1),parent=new Int32Array(n),base=new Int32Array(n),used=new Uint8Array(n),flower=new Uint8Array(n),mark=new Uint8Array(n);
 // Greedy warm start in deterministic preferred-neighbor order, followed by
 // complete augmenting path search with odd-cycle blossom contraction.
 for(let v=0;v<n;v++)if(mate[v]<0){const u=adj[v].find(u=>mate[u]<0);if(u!==undefined){mate[v]=u;mate[u]=v;}}
 function ancestor(a,b){mark.fill(0);for(;;){a=base[a];mark[a]=1;if(mate[a]<0)break;a=parent[mate[a]];}for(;;){b=base[b];if(mark[b])return b;if(mate[b]<0)throw Error('blossom tree inconsistency');b=parent[mate[b]];}}
 function trace(v,b,child){while(base[v]!==b){flower[base[v]]=flower[base[mate[v]]]=1;parent[v]=child;child=mate[v];v=parent[mate[v]];}}
 function augment(root){
  used.fill(0);parent.fill(-1);for(let i=0;i<n;i++)base[i]=i;
  const queue=new Int32Array(n),tail={v:1};queue[0]=root;used[root]=1;
  for(let head=0;head<tail.v;head++){
   const v=queue[head];for(const u of adj[v]){
    if(base[u]===base[v]||mate[v]===u)continue;
    if(u===root||(mate[u]>=0&&parent[mate[u]]>=0)){
     const b=ancestor(v,u);flower.fill(0);trace(v,b,u);trace(u,b,v);
     for(let i=0;i<n;i++)if(flower[base[i]]){base[i]=b;if(!used[i]){used[i]=1;queue[tail.v++]=i;}}
    }else if(parent[u]<0){
     parent[u]=v;
     if(mate[u]<0){let x=u;while(x>=0){const p=parent[x],next=p<0?-1:mate[p];mate[x]=p;if(p>=0)mate[p]=x;x=next;}return true;}
     const p=mate[u];if(!used[p]){used[p]=1;queue[tail.v++]=p;}
    }
   }
  }return false;
 }
 for(let v=0;v<n;v++)if(mate[v]<0)augment(v);
 for(let v=0;v<n;v++)if(mate[v]>=0)assert(mate[mate[v]]===v&&adj[v].includes(mate[v]));
 return mate;
}
function optimizeCycles(adjW,mate,passes=3){
 const n=mate.length,maps=adjW.map(a=>new Map(a.map(x=>[x.face,x.weight]))),score=()=>{let t=0;for(let i=0;i<n;i++)if(mate[i]>i)t+=maps[i].get(mate[i]);return t;};
 const before=score();let flips=0;
 for(let pass=0;pass<passes;pass++){
  let change=0;
  for(let root=0;root<n;root++){
   if(mate[root]<0)continue;
   const seen=new Set([root]),path=[];let best=null,bestGain=1e-9;
   function walk(v,gain){
    if(path.length>=5)return;
    for(const {face:u,weight} of adjW[v]){
     if(u===mate[v]||seen.has(u)||mate[u]<0)continue;
     const w=mate[u],delta=weight-maps[u].get(w);
     if(w===root){if(path.length>=1&&gain+delta>bestGain){bestGain=gain+delta;best=[...path,[v,u]];}continue;}
     if(seen.has(w))continue;
     seen.add(u);seen.add(w);path.push([v,u]);walk(w,gain+delta);path.pop();seen.delete(u);seen.delete(w);
    }
   }
   walk(root,0);
   if(best){for(const [a,b] of best){mate[a]=b;mate[b]=a;}flips++;change++;}
  }
  if(!change)break;
 }
 const after=score();assert(after+1e-7>=before);for(let i=0;i<n;i++)if(mate[i]>=0)assert(mate[mate[i]]===i&&maps[i].has(mate[i]));
 return {before,after,flips};
}
function brute(adj,mask=(1<<adj.length)-1){if(!mask)return 0;let v=0;while(!(mask&(1<<v)))v++;const left=mask&~(1<<v);let best=brute(adj,left);for(const u of adj[v])if(left&(1<<u))best=Math.max(best,1+brute(adj,left&~(1<<u)));return best;}
let graphTests=0;
for(let n=1;n<=6;n++){
 const edges=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)edges.push([i,j]);
 for(let mask=0;mask<(1<<edges.length);mask++){
  const adj=Array.from({length:n},()=>[]);for(let i=0;i<edges.length;i++)if(mask&(1<<i)){const [a,b]=edges[i];adj[a].push(b);adj[b].push(a);}
  const m=maximumMatching(adj);assert.equal(m.filter(v=>v>=0).length/2,brute(adj));graphTests++;
 }
}
function topology(tris){
 const edges=new Map();let degenerate=0;
 for(const t of tris){const k=t.map(key);if(new Set(k).size!==3||area(...t)<=1e-12)degenerate++;for(let j=0;j<3;j++){
  const x=k[j],y=k[(j+1)%3],e=edge(x,y),z=edges.get(e)??{count:0,direction:0};z.count++;z.direction+=x<y?1:-1;edges.set(e,z);
 }}
 let boundary=0,nonmanifold=0,wrongOrientation=0;const boundaryAdj=new Map();
 for(const [e,z] of edges){if(z.count===1){boundary++;const [a,b]=e.split('|');for(const [x,y] of [[a,b],[b,a]]){const n=boundaryAdj.get(x)??[];n.push(y);boundaryAdj.set(x,n);}}else if(z.count>2)nonmanifold++;else if(z.direction!==0)wrongOrientation++;}
 let boundaryLoops=0,boundaryBranchVertices=0;const seen=new Set();for(const [v,n] of boundaryAdj){if(n.length!==2)boundaryBranchVertices++;if(seen.has(v))continue;boundaryLoops++;const q=[v];seen.add(v);for(let i=0;i<q.length;i++)for(const x of boundaryAdj.get(q[i]))if(!seen.has(x)){seen.add(x);q.push(x);}}
 return {triangles:tris.length,edges:edges.size,boundary,nonmanifold,wrongOrientation,degenerate,boundaryLoops,boundaryBranchVertices};
}
function components(adj){const seen=new Uint8Array(adj.length),out=[];for(let i=0;i<adj.length;i++){if(seen[i])continue;const q=[i];seen[i]=1;for(let p=0;p<q.length;p++)for(const n of adj[q[p]])if(!seen[n]){seen[n]=1;q.push(n);}out.push(q);}return out;}
function bisect(t,k){const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],m=mid(a,b);return [[a,m,c],[m,b,c]];}
function analyzePrimitive(attrs,idx,label){
 const p=attrs.POSITION,tri=[],triIndices=[],incidents=new Map(),adjW=[];
 for(let f=0;f<idx.length;f+=3){
  const ii=idx.slice(f,f+3),t=ii.map(i=>p.get(i)),k=t.map(key);triIndices.push(ii);tri.push(t);
  for(let j=0;j<3;j++){const e=edge(k[j],k[(j+1)%3]),a=incidents.get(e)??[];a.push({face:f/3,j,dir:k[j]<k[(j+1)%3]?1:-1});incidents.set(e,a);}
  adjW.push([]);
 }
 const original=topology(tri),bad=[...incidents.values()].filter(a=>a.length>2||a.length===2&&a[0].dir===a[1].dir);
 if(bad.length||original.degenerate)return {label,original,possible:false,reason:'Nonmanifold/non-oriented/degenerate primitive; do not generate'};
 const boundaryNodes=[],byVertex=new Map();
 for(const a of incidents.values())if(a.length===1){
  const [x]=a,boundary=tri.length+boundaryNodes.length;
  boundaryNodes.push({x,boundary});adjW.push([]);
  for(const v of [key(tri[x.face][x.j]),key(tri[x.face][(x.j+1)%3])]){const nodes=byVertex.get(v)??[];nodes.push(boundary);byVertex.set(v,nodes);}
 }
 if([...byVertex.values()].some(a=>a.length!==2))return {label,original,possible:false,reason:'Boundary vertex degree is not two; no simple manifold loop'};

 const childQ=tri.map(t=>t.map((_,j)=>bisect(t,j).map(c=>quality(...c))));
 const splitQ=childQ.map(t=>{const v=t.map(q=>Math.min(...q)),best=Math.max(...v);return v.map(q=>q/Math.max(best,1e-15));});
 const qFloor=.01,extraSliver=childQ.map(t=>{const n=t.map(q=>q.filter(x=>x<qFloor).length),best=Math.min(...n);return n.map(k=>k-best);});
 let duplicatedAdj=0,removedUnsafe=0,removedCoincident=0;const originalKeys=new Set(tri.flatMap(t=>t.map(key))),sourceAdj=adjW.map(()=>[]);
 function safeSplit(t,j){const n=cross(sub(t[1],t[0]),sub(t[2],t[0]));return bisect(t,j).every(c=>new Set(c.map(key)).size===3&&area(...c)>1e-12&&dot(n,cross(sub(c[1],c[0]),sub(c[2],c[0])))>0);}
 for(const a of incidents.values()){
  if(a.length!==2)continue;const [x,y]=a;if(x.face===y.face)throw Error('self adjacency');
  sourceAdj[x.face].push(y.face);sourceAdj[y.face].push(x.face);
  if(!safeSplit(tri[x.face],x.j)||!safeSplit(tri[y.face],y.j)){removedUnsafe++;continue;}
  if(originalKeys.has(key(mid(tri[x.face][x.j],tri[x.face][(x.j+1)%3])))){removedCoincident++;continue;}
  const e=sub(tri[x.face][x.j],tri[x.face][(x.j+1)%3]),length=dot(e,e),penalty=extraSliver[x.face][x.j]+extraSliver[y.face][y.j],weight=splitQ[x.face][x.j]+splitQ[y.face][y.j]-12*penalty;
  if(adjW[x.face].some(v=>v.face===y.face))duplicatedAdj++;
  adjW[x.face].push({face:y.face,j:x.j,weight,length,penalty});adjW[y.face].push({face:x.face,j:y.j,weight,length,penalty});
 }
 // Extended dual graph from Mitchell (NIST): boundary edges are dummy
 // nodes adjacent to their incident face and their two neighboring boundary
 // edges. A face-dummy match means split that existing open boundary side.
 for(const {x,boundary} of boundaryNodes){
  sourceAdj[x.face].push(boundary);sourceAdj[boundary].push(x.face);
  if(!safeSplit(tri[x.face],x.j)){removedUnsafe++;continue;}
  if(originalKeys.has(key(mid(tri[x.face][x.j],tri[x.face][(x.j+1)%3])))){removedCoincident++;continue;}
  const e=sub(tri[x.face][x.j],tri[x.face][(x.j+1)%3]),penalty=extraSliver[x.face][x.j],weight=splitQ[x.face][x.j]-12*penalty,length=dot(e,e);
  adjW[x.face].push({face:boundary,j:x.j,weight,length,penalty});adjW[boundary].push({face:x.face,j:-1,weight,length,penalty});
 }
 for(const [a,b] of byVertex.values()){
  sourceAdj[a].push(b);sourceAdj[b].push(a);adjW[a].push({face:b,j:-1,weight:0,length:0,penalty:0});adjW[b].push({face:a,j:-1,weight:0,length:0,penalty:0});
 }
 // Deterministic quality-first warm start; bounded alternating cycle polish,
 // not a global maximum-weight matching.
 const adj=adjW.map(a=>a.sort((x,y)=>y.weight-x.weight||y.length-x.length||x.face-y.face).map(v=>v.face));
 const sourceComponents=components(sourceAdj).length,comps=components(adj),split=new Int8Array(tri.length).fill(-1);let largest=0,unmatched=0,cycleFlips=0,scoreBefore=0,scoreAfter=0,selectedBoundary=0,strictComponents=0,relaxedComponents=0,avoidableSliverPenalty=0;
 for(const c of comps){largest=Math.max(largest,c.length);const local=new Map(c.map((v,i)=>[v,i]));
  const rows=c.map(v=>adjW[v].map(z=>({...z,face:local.get(z.face)}))),strict=rows.map(a=>a.filter(z=>!z.penalty)),strictMatch=maximumMatching(strict.map(a=>a.map(z=>z.face)));
  const strictPossible=strictMatch.every(v=>v>=0);strictComponents+=strictPossible?1:0;relaxedComponents+=strictPossible?0:1;
  const m=strictPossible?strictMatch:maximumMatching(rows.map(a=>a.map(z=>z.face)));
  if(m.every(v=>v>=0)){const improvement=optimizeCycles(strictPossible?strict:rows,m);cycleFlips+=improvement.flips;scoreBefore+=improvement.before;scoreAfter+=improvement.after;}
  for(let i=0;i<c.length;i++){if(m[i]<0){unmatched++;continue;}if(c[i]<tri.length){split[c[i]]=adjW[c[i]].find(z=>z.face===c[m[i]]).j;avoidableSliverPenalty+=extraSliver[c[i]][split[c[i]]];if(c[m[i]]>=tri.length)selectedBoundary++;}}
 }
 if(unmatched)return {label,original,possible:false,components:sourceComponents,eligibleComponents:comps.length,removedUnsafe,removedCoincident,largest,unmatched,reason:'No perfect matching found'};
 const children=[],legacy=[],originalAttrs=Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,Array.from(a.arr)])),generated=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]])),midCache=new Map(),weldedMids=new Map();
 let sharedPosError=0,maxAreaError=0,maxChildAreaErrorRatio=0,orientationErrors=0,selectedLongest=0,uvSeamCopies=0;const orientationExamples=[];
 const q=[],oldQ=[];
 for(let f=0;f<tri.length;f++){
  const t=tri[f],j=split[f],k=(j+1)%3,l=(j+2)%3,a=triIndices[f][j],b=triIndices[f][k],id=a<b?a+'/'+b:b+'/'+a,w=edge(key(t[j]),key(t[k])),v=mid(t[j],t[k]);
  if(weldedMids.has(w))sharedPosError=Math.max(sharedPosError,len(sub(weldedMids.get(w),v)));else weldedMids.set(w,v);
  if(!midCache.has(id)){
   midCache.set(id,attrs.POSITION.count+generated.POSITION.length/3);
   for(const [name,attr] of Object.entries(attrs)){
    let m=mid(attr.get(a),attr.get(b));if(name==='NORMAL'){const z=len(m);assert(z>1e-8);m=m.map(x=>Math.fround(x/z));}
    generated[name].push(...m);assert(m.every(Number.isFinite));
   }
  }
  const c=bisect(t,j);children.push(...c);q.push(...c.map(t=>quality(...t)));
  const lengths=t.map((p,i)=>dot(sub(p,t[(i+1)%3]),sub(p,t[(i+1)%3]))),best=lengths.indexOf(Math.max(...lengths)),old=bisect(t,best);legacy.push(...old);oldQ.push(...old.map(t=>quality(...t)));selectedLongest+=j===best?1:0;
  const aa=area(...t),err=Math.abs(c.reduce((s,v)=>s+area(...v),0)-aa);maxAreaError=Math.max(maxAreaError,err);maxChildAreaErrorRatio=Math.max(maxChildAreaErrorRatio,err/aa);
  const normal=cross(sub(t[1],t[0]),sub(t[2],t[0]));for(const z of c)if(dot(normal,cross(sub(z[1],z[0]),sub(z[2],z[0])))<=0){orientationErrors++;if(orientationExamples.length<5)orientationExamples.push({f,j,parentArea:aa,childArea:area(...z),parent:t,child:z});}
 }
 uvSeamCopies=midCache.size-weldedMids.size;
 // Attribute interpolation in memory, preserving original entries exactly.
 for(const [name,attr] of Object.entries(attrs)){assert.equal(generated[name].length,midCache.size*attr.n);assert.deepEqual(originalAttrs[name],Array.from(attr.arr));}
 const conforming=topology(children),priorLongest=topology(legacy);
 assert.equal(conforming.triangles,2*original.triangles);
 const distribution=v=>{v.sort((a,b)=>a-b);return {n:v.length,min:v[0],p01:v[Math.floor(v.length*.01)],median:v[Math.floor(v.length*.5)],mean:v.reduce((n,x)=>n+x,0)/v.length,below001:v.filter(q=>q<.001).length,below01:v.filter(q=>q<.01).length,below1:v.filter(q=>q<.1).length};};
 return {label,original,possible:conforming.boundary===original.boundary+selectedBoundary&&conforming.boundaryLoops===original.boundaryLoops&&conforming.boundaryBranchVertices===0&&conforming.nonmanifold===0&&conforming.wrongOrientation===0&&conforming.degenerate===0&&orientationErrors===0,components:sourceComponents,eligibleComponents:comps.length,removedUnsafe,removedCoincident,selectedBoundary,boundaryNodes:boundaryNodes.length,largest,duplicatedAdj,unmatched,strictComponents,relaxedComponents,avoidableSliverPenalty,cycleFlips,scoreBefore,scoreAfter,conforming,priorLongest,selectedLongest,sharedPosError,maxAreaError,maxChildAreaErrorRatio,orientationErrors,orientationExamples,originalVertices:p.count,generatedVertices:midCache.size,weldedEdgesSplit:weldedMids.size,attributeSeamCopies:uvSeamCopies,quality:distribution(q),legacyQuality:distribution(oldQ)};
}
const time=performance.now(),reports=[];
for(const id of files.filter(id=>!process.env.QA_MODEL||id===process.env.QA_MODEL)){
 const {g,bin}=load(join(checkout,'dist/roster/detail',id+'.glb')),rows=[];
 for(const m of g.meshes)for(let i=0;i<m.primitives.length;i++){
  const p=m.primitives[i],idx=Array.from(read(g,bin,p.indices).arr),attrs=Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,read(g,bin,v)]));rows.push(analyzePrimitive(attrs,idx,m.name+'/'+i));
 }
 const total=(path,key)=>rows.reduce((n,r)=>n+(r[path]?.[key]??0),0);
 reports.push({id,slots:rows.length,originalTriangles:total('original','triangles'),conformingTriangles:total('conforming','triangles'),matchedSlots:rows.filter(r=>r.possible).length,closedMatched:rows.filter(r=>r.possible&&r.original.boundary===0).length,openMatched:rows.filter(r=>r.possible&&r.original.boundary>0).length,failed:rows.filter(r=>!r.possible).map(r=>({label:r.label,reason:r.reason,original:r.original,conforming:r.conforming})),originalBoundary:total('original','boundary'),conformingBoundary:total('conforming','boundary'),expectedBoundary:rows.reduce((n,r)=>n+(r.original.boundary??0)+(r.selectedBoundary??0),0),selectedBoundary:rows.reduce((n,r)=>n+(r.selectedBoundary??0),0),legacyBoundary:total('priorLongest','boundary'),conformingNonmanifold:total('conforming','nonmanifold'),legacyNonmanifold:total('priorLongest','nonmanifold'),degenerate:total('conforming','degenerate'),oldVertices:rows.reduce((n,r)=>n+(r.originalVertices??0),0),newVertices:rows.reduce((n,r)=>n+(r.generatedVertices??0),0),seamCopies:rows.reduce((n,r)=>n+(r.attributeSeamCopies??0),0),components:rows.reduce((n,r)=>n+(r.components??0),0),removedUnsafe:rows.reduce((n,r)=>n+(r.removedUnsafe??0),0),removedCoincident:rows.reduce((n,r)=>n+(r.removedCoincident??0),0),strictComponents:rows.reduce((n,r)=>n+(r.strictComponents??0),0),relaxedComponents:rows.reduce((n,r)=>n+(r.relaxedComponents??0),0),avoidableSliverPenalty:rows.reduce((n,r)=>n+(r.avoidableSliverPenalty??0),0),cycleFlips:rows.reduce((n,r)=>n+(r.cycleFlips??0),0),scoreBefore:rows.reduce((n,r)=>n+(r.scoreBefore??0),0),scoreAfter:rows.reduce((n,r)=>n+(r.scoreAfter??0),0),selectedLongest:rows.reduce((n,r)=>n+(r.selectedLongest??0),0),maxSharedPosError:Math.max(0,...rows.map(r=>r.sharedPosError??0)),maxAreaError:Math.max(0,...rows.map(r=>r.maxAreaError??0)),maxRelativeAreaError:Math.max(0,...rows.map(r=>r.maxChildAreaErrorRatio??0)),rows});
}
console.log(JSON.stringify({graphTests,elapsedMs:performance.now()-time,reports},null,2));
