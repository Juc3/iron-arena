import * as T from './vendor/three.module.min.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const norm=(v)=>v.normalize();
const rad=Math.PI/180;
const degrees=180/Math.PI;
export const required=['pelvis','spine_01','spine_02','spine_03','head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'];
export const labels={
 neutral:'Source bind pose',
 relaxed:'Relaxed arm chain · 13° outward',
 guard:'Authored guard diagnostic',
 raise:'Right arm abduction · moderate extension',
 elbow:'Right elbow flexion · forward bend',
 crouch:'Two-leg knee and hip flexion',
 stride:'Alternating hip and knee positions'
};
export function collect(root,alias={}){
 const bones={},rest=new Map(),skins=[];
 root.traverse(o=>{
  if(o.isBone){bones[o.name]=o;rest.set(o,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()});}
  if(o.isSkinnedMesh)skins.push(o);
 });
 for(const [canonical,name] of Object.entries(alias))if(bones[name])bones[canonical]=bones[name];
 return {root,bones,rest,skins,missing:required.filter(k=>!bones[k])};
}
function work(r){r.root.updateWorldMatrix(true,false);r.root.updateMatrixWorld(true);for(const s of r.skins)s.skeleton.update();}
function pos(r,n){return r.bones[n].getWorldPosition(new T.Vector3())}
function direction(r,a,b){return norm(pos(r,b).sub(pos(r,a)))}
function aim(r,a,b,target){
 const bone=r.bones[a];if(!bone||!r.bones[b])return false;
 const cur=direction(r,a,b);
 const delta=new T.Quaternion().setFromUnitVectors(cur,target.clone().normalize());
 const world=bone.getWorldQuaternion(new T.Quaternion()).premultiply(delta);
 const parent=bone.parent?.getWorldQuaternion(new T.Quaternion())??new T.Quaternion();
 bone.quaternion.copy(parent.invert().multiply(world).normalize());
 work(r);return true;
}
function arm(r,side,target,angle,forward=V(0,0,1)){
 const a='upperarm_'+side,b='lowerarm_'+side,c='hand_'+side;
 const d=target.clone().normalize();
 aim(r,a,b,d);
 let perp=forward.clone().addScaledVector(d,-forward.dot(d));
 if(perp.lengthSq()<.001)perp=V(0,1,0).addScaledVector(d,-d.y);
 perp.normalize();
 aim(r,b,c,d.clone().multiplyScalar(Math.cos(angle*rad)).addScaledVector(perp,Math.sin(angle*rad)));
}
function leg(r,side,thighDirection,kneeAngle,footDirection){
 const a='thigh_'+side,b='calf_'+side,c='foot_'+side,d='ball_'+side;
 const t=thighDirection.clone().normalize();
 aim(r,a,b,t);
 let back=V(0,0,-1).addScaledVector(t,t.z).normalize();
 aim(r,b,c,t.clone().multiplyScalar(Math.cos(kneeAngle*rad)).addScaledVector(back,Math.sin(kneeAngle*rad)));
 aim(r,c,d,footDirection);
}
function angle(r,a,b,c){return Math.round(direction(r,a,b).angleTo(direction(r,b,c))*degrees*10)/10}
export function applyDiagnosticPose(r,id){
 if(!Object.hasOwn(labels,id))throw Error('Unknown pose');
 if(r.missing.length)throw Error('Required diagnostic bones absent: '+r.missing.join(', '));
 for(const [bone,x] of r.rest){bone.position.copy(x.p);bone.quaternion.copy(x.q);bone.scale.copy(x.s)}
 work(r);let feet={l:direction(r,'foot_l','ball_l'),r:direction(r,'foot_r','ball_r')};
 let authored=false;
 if(id==='relaxed'){
  const out=13*rad;arm(r,'l',V(Math.sin(out),-Math.cos(out),0),12);arm(r,'r',V(-Math.sin(out),-Math.cos(out),0),12);
 }else if(id==='guard'){
  // Authored source guard: Blender global rest axes converted to glTF (X, Z, -Y).
  // Compute local axes from all bind-world quaternions before applying parent rotations.
  const specs=[['upperarm_l',V(0,0,-1),-12],['upperarm_r',V(0,0,-1),12],['lowerarm_l',V(1,0,0),-65],['lowerarm_r',V(1,0,0),-45],['spine_02',V(0,1,0),8]];
  const restAxes=specs.map(([name,axis,deg])=>{const bone=r.bones[name];return [bone,axis.applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()).invert()).normalize(),deg]});
  for(const [bone,axis,deg] of restAxes){const delta=new T.Quaternion().setFromAxisAngle(axis,deg*rad);bone.quaternion.copy(r.rest.get(bone).q).multiply(delta).normalize();}
  authored=true;
 }else if(id==='raise'){
  arm(r,'r',V(-.92,-.34,.12),25,V(0,0,1));
 }else if(id==='elbow'){
  // Anatomical elbow angle set to 65°, not blindly added to the often flexed source bind pose.
  arm(r,'r',V(-.38,-.90,.13),65);
 }else if(id==='crouch'){
  leg(r,'l',V(.13,-.85,.47),56,feet.l);
  leg(r,'r',V(-.13,-.85,.47),56,feet.r);
  aim(r,'spine_01','spine_02',V(0,.96,.24));
  arm(r,'l',V(.35,-.89,.30),47);arm(r,'r',V(-.35,-.89,.30),47);
 }else if(id==='stride'){
  leg(r,'l',V(.04,-.94,.36),22,feet.l);
  leg(r,'r',V(-.04,-.96,-.28),22,feet.r);
  arm(r,'l',V(.28,-.94,-.18),34);arm(r,'r',V(-.28,-.93,.25),40);
 }
 work(r);
 return {id,description:labels[id],authored,elbows:[angle(r,'upperarm_l','lowerarm_l','hand_l'),angle(r,'upperarm_r','lowerarm_r','hand_r')],knees:[angle(r,'thigh_l','calf_l','foot_l'),angle(r,'thigh_r','calf_r','foot_r')]};
}
export function actualBounds(r,filter=null){
 work(r);let box=new T.Box3(),tmp=new T.Vector3();
 r.root.traverse(o=>{
  if(!o.isMesh||!o.visible||(filter&&!filter(o)))return;
  const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++) {
   if(o.isSkinnedMesh)o.getVertexPosition(i,tmp);else tmp.fromBufferAttribute(a,i);
   tmp.applyMatrix4(o.matrixWorld);
   if(!Number.isFinite(tmp.x)||!Number.isFinite(tmp.y)||!Number.isFinite(tmp.z))throw Error('Nonfinite deformed vertex');
   box.expandByPoint(tmp);
  }
 });
 return box;
}
export function snapshot(r,max=512,filter=null){
 work(r);let result=[];
 for(const s of r.skins){
  if(filter&&!filter(s))continue;
  let n=s.geometry.attributes.position.count,step=Math.max(1,Math.floor(n/max));
  for(let i=0;i<n;i+=step)result.push(s.getVertexPosition(i,new T.Vector3()).applyMatrix4(s.matrixWorld));
 }
 return result;
}

// One matrix/skeleton update for all independent module samples; identical ordered vertex sampling.
export function snapshotGroups(r,groups,max=256){
 work(r);const out={},owner=new Map();
 for(const m of groups){out[m.id]=[];for(const s of m.meshes)owner.set(s,m.id)}
 for(const s of r.skins){const id=owner.get(s);if(!id)continue;const n=s.geometry.attributes.position.count,step=Math.max(1,Math.floor(n/max));for(let i=0;i<n;i+=step)out[id].push(s.getVertexPosition(i,new T.Vector3()).applyMatrix4(s.matrixWorld));}
 return out;
}
export function displacement(a,b){
 if(a.length!==b.length)return NaN;let max=0;
 for(let i=0;i<a.length;i++)max=Math.max(max,a[i].distanceTo(b[i]));
 return max;
}
