import {makeArsenalResidency} from './arsenal-residency.js';
import {sampleArsenalPose} from './arsenal-motion.js';
import {makeRollStow,rollStowPhase} from './forge-roll-stow.js';
import {applyForgeChargeGrip,applyForgeChargeFreeArm} from './forge-charge-art.js';
import {applyArmedIdleGrip} from './armed-idle-art.js';
import {applyPlayerHitFreeArm} from './player-hit-art.js';
import {usesForgePole,sampleForgePole,forgeGripStandoff} from './forge-pole-art.js';
import {applyPerformanceGrip,applyPerformanceCounterarm,applyPerformanceHead} from './forge-performance-variants.js';
import {applyForgeCastGrip,applyForgeCastFreeArm} from './forge-cast-art.js';
import {sampleCounterarm} from './forge-counterarm.js';
import {applyWeaponReady} from './weapon-ready.js';
import {samplePraetorMotion,sampleActiveBody} from './praetor-motion.js';
import {applyForgeSwing,forgeSwingBlend} from './forge-swings.js';
import {sampleForgeAction,forgeContactTwist} from './forge-actions.js';
// Authored phase landmarks; one simulation drives both camera representations.
// Angles describe stylized fictional robot poses, not real weapon technique.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const IDS=['rivet','anvil','survey','weavers','aegis'];
const NEW_MIDROLL_ONLY=new Set(['ashglass-crescent','eclipse-talon']);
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

export function makeCombatPose(T,rig,createArmament,poseArmamentDetail=null,initialEquipment=null){
 const viewmodel=new T.Group();viewmodel.name='first-person-combat';viewmodel.visible=false;
 // The first-person presentation uses the same authored contact stations
 // as world IK, including an outboard cuff anchored to each articulated glove.
 const bronze=new T.MeshStandardMaterial({color:0x633729,roughness:.59,metalness:.31,emissive:0x2b1609,emissiveIntensity:.34,fog:false});
 const joint=new T.MeshStandardMaterial({color:0x19272d,roughness:.53,metalness:.34,emissive:0x0d1c21,emissiveIntensity:.6,fog:false});
 const seam=new T.MeshBasicMaterial({color:0x81e8d7,fog:false});
 const plateGeo=new T.BoxGeometry(.147,.116,.122),boneGeo=new T.CylinderGeometry(.077,.062,.262,7),seamGeo=new T.BoxGeometry(.092,.016,.022);
 const arm=()=>{
  const pivot=new T.Group(),payload=new T.Group();
  pivot.add(payload);viewmodel.add(pivot);return {pivot,payload};
 };
 const right=arm(),left=arm();
 const root=rig.hips.parent;
 const mounts=[new T.Group(),new T.Group()];for(const m of mounts)root.add(m);
 const rollStow=makeRollStow(T,root,rig,mounts),stowPhase={};
 const R=rig.legs.find(a=>a.s===1),L=rig.legs.find(a=>a.s===-1);
 const cache=new Map(),residency=makeArsenalResidency(4);
 const firstMatCache=new Map();
 let equipped='rivet',entry;
 const goal=new T.Vector3(),off=new T.Vector3(),local=new T.Vector3(),start=new T.Vector3(),axis=new T.Vector3(),elbow=new T.Vector3(),bend=new T.Vector3(),rest=new T.Vector3(),poleBase=new T.Vector3(),poleSide=new T.Vector3();
 const gripLocal=new T.Vector3(...HERO_SOCKET),foreLength=gripLocal.length();
 const visualShell=makeGripShell(T),grips=new Map(),forearms=new Map(),trimmed=new WeakMap();
 // The source's resting fists are baked into the same indexed elbow meshes
 // as the forearm. Swapping a shader or placing a second fist over them
 // leaves hard fingers through the grip. Show a cuff-only view while armed,
 // without touching the source mesh geometry used by the detail switch.
 function cuffOnly(g){
  if(trimmed.has(g))return trimmed.get(g);
  const src=g.getAttribute('position'),idx=g.index,cut=-.282;
  const attr=Object.entries(g.attributes).map(([name,source])=>({name,source,vals:[]}));
  const edgeMap=new Map(),copies=new Map(),segments=[],kept=[];
  let count=0;
  function write(a,b,t,capPoint){
   for(const {name,source,vals} of attr){
    const offset=vals.length;
    for(let k=0;k<source.itemSize;k++){
     const value=capPoint?(name==='position'?capPoint[k]:name==='normal'?(k===1?-1:0):source.getComponent(a,k)):
      mix(source.getComponent(a,k),source.getComponent(b,k),t);
     vals.push(value);
    }
    if(name==='normal'&&!capPoint&&b!==a){
     const length=Math.hypot(vals[offset],vals[offset+1],vals[offset+2]);
     if(length>1e-6)for(let k=0;k<3;k++)vals[offset+k]/=length;
    }
   }
   return count++;
  }
  function copy(index){
   if(!copies.has(index))copies.set(index,write(index,index,0));
   return copies.get(index);
  }
  function clip(from,to){
   const a=Math.min(from,to),b=Math.max(from,to),key=a+':'+b;
   if(!edgeMap.has(key)){
    const t=(cut-src.getY(a))/(src.getY(b)-src.getY(a));
    const x=mix(src.getX(a),src.getX(b),t),z=mix(src.getZ(a),src.getZ(b),t);
    edgeMap.set(key,{index:write(a,b,t),from:a,x,z,key:Math.round(x*1e5)+':'+Math.round(z*1e5)});
   }
   return edgeMap.get(key);
  }
  const polygon=[],intersections=[];
  for(let i=0,n=idx?.count??src.count;i<n;i+=3){
   polygon.length=0;intersections.length=0;
   let prior=idx?idx.getX(i+2):i+2,inside=src.getY(prior)>=cut;
   for(let j=0;j<3;j++){
    const current=idx?idx.getX(i+j):i+j,now=src.getY(current)>=cut;
    if(inside!==now){
     const edge=clip(prior,current);polygon.push(edge.index);intersections.push(edge);
    }
    if(now)polygon.push(copy(current));
    prior=current;inside=now;
   }
   for(let j=1;j+1<polygon.length;j++)kept.push(polygon[0],polygon[j],polygon[j+1]);
   if(intersections.length===2&&intersections[0].key!==intersections[1].key)segments.push([...intersections]);
  }
  // Close the hand-facing slice only for closed contours. The source GLB
  // uses both indexed and split hard edges, so weld contour positions, not
  // shading normals. Resting/rolled hands still keep untouched source art.
  const adjacency=new Map();
  for(const edge of segments)for(const end of edge){
   if(!adjacency.has(end.key))adjacency.set(end.key,[]);
   adjacency.get(end.key).push(edge);
  }
  const consumed=new Set();
  for(const first of segments){
   if(consumed.has(first))continue;
   consumed.add(first);
   const ring=[first[0]],start=first[0].key;
   let next=first[1];
   while(next.key!==start&&ring.length<=segments.length){
    ring.push(next);
    const edges=adjacency.get(next.key);
    if(edges?.length!==2)break;
    const e=edges.find(o=>!consumed.has(o));
    if(!e)break;
    consumed.add(e);next=e[0].key===next.key?e[1]:e[0];
   }
   if(next.key!==start||ring.length<3)continue;
   const shape=ring.map(e=>new T.Vector2(e.x,e.z));
   const points=ring.map(e=>write(e.from,e.from,0,[e.x,cut,e.z]));
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape,[])){
    const m=shape[a],q=shape[b],r=shape[c];
    if((q.x-m.x)*(r.y-m.y)-(q.y-m.y)*(r.x-m.x)>0)kept.push(points[a],points[b],points[c]);
    else kept.push(points[a],points[c],points[b]);
   }
  }
  const cuff=new T.BufferGeometry();
  cuff.name='Derived grip-side cuff';
  for(const {name,source,vals} of attr)cuff.setAttribute(name,new T.Float32BufferAttribute(vals,source.itemSize));
  cuff.setIndex(kept);cuff.computeBoundingBox();cuff.computeBoundingSphere();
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
  return preferredPalm(out,a,id).applyQuaternion(holder.quaternion).transformDirection(root.matrixWorld).multiplyScalar(id==='aegis'?.109:id==='anvil'||id==='survey'?.139:.114+forgeGripStandoff(poleFrame));
 }

 const chassisLean=new T.Quaternion(),leanInv=new T.Quaternion(),unlean=new T.Euler(),unturned=new T.Euler(),
  chassisPivot=new T.Vector3(),stance=new T.Vector3();
 let tiltGrip=false,poleFrame=null;
 function setChassisLean(leanX,leanZ,hipYaw=0,idleYaw=0){
  // The supplied deltas are only those already applied to the current torso.
  // They do not replace the procedural twist or the GLB locomotion pose.
  tiltGrip=Math.abs(leanX)+Math.abs(leanZ)+Math.abs(hipYaw)+Math.abs(idleYaw)>1e-7;
  if(!tiltGrip)return;
  const torso=rig.torso,hips=rig.hips;
  unlean.set(torso.rotation.x-leanX,torso.rotation.y-idleYaw,torso.rotation.z-leanZ,torso.rotation.order);
  chassisLean.copy(torso.quaternion).multiply(leanInv.setFromEuler(unlean).invert());
  // The chassis tilt shifts the whole loaded assembly, preserving distance
  // to moving chest armor without sending either hand off its fixed sleeve.
  // The visible pelvis has already turned before planted-foot IK. Carry its
  // delta exactly once into the rigid prop assembly and then solve both wrists.
  unturned.set(hips.rotation.x,hips.rotation.y-hipYaw,hips.rotation.z,hips.rotation.order);
  chassisLean.premultiply(hips.quaternion).multiply(leanInv.setFromEuler(unturned).invert());
  chassisPivot.copy(torso.position).applyQuaternion(hips.quaternion).add(hips.position).sub(stance);
 }
 function worldGrip(point){
  if(tiltGrip)point.sub(chassisPivot).applyQuaternion(chassisLean).add(chassisPivot);
  // Apply the planted brace once, after pivot compensation, in chassis space.
  return point.add(stance).applyMatrix4(root.matrixWorld);
 }

 const v=Array(7).fill(0),vo=Array(7).fill(0),vf=Array(6).fill(0),vfo=Array(6).fill(0);
 const leadPhase=[0,0,0],pairedPhase=[0,0,0],propShaft=new T.Vector3(0,1,0),contactQ=new T.Quaternion();
 const indexContact=(object,frame,offhand=false)=>{
  const angle=frame?.move?.arsenalGesture==='oath-point'?0:forgeContactTwist(frame,offhand);
  if(angle)object.quaternion.multiply(contactQ.setFromAxisAngle(propShaft,angle));
 };
 const performancePose=new Float32Array(7),activeBodyPose=new Float32Array(3),counterPose=new Float32Array(4);
 // First-person finger sleeves are in the same prop frame and use the same
 // attachment stations as the world solver. The forearms are staged only.
 const eyeHands=[right,left].map((arm,k)=>{
  const shell=new T.Group();shell.name=k===0?'view-grip-R':'view-grip-L';
  for(const [geo,mat] of visualShell){
   const skin=mat.clone();skin.fog=false;
   const mesh=new T.Mesh(geo,skin);mesh.renderOrder=54;shell.add(mesh);
  }
  const elbow=new T.Mesh(boneGeo,joint);elbow.name='View braced elbow';
  elbow.position.set(.019,-.057,.247);elbow.rotation.set(Math.PI*.35,0,.11);elbow.renderOrder=52;shell.add(elbow);
  const plate=new T.Mesh(plateGeo,bronze);plate.name='View palm-side cuff';
  plate.position.set(.012,-.045,.196);plate.rotation.x=.20;plate.renderOrder=53;shell.add(plate);
  const status=new T.Mesh(seamGeo,seam);status.name='View wrist status';
  status.position.set(0,-.097,.230);status.rotation.x=.21;status.renderOrder=54;shell.add(status);
  arm.payload.add(shell);
  return shell;
 });
 function seatEyeGrip(hand,owner,id,station=0){
  if(hand.parent!==owner.payload)owner.payload.add(hand);
  const side=hand===eyeHands[0]?1:-1;
  hand.position.set(0,station,0);
  const axis=along.set(id==='aegis'?1:0,id==='aegis'?0:1,0);
  if(id==='aegis')palmFace.set(0,.49,-.872);
  else if(id==='anvil'||id==='survey')palmFace.set(side*.85,0,-.525);
  else palmFace.set(0,0,-1);
  sideward.crossVectors(axis,palmFace).normalize();
  palmFace.crossVectors(sideward,axis).normalize();
  hand.quaternion.setFromRotationMatrix(basis.makeBasis(sideward,axis,palmFace));
  hand.scale.set(side,1,1);
  hand.visible=true;
 }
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
 function equip(id,propId=id){
  if(!IDS.includes(id))return false;
  const cacheId=propId===id?id:id+':'+propId;
  if(!cache.has(cacheId)){
   const a=createArmament(T,propId);
   const second=id==='weavers'?createArmament(T,propId,{mirror:true}):null;
   if(!a?.isGroup||id==='weavers'&&!second?.isGroup)throw Error('Missing prepared virtual prop '+propId);
   rollStow.prepare(a);rollStow.prepare(second);
   const archived=propId===id;
   cache.set(cacheId,{cacheId,custom:!archived,a,second,eye:archived?prepFirst(a.clone(true)):null,eye2:archived&&second?prepFirst(second.clone(true)):null});
  }
  const prepared=cache.get(cacheId);residency.activate(cacheId,[prepared.a,prepared.second,prepared.eye,prepared.eye2],!prepared.custom);
  equipped=id;entry=prepared;rollStow.reset();mounts[0].clear();mounts[1].clear();right.payload.clear();left.payload.clear();
  mounts[0].add(entry.a);if(entry.second)mounts[1].add(entry.second);
  if(entry.eye)(id==='aegis'?left:right).payload.add(entry.eye);
  if(entry.eye2)left.payload.add(entry.eye2);
  return true;
 }
 function orient(joint,destination,offset){
  joint.parent.worldToLocal(local.copy(destination));local.sub(joint.position).normalize();
  rest.copy(offset).normalize();joint.quaternion.setFromUnitVectors(rest,local);
  joint.updateWorldMatrix(false,false);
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
  // A selected active move uses its authored projection basis. Keep the
  // usual palm-side IK pole on all other grounded and legacy paths.
  const guided=usesForgePole(poleFrame,s);
  if(guided){poleBase.copy(bend).addScaledVector(axis,-bend.dot(axis));if(poleBase.lengthSq()>1e-7){poleBase.normalize();poleSide.crossVectors(axis,poleBase).normalize();}}
  if(palmBack)bend.addScaledVector(palmBack,equipped==='aegis'?8:12);
  bend.addScaledVector(axis,-bend.dot(axis));
  if(bend.lengthSq()<.0001){
   bend.set(chassis[8],chassis[9],chassis[10]);bend.addScaledVector(axis,-bend.dot(axis));
   if(bend.lengthSq()<1e-7){bend.set(chassis[0]*s,chassis[1]*s,chassis[2]*s);bend.addScaledVector(axis,-bend.dot(axis));}
  }
  bend.normalize();
  if(guided&&poleBase.lengthSq()>.9&&poleSide.lengthSq()>.9){
   const raw=Math.atan2(bend.dot(poleSide),bend.dot(poleBase)),angle=sampleForgePole(poleFrame,s,raw);
   bend.copy(poleBase).multiplyScalar(Math.cos(angle)).addScaledVector(poleSide,Math.sin(angle)).normalize();
  }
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
 // Active body variation must not move an already-audited mounted prop.
 // Reuse the original solve, retain both actual mount world transforms, and
 // only add torso accent inside the remaining reach of all armed wrists.
 // No new mesh, no input/hit change, no extra animation clock.
 const activeTargets=[new T.Vector3(),new T.Vector3()],activeOffsets=[new T.Vector3(),new T.Vector3()],
  activeShoulder=new T.Vector3(),activeBase=new T.Euler();
 function activeArmTarget(index,arm,holder,station=0){
  socketOffset(activeOffsets[index],arm,holder,equipped);
  holder.localToWorld(activeTargets[index].set(0,station,0)).add(activeOffsets[index]);
 }
 function activeBodyWithinReach(arm,target){
  arm.shoulder.getWorldPosition(activeShoulder);
  const d=activeShoulder.distanceTo(target),maximum=arm.elbow.position.length()+foreLength-.007;
  return d>=.075&&d<=maximum+1e-9;
 }
 function activeReachSlack(arm,target){
  arm.shoulder.getWorldPosition(activeShoulder);
  return arm.elbow.position.length()+foreLength-.007-activeShoulder.distanceTo(target);
 }
 function activeSet(torso,rx,ry,rz,scale){
  torso.rotation.set(activeBase.x+rx*scale,activeBase.y+ry*scale,activeBase.z+rz*scale,activeBase.order);
 }
 function activeSafe(torso,rx,ry,rz,scale,main,other,multiple){
  activeSet(torso,rx,ry,rz,scale);
  return activeBodyWithinReach(main,activeTargets[0])&&(!multiple||activeBodyWithinReach(other,activeTargets[1]));
 }
 function applyActivePerformance(frame,main,other,twoHands,pace=0){
  if(!sampleActiveBody(frame,activeBodyPose))return;
  const paired=equipped==='weavers',multiple=twoHands||paired;
  const supportHolder=paired?mounts[1]:mounts[0],supportStation=twoHands?GRIP_OFFSETS[equipped]:0;
  activeArmTarget(0,main,mounts[0]);
  if(multiple)activeArmTarget(1,other,supportHolder,supportStation);
  const torso=rig.torso,head=rig.head,rx=activeBodyPose[0],ry=activeBodyPose[1],rz=activeBodyPose[2];
  if(Math.abs(rx)+Math.abs(ry)+Math.abs(rz)<1e-6)return;
  activeBase.copy(torso.rotation);
  // Leave a continuous reserve near full extension. Exploiting a favorable
  // body rotation only on the exact reach boundary can alternate gain
  // abruptly as the hand path crosses it. Scale by baseline slack first.
  const slack=Math.min(activeReachSlack(main,activeTargets[0]),multiple?activeReachSlack(other,activeTargets[1]):Infinity);
  const u=clamp(slack/.038,0,1);
  // A moving attack already uses locomotion's body counter-motion; the
  // additional acting beat is deliberately quieter while stepping, avoiding
  // abrupt gain changes when either paired wrist approaches full extension.
  const moving=clamp(Number.isFinite(pace)?pace:0,0,1),motionGain=1-moving*(multiple?.72:.48);
  // The paired Double's offhand enters its constrained first stroke near
  // the first beat. Ease the extra body turn out *before* that reach edge,
  // then restore the second, opposite performance later in the active pose.
  let pairedGate=1;
  if(frame.move.action==='weavers-double'&&frame.move.hitWindows?.[0]){
   const first=(frame.move.hitWindows[0][0]+frame.move.hitWindows[0][1])*.5,p=clamp(frame.phaseProgress??0,0,1);
   const q=clamp((p-(first-.12))/.07,0,1),r=clamp((p-(first+.05))/.10,0,1);
   pairedGate=clamp(1-ease(q)+ease(r),0,1);
  }
  const reserve=u*u*(3-2*u)*motionGain*pairedGate;
  if(reserve<.02)return;
  let gain=reserve;
  if(!activeSafe(torso,rx,ry,rz,reserve,main,other,multiple)){
   let lo=0,hi=reserve;
   for(let i=0;i<5;i++){const q=(lo+hi)*.5;if(activeSafe(torso,rx,ry,rz,q,main,other,multiple))lo=q;else hi=q;}
   gain=lo;
  }
  if(gain<.02){torso.rotation.copy(activeBase);return;}
  activeSet(torso,rx,ry,rz,gain);
  head.rotation.x-=rx*.72*gain;head.rotation.y-=ry*.84*gain;head.rotation.z-=rz*.72*gain;
  // Body changes are resolved against the retained mount, never by replacing
  // its orientation or re-projecting its actual location toward the body.
  wristTarget.copy(activeTargets[0]);aimArm(main,wristTarget,main.s,activeOffsets[0]);braceGrip(main,mounts[0],equipped);
  if(multiple){
   wristTarget.copy(activeTargets[1]);aimArm(other,wristTarget,other.s,activeOffsets[1]);braceGrip(other,supportHolder,equipped,supportStation);
  }
 }
 function sampleRequested(data,phase,buffer,frame,variant,first=false,other=false,variationAllowed=true){
  // Genuine moves author the requested handle and body path. Legacy drills
  // still use the audited original path; both share the exact same grip solve.
  if(sampleArsenalPose(frame,buffer,first,other)){if(variationAllowed&&frame.move.arsenalGesture!=='oath-point')applyPerformanceGrip(buffer,frame,first,other);return;}
  if(sampleForgeAction(frame,buffer,first,other)){if(variationAllowed)applyPerformanceGrip(buffer,frame,first,other);return;}
  const [i,j,u]=phase;for(let k=0;k<buffer.length;k++)buffer[k]=mix(data[i][k],data[j][k],u);
  applyForgeSwing(equipped,frame,buffer,variant,first,other);
 }
 // Rivet and Aegis do not use the second glove. Give that shoulder the
 // counterweight of the move while keeping its path on the outside of the
 // chassis. This modifies only the visible upper body, never attack movement.
 function freeArmCounter(frame,other,requested,base,authoredMotion,variationAllowed){
  if(!frame?.move?.action)return;
  if(authoredMotion&&sampleCounterarm(frame,counterPose)){
   if(variationAllowed)applyPerformanceCounterarm(counterPose,frame);
   // Drive the unattached arm from an authored, phase-locked counter pose.
   // The gripping arm is still solved from the prop; it never uses these offsets.
   const [pitch,outward,yaw,bend]=counterPose;
   const shoulder=other.shoulder.rotation,elbow=other.elbow.rotation;
   shoulder.x+=pitch;
   shoulder.z+=other.s*outward;
   shoulder.y+=other.s*yaw;
   elbow.x+=bend;
   return;
  }
  const u=clamp(frame.phaseProgress??0,0,1);
  const effort=frame.phase==='windup'?ease(u):frame.phase==='active'?1:frame.phase==='recovery'?1-ease(u):0;
  if(effort<=0)return;
  const arc=clamp((Math.abs(requested[4]-base[4])+Math.abs(requested[5]-base[5])*.5),0,.82);
  const rise=clamp((requested[1]-base[1])*1.7,-.44,.50);
  const thrust=clamp((requested[2]-base[2])*1.5,-.15,.39);
  const upper=other.shoulder.rotation,elbow=other.elbow.rotation;
  upper.z+=other.s*(.27*effort+.26*arc);
  upper.x+=.17*effort+.50*thrust-.37*rise;
  upper.y+=other.s*.11*effort;
  elbow.x-=.35*effort+.22*Math.max(rise,0)+.13*arc;
 }
 // Soft lower bound for the unoccupied shoulder's mechanical lane. The
 // neutral, authored, idle, hit and cast poses may approach it independently.
 // Existing outboard poses are untouched; an inward pose eases to the
 // nearest visible clear shoulder angle rather than pushing through the hip.
 function clearFreeShoulder(other){
  const z=other.shoulder.rotation.z*other.s,floor=.12,smooth=.045;
  let safe=z;
  if(z<floor-smooth)safe=floor;
  else if(z<floor+smooth){
   const p=(z-floor+smooth)/(2*smooth);safe=floor+smooth*p*p;
  }
  other.shoulder.rotation.z=other.s*safe;
 }
 const pairedEyeLane=x=>x+Math.max(0,.44-x)*.87;
 function eye(n,x,y,z,rx,ry,rz,s){n.pivot.position.set(x,y,z);n.pivot.rotation.set(rx,ry,rz);n.pivot.scale.setScalar(s);}
 function draw({frame,first=false,rolling=false,rollArt=null,visible=true,time=0,move=0,staged=false,preview=false,reduced=false,variant=0,weight=0,reaction=0,leanX=0,leanZ=0,stanceX=0,stanceY=0,stanceZ=0,stanceTurn=0,authoredMotion=true,castArt=null,hitArt=null,carryPhase=null,carrySupport=0,carryLoad=0,carryLateral=null,carryForward=null,carryPace=null,carryThreat=null,carrySprint=0,idleLeanY=0,armedIdle=null,chargeArt=null}={}){
  const stow=rolling&&visible&&!first&&!staged?rollStowPhase(rollArt,stowPhase):null;
  // Curved new relic faces hit the detailed glove during radial
  // retraction. They use the already audited middle-only phase stow,
  // keeping the original body, collision and roll clock exact.
  const dockOnly=!!stow&&(equipped==='anvil'||equipped==='survey'||equipped==='aegis'||NEW_MIDROLL_ONLY.has(entry.a.userData.arsenalId));
  rollStow.reset();
  viewmodel.visible=first&&visible&&!rolling&&!staged;
  mounts[0].visible=visible&&!rolling;
  mounts[1].visible=visible&&!rolling&&equipped==='weavers';
  for(const wrist of grips.values())wrist.visible=false;
  for(const pairs of forearms.values())for(const {source,cuff} of pairs){
   source.visible=true;cuff.visible=false;
  }
  if(!visible||rolling&&!stow)return;
  if(stow){
   if(dockOnly||!stow.solve){poseArmamentDetail?.(entry.a,'idle',0,reduced,time);if(entry.second)poseArmamentDetail?.(entry.second,'idle',0,reduced,time);rollStow.dock(equipped,entry,stow.dock);return;}
   rollStow.capture();mounts[0].visible=true;mounts[1].visible=equipped==='weavers';
   frame=null;move*=stow.carry;weight*=stow.carry;reaction*=stow.carry;leanX=leanZ=idleLeanY=stanceX=stanceY=stanceZ=stanceTurn=0;castArt=hitArt=armedIdle=chargeArt=null;
   carrySupport*=stow.carry;carryLoad*=stow.carry;
   carryLateral=Number.isFinite(carryLateral)?carryLateral*stow.carry:null;
   carryForward=Number.isFinite(carryForward)?carryForward*stow.carry:null;
   carryPace=Number.isFinite(carryPace)?carryPace*stow.carry:null;
   carryThreat=Number.isFinite(carryThreat)?carryThreat*stow.carry:null;carrySprint=0;
  }
  const poseFrame=staged&&!preview?null:frame;poleFrame=authoredMotion?poseFrame:null;
  const phase=forgeSwingBlend(equipped,poseFrame,variant,false,leadPhase)??combatPosePhase(poseFrame);
  const settle=!reduced&&(!staged||preview)&&Number.isFinite(weight)?clamp(weight,-1,1):0;
  const impact=!reduced&&!staged&&Number.isFinite(reaction)?clamp(reaction,-1,1):0;
  if(poseArmamentDetail){
   const propPhase=poseFrame?.phase??'idle',progress=poseFrame?.phaseProgress??0;
   poseArmamentDetail(entry.a,propPhase,progress,reduced,time);
   if(entry.second)poseArmamentDetail(entry.second,propPhase,progress,reduced,time);
   if(first&&!staged){
    if(!entry.eye){entry.eye=prepFirst(entry.a.clone(true));(equipped==='aegis'?left:right).payload.add(entry.eye);if(entry.second){entry.eye2=prepFirst(entry.second.clone(true));left.payload.add(entry.eye2);}residency.activate(entry.cacheId,[entry.a,entry.second,entry.eye,entry.eye2],!entry.custom);}
    poseArmamentDetail(entry.eye,propPhase,progress,reduced,time);
    if(entry.eye2)poseArmamentDetail(entry.eye2,propPhase,progress,reduced,time);
   }
  }
  if(first&&!staged){
   if(!viewmodel.visible)return;
   if(!entry.eye){entry.eye=prepFirst(entry.a.clone(true));(equipped==='aegis'?left:right).payload.add(entry.eye);if(entry.second){entry.eye2=prepFirst(entry.second.clone(true));left.payload.add(entry.eye2);}residency.activate(entry.cacheId,[entry.a,entry.second,entry.eye,entry.eye2],!entry.custom);}
   sampleRequested(eyePoses[equipped],phase,vf,poseFrame,variant,true);
   const aspect=viewmodel.parent?.aspect??1.4;
   const fov=viewmodel.parent?.fov??55;
   const h=Math.tan(fov*Math.PI/360)*Math.min(aspect,1.32);
   const spread=clamp(h/.46,.62,1.25);
   const scale=clamp(.62*spread,.37,.73);
   const sway=!frame&&!reduced?Math.sin(time*(move>.1?7:1.45))*(move>.1?.009:.004):0;
   const [x,y,z,rx,ry,rz]=vf,shield=equipped==='aegis';
   for(const hand of eyeHands)hand.visible=false;
   const main=shield?left:right,other=shield?right:left;
   // Keep the paired crescent volumes in distinct screen-space lanes. The
   // arcs still overlap in time; the rigid prop never passes through its twin.
   // Retain a little blade in the archived narrow camera while the new
   // shortened pommel leaves the viewport. This never shifts field poses.
   const u=clamp(poseFrame?.phaseProgress??0,0,1);
   const eyeInset=aspect<.65&&poseFrame?.move?.action==='rivet-sweep'?
    .085*(poseFrame.phase==='windup'?ease(u):poseFrame.phase==='active'?1-ease(clamp(u*3,0,1)):0):0;
   eye(main,(equipped==='weavers'?pairedEyeLane(x):x)*spread-eyeInset,y+sway+settle*.009,z+impact*.013,rx+impact*.027,ry,rz,scale);
   seatEyeGrip(eyeHands[shield?1:0],main,equipped);
   other.pivot.visible=equipped==='weavers'||equipped==='anvil'||equipped==='survey';
   main.pivot.visible=true;
   if(equipped==='weavers'){
    const secondary=forgeSwingBlend(equipped,poseFrame,variant,true,pairedPhase)??phase;
    sampleRequested(eyePoses[equipped],secondary,vfo,poseFrame,variant,true,true);
    eye(other,-pairedEyeLane(vfo[0])*spread,vfo[1]-.027-sway+settle*.009,vfo[2]-.02+impact*.013,vfo[3]-.05+impact*.027,-vfo[4],-vfo[5],scale);
    seatEyeGrip(eyeHands[1],other,equipped);
   }
   else if(other.pivot.visible){
    // The support gauntlet and cuff are attached to the same solid assembly.
    seatEyeGrip(eyeHands[1],main,equipped,GRIP_OFFSETS[equipped]);
   }
   return;
  }
  const variationAllowed=authoredMotion&&!reduced&&(!staged||preview);
  sampleRequested(heroPoses[equipped],phase,v,poseFrame,variant,false,false,variationAllowed);
  if((!staged||preview)&&authoredMotion)applyWeaponReady(v,equipped,poseFrame,time,move,reduced,false,carryPhase,carrySupport,carryLoad,carryLateral,carryForward,carryPace,carryThreat,(!rolling&&!castArt?.active&&!hitArt?.active&&!chargeArt?.active)?carrySprint:0);
  if(variationAllowed&&!first){applyArmedIdleGrip(v,armedIdle);applyForgeChargeGrip(v,equipped,chargeArt);}
  const animateCast=!poseFrame&&(!staged||preview)&&authoredMotion&&!reduced&&castArt?.active;
  if(animateCast)applyForgeCastGrip(v,equipped,castArt);
  const [x,y,z,rx,ry,rz,twist]=v;
  if(equipped==='rivet'||equipped==='aegis')freeArmCounter(poseFrame,equipped==='aegis'?R:L,v,heroPoses[equipped][0],authoredMotion,variationAllowed);
  if(variationAllowed&&!first)applyForgeChargeFreeArm(rig,equipped,chargeArt);
  if(animateCast)applyForgeCastFreeArm(rig,equipped,castArt);
  if(!poseFrame&&!animateCast&&variationAllowed&&hitArt?.active)applyPlayerHitFreeArm(rig,equipped,hitArt);
  if(equipped==='rivet'||equipped==='aegis')clearFreeShoulder(equipped==='aegis'?R:L);
  if(!staged||preview){rig.torso.rotation.y+=twist;rig.head.rotation.y-=twist*.78;}
  // Sample the body acting against the authoritative animation phase. Carry
  // the same chest correction into the prop and solve both wrists afterward.
  let correctionX=(!staged||preview&&animateCast)&&!reduced&&Number.isFinite(leanX)?leanX:0;
  let correctionZ=(!staged||preview&&animateCast)&&!reduced&&Number.isFinite(leanZ)?leanZ:0;
  if(authoredMotion&&!reduced&&(!staged||preview)&&samplePraetorMotion(poseFrame,performancePose)){
   // A bounded non-contact expression pulse adds anticipation/recovery
   // silhouette without changing the active contact pose.
   const p=clamp(Number.isFinite(poseFrame?.phaseProgress)?poseFrame.phaseProgress:0,0,1);
   const expression=poseFrame?.phase==='active'?0:16*p*p*(1-p)*(1-p);
   const pitchLimit=.095+.085*expression,bankLimit=.06+.07*expression;
   const pitch=clamp(performancePose[0]*(.68+.66*expression),-pitchLimit,pitchLimit),
    bank=clamp(performancePose[1]*(.72+.78*expression),-bankLimit,bankLimit);
   rig.torso.rotation.x+=pitch;rig.torso.rotation.z+=bank;
   rig.head.rotation.x+=performancePose[3]*.66;rig.head.rotation.z+=performancePose[4]*.66;
   correctionX+=pitch;correctionZ+=bank;
  }
  if(authoredMotion&&!reduced&&(!staged||preview)&&poseFrame)applyPerformanceHead(rig.head,poseFrame);
  // Descendant world transforms are resolved on demand by the IK queries.
  // Do not traverse all visible prop/GLB surfaces again before the renderer.
  root.updateWorldMatrix(true,false);
  stance.set(Number.isFinite(stanceX)?stanceX:0,Number.isFinite(stanceY)?stanceY:0,Number.isFinite(stanceZ)?stanceZ:0);
  setChassisLean(correctionX,correctionZ,stanceTurn,!reduced&&!staged?idleLeanY:0);

  const main=equipped==='aegis'?L:R,other=main===R?L:R;
  const twoHands=equipped==='anvil'||equipped==='survey';
  mounts[0].rotation.set(rx+impact*.033,ry,rz,'YXZ');
  indexContact(mounts[0],poseFrame);
  if(tiltGrip)mounts[0].quaternion.premultiply(chassisLean);
  // Load settles into the shoulders; both hands keep the same handle offset.
  worldGrip(goal.set(x,y+settle*.015,z-impact*.013));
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
   const secondary=forgeSwingBlend(equipped,poseFrame,variant,true,pairedPhase)??phase;
   sampleRequested(heroPoses[equipped],secondary,vo,poseFrame,variant,false,true,variationAllowed);
   if((!staged||preview)&&authoredMotion)applyWeaponReady(vo,equipped,poseFrame,time,move,reduced,true,carryPhase,carrySupport,carryLoad,carryLateral,carryForward,carryPace,carryThreat,(!rolling&&!castArt?.active&&!hitArt?.active&&!chargeArt?.active)?carrySprint:0);
   if(variationAllowed&&!first){applyArmedIdleGrip(vo,armedIdle,true);applyForgeChargeGrip(vo,equipped,chargeArt,true);}
   if(animateCast)applyForgeCastGrip(vo,equipped,castArt,true);
   mounts[1].rotation.set(vo[3]-.10+impact*.033,-vo[4],-vo[5],'YXZ');
   indexContact(mounts[1],poseFrame,true);
   if(tiltGrip)mounts[1].quaternion.premultiply(chassisLean);
   worldGrip(off.set(-vo[0]-.02,vo[1]-.027+settle*.015,vo[2]-impact*.013));
   socketOffset(otherOffset,other,mounts[1],equipped);
   wristTarget.copy(off).add(otherOffset);aimArm(other,wristTarget,other.s,otherOffset);
   off.copy(wristTarget).sub(otherOffset);root.worldToLocal(off);
   mounts[1].position.copy(off);
   braceGrip(other,mounts[1],equipped);
  }
  if(authoredMotion&&!reduced&&(!staged||preview)&&poseFrame?.phase==='active')applyActivePerformance(poseFrame,main,other,twoHands,move);
  if(stow){
   if(stow.held){rollStow.compressHeld(stow.width);}
   else {
    rollStow.restore(stow.ready);
    for(const wrist of grips.values())wrist.visible=false;
    for(const pairs of forearms.values())for(const {source,cuff} of pairs){source.visible=true;cuff.visible=false;}
    rollStow.dock(equipped,entry,stow.dock);
   }
  }
 }
 if(initialEquipment) equip(initialEquipment.family,initialEquipment.id);else equip(equipped);
 return {viewmodel,equip,draw,residencyStats:residency.stats,assetRoot(lane=0){return mounts[lane]?.children[0]??null;},traceProp(lane=0){
  const holder=mounts[lane];return holder?.visible?holder.children[0]??null:null;
 }};
}
