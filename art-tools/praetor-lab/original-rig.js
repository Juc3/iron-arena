// Live Iron Arena resting pose, from Juc3/iron-arena a1b002bf77fec1fdb95a360abe769241f3e4f095.
export const ROOT_PARTS=Object.freeze(['hips','torso','head','shoulder_L','elbow_L','thigh_L','knee_L','ankle_L','shoulder_R','elbow_R','thigh_R','knee_R','ankle_R']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function shade(object){
 const surfaces=[];object.traverse(m=>{if(!m.isMesh)return;m.receiveShadow=true;
 const mats=Array.isArray(m.material)?m.material:[m.material];
 m.castShadow=mats.some(o=>o?.isMeshStandardMaterial&&!o.transparent&&(o.emissive?.getHex()===0||(o.emissiveIntensity??0)<.5));
 if(m.castShadow){m.geometry.computeBoundingSphere();surfaces.push(m);}
 });
 return surfaces.sort((a,b)=>b.geometry.boundingSphere.radius-a.geometry.boundingSphere.radius);
}
export function makeFoundryHero(T,asset){
 const group=new T.Group();group.name='Praetor Vane';const mounted={};const legs=[];
 const joint=(key,p,x,y,z)=>{const n=new T.Group();n.name=key;n.position.set(x,y,z);p.add(n);mounted[key]=n;return n;};
 const hips=joint('hips',group,0,1.03,0),torso=joint('torso',hips,0,.15,0),head=joint('head',torso,0,.69,0);
 for(const s of [-1,1]){
  const suffix=s<0?'L':'R';
  const shoulder=joint('shoulder_'+suffix,torso,s*.370,.514,0);
  const elbow=joint('elbow_'+suffix,shoulder,s*.045,-.319,.008);
  const thigh=joint('thigh_'+suffix,hips,s*.159,-.047,0);
  const knee=joint('knee_'+suffix,thigh,0,-.438,0);
  const ankle=joint('ankle_'+suffix,knee,0,-.426,.01);
  legs.push({s,shoulder,elbow,thigh,knee,ankle});
 }
 for(const name of ROOT_PARTS){
  const source=asset.getObjectByName(name),joint=mounted[name];
  if(!source||!joint||!source.children.length)throw Error('Praetor Vane joint has no authored geometry: '+name);
  for(const m of [...source.children])if(!ROOT_PARTS.includes(m.name))joint.add(m);
 }
 const casters=shade(group);
 const footPoint=new T.Vector3();
 const footCorners=[[-.108,-.163,-.16],[.108,-.163,-.16],[-.108,-.163,.26],[.108,-.163,.26]];
 function groundOffset(){
  let low=Infinity;
  for(const {thigh,knee,ankle} of legs)for(const [x,y,z] of footCorners){
   footPoint.set(x,y,z).applyQuaternion(ankle.quaternion).add(ankle.position).applyQuaternion(knee.quaternion).add(knee.position).applyQuaternion(thigh.quaternion).add(thigh.position).applyQuaternion(hips.quaternion);
   low=Math.min(low,footPoint.y);
  }
  return -low;
 }
 function pose({phase=0,move=0,roll=null,time=0,grounded=true}={}){
  move=clamp(move,0,1);const has=Number.isFinite(roll),u=has?clamp(roll,0,1):0;
  const fold=has?smooth(0,.21,u)*(1-smooth(.68,1,u)):0,brace=has?smooth(.66,.88,u)*(1-smooth(.92,1,u)):0;
  const y=Math.sin(phase)*move;
  hips.position.y=1.082+.014*Math.abs(y)-.029*move;hips.rotation.set(.039*move,y*.065,-y*.044);
  torso.rotation.set(.083*move+.23*fold,-y*.096,y*.034);
  head.rotation.set(-.066*move+.18*fold,y*.029,-y*.032);
  for(const {s,shoulder,elbow,thigh,knee,ankle} of legs){
   const stride=Math.sin(phase)*s,lift=Math.max(0,Math.cos(phase)*s);
   shoulder.rotation.set(-stride*.30*move-.96*fold-.25*brace,0,-s*(.10+.057*move-.11*fold));
   elbow.rotation.set(-.14-.18*move*(.39+.6*lift)-1.14*fold-.19*brace,0,0);
   thigh.rotation.set(stride*.35*move-.72*fold-.13*brace,0,s*(.028+.026*fold));
   knee.rotation.set((.060+.59*lift*move)*(1-fold)+1.56*fold+.24*brace,0,0);
   ankle.rotation.set(-.02-stride*.16*move-.25*lift*move-.45*fold,0,0);
  }
  if(grounded)hips.position.y=T.MathUtils.lerp(groundOffset(),hips.position.y,fold);
 }
 pose();return {name:'Praetor Vane',group,pose,casters,rig:{hips,torso,head,legs}};
}
