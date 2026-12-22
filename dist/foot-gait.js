import {TOP_SPEED} from './motion.js';
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>t*t*(3-2*t);
const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const neutral=(foot,root)=>{
 const c=Math.cos(root.heading),s=Math.sin(root.heading);
 return {x:root.x+foot.side*.172*c+.032*s,z:root.z-foot.side*.172*s+.032*c};
};
export function makeGait(){
 const feet=[-1,1].map(side=>({side,x:0,y:0,z:0,yaw:0,age:0,startX:0,startZ:0,endX:0,endZ:0,startYaw:0,endYaw:0,swing:0,duration:0,plant:0,pitch:0,drive:0}));
 const g={feet,active:null,travel:0,move:0,stride:0,impulse:0,landings:0,valid:false,generation:0,next:1,dx:0,dz:0,support:0,load:0,lateral:0,forward:0,plantX:0,plantZ:0};
 function reset(root){
  // A new contact epoch invalidates presentation anchors retained before
  // a roll, respawn or explicit reset, even if rendering skipped the cut.
  g.generation++;
  for(const f of feet){const n=neutral(f,root);f.x=n.x;f.z=n.z;f.y=0;f.pitch=0;f.yaw=root.heading;f.swing=0;f.age=0;f.plant++;}
  g.active=null;g.valid=true;g.move=0;g.dx=g.dz=0;g.impulse=0;g.next=1;g.support=g.load=g.lateral=g.forward=g.plantX=g.plantZ=0;
 }
 function step(root,dt,dx,dz,rolling=false){
  if(rolling){g.valid=false;g.active=null;g.impulse=0;return;}
  if(!g.valid)reset(root);
  const distance=Math.hypot(dx,dz),speed=distance/Math.max(dt,.001),moving=speed>.045;
  g.travel+=distance;g.stride+=distance*(Math.PI*2/1.43);
  g.move+=(C(speed/TOP_SPEED,0,1)-g.move)*(1-Math.exp(-dt*13));
  if(moving){g.dx=dx/distance;g.dz=dz/distance;}
  g.impulse*=Math.exp(-dt*13);
  for(const f of feet)f.age+=dt;
  if(g.active){
   const f=g.active;f.swing=C(f.swing+dt/f.duration,0,1);
   const u=smooth(f.swing);f.x=f.startX+(f.endX-f.startX)*u;f.z=f.startZ+(f.endZ-f.startZ)*u;
   f.yaw=f.startYaw+wrap(f.endYaw-f.startYaw)*u;
   // Pick the boot up before passing it through, then level it for the plant.
   const q=f.swing,crest=f.drive<-.25?.56:.43;
   const lift=q<crest?smooth(q/crest):1-smooth((q-crest)/(1-crest));
   f.y=lift*f.height;
   const pitch=(q<.48?-.32:.20)*Math.sin(Math.PI*(q<.48?q/.48:(q-.48)/.52))*Math.abs(f.drive);
   f.pitch=C(pitch,-f.y/.31,f.y/.31);
   if(f.swing>=1){f.y=f.pitch=0;f.age=0;f.plant++;g.active=null;g.next=-f.side;g.impulse=moving?C(speed*.30,.28,1):.20;g.landings++;}
  }
  if(!g.active){
   const candidates=feet.map(f=>{const n=neutral(f,root);const d=Math.hypot(f.x-n.x,f.z-n.z);return {f,n,d,turn:Math.abs(wrap(root.heading-f.yaw))};})
      .sort((a,b)=>(b.d+(b.f.side===g.next?.035:0))-(a.d+(a.f.side===g.next?.035:0)));
   const m=candidates[0],threshold=moving?C(.100+speed*.045,.10,.23):.125;
   if(m.d>threshold||m.turn>.62){
    const f=m.f,lead=moving?C(speed*.172,.065,.49):0;
    f.duration=moving?C(.30-speed*.043,.12,.27):.22;
    f.startX=f.x;f.startZ=f.z;f.startYaw=f.yaw;
    f.endX=m.n.x+g.dx*lead;f.endZ=m.n.z+g.dz*lead;f.endYaw=root.heading;
    f.drive=g.dx*Math.sin(root.heading)+g.dz*Math.cos(root.heading);
    f.height=moving?C(.055+speed*.024,.065,.155):.065;
    f.swing=0;g.active=f;
   }
  }
  const c=Math.cos(root.heading),s=Math.sin(root.heading);
  const a=1-Math.exp(-dt*15), weight=moving?1:.46;
  const u=g.active?.swing??0, shift=g.active?-g.active.side*Math.sin(Math.PI*u)*weight:0;
  g.support+=(shift-g.support)*a;
  g.load+=(g.impulse-g.load)*a;
  const desired=C(speed/TOP_SPEED,0,1);
  g.lateral+=((g.dx*c-g.dz*s)*desired-g.lateral)*a;
  g.forward+=((g.dx*s+g.dz*c)*desired-g.forward)*a;
  // Bias toward the foot accepting weight, not into the joystick. Keep the
  // correction small so running can remain dynamically outside a planted sole.
  const carry=g.active?smooth(Math.sin(Math.PI*u))*.73:0;
  const lf=feet[0],rf=feet[1],leftShare=.5+carry*(g.active?.side??0)*.5;
  const px=lf.x*leftShare+rf.x*(1-leftShare)-root.x;
  const pz=lf.z*leftShare+rf.z*(1-leftShare)-root.z;
  g.plantX+=(C(px*c-pz*s,-.28,.28)-g.plantX)*a;
  g.plantZ+=(C(px*s+pz*c-.032,-.32,.32)-g.plantZ)*a;
 }
 return {data:g,step,reset};
}
/** Two-segment analytic IK. Grounded ankle orientation belongs to its world contact. */
export function buildFootIK(T,rig){
 if(!rig?.hips||!rig?.legs?.length)return null;
 const point=new T.Vector3(),pole=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(),side=new T.Vector3(),joint=new T.Vector3(),rest=new T.Vector3(),local=new T.Vector3();
 const q=new T.Quaternion(), footQ=new T.Quaternion(), pitchQ=new T.Quaternion(), up=new T.Vector3(0,1,0), pitchAxis=new T.Vector3(1,0,0);
 const reach=T.MathUtils;
 const hipRig=rig.hips;
 const rootOfRig=hipRig.parent;
 function orient(node,child,dest){
  node.parent.worldToLocal(local.copy(dest));local.sub(node.position).normalize();
  rest.copy(child.position).normalize();node.quaternion.setFromUnitVectors(rest,local);
  node.updateWorldMatrix(false,true);
 }
 return function solve(g,heading,crouch=0){
  if(!g.valid||!rootOfRig)return;
  // Measure reach using the real standing joint chain and lower the hip only when necessary.
  rootOfRig.updateWorldMatrix(true,true);
  let safe=1.061;
  for(const leg of rig.legs){
   const f=g.feet.find(x=>x.side===leg.s);if(!f)continue;
   leg.thigh.getWorldPosition(start);
   const h=Math.hypot(start.x-f.x,start.z-f.z),l=leg.knee.position.length()+leg.ankle.position.length()-.020;
   const y=Math.sqrt(Math.max(l*l-h*h,.25))+f.y+.163;
   safe=Math.min(safe,hipRig.position.y+y-start.y);
  }
  const height=C(safe-.024*g.move,.76,1.061);
  hipRig.position.y=C(height-C(crouch,0,.12),.76,1.061);
  rootOfRig.updateWorldMatrix(true,true);
  for(const leg of rig.legs){
   const f=g.feet.find(x=>x.side===leg.s);if(!f)continue;
   const a=leg.knee.position.length(),b=leg.ankle.position.length();
   leg.thigh.getWorldPosition(start);end.set(f.x,.163+f.y,f.z);
   axis.copy(end).sub(start);const raw=axis.length();
   if(raw<.001)continue;
   const d=reach.clamp(raw,.055,a+b-.006);axis.multiplyScalar(1/raw);
   pole.set(Math.sin(heading),.045,Math.cos(heading));side.copy(pole).addScaledVector(axis,-pole.dot(axis));
   if(side.lengthSq()<.005)side.set(Math.cos(heading),0,-Math.sin(heading)).addScaledVector(axis,-(Math.cos(heading)*axis.x-Math.sin(heading)*axis.z));
   side.normalize();
   const along=(a*a-b*b+d*d)/(2*d);
   joint.copy(start).addScaledVector(axis,along).addScaledVector(side,Math.sqrt(Math.max(0,a*a-along*along)));
   point.copy(start).addScaledVector(axis,d);
   orient(leg.thigh,leg.knee,joint);orient(leg.knee,leg.ankle,point);
   footQ.setFromAxisAngle(up,f.yaw);
   if(f===g.active&&Number.isFinite(f.pitch)&&f.y>0)footQ.multiply(pitchQ.setFromAxisAngle(pitchAxis,f.pitch));
   leg.ankle.parent.getWorldQuaternion(q);
   leg.ankle.quaternion.copy(q.invert().multiply(footQ));leg.ankle.updateWorldMatrix(false,true);
  }
  return hipRig.position.y-height;
 };
}

/** Contact-weighted visual overlay; apply after the base pose and before foot IK.
 * The simulator's root, stride, heading, and two foot anchor positions are read-only. */
export function applyGroundedArt(rig,g,idle=null){
 if(!rig?.hips||!g?.valid||!Number.isFinite(g.support))return 0;
 const {support:p,load,lateral:s,forward:f,move:m}=g;
 const i=idle?.weight??0,v=idle?.channel,side=idle?.side??1;
 // Quiet idle shifts sit over fixed anchors instead of moving the actor root.
 const idleBank=i*(v?.[5]??0)*side;
 const idlePitch=i*(v?.[3]??0);
 const h=rig.hips,t=rig.torso?.rotation,head=rig.head?.rotation;
 h.position.x+=C(g.plantX*.19+p*.018-s*.010,-.044,.044)+idleBank*.21;
 h.position.z+=C(g.plantZ*.19+f*.006-load*.012,-.038,.028)-idlePitch*.15;
 h.rotation.x+=f*.013-load*.016-idlePitch*.18;
 h.rotation.y+=p*.073;
 h.rotation.z-=p*.054+s*.053-idleBank*.28;
 if(t){t.x+=f*.021+load*.025;t.y-=p*.148;t.z+=p*.086-s*.025;}
 if(head){head.x-=f*.022+load*.018;head.y+=p*.042;head.z+=s*.052-p*.019;}
 for(const limb of rig.legs??[]){
  const k=limb.s,a=limb.shoulder?.rotation,e=limb.elbow?.rotation;
  if(a){
   a.x+=k*p*(f<-.1?-.23:.26)*m-.086*load;
   a.y+=k*.082*s;
   a.z-=k*(.08*Math.abs(s)+.03*load);
  }
  if(e)e.x-=m*(.095*Math.abs(s)+.076*load+k*p*.068);
 }
 return .019*load+.018*Math.abs(s)+i*(.006*Math.max(0,idle?.breath??0)+.036*Math.abs(idlePitch));
}
