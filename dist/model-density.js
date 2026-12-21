import * as Three from './vendor/three.module.min.js';
import {uvForMesh} from './armor-materials.js';
import {ROSTER_IDS,loadRoster} from './roster-assets.js';
export const triangleCount=g=>(g.index?.count??g.getAttribute('position')?.count??0)/3;
function meshes(root){
 const list=[];root.traverse(o=>{if(o.isMesh)list.push(o);});return list;
}
/* Snapshot object references before rig construction moves the hero's meshes.
 * The swap is geometry-only: models, pivots, materials, AI and colliders stay put.
 */
export function makeModelDensity(roster,{tier='classic',load=progress=>loadRoster(progress,undefined,tier==='standard'?'ultra':true)}={}){
 const live=ROSTER_IDS.flatMap(id=>meshes(roster[id]).map(mesh=>({id,mesh})));
 let bases=null, detailed=null,inflight,current='base',wanted='base';
 const total=()=>live.reduce((n,{mesh})=>n+triangleCount(mesh.geometry),0);
 function collect(extra){
  const items=ROSTER_IDS.flatMap(id=>meshes(extra[id]).map(mesh=>({id,mesh})));
  if(items.length!==live.length)throw Error('Model count mismatch');
  return items.map(({mesh,id},i)=>{
   const existing=live[i];
   if(id!==existing.id||mesh.name!==existing.mesh.name)throw Error('Model part mismatch: '+id);
   if(!mesh.geometry.getAttribute('position')||!mesh.geometry.getAttribute('normal'))throw Error('Missing high-detail vertex data');
   // Some source primitives have no authored UVs. Reuse the armor projector
   // already used by the base scene, never replace the live materials.
   const material=existing.mesh.material;
   if(existing.mesh.geometry.getAttribute('uv')&&!mesh.geometry.getAttribute('uv')){
    if(!uvForMesh(Three,mesh,material?.name?.includes('alloy / etched')?'alloy':'ceramic'))throw Error('Could not project detail UVs');
   }
   mesh.geometry.computeBoundingSphere();
   return mesh.geometry;
  });
 }
 async function set(level,progress=()=>{}){
  wanted=level==='detail'?'detail':'base';
  const requested=wanted;
  bases??=live.map(({mesh})=>mesh.geometry);
  if(requested==='detail'&&!detailed){
   inflight??=load(progress).then(collect).then(x=>{detailed=x;return x;}).finally(()=>{inflight=null;});
   await inflight;
  }
  if(requested!==wanted)return current;
  const geometry=requested==='detail'?detailed:bases;
  if(current!==requested){
   for(let i=0;i<live.length;i++)live[i].mesh.geometry=geometry[i];
   current=requested;
  }
  return current;
 }
 return {set,stats:()=>({level:current,triangles:total(),cached:!!detailed})};
}
