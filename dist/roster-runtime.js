import {ROOT_PARTS} from './roster-assets.js';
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
export function patrolAt(spec,t,p){
 const w=spec.hz,a=t*w;
 p.x=spec.x+Math.sin(a)*spec.amp;p.z=spec.z+(Math.cos(a)*.71-.71)*spec.amp;
 p.y=0;p.heading=Math.atan2(Math.cos(a)*spec.amp*w,-Math.sin(a)*.71*spec.amp*w);
 if(spec.type==='air')p.y=.14*Math.sin(a*2.6);
 return p;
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
 return function animate(spec,t){
  if(!chains.length)return;
  subject.updateWorldMatrix(true,true);
  const cadence=spec.type==='quad'?1.64:1.49,duty=spec.type==='quad'?.72:.68;
  for(const l of chains){
   const full=t/cadence+l.phase,part=full-Math.floor(full),startTime=t-part*cadence;
   patrolAt(spec,startTime+duty*cadence*.52,aPose);patrolAt(spec,startTime+cadence+duty*cadence*.52,bPose);
   anchor(l,aPose,l.a);anchor(l,bPose,l.b);
   const u=part<duty?0:smooth(duty,1,part), lift=part<duty?0:Math.sin((part-duty)/(1-duty)*PI)*.085;
   finish.set(l.a[0]+(l.b[0]-l.a[0])*u,l.rest.y+lift,l.a[1]+(l.b[1]-l.a[1])*u);
   l.hip.getWorldPosition(start);axis.copy(finish).sub(start);const len=axis.length();if(len<.001)continue;
   const d=clamp(len,.045,l.la+l.lb-.003);axis.divideScalar(len);
   const f=aPose.heading+angle(aPose.heading,bPose.heading)*u;
   bend.set(Math.sin(f)*l.bend,.04,Math.cos(f)*l.bend);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<.001)bend.set(1,0,0);bend.normalize();
   const proj=(l.la*l.la-l.lb*l.lb+d*d)/(2*d);
   knee.copy(start).addScaledVector(axis,proj).addScaledVector(bend,Math.sqrt(Math.max(0,l.la*l.la-proj*proj)));
   ankle.copy(start).addScaledVector(axis,d);
   orient(l.hip,l.shin,knee);orient(l.shin,l.foot,ankle);
   l.foot.parent.getWorldQuaternion(q);footQ.setFromAxisAngle(up,f);l.foot.quaternion.copy(q.invert().multiply(footQ));l.foot.updateWorldMatrix(false,true);
  }
 };
}
export function makeFoundryMobs(T,scene,assets){
 const targets=[],runtime=[];
 for(const m of MACHINES){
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
   chains.push({hip,shin,foot,rest:r,la,lb,bend:m.type==='biped'?-1:1,phase:(key===1||key===2||key==='R')?.5:0,a:[0,0],b:[0,0]});
  }
  const pivot=prefix=>Array.from({length:10},(_,i)=>asset.getObjectByName(prefix+i)).filter(Boolean);
  const rotors=['rotor_L','rotor_R'].map(n=>asset.getObjectByName(n)).filter(Boolean),fins=['fin_L','fin_R'].map(n=>asset.getObjectByName(n)).filter(Boolean);
  const pedal=n=>({n,base:n.quaternion.clone()});
  scene.add(group);group.position.set(x,0,z);
  const t={id,name,job:m.job,x,z,height,radius,range:13,group};
  targets.push(t);runtime.push({m,t,state:{},chains,casters,feet:makeFootSolver(T,group,chains),wheels:pivot('wheel_').map(pedal),rotors:rotors.map(pedal),fins:fins.map(pedal)});
 }
 const contact=new T.InstancedMesh(
  new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;void main(){vec2 p=(v-.5)*vec2(2.1,2.3);float k=max(0.,1.-dot(p,p));gl_FragColor=vec4(.055,.07,.06,.38*k*k);}'
  }),targets.length);
 contact.frustumCulled=false;scene.add(contact);const shadowPose=new T.Object3D();
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1),q=new T.Quaternion();
 function spin(engine,ax,value){engine.n.quaternion.copy(engine.base).multiply(q.setFromAxisAngle(ax,value));}
 function update(t){
  for(let k=0;k<runtime.length;k++){
   const r=runtime[k],p=patrolAt(r.m,t,r.state),{group}=r.t;
   r.t.x=p.x;r.t.z=p.z;group.position.set(p.x,p.y,p.z);group.rotation.y=p.heading;
   shadowPose.position.set(p.x,.024,p.z);shadowPose.rotation.x=-PI/2;shadowPose.scale.setScalar(r.t.radius*(r.m.type==='air'?1.35:1.05));shadowPose.updateMatrix();contact.setMatrixAt(k,shadowPose.matrix);
   r.feet(r.m,t);
   for(const wheel of r.wheels)spin(wheel,xAxis,t*1.12);
   for(let i=0;i<r.rotors.length;i++)spin(r.rotors[i],yAxis,t*(i?9:-9));
   for(let i=0;i<r.fins.length;i++)spin(r.fins[i],zAxis,Math.sin(t*1.9+i*PI)*.072);
  }
  contact.instanceMatrix.needsUpdate=true;
 }
 function shadowBudget(x,z,mode){
  for(const r of runtime){
   const dist=Math.hypot(x-r.t.x,z-r.t.z),limit=r.m.type==='air'?0:mode==='detail'?(dist<13?18:6):mode==='steady'?(dist<7?3:0):(dist<9?8:2);
   for(let i=0;i<r.casters.length;i++)r.casters[i].castShadow=i<limit;
  }
 }
 update(0);
 return {targets,update,shadowBudget,rigs:runtime};
}
