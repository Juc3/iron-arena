// Small local contact confirmation; never affects hit tests or the camera.
export function makeCombatFX(T,world){
 const sparkMat=new T.MeshBasicMaterial({color:0xffcf90,toneMapped:false,transparent:true,depthWrite:false});
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.047,0),sparkMat,7);
 sparks.frustumCulled=false;sparks.visible=false;world.add(sparks);
 const ringMat=new T.MeshBasicMaterial({color:0xffe1a2,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.0});
 const ring=new T.Mesh(new T.RingGeometry(.27,.3,22,1),ringMat);
 ring.visible=false;world.add(ring);
 const center=new T.Vector3(),out=new T.Vector3(),pose=new T.Object3D();
 const cuts=Array.from({length:7},(_,i)=>[Math.cos(i*2.399),.36+(i%4)*.23,Math.sin(i*2.399)]);
 let since=Infinity,kind='impact';
 function emit(x,y,z,yaw,type='impact'){
  if(![x,y,z,yaw].every(Number.isFinite))return;
  kind=type;since=0;center.set(x,y,z);out.set(Math.sin(yaw),0,Math.cos(yaw));
  const color=type==='aegis'?0x9bf3df:type==='dodged'?0xa5d5eb:0xffd092;
  sparkMat.color.setHex(color);ringMat.color.setHex(color);
 }
 function draw(dt,{reduced=false,visible=true}={}){
  since+=Math.max(0,Math.min(dt,.067));
  const u=since/.24,active=visible&&u<1;
  ring.visible=active&&kind!=='impact';sparks.visible=active&&!reduced&&kind!=='dodged';
  if(!active)return;
  const op=Math.max(0,(1-u)*(1-u));
  if(ring.visible){
   ring.position.copy(center).addScaledVector(out,reduced?0:u*.16);
   ring.rotation.set(0,Math.atan2(out.x,out.z),0);
   ring.scale.setScalar(reduced?.95:.62+u*1.14);ringMat.opacity=.63*op;
  }
  if(sparks.visible){
   const drift=since,fade=1-u*.7;sparkMat.opacity=.79*op;
   for(let i=0;i<cuts.length;i++){
    const [x,y,z]=cuts[i];
    pose.position.set(center.x+(x*.72+out.x*.47)*drift,center.y+y*drift-drift*drift*1.4,center.z+(z*.72+out.z*.47)*drift);
    pose.rotation.set(u*3+i,0,i*.62);
    pose.scale.set(fade*.51,fade*(1.12+i*.09),fade*.55);pose.updateMatrix();sparks.setMatrixAt(i,pose.matrix);
   }
   sparks.instanceMatrix.needsUpdate=true;
  }
 }
 function clear(){since=Infinity;draw(0);}
 return {emit,draw,clear};
}
