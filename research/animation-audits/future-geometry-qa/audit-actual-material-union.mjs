// Offline diagnostic only: compare existing whole-material ray parity with a
// hypothetical independent-solid composition for one real closed GLB material.
// No source/asset writes. Run node audit-actual-material-union.mjs <repo-root>
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const root=resolve(process.argv[2]??'.');
const get=p=>import(pathToFileURL(resolve(root,p)).href);
const T=await get('dist/vendor/three.module.min.js');
const {GLTFLoader}=await get('dist/vendor/addons/loaders/GLTFLoader.js');
const {intersectVolume}=await get('qa-mesh-containment-grid.mjs');
const bytes=await readFile(resolve(root,'dist/roster/detail/praetor.glb'));
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
let mesh;
gltf.scene.traverse(n=>{if(n.isMesh&&n.name.includes('torso')&&n.name.includes('titanium_load_frame'))mesh=n;});
if(!mesh)throw Error('target not found');
const g=mesh.geometry,pos=g.attributes.position,ix=g.index;
const vertices=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
const id=new Map(),weld=vertices.map(v=>{const key=[v.x,v.y,v.z].map(x=>Math.round(x*1e6)).join('/');if(!id.has(key))id.set(key,id.size);return id.get(key);});
const parents=Array.from({length:id.size},(_,i)=>i);
function find(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;}
function union(a,b){const x=find(a),y=find(b);if(x!==y)parents[y]=x;}
const faces=[];for(let i=0;i<(ix?.count??pos.count);i+=3){const ids=[i,i+1,i+2].map(j=>ix?ix.getX(j):j);const w=ids.map(i=>weld[i]);union(w[0],w[1]);union(w[1],w[2]);faces.push({ids,w,pts:ids.map(i=>vertices[i])});}
const groups=new Map();
for(const f of faces){const key=find(f.w[0]);if(!groups.has(key))groups.set(key,{faces:[],box:new T.Box3(),edges:new Map(),signedVolume:0});const c=groups.get(key);c.faces.push(f);for(const p of f.pts)c.box.expandByPoint(p);const [a,b,d]=f.pts;c.signedVolume+=a.dot(new T.Vector3().crossVectors(b,d))/6;for(const [x,y] of [[f.w[0],f.w[1]],[f.w[1],f.w[2]],[f.w[2],f.w[0]]]){const k=Math.min(x,y)+'/'+Math.max(x,y);if(!c.edges.has(k))c.edges.set(k,[]);c.edges.get(k).push(x<y?1:-1);}}
const components=[...groups.values()],componentSummary=components.map(c=>({faces:c.faces.length,signedVolume:c.signedVolume,boundary:[...c.edges.values()].filter(v=>v.length===1).length,nonmanifold:[...c.edges.values()].filter(v=>v.length>2).length,orientation:[...c.edges.values()].filter(v=>v.length===2&&v[0]===v[1]).length}));
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cross=new T.Vector3(),near=new T.Vector3(),tri=new T.Triangle();
function winding(group,p){
 if(!group.box.containsPoint(p))return 0;
 let sum=0;for(const f of group.faces){a.copy(f.pts[0]).sub(p);b.copy(f.pts[1]).sub(p);c.copy(f.pts[2]).sub(p);const la=a.length(),lb=b.length(),lc=c.length();sum+=2*Math.atan2(a.dot(cross.crossVectors(b,c)),la*lb*lc+a.dot(b)*lc+b.dot(c)*la+c.dot(a)*lb);}
 return sum/(4*Math.PI);
}
function distance(p){let min=Infinity;for(const f of faces){tri.set(...f.pts).closestPointToPoint(p,near);min=Math.min(min,p.distanceToSquared(near));}return Math.sqrt(min);}
g.computeBoundingBox();const box=g.boundingBox.clone().expandByScalar(-.008),size=box.getSize(new T.Vector3());
let seed=0x3af02be1;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
const count=6000,stats={points:count,unionInside:0,oldParityInside:0,multiComponentInside:0,oldFalseNegativeVsUnion:0,oldFalsePositiveVsUnion:0,falseNegativeDeeperThan1mm:0,falsePositiveFartherThan1mm:0,falseNegativeMultipleComponents:0,maxNearestSurfaceDisagreementM:0,uncertainWinding:0},witnesses=[];
for(let i=0;i<count;i++){
 const p=new T.Vector3(box.min.x+size.x*rnd(),box.min.y+size.y*rnd(),box.min.z+size.z*rnd());
 const w=components.map(c=>winding(c,p)),n=w.filter(x=>Math.abs(x)>.5).length,inside=n>0,parity=intersectVolume(g,p);
 stats.unionInside+=+inside;stats.oldParityInside+=+parity;stats.multiComponentInside+=+(n>1);stats.uncertainWinding+=+(w.some(x=>Math.abs(x-Math.round(x))>1e-5));
 if(inside===parity)continue;
 const d=distance(p);stats.maxNearestSurfaceDisagreementM=Math.max(stats.maxNearestSurfaceDisagreementM,d);
 if(inside){stats.oldFalseNegativeVsUnion++;stats.falseNegativeDeeperThan1mm+=+(d>.001);stats.falseNegativeMultipleComponents+=+(n>1);}
 else{stats.oldFalsePositiveVsUnion++;stats.falsePositiveFartherThan1mm+=+(d>.001);}
 witnesses.push({pointLocal:p.toArray(),countContainingComponents:n,oldParity:parity,nearestTriangleM:d,windingMax:Math.max(...w.map(Math.abs)),windingSum:w.reduce((a,b)=>a+b,0)});
}
witnesses.sort((a,b)=>b.nearestTriangleM-a.nearestTriangleM);
console.log(JSON.stringify({scope:'seeded points inside material box minus8mm, hypothetical independent solid union. No claim of actual gameplay clipping, and topology alone does not prove semantic composition.',node:mesh.name,asset:'dist/roster/detail/praetor.glb',assetSHA256:createHash('sha256').update(bytes).digest('hex'),seed:'0x3af02be1',componentSummary,stats,witnesses:witnesses.slice(0,12)},null,2));
