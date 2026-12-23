// Visual cue anchor study from actual named model groups/mesh coordinates.
// Proposals are model-local art anchors only, not gameplay range or target logic.
import * as T from './dist/vendor/three.module.min.js';
import {createArcanaProp,ARCANA_BAKE_REVISION} from './dist/arsenal-arcana.js';
const rows=[];
const rounded=v=>v.toArray().map(n=>+n.toFixed(5));
function points(mesh,test=()=>true){const a=mesh.geometry.attributes.position,p=new T.Vector3(),out=[];for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i);if(test(p))out.push(p.clone());}return out;}
function mean(ps){const v=new T.Vector3();for(const p of ps)v.add(p);return v.multiplyScalar(1/Math.max(1,ps.length));}
for(const [id,old] of Object.entries({'glass-choir':[0,.70,0],'cinder-orrery':[0,.71,0],'null-canticle':[0,1.284,0],'sable-codex':[0,0,.345],'thunder-reliquary':[0,.355,.243]})){
 for(const mirror of id==='thunder-reliquary'?[false,true]:[false]){
  const p=createArcanaProp(T,id,{mirror});p.updateMatrixWorld(true);let anchor,note;
  if(id==='glass-choir'){
   const m=p.getObjectByName('base-lumin'),highlight=mean(points(m,x=>x.z>0));
   // Authored highlight sits .006 left/up and .014 beyond front cabochon.
   anchor=highlight.clone().add(new T.Vector3(.006,-.006,-.011));
   note='Center of actual front cabochon; old point lies in open concavity.';
  }else if(id==='cinder-orrery'){
   anchor=p.getObjectByName('orrery-sun-core').getWorldPosition(new T.Vector3());note='Exact globe rotating-core center.';
  }else if(id==='null-canticle'){
   anchor=p.getObjectByName('null-suspended-crystal').getWorldPosition(new T.Vector3());note='Exact suspended crystal center.';
  }else if(id==='sable-codex'){
   const mesh=p.getObjectByName('base-sourcePage');anchor=mean(points(mesh));mesh.localToWorld(anchor);anchor.x=0;
   note='Mean surface point across actual open page faces, centered between binding; no hidden grasp handle.';
  }else{
   const group=p.getObjectByName('reliquary-orb'),r=mirror?.113:.165;anchor=group.localToWorld(new T.Vector3(0,0,r*.983));
   note='Actual front crystal lens just within its cabochon volume, after orb section depth scale.';
  }
  const now=rounded(anchor);rows.push({id,mirror,old,anchor:now,offset:+anchor.distanceTo(new T.Vector3(...old)).toFixed(5),note});
 }
}
console.log(JSON.stringify({revision:ARCANA_BAKE_REVISION,rows},null,2));
