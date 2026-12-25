import {ROOT_PARTS} from './roster-assets.js';
import {sampleEnemyPose} from './enemy-motion.js';
const PI=Math.PI,TAU=2*PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const angle=(a,b)=>((b-a+PI)%TAU+TAU)%TAU-PI;
export const MACHINES=Object.freeze([
 {id:'kilnback',name:'Kilnback',job:'Four load-bearing jacklegs carry a shielded heat chamber.',type:'quad',x:-4.5,z:11.7,height:1.34,radius:1.14,amp:.73,hz:.265},
 {id:'loomstalker',name:'Loomstalker',job:'Spring-linked legs keep a maintenance frame clear of the floor.',type:'quad',x:4.6,z:11.8,height:1.52,radius:1.04,amp:.78,hz:.303},
 {id:'trunnion',name:'Trunnion',job:'Two track pods spread the weight of the low freight chassis.',type:'track',x:-8.7,z:10.15,height:.92,radius:1.23,amp:.70,hz:.238},
 {id:'bellrook',name:'Bell Rook',job:'Counterweighted hocks support the mast and sensor crown.',type:'biped',x:0,z:13.6,height:1.91,radius:.86,amp:.86,hz:.284},
 {id:'lanternray',name:'Lantern Ray',job:'Twin lift rotors support a light swept inspection frame.',type:'air',x:9.20,z:10.90,height:1.46,radius:1.29,amp:1.06,hz:.269}
]);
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
  legs.push({s,shoulder,elbow,thigh,knee,ankle,hipSocketRest:thigh.position.clone()});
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
 function pose({phase=0,move=0,roll=null,time=0,grounded=true,strideBalance=true}={}){
  move=clamp(move,0,1);const has=Number.isFinite(roll),u=has?clamp(roll,0,1):0;
  const fold=has?smooth(0,.21,u)*(1-smooth(.68,1,u)):0,brace=has?smooth(.66,.88,u)*(1-smooth(.92,1,u)):0;
  const y=Math.sin(phase)*move;
  // The lower walking pitch applies in locomotion, never to the authored
  // brace whose torso/pole geometry the attack grip and clearance checks use.
  const upright=strideBalance&&!has;
  hips.position.y=1.082+.014*Math.abs(y)-.029*move;
  hips.rotation.set((upright?.010:.039)*move,y*.065,-y*.044);
  torso.rotation.set((upright?.025:.083)*move+.23*fold,-y*.096,y*.034);
  head.rotation.set((upright?-.021:-.066)*move+.18*fold,y*.029,-y*.032);
  for(const {s,shoulder,elbow,thigh,knee,ankle,hipSocketRest} of legs){
   // Gait IK may rotate the mechanical lower socket carriage; always
   // restore authored socket placement before a new pose, including rolls.
   thigh.position.copy(hipSocketRest);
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
export function patrolAt(spec,t,p){
 const w=spec.hz,a=t*w;
 p.x=spec.x+Math.sin(a)*spec.amp;p.z=spec.z+(Math.cos(a)*.71-.71)*spec.amp;
 p.y=0;p.heading=Math.atan2(Math.cos(a)*spec.amp*w,-Math.sin(a)*.71*spec.amp*w);
 if(spec.type==='air')p.y=.14*Math.sin(a*2.6);
 return p;
}
const TRACK_POINTS=128,arc=new Float64Array(TRACK_POINTS+1);
for(let i=1;i<=TRACK_POINTS;i++){const a=(i-.5)*TAU/TRACK_POINTS;arc[i]=arc[i-1]+Math.hypot(Math.cos(a),.71*Math.sin(a))*TAU/TRACK_POINTS;}
export function trackTravel(spec,t){
 const cycles=t*spec.hz/TAU,loop=Math.floor(cycles),off=(cycles-loop)*TRACK_POINTS,i=Math.min(TRACK_POINTS-1,Math.floor(off));
 return (loop*arc[TRACK_POINTS]+arc[i]+(arc[i+1]-arc[i])*(off-i))*spec.amp;
}
function makeFootSolver(T,subject,chains){
 const local=new T.Vector3(),rest=new T.Vector3(),start=new T.Vector3(),finish=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),
  q=new T.Quaternion(),footQ=new T.Quaternion(),up=new T.Vector3(0,1,0);
 const aPose={},bPose={};
 function orient(n,c,p){
  n.parent.worldToLocal(local.copy(p));local.sub(n.position).normalize();rest.copy(c.position).normalize();
  n.quaternion.setFromUnitVectors(rest,local);n.updateWorldMatrix(false,true);
 }
 function anchor(spec,p,to){
  const c=Math.cos(p.heading),s=Math.sin(p.heading);
  to[0]=p.x+spec.rest.x*c+spec.rest.z*s;to[1]=p.z-spec.rest.x*s+spec.rest.z*c;
 }
 function solve(l,f,soleHeading=f){
   l.hip.getWorldPosition(start);axis.copy(finish).sub(start);const len=axis.length();if(len<.001)return;
   const d=clamp(len,.045,l.la+l.lb-.003);axis.divideScalar(len);
   bend.set(Math.sin(f)*l.bend,.04,Math.cos(f)*l.bend);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<.001)bend.set(1,0,0);bend.normalize();
   const proj=(l.la*l.la-l.lb*l.lb+d*d)/(2*d);
   knee.copy(start).addScaledVector(axis,proj).addScaledVector(bend,Math.sqrt(Math.max(0,l.la*l.la-proj*proj)));
   ankle.copy(start).addScaledVector(axis,d);
   orient(l.hip,l.shin,knee);orient(l.shin,l.foot,ankle);
   l.foot.parent.getWorldQuaternion(q);footQ.setFromAxisAngle(up,soleHeading);l.foot.quaternion.copy(q.invert().multiply(footQ));l.foot.updateWorldMatrix(false,true);
 }
 const combatFeet=chains.map(l=>({l,from:new T.Vector3(),to:new T.Vector3(),plant:new T.Vector3(),candidate:new T.Vector3(),elapsed:0,length:.26,swing:false,fromYaw:0,toYaw:0,plantYaw:0,error:0}));
 let initialized=false,lastX=0,lastZ=0,lastHeading=0,signatureWasActive=false;
 function advanceCombatGait(x,z,heading,dt,type){
  if(!combatFeet.length)return;
  const angleAbs=Math.abs(angle(lastHeading,heading));
  const moved=initialized?(Math.abs(x-lastX)+Math.abs(z-lastZ)):0;
  let midStep=0;for(const f of combatFeet)if(f.swing)midStep++;
  if(initialized&&(!dt||(moved<.0002&&angleAbs<.001&&!midStep&&!signatureWasActive)))return 0;
  signatureWasActive=false;
  subject.updateWorldMatrix(true,true);
  const vx=dt>0?(x-lastX)/dt:0,vz=dt>0?(z-lastZ)/dt:0;
  const speed=Math.min(1.35,Math.hypot(vx,vz)),c=Math.cos(heading),s=Math.sin(heading);
  const active=type==='biped'?1:2;
  let free=active-midStep;
  const duration=type==='biped'?.24:.27,threshold=type==='biped'?.16:.19;
  let steps=0;
  // Choose the most stretched standing shoe first; ties remain stable.
  // A standing shoe fixes position AND orientation until lift-off.
  for(const f of combatFeet){
   const rest=f.l.rest;
   f.candidate.set(x+rest.x*c+rest.z*s,rest.y,z-rest.x*s+rest.z*c);
   if(!initialized){f.plant.copy(f.candidate);f.plantYaw=heading;f.swing=false;f.elapsed=0;}
   if(f.swing){
    f.elapsed+=dt;const u=clamp(f.elapsed/f.length,0,1);
    if(u>=1){f.swing=false;f.plant.copy(f.to);f.plantYaw=f.toYaw;free++;}
    else{const stepU=smooth(0,1,u);finish.copy(f.from).lerp(f.to,stepU);finish.y+=Math.sin(u*PI)*(type==='biped'?.105:.091);solve(f.l,heading,f.fromYaw+angle(f.fromYaw,f.toYaw)*stepU);steps++;continue;}
   }
   const dx=f.candidate.x-f.plant.x,dz=f.candidate.z-f.plant.z,err=Math.hypot(dx,dz);
   const twist=Math.abs(angle(f.plantYaw,heading));
   f.error=err+Math.max(0,twist-.22)*.093;
   finish.copy(f.plant);solve(f.l,heading,f.plantYaw);
  }
  while(dt>0&&free>0&&(moved>.0005||angleAbs>.006)){
   let next=null;
   for(const f of combatFeet)if(!f.swing&&f.error>threshold&&(!next||f.error>next.error))next=f;
   if(!next)break;
   next.from.copy(next.plant);next.to.copy(next.candidate);next.length=duration;next.elapsed=0;next.swing=true;free--;steps++;
   next.fromYaw=next.plantYaw;next.toYaw=heading;
   if(speed>.09){
    const lead=Math.min(.122,speed*duration*.38)/Math.max(speed,Math.hypot(vx,vz));
    next.to.x+=vx*lead;next.to.z+=vz*lead;
   }
  }
  lastX=x;lastZ=z;lastHeading=heading;initialized=true;
  return steps;
 }
 const animate=function(spec,t){
  if(!chains.length)return;
  subject.updateWorldMatrix(true,true);
  const cadence=spec.id==='kilnback'?1.83:spec.id==='loomstalker'?1.46:1.53,duty=spec.id==='kilnback'?.75:spec.id==='loomstalker'?.69:.65;
  for(const l of chains){
   const full=t/cadence+l.phase,part=full-Math.floor(full),startTime=t-part*cadence;
   patrolAt(spec,startTime+duty*cadence*.52,aPose);patrolAt(spec,startTime+cadence+duty*cadence*.52,bPose);
   anchor(l,aPose,l.a);anchor(l,bPose,l.b);
   const u=part<duty?0:smooth(duty,1,part), lift=part<duty?0:Math.sin((part-duty)/(1-duty)*PI)*(spec.id==='loomstalker'?.135:spec.id==='kilnback'?.072:.114);
   finish.set(l.a[0]+(l.b[0]-l.a[0])*u,l.rest.y+lift,l.a[1]+(l.b[1]-l.a[1])*u);
   solve(l,subject.rotation.y,aPose.heading+angle(aPose.heading,bPose.heading)*u);
  }
 };
 const signatureFeet=(move,stage,heading)=>{
  if(!initialized||!move||!stage)return;
  const swing=stage.lift!==0||stage.reach!==0;
  if(!swing)return;
  const forwardX=Math.sin(heading),forwardZ=Math.cos(heading);
  // Only swing authored attack feet; the other planted soles never move.
  // Kilnback raises and stamps the two front jacklegs together. Loom has
  // opposite-side supports during snip and leads with one jack on thread.
  const chosen=move==='kilnback-stamp'?[0,1]:move==='loomstalker-snip'?[0,3]:move==='loomstalker-thread'?[1]:[];
  if(chosen.length)signatureWasActive=true;
  for(const i of chosen){
   const f=combatFeet[i];if(!f||f.swing)continue;
   finish.copy(f.plant);finish.x+=forwardX*stage.reach;finish.z+=forwardZ*stage.reach;finish.y+=stage.lift;
   solve(f.l,heading,f.plantYaw);
  }
 };
 animate.combat=advanceCombatGait;
 animate.signature=signatureFeet;
 animate.resetCombat=()=>{initialized=false;signatureWasActive=false;};
 return animate;
}
export function makeFoundryMobs(T,scene,assets,{patrolOrigins=null}={}){
 const targets=[],runtime=[];
 for(const original of MACHINES){
  const origin=patrolOrigins?.[original.id],m=origin?{...original,x:origin.x,z:origin.z}:original;
  const {id,name,x,z,height,radius}=m, asset=assets[id];if(!asset)throw Error('Missing '+id);
  const group=new T.Group();group.name='foundry:'+id;group.add(asset);const casters=shade(asset);group.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(group);if(bounds.isEmpty())throw Error('Empty mesh '+id);
  // GLBs are authored at floor/hover height. Preserve that rest-space placement.
  const chains=[];
  if(m.type==='quad'||m.type==='biped')for(const key of (m.type==='quad'?[0,1,2,3]:['L','R'])){
   const hip=asset.getObjectByName('leg_'+key),shin=asset.getObjectByName((m.type==='quad'?'shin_':'hock_')+key),foot=asset.getObjectByName((m.type==='quad'?'foot_':'toes_')+key);
   if(!hip||!shin||!foot||shin.parent!==hip||foot.parent!==shin)continue;
   const la=shin.position.length(),lb=foot.position.length();if(la<.045||lb<.045)continue;
   const r=foot.getWorldPosition(new T.Vector3());
   for(const n of [hip,shin,foot])n.userData.combatNeutral=n.quaternion.clone();
   chains.push({hip,shin,foot,rest:r,la,lb,bend:m.type==='biped'?-1:1,phase:(key===1||key===2||key==='R')?.5:0,a:[0,0],b:[0,0]});
  }
  const pivot=prefix=>Array.from({length:10},(_,i)=>asset.getObjectByName(prefix+i)).filter(Boolean);
  const rotors=['rotor_L','rotor_R'].map(n=>asset.getObjectByName(n)).filter(Boolean),fins=['fin_L','fin_R'].map(n=>asset.getObjectByName(n)).filter(Boolean);
  const pedal=n=>({n,base:n.quaternion.clone()});
  const named=(name)=>asset.getObjectByName(name);
  const shell=(id==='bellrook'?[named('head')]:id==='lanternray'?[named('ventral_sensor')]:[named('body_mesh')]).filter(Boolean).map(n=>{
   const base=n.quaternion.clone(),basePosition=n.position.clone();
   n.userData.enemyNeutral={q:base,p:basePosition};
   return {n,base,basePosition};
  });
  scene.add(group);group.position.set(x,0,z);
  const t={id,name,job:m.job,x,z,height,radius,range:13,group};
  targets.push(t);runtime.push({m,t,state:{},chains,casters,shell,feet:makeFootSolver(T,group,chains),wheels:pivot('wheel_').map(pedal),rotors:rotors.map(pedal),fins:fins.map(pedal)});
 }
 // One pooled instance draw for the complete roster. Broad occlusion uses
 // chassis volume; tight patches follow each rendered foot after animation.
 const contactGeo=new T.PlaneGeometry(2,2),shadowMeta=new T.InstancedBufferAttribute(new Float32Array(targets.length*4),4);
 const soleAttrs=Array.from({length:4},(_,i)=>{const a=new T.InstancedBufferAttribute(new Float32Array(targets.length*4),4);contactGeo.setAttribute('shadowFoot'+i,a);return a;});
 contactGeo.setAttribute('shadowMeta',shadowMeta);
 const contact=new T.InstancedMesh(contactGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:`attribute vec4 shadowMeta,shadowFoot0,shadowFoot1,shadowFoot2,shadowFoot3;
   varying vec2 v,worldXZ;varying vec4 meta,f0,f1,f2,f3;
   void main(){v=uv;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);worldXZ=p.xz;meta=shadowMeta;f0=shadowFoot0;f1=shadowFoot1;f2=shadowFoot2;f3=shadowFoot3;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec2 v,worldXZ;varying vec4 meta,f0,f1,f2,f3;
   float foot(vec4 f){float h=max(f.z,0.);vec2 p=(worldXZ-f.xy)/(.16+h*.54);return f.w*.46*exp(-dot(p,p)*1.4-h*9.);}
   void main(){vec2 p=(v-.5)*vec2(2.0,2.0);vec2 bodyP=p*max(meta.y,1.);float body=exp(-dot(bodyP,bodyP)*3.8)*meta.x;
   float a=1.-(1.-body)*(1.-foot(f0))*(1.-foot(f1))*(1.-foot(f2))*(1.-foot(f3));
   a*=1.-smoothstep(.78,1.,max(abs(p.x),abs(p.y)));gl_FragColor=vec4(vec3(.016,.021,.025),a);
   #include <colorspace_fragment>
   }`
  }),targets.length);
 contact.name='Machine contact occlusion';contact.frustumCulled=false;scene.add(contact);const shadowPose=new T.Object3D(),soleWorld=new T.Vector3();
 function updateContacts(){
  let shown=false;
  for(let k=0;k<runtime.length;k++){
   const r=runtime[k],visible=r.t.group.visible,air=r.m.type==='air';shown||=visible;
   if(!visible){shadowMeta.setXYZW(k,0,0,0,0);for(const a of soleAttrs)a.setXYZW(k,0,0,0,0);continue;}
   const p=r.t.group.position,scale=r.t.radius*(air?1.35:1.82);
   shadowPose.position.set(p.x,.024,p.z);shadowPose.rotation.x=-PI/2;shadowPose.scale.setScalar(scale);shadowPose.updateMatrix();contact.setMatrixAt(k,shadowPose.matrix);
   shadowMeta.setXYZW(k,air?.17/(1.+Math.max(0,p.y)*1.6):.32,air?1:1.82/1.08,0,0);
   for(let i=0;i<soleAttrs.length;i++){
    const limb=r.chains[i],a=soleAttrs[i];
    if(!limb||air){a.setXYZW(k,0,0,0,0);continue;}
    limb.foot.getWorldPosition(soleWorld);a.setXYZW(k,soleWorld.x,soleWorld.z,Math.max(0,soleWorld.y-limb.rest.y),1);
   }
  }
  contact.visible=shown;contact.instanceMatrix.needsUpdate=true;shadowMeta.needsUpdate=true;for(const a of soleAttrs)a.needsUpdate=true;
 }
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1),q=new T.Quaternion(),shellAngles=new T.Euler(),patrolMotion={};
 function spin(engine,ax,value){engine.n.quaternion.copy(engine.base).multiply(q.setFromAxisAngle(ax,value));}
 function update(t){
  clearCombatRig(previousCombat);previousCombat=null;cachedShadow=null;contact.visible=true;
  for(let k=0;k<runtime.length;k++){
   const r=runtime[k],p=patrolAt(r.m,t,r.state),{group}=r.t;
   r.t.x=p.x;r.t.z=p.z;group.position.set(p.x,p.y,p.z);group.rotation.y=p.heading;
   shadowPose.position.set(p.x,.024,p.z);shadowPose.rotation.x=-PI/2;shadowPose.scale.setScalar(r.t.radius*(r.m.type==='air'?1.35:1.05));shadowPose.updateMatrix();contact.setMatrixAt(k,shadowPose.matrix);
   r.feet(r.m,t);
   if(r.wheels.length){const d=trackTravel(r.m,t);for(let i=0;i<r.wheels.length;i++)spin(r.wheels[i],xAxis,d/(i%4===0||i%4===3?.227:.165));}
   sampleEnemyPose(r.m.id,null,t,patrolMotion);
   for(const o of r.shell){
    const fade=1-Math.exp(-Math.max(0,t)*1.6);
    o.n.quaternion.copy(o.base);o.n.position.copy(o.basePosition);
    if(fade>0){o.n.quaternion.multiply(q.setFromEuler(shellAngles.set(patrolMotion.rx*.55*fade,patrolMotion.ry*.6*fade,patrolMotion.rz*.58*fade)));
     o.n.position.y+=patrolMotion.dy*.56*fade;}
   }
   for(let i=0;i<r.rotors.length;i++)spin(r.rotors[i],yAxis,t*(i?9:-9));
   for(let i=0;i<r.fins.length;i++)spin(r.fins[i],zAxis,Math.sin(t*1.9+i*PI)*.072);
  }
  contact.instanceMatrix.needsUpdate=true;
 }
 // Combat uses the same articulated roots, but selects a single authored rig.
 // Keep the five patrol paths exclusively in legacy Practice. Use traveled
 // distance, not elapsed time, for limb motion so standing doesn't skate.
 let previousCombat=null,cachedShadow=null,shadowX=Infinity,shadowZ=Infinity;
 function clearCombatRig(r){
  if(!r)return;
  for(const l of r.chains)for(const n of [l.hip,l.shin,l.foot]){
   const q0=n.userData.combatNeutral;if(q0)n.quaternion.copy(q0);
  }
  for(const o of r.shell){o.n.position.copy(o.basePosition);o.n.quaternion.copy(o.base);}
  for(const f of r.fins)f.n.quaternion.copy(f.base);
  r.feet.resetCombat();r.t.group.rotation.x=r.t.group.rotation.z=0;
 }
 function patrolShadow(k,r,x,z,scale=1){
  shadowPose.position.set(x,.024,z);shadowPose.rotation.x=-PI/2;shadowPose.scale.setScalar(r.t.radius*scale);
  shadowPose.updateMatrix();contact.setMatrixAt(k,shadowPose.matrix);
 }
 function presentCombat(target,heading,travel,lift,hp,inspected,time=0,dt=0){
  const r=target&&runtime.find(q=>q.t===target);
  if(previousCombat!==r){clearCombatRig(previousCombat);previousCombat=r;}
  contact.visible=!!r&&(!inspected||inspected===target);
  if(!r){cachedShadow=null;return;}
  if(contact.visible&&(cachedShadow!==r||shadowX!==target.x||shadowZ!==target.z)){
   for(let k=0;k<runtime.length;k++){
    const q=runtime[k];
    if(q!==r){patrolShadow(k,q,q.t.x,q.t.z,0);continue;}
    patrolShadow(k,q,target.x,target.z,q.m.type==='air'?1.35:1.03);
   }
   cachedShadow=r;shadowX=target.x;shadowZ=target.z;contact.instanceMatrix.needsUpdate=true;
  }

  const group=r.t.group;
  group.position.set(target.x,lift,target.z);group.rotation.y=heading;
  group.rotation.z=hp>0?0:r.m.type==='air'?.17:.27;
  group.position.y=hp<=0&&r.m.type==='air'?-.28:lift;
  if(hp>0)r.feet.combat(target.x,target.z,heading,dt,r.m.type);
  for(let i=0;i<r.wheels.length;i++)spin(r.wheels[i],xAxis,travel/(i%4===0||i%4===3?.227:.165));
  for(let i=0;i<r.rotors.length;i++)spin(r.rotors[i],yAxis,(i?1:-1)*(time*7+travel));
 }
 function shadowBudget(x,z,mode){
  for(const r of runtime){
   const dist=Math.hypot(x-r.t.x,z-r.t.z),limit=r.m.type==='air'?0:mode==='detail'?(dist<13?18:6):mode==='steady'?(dist<7?3:0):(dist<9?8:2);
   for(let i=0;i<r.casters.length;i++)r.casters[i].castShadow=i<limit;
  }
 }
 update(0);
 return {targets,update,presentCombat,shadowBudget,updateContacts,rigs:runtime};
}
