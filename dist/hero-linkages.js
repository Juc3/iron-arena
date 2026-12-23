// Praetor maintenance hardware. One bounded, purely visual mechanical rig:
// four telescoping links share one cylinder batch and four rear vents use one
// plate batch. Anchors follow the final limbs; these parts never drive pose/IK.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Conservative envelope is slightly larger than the actual baked torso shell.
const CHEST=Object.freeze({x:[-.376,.376],y:[.028,.694],z:[-.301,.290]});
const AXES=['x','y','z'];
function crossesChest(a,b,inflate){
 let lo=0,hi=1;
 for(const axis of AXES){
  const bounds=CHEST[axis], delta=b[axis]-a[axis], min=bounds[0]-inflate,max=bounds[1]+inflate;
  if(Math.abs(delta)<1e-8){if(a[axis]<min||a[axis]>max)return false;continue;}
  const p=(min-a[axis])/delta,q=(max-a[axis])/delta;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(lo>hi)return false;
 }
 return true;
}
// Visibility is eased in the safe zone, before contact; once inside the
// expanded envelope the piston is in its stowed/sleeved silhouette.
function reveal(a,b,radius){
 let low=radius, high=radius+.046;
 if(crossesChest(a,b,low))return .0001;
 if(!crossesChest(a,b,high))return 1;
 for(let i=0;i<5;i++){
  const mid=(low+high)*.5;
  if(crossesChest(a,b,mid))high=mid;else low=mid;
 }
 const t=(low-radius)/.046;
 return .0001+.9999*t*t*(3-2*t);
}
const restLength=Object.freeze({elbow:.129,knee:.158});
const pinSpan=Object.freeze({elbow:.105,knee:.124}),pinInset=Object.freeze({elbow:.032,knee:.039});
const LINK_PARTS=5,VENT_PARTS=4;
const GLINT=0xc8c2ad,SLEEVE=0x555452,BRASS=0x966b49,ANCHOR=0x57403e;
const COLORS=Object.freeze({
 shell:0x626561, enamel:0x658797, brass:0xa78157,dark:0x383f40
});

export function makeHeroLinkages(T,hero){
 const rig=hero?.rig, root=hero?.group;
 if(!rig?.torso||!root||rig.legs?.length!==2)throw TypeError('Praetor needs the articulated Foundry rig');
 const group=new T.Group();group.name='Praetor Vane · telescoping service links';root.add(group);
 const material=new T.MeshStandardMaterial({
  color:0xffffff,roughness:.59,metalness:.41,envMapIntensity:.56
 });
 material.name='Praetor service alloy';
 const tube=new T.CylinderGeometry(1,1,1,10,1,false),plate=new T.BoxGeometry(1,1,1);
 const links=new T.InstancedMesh(tube,material,rig.legs.length*2*LINK_PARTS);
 const vents=new T.InstancedMesh(plate,material,rig.legs.length*2*VENT_PARTS);
 links.name='Telescoping piston pair • elbows and knees';
 vents.name='Heat exchanger louvers • upper back';
 for(const m of [links,vents]){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.castShadow=false;m.receiveShadow=false;
  m.boundingSphere=new T.Sphere(new T.Vector3(0,1.03,0),1.38);
  group.add(m);
 }
 // Torso/leg transforms are sampled into hero-local frames. This keeps the
 // component stable across a changing player yaw, world drift and tumble.
 const inverse=new T.Matrix4(), hipsMatrix=new T.Matrix4(),torsoMatrix=new T.Matrix4(), chestInverse=new T.Matrix4();
 const linkSlots=[];
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const makeLink=(s,type,upper,lower,a,b)=>{
  linkSlots.push({
   s,type,upper,lower,a:V(...a),b:V(...b),
   A:new T.Vector3(),B:new T.Vector3(),MA:new T.Matrix4(),MB:new T.Matrix4(),
   length:0,stroke:0,
  });
 };
 for(const {s,shoulder,elbow,thigh,knee} of rig.legs){
  // Outboard offset clears the clamshell armor through the normal bend. The
  // short rear-facing pins intentionally penetrate their mounting brackets.
  makeLink(s,'elbow',shoulder,elbow,[s*.148,-.207,-.092],[s*.144,-.115,-.065]);
  makeLink(s,'knee',thigh,knee,[s*.179,-.294,-.075],[s*.208,-.140,-.088]);
 }
 const M=new T.Matrix4(), pan=new T.Matrix4(), rotX=new T.Quaternion(),
  Q=new T.Quaternion(),color=new T.Color(),scale=new T.Vector3(),
  dir=new T.Vector3(),pos=new T.Vector3(),local=new T.Vector3(),
  axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0), axis=new T.Vector3(),
  hinge=new T.Vector3(), chestA=new T.Vector3(),chestB=new T.Vector3();
 const cylindrical=(slot,p,d,r,length)=>{
  Q.setFromUnitVectors(axisY,d);
  M.compose(p,Q,scale.set(r,length,r));links.setMatrixAt(slot,M);
 };
 const partColors=[SLEEVE,GLINT,BRASS,ANCHOR,BRASS];
 for(let i=0;i<links.count;i++)links.setColorAt(i,color.setHex(partColors[i%LINK_PARTS]));
 const ventColors=[COLORS.dark,COLORS.shell,COLORS.enamel,COLORS.brass];
 for(let i=0;i<vents.count;i++)vents.setColorAt(i,color.setHex(ventColors[i%VENT_PARTS]));
 const localMatrix=(dst,joint)=>{
  joint.updateWorldMatrix(true,false);return dst.multiplyMatrices(inverse,joint.matrixWorld);
 };
 let frames=0,opened=0,stowed=0;
 function update({visible=true}={}){
  group.visible=visible;
  if(!visible)return false;
  const simple=rig.hips.matrixAutoUpdate&&rig.torso.matrixAutoUpdate&&rig.hips.parent===root&&rig.torso.parent===rig.hips&&rig.legs.every(a=>a.shoulder.matrixAutoUpdate&&a.elbow.matrixAutoUpdate&&a.thigh.matrixAutoUpdate&&a.knee.matrixAutoUpdate&&a.shoulder.parent===rig.torso&&a.elbow.parent===a.shoulder&&a.thigh.parent===rig.hips&&a.knee.parent===a.thigh);
  if(simple){
   // These elements live directly in hero-local space. Factor the existing
   // authored hierarchy without computing and cancelling the world matrix.
   rig.hips.updateMatrix();rig.torso.updateMatrix();hipsMatrix.copy(rig.hips.matrix);torsoMatrix.multiplyMatrices(hipsMatrix,rig.torso.matrix);
  }else{root.updateWorldMatrix(true,false);inverse.copy(root.matrixWorld).invert();localMatrix(torsoMatrix,rig.torso);}
  chestInverse.copy(torsoMatrix).invert();stowed=0;
  for(let n=0;n<linkSlots.length;n++){
   const j=linkSlots[n],i=n*LINK_PARTS,k=j.type==='knee';
   if(simple){j.upper.updateMatrix();j.lower.updateMatrix();j.MA.multiplyMatrices(k?hipsMatrix:torsoMatrix,j.upper.matrix);j.MB.multiplyMatrices(j.MA,j.lower.matrix);}
   else{localMatrix(j.MA,j.upper);localMatrix(j.MB,j.lower);}
   j.A.copy(j.a).applyMatrix4(j.MA);j.B.copy(j.b).applyMatrix4(j.MB);
   const len=dir.subVectors(j.B,j.A).length();
   // If malformed imported poses cross their anchors, use the proximal
   // local hinge axis and a tiny nested span rather than emitting NaN.
   if(len<1e-6)dir.set(0,-1,0).transformDirection(j.MA);
   else dir.divideScalar(len);
   const total=Math.max(.014,len),nested=Math.min(restLength[j.type],total*.72);
   j.length=len;j.stroke=Math.max(0,len-nested);
   let exposure=1;
   if(!k){
    chestA.copy(j.A).applyMatrix4(chestInverse);chestB.copy(j.B).applyMatrix4(chestInverse);
    exposure=reveal(chestA,chestB,.041);
    if(exposure<.01)stowed++;
   }
   pos.copy(j.A).addScaledVector(dir,nested*.5);
   cylindrical(i,pos,dir,(k?.032:.026)*exposure,nested);
   pos.copy(j.A).addScaledVector(dir,total*.56);
   cylindrical(i+1,pos,dir,(k?.018:.015)*exposure,total*.86);
   pos.copy(j.A).addScaledVector(dir,nested*.86);
   cylindrical(i+2,pos,dir,(k?.037:.031)*exposure,Math.min(.028,nested*.36));
   pin(i+3,j,j.A,j.MA,k?.038:.033);
   pin(i+4,j,j.B,j.MB,k?.034:.028);
  }
  opened=0;
  for(let side=0;side<rig.legs.length;side++){
   const arm=rig.legs[side],elbow=2*Math.acos(clamp(Math.abs(arm.elbow.quaternion.w),0,1));
   const shoulder=2*Math.acos(clamp(Math.abs(arm.shoulder.quaternion.w),0,1));
   // The thermoregulatory shutters open with arm load and close at rest.
   // Rotation moves from a real hinge above the panel, not a center wobble.
   const load=clamp((elbow*.72+shoulder*.28-.14)/1.30,0,1);
   const bend=.08+load*.45;
   opened=Math.max(opened,bend);
   for(let row=0;row<2;row++){
    const slot=(side*2+row)*VENT_PARTS;
    hinge.set(arm.s*(row?.217:.187),row?.441:.526,row?-.292:-.287);
    baseVent(slot,hinge,.139,.054,.028);
    rotX.setFromAxisAngle(axisX,bend*(row?.86:1));
    louver(slot+1,hinge,0,-.026,-.024,.132,.066,.015);
    louver(slot+2,hinge,0,-.049,-.033,.116,.011,.008);
    louver(slot+3,hinge,arm.s*.051,-.010,-.033,.014,.022,.008);
   }
  }
  links.instanceMatrix.needsUpdate=true;vents.instanceMatrix.needsUpdate=true;frames++;
  return true;
 }
 function pin(slot,j,p,transform,radius){
  const length=pinSpan[j.type];
  axis.set(j.s,0,0).transformDirection(transform);
  // Most of the short axle is under the surrounding clamshell; only its
  // copper/steel collar emerges past the same rod anchor.
  pos.copy(p).addScaledVector(axis,-pinInset[j.type]);
  let expose=1;
  if(j.type==='elbow'){
   chestA.copy(pos).addScaledVector(axis,-length*.5).applyMatrix4(chestInverse);
   chestB.copy(pos).addScaledVector(axis,length*.5).applyMatrix4(chestInverse);
   expose=reveal(chestA,chestB,radius+.004);
  }
  cylindrical(slot,pos,axis,radius*expose,length*expose);
 }
 function baseVent(slot,at,w,h,d){
  M.compose(at,Q.identity(),scale.set(w,h,d));M.premultiply(torsoMatrix);
  vents.setMatrixAt(slot,M);
 }
 function louver(slot,at,x,y,z,w,h,d){
  local.set(x,y,z).applyQuaternion(rotX).add(at);
  pan.compose(local,rotX,scale.set(w,h,d)).premultiply(torsoMatrix);
  vents.setMatrixAt(slot,pan);
 }
 const triangles=tube.index.count*links.count/3+plate.index.count*vents.count/3;
 const audit=Object.freeze({batches:2,linkages:4,shutters:4,triangles,instances:links.count+vents.count,shadows:0});
 update();
 return {group,audit,update,stats:()=>({frames,opened,stowed,extension:linkSlots.map(l=>l.stroke),lengths:linkSlots.map(l=>l.length)})};
}
