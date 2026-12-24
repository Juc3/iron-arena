import {makeMarshalFitCorrectives} from './marshal-fit-correctives.js';
/** Marshal V12 is a presentation adapter. The existing driver remains the
 * authoritative source for gameplay, target positions, weapon transforms and
 * contact timing. No simulation state is written by the adapter. */
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

export async function loadMarshal(progress=()=>{}){
 const deadline=new AbortController(),deadlineTimer=setTimeout(()=>deadline.abort(),60000);
 try{
 const base=new URL('./marshal/',import.meta.url),manifest=await fetch(new URL('manifest.json',base),{cache:'no-cache',signal:deadline.signal}).then(r=>{if(!r.ok)throw Error('Marshal manifest HTTP '+r.status);return r.json()});
 if(manifest.sha256!=='7f3dd07c97df193b9ac5104cf9bdfee7e89a0f1dd258e24428d6887bd79d0ddc'||manifest.bytes!==51270888||!Array.isArray(manifest.parts)||manifest.parts.length!==7||manifest.parts.some((p,i)=>p.file!==('v12-'+String(i).padStart(2,'0')+'.bin')||!Number.isInteger(p.bytes)||p.bytes<=0||p.bytes>8388608)||manifest.parts.reduce((n,p)=>n+p.bytes,0)!==manifest.bytes)throw Error('Invalid Marshal V12 asset manifest');
 const bytes=new Uint8Array(manifest.bytes);let offset=0,done=0;
 for(const part of manifest.parts){
  {const r=await fetch(new URL(part.file,base),{signal:deadline.signal});if(!r.ok)throw Error('Marshal chunk HTTP '+r.status);
   const start=offset;const reader=r.body?.getReader?.();
   if(reader){for(;;){const item=await reader.read();if(item.done)break;bytes.set(item.value,offset);offset+=item.value.length;}}
   else{const data=new Uint8Array(await r.arrayBuffer());bytes.set(data,offset);offset+=data.length;}
   if(offset-start!==part.bytes)throw Error('Marshal chunk size mismatch');progress(++done,manifest.parts.length);
  }
 }
 if(offset!==bytes.length)throw Error('Marshal total byte mismatch');
 if(!crypto.subtle)throw Error('Marshal integrity check unavailable');
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==manifest.sha256)throw Error('Marshal SHA mismatch');
 const rejected=new Promise((_,reject)=>{if(deadline.signal.aborted)reject(Error('Marshal startup timed out'));else deadline.signal.addEventListener('abort',()=>reject(Error('Marshal startup timed out')),{once:true});});
 const result=await Promise.race([new GLTFLoader().parseAsync(bytes.buffer,base.href),rejected]);
 if(!result.scene)throw Error('Marshal scene missing');result.scene.userData.marshalAssetSha256=hash;return result.scene;
 }finally{clearTimeout(deadlineTimer);}
}
const DIGIT_CALIBRATION={"l":[{"angles":[60.516,30.381,22.344],"axes":[[0.9876758767414671,1.8032539990693915e-07,-0.15651204562742183],[0.9886043511991486,-1.1465983330341854e-07,-0.1505361162141505],[0.9813478059096399,0.11921578938514307,-0.15081037900258912]]},{"angles":[14.534,47.384,46.355],"axes":[[0.9891548189754548,1.2228189556117317e-07,-0.1468755288679661],[0.9850682718668988,3.7086713568480874e-07,-0.17216392068205255],[0.9837827202423424,-0.010048431142835858,-0.17908239498564069]]},{"angles":[26.689,34.988,30.408],"axes":[[0.9893430887475841,-9.798353436245787e-08,-0.14560203550291081],[0.9866097523375315,2.2308354584802816e-07,-0.16309740244428278],[0.9832456683573977,-0.05212795861061862,-0.1746716854911745]]},{"angles":[-9.373,33.608,30.688],"axes":[[0.9897202132287122,1.2266140303894114e-07,-0.14301613205944086],[0.9891767807823297,-1.6594643771191956e-07,-0.14672722928497678],[0.9773008289601447,-0.15446143240894258,-0.14499850827353478]]},{"angles":[-11.698,15.325,31.139],"axes":[[0.7950911431907502,-9.497170419884368e-07,-0.6064896853658976],[0.9541433766038401,-1.0979607367359126e-06,-0.2993496855949385],[0.990776594550722,-0.012849017996904027,-0.13489425495376703]]}],"r":[{"angles":[60.516,30.381,22.344],"axes":[[0.987676233066674,-2.5951064163818974e-07,0.15651109110881017],[0.9886046822544953,-1.5689642767172494e-07,0.15053533331170366],[0.9813481056885305,-0.11921600457386913,0.15080962302206427]]},{"angles":[14.534,47.384,46.355],"axes":[[0.9891551704335854,-1.1888422481839536e-07,0.14687460220534704],[0.9850685417814352,-2.0778032171846263e-07,0.1721629132139096],[0.9837829394104808,0.010048513976827027,0.17908136976798536]]},{"angles":[26.689,34.988,30.408],"axes":[[0.9893433625044737,2.7083720932033033e-07,0.14560119368250604],[0.9866100459091315,-5.513519230325757e-07,0.16309653857402004],[0.9832459866620482,0.052127492463346886,0.1746708834604414]]},{"angles":[-9.373,33.608,30.688],"axes":[[0.9897204098808952,5.628060576432594e-08,0.14301535761429282],[0.9891770471027158,3.788613257811075e-08,0.14672642824013427],[0.9773010156515435,0.15446121418226577,0.14499770321943012]]},{"angles":[-11.698,15.325,31.139],"axes":[[0.7950914457380058,-1.537457574483208e-06,0.6064893390989289],[0.9541437447190271,1.742193741173783e-06,0.29934853178441595],[0.990776746043837,0.012849715811850043,0.13489313614240817]]}]};
const rad=x=>x*Math.PI/180;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

export function makeMarshalPresentation(T,driver,source,{scale=1.17}={}){
 let multiplier=1;
 const group=new T.Group();group.name='Marshal V12 presentation';group.scale.setScalar(scale);group.add(source);
 const by=new Map();source.traverse(n=>{if(n.isBone)by.set(n.name,n);if(n.name.includes('Body_Inspection'))n.visible=false;});
 function bone(name){const b=by.get(name);if(!b)throw Error('Marshal skeleton missing '+name);return b;}
 const root=bone('Root'),pelvis=bone('pelvis'),spine=bone('spine_01'),mid=bone('spine_02'),chest=bone('spine_03'),neck=bone('neck_01'),head=bone('head');
 group.updateMatrixWorld(true);const rest=new Map();
 for(const b of by.values())rest.set(b,{p:b.position.clone(),q:b.quaternion.clone(),w:b.getWorldQuaternion(new T.Quaternion()),wp:b.getWorldPosition(new T.Vector3())});
 const visibleMeshes=[];source.traverse(m=>{
  if(!m.isMesh)return;
  let hidden=false;for(let n=m;n;n=n.parent)if(!n.visible){hidden=true;break;}
  if(hidden)return;visibleMeshes.push(m);m.frustumCulled=false;m.receiveShadow=true;
  for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat){mat.userData.arsenalConceptColor=true;}
  // Budget shadows to opaque plates and body, never fake solid sheets for
  // alpha-cut hair. The alpha-aware contour has independent coverage.
  const mat=Array.isArray(m.material)?m.material[0]:m.material;
  m.castShadow=!!mat&&!mat.transparent&&!mat.alphaTest&&((m.geometry.index?.count??m.geometry.attributes.position.count)>1200);
 });
 // Candidate extremal vertices by dominant bone + full mesh axes. This
 // bounded subset is prepared once, then sampled only during unheld rolls.
 // Hair cards need no opaque shadow or floor lift; cloth and plate do.
 const floorSamples=[];
 for(const m of visibleMeshes){
  const pos=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight;
  if(!pos||!si||!sw||m.material?.alphaTest||m.material?.transparent)continue;
  const bins=new Map();
  function collect(key,i,a){let e=bins.get(key);if(!e){e={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],li:[i,i,i],hiI:[i,i,i]};bins.set(key,e);}
   for(let k=0;k<3;k++){if(a[k]<e.lo[k]){e.lo[k]=a[k];e.li[k]=i;}if(a[k]>e.hi[k]){e.hi[k]=a[k];e.hiI[k]=i;}}}
  for(let i=0;i<pos.count;i++){
   const w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],a=[pos.getX(i),pos.getY(i),pos.getZ(i)];
   collect(-1,i,a);collect(ids[w.indexOf(Math.max(...w))],i,a);
  }
  const indices=[...new Set([...bins.values()].flatMap(e=>[...e.li,...e.hiI]))];floorSamples.push({mesh:m,indices});
 }
 const hidden=[],mute=m=>{if(m.isMesh){hidden.push({m,layer:m.layers.mask,cast:m.castShadow});m.layers.set(31);m.castShadow=false;}};
 const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),M=new T.Matrix4(),rootQ=q(),parentQ=q(),targetQ=q(),deltaQ=q(),oldQ=q(),p0=v(),p1=v(),p2=v(),axis=v(),pole=v(),bend=v(),target=v(),joint=v(),end=v(),current=v(),want=v(),work=v(),sole=v(),helper=v();
 const sides=driver.rig.legs.map(d=>{
  const side=d.s>0?'l':'r';
  const upper=bone('upperarm_'+side),lower=bone('lowerarm_'+side),hand=bone('hand_'+side);
  const thigh=bone('thigh_'+side),calf=bone('calf_'+side),foot=bone('foot_'+side),ball=bone('ball_'+side),clav=bone('clavicle_'+side);
  // Measured from the exact continuous V12 skull/body rig, using the
  // hand MCP plane, fingertip hinges and sole centroid; exact gauntlet vertex fit expands the bore for the currently modeled props. Inward palm normal
  // faces -Z of the old grip frame; handle axis follows the knuckle width.
  const sign=d.s>0?1:-1;
  const y=new T.Vector3(-.9842519*sign,-.0724072,.161263).normalize();
  const z=new T.Vector3(-.1609085*sign,-.0107413,-.986911).normalize();y.addScaledVector(z,-y.dot(z)).normalize();
  const x=y.clone().cross(z).normalize();
  const wristRel=q().setFromRotationMatrix(M.makeBasis(x,y,z)).invert();
  const gripOffset=new T.Vector3(-.0023821*sign,.1029644,.058).multiplyScalar(scale);
  const fingers=['index','middle','ring','pinky','thumb'].flatMap(f=>[1,2,3].map(i=>bone(f+'_0'+i+'_'+side)));
  const data=DIGIT_CALIBRATION[side];
  const curlAxes=data.flatMap(d=>d.axes.map(a=>new T.Vector3(...a).normalize())),curlAngles=data.flatMap(d=>d.angles.map(rad));
  return {d,clav,upper,lower,hand,thigh,calf,foot,ball,armA:lower.position.length()*scale,armB:hand.position.length()*scale,legA:calf.position.length()*scale,legB:foot.position.length()*scale,
   wristRel,gripOffset,fingers,curlAxes,curlAngles,
   // Bind sole under the ankle; boot ground point is calibrated against the
   // source assembled model, not the mechanical ankle's legacy shape.
   soleOffset:new T.Vector3(-.00135*sign,.11656,.05889).multiplyScalar(scale),
   gripError:0,footError:0,previousBend:new T.Vector3(),hasPreviousBend:false};
 });
 const correctives=makeMarshalFitCorrectives(T,source);
 driver.rig.hips.traverse(mute);
 driver.group.add(group);group.updateWorldMatrix(true,true);
 const driverRestHipsY=1.03,restPelvis=rest.get(pelvis).wp.clone();
 function worldQuat(b,desired){b.parent.getWorldQuaternion(parentQ);b.quaternion.copy(parentQ.invert().multiply(desired));b.updateWorldMatrix(false,true);}
 function fromDriver(b,driverJoint){driverJoint.getWorldQuaternion(oldQ);targetQ.copy(oldQ).multiply(rest.get(b).w);worldQuat(b,targetQ);}
 function positionWorld(b,pos){b.position.copy(b.parent.worldToLocal(work.copy(pos)));b.updateWorldMatrix(false,true);}
 function orient(b,child,p,reference){
  // Start from the authored bind orientation rotated by the driving joint,
  // then minimally align the bone-axis: no scaled or sheared bones.
  worldQuat(b,reference);
  b.getWorldPosition(current);child.getWorldPosition(want);want.sub(current).normalize();current.negate().add(p).normalize();
  deltaQ.setFromUnitVectors(want,current);b.getWorldQuaternion(oldQ);targetQ.copy(deltaQ).multiply(oldQ);worldQuat(b,targetQ);
 }
 const chestCenter=v(),chestInv=q(),testJoint=v(),testPoint=v(),baseBend=v(),perpBend=v(),testBend=v(),priorBend=v(),otherA=v(),otherB=v(),otherAxis=v(),nearest=v();
 let stepDt=1/30;
 function torsoClearBend(h,height,target,arm){
  chest.getWorldPosition(chestCenter);driver.rig.torso.getWorldQuaternion(chestInv);chestInv.invert();
  baseBend.copy(bend);perpBend.crossVectors(axis,baseBend).normalize();
  let priorAngle=0,priorValid=false;
  if(arm.hasPreviousBend){
   priorBend.copy(arm.previousBend).applyQuaternion(chestInv.clone().invert());priorBend.addScaledVector(axis,-priorBend.dot(axis));
   if(priorBend.lengthSq()>.0001){priorBend.normalize();priorAngle=Math.atan2(priorBend.dot(perpBend),priorBend.dot(baseBend));priorValid=true;}
  }
  const maxStep=Math.PI*4.2*stepDt; // correction phase only, not gameplay animation
  const lo=priorValid?priorAngle-maxStep:-Math.PI*2/3,hi=priorValid?priorAngle+maxStep:Math.PI*2/3;
  const other=sides.find(s=>s!==arm),otherGrip=other.d.elbow.getObjectByName(other.d.s>0?'combat-grip-R':'combat-grip-L');
  other.d.elbow.getWorldPosition(otherA);if(otherGrip?.visible)otherGrip.getWorldPosition(otherB);else other.d.elbow.localToWorld(otherB.set(0,-.30,.03));
  otherAxis.copy(otherB).sub(otherA);const otherLen2=otherAxis.lengthSq();
  const sf=scale*multiplier;
  function boxDistance(x,y,z,cx,cy,cz,hx,hy,hz){
   const dx=Math.abs(x-cx)-hx,dy=Math.abs(y-cy)-hy,dz=Math.abs(z-cz)-hz;
   return Math.hypot(Math.max(0,dx),Math.max(0,dy),Math.max(0,dz))+Math.min(0,Math.max(dx,dy,dz));
  }
  function cost(angle){
   testBend.copy(baseBend).multiplyScalar(Math.cos(angle)).addScaledVector(perpBend,Math.sin(angle));
   testJoint.copy(p0).addScaledVector(axis,h).addScaledVector(testBend,height);
   let result=0;
   for(const t of [0,.18,.38,.58,.78]){
    testPoint.copy(testJoint).lerp(target,t);
    if(otherLen2>.001){nearest.copy(testPoint).sub(otherA);const u=clamp(nearest.dot(otherAxis)/otherLen2,0,1);nearest.copy(otherA).addScaledVector(otherAxis,u);const intrusion=Math.max(0,.135*multiplier-testPoint.distanceTo(nearest))/sf;result+=intrusion*intrusion*.85;}
    testPoint.sub(chestCenter).applyQuaternion(chestInv).multiplyScalar(1/sf);
    // Authored breast/back plates' bind bounding volumes relative to spine03.
    // Smooth clearance objective conserves grip endpoints and bone lengths.
    const {x,y,z}=testPoint,pad=.088-.022*t;
    const front=boxDistance(x,y,z,0,.050,.203,.238,.154,.068);
    const back=boxDistance(x,y,z,0,.056,-.144,.231,.144,.048);
    const intrusion=Math.max(0,pad-Math.min(front,back));
    result+=intrusion*intrusion;
   }
   const baseAngle=Math.atan2(Math.sin(angle),Math.cos(angle));return result+.0011*baseAngle*baseAngle+(priorValid?.0005*(angle-priorAngle)**2:0);
  }
  let bestAngle=priorValid?priorAngle:0,best=cost(bestAngle);
  for(let i=0;i<=24;i++){const a=lo+(hi-lo)*i/24,c=cost(a);if(c<best){best=c;bestAngle=a;}}
  for(let step=(hi-lo)/48;step>=.005;step*=.5){for(const a of [bestAngle-step,bestAngle+step]){if(a<lo||a>hi)continue;const c=cost(a);if(c<best){best=c;bestAngle=a;}}}
  bend.copy(baseBend).multiplyScalar(Math.cos(bestAngle)).addScaledVector(perpBend,Math.sin(bestAngle)).normalize();
  arm.previousBend.copy(bend).applyQuaternion(chestInv);arm.hasPreviousBend=true;
 }
 function solve(a,b,c,wanted,polePoint,lenA,lenB,driverA,driverB,arm=null){
  a.getWorldPosition(p0);axis.copy(wanted).sub(p0);let len=axis.length();if(len<1e-6)axis.set(0,-1,0);else axis.multiplyScalar(1/len);
  const d=clamp(len,Math.abs(lenA-lenB)+.002,lenA+lenB-.002);
  bend.copy(polePoint).sub(p0);bend.addScaledVector(axis,-bend.dot(axis));
  if(bend.lengthSq()<1e-7){bend.set(0,0,1).applyQuaternion(rootQ);bend.addScaledVector(axis,-bend.dot(axis));}
  bend.normalize();
  const h=(lenA*lenA-lenB*lenB+d*d)/(2*d),height=Math.sqrt(Math.max(0,lenA*lenA-h*h));
  end.copy(p0).addScaledVector(axis,d);if(arm)torsoClearBend(h,height,end,arm);joint.copy(p0).addScaledVector(axis,h).addScaledVector(bend,height);
  driverA.getWorldQuaternion(oldQ);const qa=q().copy(oldQ).multiply(rest.get(a).w);
  driverB.getWorldQuaternion(oldQ);const qb=q().copy(oldQ).multiply(rest.get(b).w);
  orient(a,b,joint,qa);orient(b,c,end,qb);
  c.getWorldPosition(p2);return p2.distanceTo(wanted);
 }
 function resetBones(){for(const [b,r] of rest){b.position.copy(r.p);b.quaternion.copy(r.q);}}
 const stats={samples:0,maxGripError:0,maxFootError:0,gripErrors:0,footErrors:0,meshes:visibleMeshes.length,joints:by.size,rollFloorSamples:floorSamples.reduce((n,e)=>n+e.indices.length,0),maxRollLift:0,triangles:visibleMeshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)};
 function update({roll=null,dt=1/30}={}){
  stepDt=clamp(dt,.006,.05);
  // Materials/robot layers remain masked even if legacy pose logic toggles
  // visibility or geometry density changes.
  for(const {m} of hidden)m.castShadow=false;
  if(!driver.group.visible)return;
  group.position.set(0,0,0);resetBones();driver.group.updateWorldMatrix(true,true);driver.group.getWorldQuaternion(rootQ);
  const {hips,torso}=driver.rig;
  hips.getWorldPosition(target);target.add(helper.set(0,restPelvis.y*multiplier-driverRestHipsY-.055,-.004).applyQuaternion(rootQ));
  positionWorld(pelvis,target);fromDriver(pelvis,hips);fromDriver(spine,torso);
  // chest follows the same authored torso rotation, distributing it through
  // one continuous spine. Restrict neck tilt to audited collar-safe band.
  fromDriver(mid,torso);fromDriver(chest,torso);
  neck.quaternion.copy(rest.get(neck).q);head.quaternion.copy(rest.get(head).q);
  const h=driver.rig.head.rotation;const e=new T.Euler(clamp(h.x,-rad(11),rad(11)),clamp(h.y,-rad(20),rad(20)),clamp(h.z,-rad(8),rad(8)),'YXZ');
  const headDelta=q().setFromEuler(e);torso.getWorldQuaternion(oldQ);targetQ.copy(oldQ).multiply(headDelta).multiply(rest.get(head).w);worldQuat(head,targetQ);
  for(const s of sides){
   const d=s.d;const socket=d.elbow.getObjectByName(d.s>0?'combat-grip-R':'combat-grip-L'),armed=!!socket?.visible;
   // Arms without a held prop retain the driver motion; the human arm's own
   // bind pose avoids artificial telescoping of elbow and wrist.
   if(!armed){
    fromDriver(s.upper,d.shoulder);fromDriver(s.lower,d.elbow);fromDriver(s.hand,d.elbow);s.gripError=0;
    s.upper.getWorldPosition(p0);s.lower.getWorldPosition(joint);s.hand.getWorldPosition(end);axis.copy(end).sub(p0).normalize();bend.copy(joint).sub(p0);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()>1e-6){driver.rig.torso.getWorldQuaternion(oldQ);s.previousBend.copy(bend.normalize()).applyQuaternion(oldQ.invert());s.hasPreviousBend=true;}else s.hasPreviousBend=false;
   }else{
    socket.getWorldPosition(sole);socket.getWorldQuaternion(oldQ);
    const handWorld=q().copy(oldQ).multiply(s.wristRel),wristTarget=v().copy(sole).add(helper.copy(s.gripOffset).multiplyScalar(multiplier).applyQuaternion(handWorld).negate());
    d.elbow.getWorldPosition(pole);
    // Modest clavicular reach follows the target, conserving bone lengths.
    const shoulderTarget=v();s.upper.getWorldPosition(shoulderTarget);const clavWorld=s.clav.getWorldPosition(v());
    const reach=shoulderTarget.distanceTo(wristTarget), max=(s.armA+s.armB)*multiplier;
    if(reach>max-.01){
      const desired=shoulderTarget.clone().lerp(wristTarget,clamp((reach-max+.02)*2.1,0,.42));
      const clavLength=shoulderTarget.distanceTo(clavWorld);desired.sub(clavWorld).setLength(clavLength).add(clavWorld);
      s.clav.getWorldQuaternion(oldQ);orient(s.clav,s.upper,desired,q().copy(oldQ));
    }
    s.gripError=solve(s.upper,s.lower,s.hand,wristTarget,pole,s.armA*multiplier,s.armB*multiplier,d.shoulder,d.elbow,s);worldQuat(s.hand,handWorld);
    for(let i=0;i<s.fingers.length;i++)s.fingers[i].quaternion.copy(rest.get(s.fingers[i]).q).multiply(q().setFromAxisAngle(s.curlAxes[i],s.curlAngles[i]));
    stats.maxGripError=Math.max(stats.maxGripError,s.gripError);if(s.gripError>.025)stats.gripErrors++;
   }
   d.ankle.getWorldQuaternion(oldQ);const footWorld=q().copy(oldQ).multiply(rest.get(s.foot).w);
   d.ankle.localToWorld(sole.set(0,-.163,.05));const ankleTarget=v().copy(sole).sub(helper.copy(s.soleOffset).multiplyScalar(multiplier).applyQuaternion(footWorld));
   d.knee.getWorldPosition(pole);s.footError=solve(s.thigh,s.calf,s.foot,ankleTarget,pole,s.legA*multiplier,s.legB*multiplier,d.thigh,d.knee);worldQuat(s.foot,footWorld);
   stats.maxFootError=Math.max(stats.maxFootError,s.footError);if(s.footError>.025)stats.footErrors++;
  }
  group.updateWorldMatrix(true,true);correctives.update();
  if(roll&&!sides.some(s=>s.d.elbow.getObjectByName(s.d.s>0?'combat-grip-R':'combat-grip-L')?.visible)){
   let minY=Infinity;for(const {mesh,indices} of floorSamples){for(const i of indices){mesh.getVertexPosition(i,work);mesh.localToWorld(work);minY=Math.min(minY,work.y);}}
   // A small floor-clearance lift applies only within the folded phase; use
   // smoothed endpoint fade, never move a held weapon or the physics root.
   const u=Number.isFinite(roll.u)?roll.u:0,edge=Math.min(u,1-u),fade=clamp((edge-.08)/.08,0,1);
   const lift=Math.min(.11,Math.max(0,.006-minY))*fade;
   if(lift>0){group.position.copy(helper.set(0,lift,0).applyQuaternion(rootQ.clone().invert()));group.updateWorldMatrix(true,true);stats.maxRollLift=Math.max(stats.maxRollLift,lift);}
  }
  stats.samples++;
 }
 function dispose(){group.removeFromParent();for(const {m,layer,cast} of hidden){m.layers.mask=layer;m.castShadow=cast;};}
 function setBodyScale(value){if(!Number.isFinite(value))throw Error('Nonfinite body scale');multiplier=clamp(value,.97,1.03);group.scale.setScalar(scale*multiplier);group.updateWorldMatrix(true,true);return multiplier;}
 return {group,update,dispose,stats,visibleMeshes,sides,mute,correctives,setBodyScale,bodyScale:()=>multiplier};
}
