// Authored phase landmarks; one simulation drives both camera representations.
// Angles describe stylized fictional robot poses, not real weapon technique.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const IDS=['rivet','anvil','survey','weavers','aegis'];

// [hand lateral, height, reach, tool pitch, tool yaw, tool roll, torso twist].
// Each pose is expressed in the hero's chassis space (+Z forward).
const heroPoses={
 rivet:[[.33,1.20,.39,.38,0,-.20,0],[.51,1.35,.02,.25,-.45,-.8,-.26],[-.13,1.42,.59,1.13,.48,1.27,.30],[-.05,1.19,.54,.64,.31,.65,.16]],
 anvil:[[.28,1.10,.36,.55,.24,-.32,0],[.22,1.83,.21,-.55,.08,-.29,-.10],[.16,1.20,.66,1.72,0,-.24,.10],[.22,1.02,.48,1.15,0,-.23,.06]],
 survey:[[.30,1.18,.33,1.16,.12,-.23,0],[.37,1.15,.15,1.37,0,-.17,-.17],[.23,1.24,.64,1.57,0,-.13,.10],[.24,1.21,.58,1.49,0,-.13,.06]],
 weavers:[[.37,1.20,.38,.57,.02,-.46,0],[.47,1.34,.17,.22,-.40,-.7,-.23],[.04,1.27,.61,1.09,.27,.83,.15],[.18,1.17,.53,.74,.22,.38,.10]],
 aegis:[[-.30,1.22,.42,.10,.13,.15,0],[-.39,1.38,.33,-.11,.32,.20,.14],[-.11,1.32,.64,.17,0,.06,-.18],[-.19,1.23,.56,.06,.01,.06,-.14]]
};
// Screen-staged just outside the aim lane in both aspect families. First-person
// is deliberately a separate presentation, not a camera planted inside the GLB.
const eyePoses={
 rivet:[[.39,-.43,-1.07,-.22,2.86,.43],[.59,-.36,-1.12,.2,2.73,.84],[.15,-.52,-1.22,-.55,3.25,-1.06],[.20,-.48,-1.10,-.24,3.2,-.57]],
 anvil:[[.38,-.45,-1.10,-.38,2.86,.29],[.54,-.34,-1.13,.45,3.30,.21],[.36,-.58,-1.26,-1.25,3.1,.24],[.39,-.51,-1.12,-.83,3.10,.29]],
 survey:[[.38,-.43,-1.10,-.76,2.93,.27],[.44,-.45,-.92,-1.06,2.88,.23],[.33,-.39,-1.39,-1.44,3.10,.10],[.35,-.43,-1.23,-1.18,3.05,.18]],
 weavers:[[.39,-.44,-1.07,-.21,2.9,.50],[.51,-.34,-1.09,.20,2.69,.71],[.12,-.54,-1.16,-.83,3.29,-.71],[.22,-.48,-1.12,-.44,3.1,-.25]],
 aegis:[[-.45,-.48,-1.17,-.10,2.71,-.16],[-.48,-.39,-1.10,.02,2.79,-.23],[-.39,-.38,-1.30,-.14,3.03,-.17],[-.42,-.46,-1.17,-.13,2.92,-.15]]
};

export function combatPosePhase(frame){
 if(!frame?.move)return [0,0,0];
 const phase=frame.phase,p=frame.phaseProgress??frame.u;
 const {move}=frame;
 const w=move.windup??move.tell??move.wind??0,a=move.active??move.strike??0,r=move.recover??move.recovery??0;
 const t=Number.isFinite(frame.t)?frame.t:(frame.progress??0)*(w+a+r);
 const local=Number.isFinite(p)?p:phase==='windup'?t/Math.max(.001,w):phase==='active'?(t-w)/Math.max(.001,a):(t-w-a)/Math.max(.001,r);
 const u=ease(clamp(local,0,1));
 return phase==='windup'?[0,1,u]:phase==='active'?u<.76?[1,2,ease(u/.76)]:[2,3,ease((u-.76)/.24)]:[3,0,u];
}

export function makeCombatPose(T,rig,createArmament){
 const viewmodel=new T.Group();viewmodel.name='first-person-combat';viewmodel.visible=false;
 // The separate camera pass clears world depth, then uses normal self-occlusion.
 // Camera-space surfaces ignore distance fog for a consistent silhouette.
 const bronze=new T.MeshStandardMaterial({color:0x633729,roughness:.59,metalness:.31,emissive:0x2b1609,emissiveIntensity:.34,depthTest:true,depthWrite:true,fog:false});
 const joint=new T.MeshStandardMaterial({color:0x19272d,roughness:.53,metalness:.34,emissive:0x0d1c21,emissiveIntensity:.6,depthTest:true,depthWrite:true,fog:false});
 const seam=new T.MeshBasicMaterial({color:0x81e8d7,depthTest:true,depthWrite:true,fog:false});
 for(const k of [bronze,joint,seam]){k.transparent=false;k.depthTest=true;k.depthWrite=true;}
 const plateGeo=new T.BoxGeometry(.19,.22,.24),boneGeo=new T.CylinderGeometry(.073,.093,.45,7),seamGeo=new T.BoxGeometry(.08,.018,.027);
 const arm=(s)=>{
  const pivot=new T.Group();viewmodel.add(pivot);
  const pad=new T.Mesh(plateGeo,bronze);pad.position.set(0,-.12,.112);pad.rotation.x=-.49;pad.renderOrder=50;pivot.add(pad);
  const bone=new T.Mesh(boneGeo,joint);bone.position.set(.042*s,-.23,.20);bone.rotation.set(-.65,0,.13*s);bone.renderOrder=49;pivot.add(bone);
  const strip=new T.Mesh(seamGeo,seam);strip.position.set(0,-.015,.23);strip.renderOrder=51;pivot.add(strip);
  const payload=new T.Group();pivot.add(payload);
  return {pivot,payload};
 };
 const right=arm(1),left=arm(-1);
 const root=rig.hips.parent;
 const mounts=[new T.Group(),new T.Group()];for(const m of mounts)root.add(m);
 const R=rig.legs.find(a=>a.s===1),L=rig.legs.find(a=>a.s===-1);
 const cache=new Map();
 const firstMatCache=new Map();
 let equipped='rivet',entry;
 const goal=new T.Vector3(),off=new T.Vector3(),local=new T.Vector3(),start=new T.Vector3(),axis=new T.Vector3(),elbow=new T.Vector3(),bend=new T.Vector3(),rest=new T.Vector3();
 const gripLocal=new T.Vector3(0,-.335,.042),foreLength=gripLocal.length();
 const supportAnchor=new T.Vector3(),mainAnchor=new T.Vector3(),supportDelta=new T.Vector3(),bound=new T.Vector3();
 const v=Array(7).fill(0),vf=Array(6).fill(0);
 function prepFirst(object){
  object.traverse(mesh=>{
   if(!mesh.isMesh)return;
   let mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   mats=mats.map(m=>{
    if(!firstMatCache.has(m)){
     const n=m.clone();n.depthTest=true;n.depthWrite=true;n.transparent=false;n.fog=false;
     if(n.emissive?.getHex()===0){n.emissive.setHex(0x283944);n.emissiveIntensity=.07;}
     firstMatCache.set(m,n);
    }
    return firstMatCache.get(m);
   });
   mesh.material=Array.isArray(mesh.material)?mats:mats[0];
   mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=53;mesh.frustumCulled=false;
  });return object;
 }
 function equip(id){
  if(!IDS.includes(id))return false;
  equipped=id;
  if(!cache.has(id)){
   const a=createArmament(T,id);
   const second=id==='weavers'?createArmament(T,id,{mirror:true}):null;
   cache.set(id,{a,second,eye:prepFirst(a.clone(true)),eye2:second?prepFirst(second.clone(true)):null});
  }
  entry=cache.get(id);mounts[0].clear();mounts[1].clear();right.payload.clear();left.payload.clear();
  mounts[0].add(entry.a);if(entry.second)mounts[1].add(entry.second);
  (id==='aegis'?left:right).payload.add(entry.eye);
  if(entry.eye2)left.payload.add(entry.eye2);
  return true;
 }
 function orient(joint,destination,offset){
  joint.parent.worldToLocal(local.copy(destination));local.sub(joint.position).normalize();
  rest.copy(offset).normalize();joint.quaternion.setFromUnitVectors(rest,local);
  joint.updateWorldMatrix(false,true);
 }
 function aimArm(armRig,target,s){
  if(!armRig)return target;
  armRig.shoulder.getWorldPosition(start);axis.copy(target).sub(start);
  const length=axis.length();if(length<.0001)return target;
  const upper=armRig.elbow.position.length(),d=clamp(length,.075,upper+foreLength-.007);
  axis.divideScalar(length);
  // Bend elbows slightly outward/downward in chassis space to stay off armor.
  const chassis=root.matrixWorld.elements;
  bend.set(s*.76,-.64,-.26).transformDirection(root.matrixWorld);
  bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<.0001)bend.set(chassis[8],chassis[9],chassis[10]);
  bend.normalize();
  const proj=(upper*upper-foreLength*foreLength+d*d)/(2*d);
  elbow.copy(start).addScaledVector(axis,proj).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-proj*proj)));
  target.copy(start).addScaledVector(axis,d);
  orient(armRig.shoulder,elbow,armRig.elbow.position);
  orient(armRig.elbow,target,gripLocal);
  return target;
 }
 function limitReach(point,anchor,radius){
  bound.copy(point).sub(anchor);
  if(bound.lengthSq()>radius*radius)point.copy(anchor).add(bound.setLength(radius));
 }
 function sampled(data,phase,buffer){const [i,j,u]=phase;for(let k=0;k<buffer.length;k++)buffer[k]=mix(data[i][k],data[j][k],u);}
 function eye(n,x,y,z,rx,ry,rz,s){n.pivot.position.set(x,y,z);n.pivot.rotation.set(rx,ry,rz);n.pivot.scale.setScalar(s);}
 function draw({frame,first=false,rolling=false,visible=true,time=0,move=0,staged=false,reduced=false}={}){
  viewmodel.visible=first&&visible&&!rolling&&!staged;
  mounts[0].visible=visible&&!rolling;
  mounts[1].visible=visible&&!rolling&&equipped==='weavers';
  if(!visible||rolling)return;
  const phase=combatPosePhase(staged?null:frame);
  if(first&&!staged){
   if(!viewmodel.visible)return;
   sampled(eyePoses[equipped],phase,vf);
   const aspect=viewmodel.parent?.aspect??1.4;
   const fov=viewmodel.parent?.fov??55;
   const h=Math.tan(fov*Math.PI/360)*Math.min(aspect,1.32);
   const spread=clamp(h/.46,.62,1.25);
   const scale=clamp(.62*spread,.37,.73);
   const sway=!frame&&!reduced?Math.sin(time*(move>.1?7:1.45))*(move>.1?.009:.004):0;
   const [x,y,z,rx,ry,rz]=vf,shield=equipped==='aegis';
   const main=shield?left:right,other=shield?right:left;
   eye(main,x*spread,y+sway,z,rx,ry,rz,scale);
   other.pivot.visible=equipped==='weavers'||equipped==='anvil'||equipped==='survey';
   main.pivot.visible=true;
   if(equipped==='weavers')eye(other,-x*spread,y-.027-sway,z-.02,rx-.05,-ry,-rz,scale);
   else if(other.pivot.visible){
    // Attach support gauntlet to the actual viewmodel geometry, not a screen guess.
    main.pivot.updateMatrix();
    goal.set(0,equipped==='anvil'?-.21:-.24,0).applyMatrix4(main.pivot.matrix);
    eye(other,goal.x,goal.y,goal.z,-.26,2.33,-.26,scale*.87);
   }
   return;
  }
  sampled(heroPoses[equipped],phase,v);
  const [x,y,z,rx,ry,rz,twist]=v;
  if(frame&&!staged){rig.torso.rotation.y+=twist;rig.head.rotation.y-=twist*.78;}
  root.updateWorldMatrix(true,true);
  const main=equipped==='aegis'?L:R,other=main===R?L:R;
  const twoHands=equipped==='anvil'||equipped==='survey';
  mounts[0].rotation.set(rx,ry,rz,'YXZ');
  goal.set(x,y+(frame||reduced?0:.008*Math.sin(time*2)),z).applyMatrix4(root.matrixWorld);
  if(twoHands){
   // Keep the authored rest-to-reach arc inside both wrists' shared workspace.
   // Project the primary grip into the overlap of the two reach bounds.
   supportDelta.set(0,equipped==='anvil'?-.23:-.25,0).applyQuaternion(mounts[0].quaternion).transformDirection(root.matrixWorld).multiplyScalar(equipped==='anvil'?.23:.25);
   main.shoulder.getWorldPosition(mainAnchor);
   other.shoulder.getWorldPosition(supportAnchor);supportAnchor.sub(supportDelta);
   for(let i=0;i<6;i++){
    limitReach(goal,mainAnchor,main.elbow.position.length()+foreLength-.021);
    limitReach(goal,supportAnchor,other.elbow.position.length()+foreLength-.021);
   }
  }
  aimArm(main,goal,main.s);
  if(twoHands){off.copy(goal).add(supportDelta);aimArm(other,off,other.s);}
  root.worldToLocal(goal);mounts[0].position.copy(goal);
  if(!twoHands&&equipped==='weavers'){
   const delayed=frame&&frame.phase==='active'?.045:0;
   off.set(-x-.02,y-.027,z-delayed).applyMatrix4(root.matrixWorld);aimArm(other,off,other.s);root.worldToLocal(off);
   mounts[1].position.copy(off);mounts[1].rotation.set(rx-.10,-ry,-rz,'YXZ');
  }
 }
 equip(equipped);
 return {viewmodel,equip,draw};
}
