// Offline supplemental geometry diagnostic for the next rigid-rig art pass.
// Actual authored GLB meshes and existing FK/IK cuff derivatives are inspected,
// not altered. Edge incidence after a positional weld is NOT an automatic
// collision verdict: material seams may deliberately be open and overlapping
// closed components still require union/surface analysis.
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {readFile} from 'node:fs/promises';
const eps=Number(process.env.IRON_WELD_EPS??1e-6);
if(!(eps>0&&eps<=.0001))throw Error('weld tolerance must be positive and at most .1mm');
function topology(geometry){
 const p=geometry.getAttribute('position'),ix=geometry.index,n=ix?.count??p.count,ids=new Int32Array(p.count),map=new Map(),coords=[];
 for(let i=0;i<p.count;i++){
  const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/eps)).join(':');let id=map.get(k);
  if(id===undefined){id=map.size;map.set(k,id);coords.push([p.getX(i),p.getY(i),p.getZ(i)]);}ids[i]=id;
 }
 const parent=new Int32Array(map.size);for(let i=0;i<parent.length;i++)parent[i]=i;
 const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;};
 const union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
 const edges=new Map();let degenerate=0,triangles=0;
 function edge(a,b){const k=a<b?a+':'+b:b+':'+a;let e=edges.get(k);if(!e){e={a:Math.min(a,b),b:Math.max(a,b),n:0,sign:0};edges.set(k,e);}e.n++;e.sign+=a<b?1:-1;}
 for(let i=0;i+2<n;i+=3){const a=ids[ix?ix.getX(i):i],b=ids[ix?ix.getX(i+1):i+1],c=ids[ix?ix.getX(i+2):i+2];triangles++;if(a===b||b===c||c===a){degenerate++;continue;}union(a,b);union(b,c);edge(a,b);edge(b,c);edge(c,a);}
 const byComponent=new Map();for(let i=0;i<parent.length;i++){const root=find(i);if(!byComponent.has(root))byComponent.set(root,{vertices:0,boundary:0,nonmanifold:0,orientationMismatch:0,edges:0});byComponent.get(root).vertices++;}
 let boundary=0,nonmanifold=0,orientationMismatch=0;
 for(const e of edges.values()){const c=byComponent.get(find(e.a));c.edges++;if(e.n===1){boundary++;c.boundary++;}else if(e.n!==2){nonmanifold++;c.nonmanifold++;}else if(e.sign!==0){orientationMismatch++;c.orientationMismatch++;}}
 // The current Ultra builder bisects one edge per triangle. Neighboring
 // triangles can select different edges (a conforming-surface T-junction,
 // not automatically an actual hole). Match a long boundary A-B to exactly
 // collinear half-boundaries A-M and M-B where M is its geometric midpoint.
 const resolved=new Set(),boundaryList=[...edges.entries()].filter(([,e])=>e.n===1),key=(a,b)=>a<b?a+':'+b:b+':'+a;
 for(const [k,e] of boundaryList){
  const a=coords[e.a],b=coords[e.b],m=a.map((x,i)=>(x+b[i])*.5),q=m.map(x=>Math.round(x/eps));let mid;
  for(let i=-1;i<=1&&mid===undefined;i++)for(let j=-1;j<=1&&mid===undefined;j++)for(let l=-1;l<=1;l++){
   const candidate=map.get([q[0]+i,q[1]+j,q[2]+l].join(':'));if(candidate===undefined||candidate===e.a||candidate===e.b)continue;
   if(Math.hypot(...coords[candidate].map((x,z)=>x-m[z]))<=2*eps){mid=candidate;break;}
  }
  if(mid===undefined)continue;const k1=key(e.a,mid),k2=key(mid,e.b),e1=edges.get(k1),e2=edges.get(k2);
  if(e1?.n===1&&e2?.n===1){
   // Check opposing geometric direction along A→M→B vs A→B.
   const s1=e.a<mid?e1.sign:-e1.sign,s2=mid<e.b?e2.sign:-e2.sign;
   if(s1===-e.sign&&s2===-e.sign){resolved.add(k);resolved.add(k1);resolved.add(k2);}
  }
 }
 const components=[...byComponent.values()],closed=components.filter(c=>c.edges>0&&!c.boundary&&!c.nonmanifold&&!c.orientationMismatch).length;
 return {triangles,sourceVertices:p.count,weldedVertices:map.size,degenerateAfterWeld:degenerate,edges:edges.size,boundaryEdges:boundary,midpointResolvedEdges:resolved.size,unresolvedBoundaryEdges:boundary-resolved.size,nonmanifoldEdges:nonmanifold,orientationMismatchEdges:orientationMismatch,components:components.length,closedOrientedComponents:closed};
}
const tiers=process.argv.slice(2).length?process.argv.slice(2):['standard','ultra'],results=[];
for(const tier of tiers){
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},tier);
 const hero=makeFoundryHero(T,asset),seen=new WeakMap();
 function record(root,visibleOnly){const rows=[];const visit=n=>{if(!n.isMesh||n.isInstancedMesh)return;let a=seen.get(n.geometry);if(!a){a=topology(n.geometry);seen.set(n.geometry,a);}rows.push({name:n.name,material:Array.isArray(n.material)?n.material.map(x=>x.name):n.material?.name??'',...a});};visibleOnly?root.traverseVisible(visit):root.traverse(visit);return rows;}
 const original=record(hero.group,false);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);pose.equip('anvil');hero.pose({time:.61,move:0,grounded:true,strideBalance:true});pose.draw({time:.61,move:0,visible:true});hero.group.updateMatrixWorld(true);
 // Record only original torso and articulated actual visible elbow subtrees;
 // no new weapon geometry is part of this structural shell report.
 const contactSurfaces=[...[...hero.rig.torso.children,...hero.rig.hips.children].filter(n=>n.isMesh&&n.visible).flatMap(n=>record(n,true)),...hero.rig.legs.flatMap(a=>record(a.elbow,true))];
 const summary=rows=>({meshNodes:rows.length,triangles:rows.reduce((a,r)=>a+r.triangles,0),nodesWithBoundary:rows.filter(r=>r.boundaryEdges).length,nodesWithNonmanifold:rows.filter(r=>r.nonmanifoldEdges).length,nodesWithOrientationMismatch:rows.filter(r=>r.orientationMismatchEdges).length,totalComponents:rows.reduce((a,r)=>a+r.components,0),closedOrientedComponents:rows.reduce((a,r)=>a+r.closedOrientedComponents,0),boundaryEdges:rows.reduce((a,r)=>a+r.boundaryEdges,0),midpointResolvedEdges:rows.reduce((a,r)=>a+r.midpointResolvedEdges,0),unresolvedBoundaryEdges:rows.reduce((a,r)=>a+r.unresolvedBoundaryEdges,0),nonmanifoldEdges:rows.reduce((a,r)=>a+r.nonmanifoldEdges,0),orientationMismatchEdges:rows.reduce((a,r)=>a+r.orientationMismatchEdges,0)});
 results.push({tier,originalSummary:summary(original),contactSurfaceSummary:summary(contactSurfaces),original,contactSurfaces});
}
console.log(JSON.stringify({weldToleranceMeters:eps,method:'positional weld, edge incidence/orientation, vertex-connected components and opposing midpoint T-junction matches; diagnostic only',tiers:results},null,2));
