// Move-safe gallery fixtures. Four non-shadowed local lights share a fixed
// shader light count; eight emitters supply the localized atmosphere.
export const NIGHT_LIGHTS = Object.freeze([
 [22.5,3.75,0xffad58,1.04],[67.5,4.20,0x85c8ff,.78],
 [112.5,3.55,0xffa757,1.0],[157.5,3.94,0xffd18a,.84],
 [202.5,3.76,0xffaa61,1.05],[247.5,4.24,0x91c8ff,.78],
 [292.5,3.56,0xffa959,1.0],[337.5,3.94,0xffd58c,.84],
].map(Object.freeze));
export function makeArenaLights(T, group, scene) {
 const fixtures=new T.Group();fixtures.name='Eight arc-lamp galleries';group.add(fixtures);
 const housing=new T.MeshStandardMaterial({color:0x555260,roughness:.68,metalness:.48});
 const lens=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const bracket=new T.BoxGeometry(1,1,1), cap=new T.CylinderGeometry(.22,.35,.34,8), bulb=new T.SphereGeometry(.19,10,6);
 const total=NIGHT_LIGHTS.length;
 const brackets=new T.InstancedMesh(bracket,housing,total), caps=new T.InstancedMesh(cap,housing,total), lenses=new T.InstancedMesh(bulb,lens,total);
 const transform=new T.Object3D(), color=new T.Color(), spots=[], emitters=[];
 const stamp=(mesh,i,x,y,z,sx,sy,sz,a)=>{transform.position.set(x,y,z);transform.rotation.set(0,a,0);transform.scale.set(sx,sy,sz);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);};
 NIGHT_LIGHTS.forEach(([angle,y,hex,strength],i)=>{
  const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
  const r=19.65, position=new T.Vector3(r*s,y,r*c), ground=new T.Vector3((i%2?14.25:13.65)*s,.035,(i%2?14.25:13.65)*c);
  stamp(brackets,i,(r+.37)*s,y+.32,(r+.37)*c,.13,.16,.96,a);
  stamp(caps,i,position.x,y+.20,position.z,1.26,1,1.26,a);
  stamp(lenses,i,position.x,y-.026,position.z,1,.68,1,a);lenses.setColorAt(i,color.setHex(hex).lerp(new T.Color(0xffffff),.36));
  emitters.push({position,ground,color:hex,strength,width:i%2===0?3.4:2.65});
  if(i%2===0){
   const spot=new T.SpotLight(i===2?0xa5d3ff:hex,0,15.5,.50,.77,2);
   spot.name='Gallery arc bounce '+(i+1);spot.position.copy(position);spot.target.position.copy(ground).multiplyScalar(.88);
   spot.castShadow=false;scene.add(spot,spot.target);spots.push(spot);
  }
 });
 for(const mesh of [brackets,caps,lenses]){mesh.computeBoundingSphere();fixtures.add(mesh);}
 function setLevel(level){
  const n=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0;
  for(let i=0;i<spots.length;i++)spots[i].intensity=1.2+n*[82,71,80,78][i];
  lens.color.setScalar(.43+.57*n);
 }
 setLevel(0);
 return {emitters,fixtures,setLevel,stats:()=>({fixtures:total,localSpots:spots.length,extraShadowPasses:0})};
}
