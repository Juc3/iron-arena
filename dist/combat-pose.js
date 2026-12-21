// Authored phase landmarks; one simulation drives both camera representations.
// Angles describe stylized fictional robot poses, not real weapon technique.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const IDS=['rivet','anvil','survey','weavers','aegis'];
const GRIP_OFFSETS={anvil:-.23,survey:.31};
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
 const base=[part(new T.BoxGeometry(.113,.094,.040),0,0,.084),part(new T.CylinderGeometry(.033,.041,.052,8),0,-.003,.119,Math.PI/2),part(new T.CylinderGeometry(.032,.045,.047,8),-.061,-.031,.056,1.09,.16,-.31)];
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
 rivet:[[.42,1.42,.43,.55,.09,-.25,.04],[.59,1.50,.35,.43,-.19,-.46,-.22],[.09,1.57,.57,1.21,.24,.51,.23],[.22,1.45,.52,.91,.17,.41,.13]],
 anvil:[[.19,1.44,.48,.60,-.16,-.17,.08],[.18,1.81,.48,.26,-.15,-.14,-.02],[.25,1.66,.63,1.36,-.53,-.07,.26],[.22,1.53,.57,.89,-.45,-.11,.16]],
 survey:[[.40,1.42,.30,.84,-.86,-.10,.22],[.47,1.55,.30,.99,-.89,-.08,.27],[.38,1.56,.45,1.30,-.70,-.08,.25],[.44,1.47,.35,.77,-.79,-.09,.23]],
 weavers:[[.43,1.43,.42,.70,.08,-.40,.03],[.55,1.50,.24,.32,-.37,-.6,-.18],[.28,1.52,.57,1.09,.19,.34,.12],[.36,1.44,.52,.77,.07,.21,.08]],
 aegis:[[-.29,1.39,.55,.08,.14,.09,.05],[-.39,1.52,.52,-.09,-.11,.18,.10],[-.19,1.62,.62,.18,.04,.05,-.16],[-.26,1.48,.57,.10,.03,.05,-.09]]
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
 const visualShell=makeGripShell(T),grips=new Map(),forearms=new Map(),trimmed=new WeakMap();
 // The source's resting fists are baked into the same indexed elbow meshes
 // as the forearm. Swapping a shader or placing a second fist over them
 // leaves hard fingers through the grip. Show a cuff-only view while armed,
 // without touching the source mesh geometry used by the detail switch.
 function cuffOnly(g){
  if(trimmed.has(g))return trimmed.get(g);
  const src=g.getAttribute('position'),idx=g.index,kept=[];
  for(let i=0,n=idx?.count??src.count;i<n;i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   if(Math.max(src.getY(a),src.getY(b),src.getY(c))>-.288)kept.push(a,b,c);
  }
  // All retained primitives use one material. Share source attributes; the
  // short derived index does not copy positions / normals / texture data.
  const cuff=new T.BufferGeometry();
  for(const [key,value] of Object.entries(g.attributes))cuff.setAttribute(key,value);
  cuff.setIndex(kept);cuff.boundingBox=g.boundingBox;cuff.boundingSphere=g.boundingSphere;
  trimmed.set(g,cuff);return cuff;
 }
 const armed=a=>{
  for(const entry of forearms.get(a)){
   const {source,cuff}=entry;
   if(entry.current!==source.geometry){cuff.geometry=cuffOnly(source.geometry);entry.current=source.geometry;}
   source.visible=false;cuff.visible=true;cuff.castShadow=source.castShadow;
  }
 };

 for(const a of rig.legs){
  const pairs=[];
  for(const source of [...a.elbow.children])if(source.isMesh&&/(graphite_chamber_and_bellows|titanium_load_frame)/.test(source.name)){
   const cuff=new T.Mesh(source.geometry,source.material);cuff.name=source.name+' (armed cuff)';
   cuff.position.copy(source.position);cuff.quaternion.copy(source.quaternion);cuff.scale.copy(source.scale);
   cuff.receiveShadow=source.receiveShadow;cuff.visible=false;
   a.elbow.add(cuff);pairs.push({source,cuff});
  }
  forearms.set(a,pairs);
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
 const leadOffset=new T.Vector3(),otherOffset=new T.Vector3(),wristTarget=new T.Vector3(),contactWorld=new T.Vector3();
 function preferredPalm(out,a,id){
  if(id==='aegis')return out.set(0,.49,-.872);
  if(id==='anvil'||id==='survey')return out.set(a.s*.85,0,-.525);
  return out.set(0,0,-1);
 }
 function socketOffset(out,a,holder,id){
  // The arm ends at the back of the palm, not inside the handle bore.
  // Work in the prop frame so each pose retains the same hand station.
  return preferredPalm(out,a,id).applyQuaternion(holder.quaternion).transformDirection(root.matrixWorld).multiplyScalar(id==='aegis'?.109:id==='anvil'||id==='survey'?.139:.114);
 }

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
 function aimArm(armRig,target,s,palmBack=null){
  if(!armRig)return target;
  armRig.shoulder.getWorldPosition(start);axis.copy(target).sub(start);
  const length=axis.length();if(length<.0001)return target;
  const upper=armRig.elbow.position.length(),d=clamp(length,.075,upper+foreLength-.007);
  axis.divideScalar(length);
  // Bend elbows slightly outward/downward in chassis space to stay off armor.
  const chassis=root.matrixWorld.elements;
  if(equipped==='aegis')bend.set(s*.30,-.50,-.60);
  else if(equipped==='survey')bend.set(s*.84,-.57,-.32);
  else bend.set(s*.76,-.64,-.26);
  bend.transformDirection(root.matrixWorld);
  // Keep the forearm on the palm side of the sleeve. This shoulder-space
  // pole correction prevents the inner cuff from folding across the heel
  // when the strike sweeps or a support hand crosses the chassis center.
  if(palmBack)bend.addScaledVector(palmBack,equipped==='aegis'?8:12);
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
 function braceGrip(a,mount,id,station=0){
  const wrist=grips.get(a);
  if(!wrist)return;
  mount.updateWorldMatrix(true,false);
  mount.getWorldQuaternion(worldQ);
  along.set(id==='aegis'?1:0,id==='aegis'?0:1,0).applyQuaternion(worldQ).normalize();
  contactWorld.set(0,station,0);mount.localToWorld(contactWorld);
  wrist.position.copy(a.elbow.worldToLocal(local.copy(contactWorld)));
  a.elbow.getWorldPosition(towardFore);palmFace.copy(contactWorld);
  towardFore.sub(palmFace);
  palmFace.copy(towardFore).addScaledVector(along,-towardFore.dot(along));
  // A grip has a preferred palm side; only limited compliance comes from the
  // forearm. Blending a bounded projection avoids flipping when arm and
  // handle nearly align, while keeping the contact axis exactly seated.
  preferredPalm(gripBack,a,id).applyQuaternion(worldQ);
  palmFace.multiplyScalar(.58/Math.max(.27,palmFace.length())).add(gripBack).normalize();
  sideward.crossVectors(along,palmFace).normalize();palmFace.crossVectors(sideward,along).normalize();
  handQ.setFromRotationMatrix(basis.makeBasis(sideward,along,palmFace));
  a.elbow.getWorldQuaternion(inverseQ);
  wrist.quaternion.copy(inverseQ.invert().multiply(handQ));
  const sleeve=id==='aegis'?.87:1;
  wrist.scale.set(a.s*sleeve,1,sleeve);wrist.visible=true;armed(a);
 }
 function sampled(data,phase,buffer){const [i,j,u]=phase;for(let k=0;k<buffer.length;k++)buffer[k]=mix(data[i][k],data[j][k],u);}
 function eye(n,x,y,z,rx,ry,rz,s){n.pivot.position.set(x,y,z);n.pivot.rotation.set(rx,ry,rz);n.pivot.scale.setScalar(s);}
 function draw({frame,first=false,rolling=false,visible=true,time=0,move=0,staged=false,reduced=false}={}){
  viewmodel.visible=first&&visible&&!rolling&&!staged;
  mounts[0].visible=visible&&!rolling;
  mounts[1].visible=visible&&!rolling&&equipped==='weavers';
  for(const wrist of grips.values())wrist.visible=false;
  for(const pairs of forearms.values())for(const {source,cuff} of pairs){
   source.visible=true;cuff.visible=false;
  }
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
  if(!staged){rig.torso.rotation.y+=twist;rig.head.rotation.y-=twist*.78;}
  root.updateWorldMatrix(true,true);
  const main=equipped==='aegis'?L:R,other=main===R?L:R;
  const twoHands=equipped==='anvil'||equipped==='survey';
  mounts[0].rotation.set(rx,ry,rz,'YXZ');
  const carryLoad=equipped==='anvil'?.48:equipped==='aegis'?.65:equipped==='survey'?.73:1;
  const stepSettle=frame||reduced||staged?0:Math.sin(time*(move>.2?7:2))*(.004+move*.010)*carryLoad;
  // Load settles into the shoulders; both hands keep the same handle offset.
  goal.set(x,y+stepSettle,z-Math.abs(stepSettle)*.33).applyMatrix4(root.matrixWorld);
  socketOffset(leadOffset,main,mounts[0],equipped);
  if(twoHands){
   // Project the two palm backs into their overlapping reach spheres.
   // The forearm terminates beside each sleeve; fingers attach to the
   // sleeve center independently. Both directions stay in the same frame.
   supportDelta.set(0,GRIP_OFFSETS[equipped],0).applyQuaternion(mounts[0].quaternion).transformDirection(root.matrixWorld).multiplyScalar(Math.abs(GRIP_OFFSETS[equipped]));
   socketOffset(otherOffset,other,mounts[0],equipped);
   main.shoulder.getWorldPosition(mainAnchor);mainAnchor.sub(leadOffset);
   other.shoulder.getWorldPosition(supportAnchor);supportAnchor.sub(supportDelta).sub(otherOffset);
   for(let i=0;i<6;i++){
    limitReach(goal,mainAnchor,main.elbow.position.length()+foreLength-.021);
    limitReach(goal,supportAnchor,other.elbow.position.length()+foreLength-.021);
   }
  }
  wristTarget.copy(goal).add(leadOffset);aimArm(main,wristTarget,main.s,leadOffset);goal.copy(wristTarget).sub(leadOffset);
  if(twoHands){wristTarget.copy(goal).add(supportDelta).add(otherOffset);aimArm(other,wristTarget,other.s,otherOffset);}
  root.worldToLocal(goal);mounts[0].position.copy(goal);
  braceGrip(main,mounts[0],equipped);
  if(twoHands)braceGrip(other,mounts[0],equipped,GRIP_OFFSETS[equipped]);
  if(!twoHands&&equipped==='weavers'){
   const delayed=frame&&frame.phase==='active'?.045:0;
   mounts[1].rotation.set(rx-.10,-ry,-rz,'YXZ');
   off.set(-x-.02,y-.027-stepSettle*.7,z-delayed).applyMatrix4(root.matrixWorld);
   socketOffset(otherOffset,other,mounts[1],equipped);
   wristTarget.copy(off).add(otherOffset);aimArm(other,wristTarget,other.s,otherOffset);
   off.copy(wristTarget).sub(otherOffset);root.worldToLocal(off);
   mounts[1].position.copy(off);
   braceGrip(other,mounts[1],equipped);
  }
 }
 equip(equipped);
 return {viewmodel,equip,draw};
}
