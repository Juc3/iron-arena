// Authored phase landmarks; one simulation drives both camera representations.
// Angles describe stylized fictional robot poses, not real weapon technique.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const IDS=['rivet','anvil','survey','weavers','aegis'];
const GRIP_OFFSETS={anvil:-.23,survey:-.25};
const HERO_SOCKET=Object.freeze([0,-.335,.042]);

// Visual-only segmented gauntlet; +Y follows the prop handle and +Z is the
// wrist-side crease. The handle bore is empty even on a full profile view.
// Bake pieces into two small opaque batches per hand, shared at runtime.
function makeGripShell(T){
 const q=new T.Quaternion(),p=new T.Vector3(),n=new T.Vector3();
 const batches=[];
 function build(parts){
  const positions=[],normals=[];
  for(const {geo,offset,angles} of parts){
   const g=geo.index?geo.toNonIndexed():geo;
   q.setFromEuler(new T.Euler(...angles));
   const pa=g.getAttribute('position'),na=g.getAttribute('normal');
   for(let i=0;i<pa.count;i++){
    p.fromBufferAttribute(pa,i).applyQuaternion(q).add(offset);positions.push(p.x,p.y,p.z);
    n.fromBufferAttribute(na,i).applyQuaternion(q);normals.push(n.x,n.y,n.z);
   }
   g.dispose();if(g!==geo)geo.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.computeBoundingSphere();return geo;
 }
 const part=(geo,x,y,z,rx=0,ry=0,rz=0)=>({geo,offset:new T.Vector3(x,y,z),angles:[rx,ry,rz]});
 const joint=new T.MeshStandardMaterial({color:0x252e34, roughness:.65,metalness:.28});
 const alloy=new T.MeshStandardMaterial({color:0x7d8585, roughness:.43,metalness:.62});
 const base=[part(new T.BoxGeometry(.113,.094,.040),0,0,.084),part(new T.CylinderGeometry(.032,.045,.047,8),-.061,-.031,.056,1.09,.16,-.31)];
 const armor=[part(new T.BoxGeometry(.096,.075,.013),0,-.002,.109)];
 // Three curled knuckle rows are camera-readable without individual tiny fingers.
 // Torus arcs lie across the handle; break the silhouette with plated segments.
 for(const y of [-.039,0,.035]){
  base.push(part(new T.TorusGeometry(.061,.011,5,9,Math.PI*1.37),.003,y,0,Math.PI/2,0,.04));
  for(const a of [.10,.73,1.38]){
   armor.push(part(new T.BoxGeometry(.024,.022,.013),Math.cos(a)*.069+.003,y,Math.sin(a)*.069,0,Math.PI/2-a,0));
  }
 }
 batches.push([build(base),joint],[build(armor),alloy]);return batches;
}


// [hand lateral, height, reach, tool pitch, tool yaw, tool roll, torso twist].
// Each pose is expressed in the hero's chassis space (+Z forward).
const heroPoses={
 rivet:[[.36,1.20,.47,.54,.11,-.28,.04],[.51,1.35,.02,.25,-.45,-.8,-.26],[-.13,1.42,.59,1.13,.48,1.27,.30],[-.05,1.19,.54,.64,.31,.65,.16]],
 anvil:[[.14,1.22,.47,.91,.19,-.12,.02],[.22,1.83,.21,-.55,.08,-.29,-.10],[.16,1.20,.66,1.72,0,-.24,.10],[.22,1.02,.48,1.15,0,-.23,.06]],
 survey:[[.25,1.24,.48,1.27,.14,-.17,-.04],[.37,1.15,.15,1.37,0,-.17,-.17],[.23,1.24,.64,1.57,0,-.13,.10],[.24,1.21,.58,1.49,0,-.13,.06]],
 weavers:[[.43,1.18,.41,.69,.09,-.37,.01],[.47,1.34,.17,.22,-.40,-.7,-.23],[.04,1.27,.61,1.09,.27,.83,.15],[.18,1.17,.53,.74,.22,.38,.10]],
 aegis:[[-.27,1.30,.53,.08,.23,.16,.03],[-.39,1.38,.33,-.11,.32,.20,.14],[-.11,1.32,.64,.17,0,.06,-.18],[-.19,1.23,.56,.06,.01,.06,-.14]]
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

export function makeCombatPose(T,rig,createArmament,poseArmamentDetail=null){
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
 const gripLocal=new T.Vector3(...HERO_SOCKET),foreLength=gripLocal.length();
 const visualShell=makeGripShell(T),grips=new Map();
 for(const a of rig.legs){
  const socket=new T.Group();socket.name=a.s>0?'combat-grip-R':'combat-grip-L';socket.position.copy(gripLocal);
  socket.userData.boreRadius=.050;socket.visible=false;
  for(const [materialGeo,material] of visualShell){
   const m=new T.Mesh(materialGeo,material);m.name='Grip articulation';m.receiveShadow=true;socket.add(m);
  }
  a.elbow.add(socket);grips.set(a,socket);
 }
 const worldQ=new T.Quaternion(),handQ=new T.Quaternion(),inverseQ=new T.Quaternion(),
  towardFore=new T.Vector3(),along=new T.Vector3(),palmFace=new T.Vector3(),gripBack=new T.Vector3(),sideward=new T.Vector3(),basis=new T.Matrix4();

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
 // Rotate only the distal gauntlet, not the weapon, to wrap the sleeve.
 // The wrist-facing side follows the elbow; the forearm's established IK is
 // still authoritative for contact. Draw does not feed the gameplay solver.
 function braceGrip(a,mount,id){
  const wrist=grips.get(a);
  if(!wrist)return;
  mount.updateWorldMatrix(true,false);
  mount.getWorldQuaternion(worldQ);
  along.set(id==='aegis'?1:0,id==='aegis'?0:1,0).applyQuaternion(worldQ).normalize();
  a.elbow.getWorldPosition(towardFore);wrist.getWorldPosition(palmFace);
  towardFore.sub(palmFace);
  palmFace.copy(towardFore).addScaledVector(along,-towardFore.dot(along));
  // A grip has a preferred palm side; only limited compliance comes from the
  // forearm. Blending a bounded projection avoids flipping when arm and
  // handle nearly align, while keeping the contact axis exactly seated.
  if(id==='aegis')gripBack.set(0,.49,-.872);
  else if(id==='anvil'||id==='survey')gripBack.set(a.s*.85,0,-.525);
  else gripBack.set(0,0,-1);
  gripBack.applyQuaternion(worldQ);
  palmFace.multiplyScalar(.58/Math.max(.27,palmFace.length())).add(gripBack).normalize();
  sideward.crossVectors(along,palmFace).normalize();palmFace.crossVectors(sideward,along).normalize();
  handQ.setFromRotationMatrix(basis.makeBasis(sideward,along,palmFace));
  a.elbow.getWorldQuaternion(inverseQ);
  wrist.quaternion.copy(inverseQ.invert().multiply(handQ));
  const sleeve=id==='aegis'?.87:1;
  wrist.scale.set(a.s*sleeve,1,sleeve);wrist.visible=true;
 }
 function sampled(data,phase,buffer){const [i,j,u]=phase;for(let k=0;k<buffer.length;k++)buffer[k]=mix(data[i][k],data[j][k],u);}
 function eye(n,x,y,z,rx,ry,rz,s){n.pivot.position.set(x,y,z);n.pivot.rotation.set(rx,ry,rz);n.pivot.scale.setScalar(s);}
 function draw({frame,first=false,rolling=false,visible=true,time=0,move=0,staged=false,reduced=false}={}){
  viewmodel.visible=first&&visible&&!rolling&&!staged;
  mounts[0].visible=visible&&!rolling;
  mounts[1].visible=visible&&!rolling&&equipped==='weavers';
  for(const wrist of grips.values())wrist.visible=false;
  if(!visible||rolling)return;
  const poseFrame=staged?null:frame;
  const phase=combatPosePhase(poseFrame);
  if(poseArmamentDetail){
   const propPhase=poseFrame?.phase??'idle',progress=poseFrame?.phaseProgress??0;
   poseArmamentDetail(entry.a,propPhase,progress,reduced);
   if(entry.second)poseArmamentDetail(entry.second,propPhase,progress,reduced);
   if(first&&!staged){
    poseArmamentDetail(entry.eye,propPhase,progress,reduced);
    if(entry.eye2)poseArmamentDetail(entry.eye2,propPhase,progress,reduced);
   }
  }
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
    goal.set(0,GRIP_OFFSETS[equipped],0).applyMatrix4(main.pivot.matrix);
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
  const carryLoad=equipped==='anvil'?.48:equipped==='aegis'?.65:equipped==='survey'?.73:1;
  const stepSettle=frame||reduced||staged?0:Math.sin(time*(move>.2?7:2))*(.004+move*.010)*carryLoad;
  // Load settles into the shoulders; both hands keep the same handle offset.
  goal.set(x,y+stepSettle,z-Math.abs(stepSettle)*.33).applyMatrix4(root.matrixWorld);
  if(twoHands){
   // Keep the authored rest-to-reach arc inside both wrists' shared workspace.
   // Project the primary grip into the overlap of the two reach bounds.
   supportDelta.set(0,GRIP_OFFSETS[equipped],0).applyQuaternion(mounts[0].quaternion).transformDirection(root.matrixWorld).multiplyScalar(-GRIP_OFFSETS[equipped]);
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
  braceGrip(main,mounts[0],equipped);
  if(twoHands)braceGrip(other,mounts[0],equipped);
  if(!twoHands&&equipped==='weavers'){
   const delayed=frame&&frame.phase==='active'?.045:0;
   off.set(-x-.02,y-.027-stepSettle*.7,z-delayed).applyMatrix4(root.matrixWorld);aimArm(other,off,other.s);root.worldToLocal(off);
   mounts[1].position.copy(off);mounts[1].rotation.set(rx-.10,-ry,-rz,'YXZ');
   braceGrip(other,mounts[1],equipped);
  }
 }
 equip(equipped);
 return {viewmodel,equip,draw};
}
