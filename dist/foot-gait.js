import {TOP_SPEED} from './motion.js';
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>t*t*(3-2*t);
// Normalized observed root pace, not joystick intent: a blocked player
// settles to idle. Overlapping continuous walk/jog/run palette.
export function locomotionBlend(pace){
 const jog=smooth(C((pace-.28)/.27,0,1)),run=smooth(C((pace-.62)/.28,0,1));
 return {walk:1-jog,jog:jog*(1-run),run:jog*run};
}
// Continuous angular velocity, with short acceleration/deceleration ramps
// to limit the peak speed of a wide crossover arc instead of a midstep whip.
const arcPhase=t=>t<.16?t*t/.2688:t>.84?1-(1-t)*(1-t)/.2688:(t-.08)/.84;
const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
// Praetor's armoured boot extents in its ankle-local coordinates, with
// 2mm mesh allowance and 4mm separating margin (Standard and Ultra match).
const bootExtent=(yaw,pitch,x,z)=>{
 const cy=Math.cos(yaw),sy=Math.sin(yaw),side=x*cy-z*sy,fore=x*sy+z*cy;
 const sin=Math.sin(pitch),cos=Math.cos(pitch);
 const back=.154*cos-Math.min(-.165*sin,.054*sin),front=.240*cos+Math.max(-.165*sin,.054*sin);
 return Math.abs(side)*.126+Math.abs(fore)*(fore>=0?front:back);
};
export function separatingDistance(supportYaw,swingYaw,theta,pitch=0,supportPitch=0){
 const x=Math.cos(theta),z=Math.sin(theta);
 return bootExtent(supportYaw,supportPitch,x,z)+bootExtent(swingYaw,pitch,-x,-z)+.004;
}
const neutral=(foot,root)=>{
 const c=Math.cos(root.heading),s=Math.sin(root.heading);
 return {x:root.x+foot.side*.172*c+.032*s,z:root.z-foot.side*.172*s+.032*c};
};
export function makeGait({extendedRun=false}={}){
 const feet=[-1,1].map(side=>({side,x:0,y:0,z:0,yaw:0,age:0,startX:0,startZ:0,endX:0,endZ:0,startYaw:0,endYaw:0,swing:0,duration:0,plant:0,pitch:0,drive:0,runStyle:0,sprintStyle:0,sprintTurn:0,arcStart:0,arcEnd:0,poseU:0,phaseBias:0,phaseStart:0,phaseDirection:1,pathLength:0,pathX:0,pathZ:0,pathYaw:0,pathArc:0,path:new Float32Array(9)}));
 const swingPoint={x:0,y:0,z:0,yaw:0,pitch:0};
 const g={feet,active:null,travel:0,move:0,stride:0,contactPhase:Math.PI,impulse:0,landings:0,valid:false,generation:0,next:1,dx:0,dz:0,support:0,load:0,lateral:0,forward:0,plantX:0,plantZ:0,lastHeading:0,lastSpeed:0,directionChange:0,agility:0,carryPace:0,carryThreat:0,sprintPace:0,sprinting:false,extendedRun};
 function reset(root){
  // A new contact epoch invalidates presentation anchors retained before
  // a roll, respawn or explicit reset, even if rendering skipped the cut.
  g.generation++;g.contactPhase=Math.PI;
  for(const f of feet){const n=neutral(f,root);f.x=n.x;f.z=n.z;f.y=0;f.pitch=0;f.runStyle=f.sprintStyle=f.sprintTurn=0;f.yaw=root.heading;f.swing=0;f.poseU=0;f.pathLength=0;f.age=0;f.plant++;}
  g.active=null;g.valid=true;g.move=0;g.dx=g.dz=0;g.impulse=0;g.lastHeading=root.heading;g.agility=0;g.lastSpeed=0;g.directionChange=0;g.carryPace=g.carryThreat=g.sprintPace=0;g.sprinting=false;g.next=1;g.support=g.load=g.lateral=g.forward=g.plantX=g.plantZ=0;
 }
 function safeEndpoint(f,root,initial=false){
  const support=feet.find(x=>x!==f),ex=f.endX-support.x,ez=f.endZ-support.z,len=Math.hypot(ex,ez);
  const yaw=root.heading,ux=len>.001?ex/len:f.side*Math.cos(yaw),uz=len>.001?ez/len:-f.side*Math.sin(yaw);
  const candidate=Math.atan2(uz,ux),limit=2.4+.62*Math.max(f.sprintStyle??0,.65*(f.sprintTurn??0)),target=f.arcStart+C(wrap(candidate-f.arcStart),-limit,limit);
  f.arcEnd=initial?target:f.arcEnd+C(target-f.arcEnd,-.055,.055);
  const required=separatingDistance(support.yaw,f.endYaw,f.arcEnd);
  const r=Math.max(required,len);
  f.endX=support.x+Math.cos(f.arcEnd)*r;f.endZ=support.z+Math.sin(f.arcEnd)*r;
 }
 // Arc-length retiming distributes swing speed over the physical curve.
 // The table is rebuilt only at authored liftoff or when the airborne
 // endpoint is corrected, never while a boot is a plant.
 function pathPoint(f,support,q,out){
  const run=f.runStyle??0,sprint=f.sprintStyle??0,u=smooth(q),crest=(f.drive<-.25?.56:.43)*(1-run)+.34*run-.045*sprint;
  const lift=q<crest?smooth(q/crest):1-smooth((q-crest)/(1-crest));
  // A running boot first tucks its heel under the advancing knee, then
  // extends toward the next contact; its toes point down in recovery and
  // rise before touchdown. Keep the lateral pivot/reversal path intact.
  const oldPitch=(q<.48?-.32:.20)*Math.sin(Math.PI*(q<.48?q/.48:(q-.48)/.52))*Math.abs(f.drive);
  const runPitch=q<.62?(.73+.17*sprint)*Math.sin(Math.PI*q/.62):-(.28+.045*sprint)*Math.sin(Math.PI*(q-.62)/.38);
  out.y=lift*f.height;
  out.pitch=C(oldPitch*(1-run)+runPitch*run,-out.y/.31,out.y/.31);
  out.yaw=f.startYaw+wrap(f.endYaw-f.startYaw)*u;
  const dx=f.startX+(f.endX-f.startX)*u-support.x,dz=f.startZ+(f.endZ-f.startZ)*u-support.z;
  const r=Math.hypot(dx,dz),theta=f.arcStart+(f.arcEnd-f.arcStart)*arcPhase(q);
  const safeR=Math.max(r,separatingDistance(support.yaw,out.yaw,theta,out.pitch));
  let bx=Math.cos(theta)*safeR,bz=Math.sin(theta)*safeR;
  if(run>.0001){
   // Direct fore/aft recovery inside its same-side sagittal lane, instead
   // of circling the stance shoe. Preserve a real separating axis for
   // both oriented boot boxes; when not separated use the original radial
   // conservative envelope to resolve a genuine crossing.
   bx+=(dx-bx)*run;bz+=(dz-bz)*run;
   const angle=Math.atan2(bz,bx),length=Math.hypot(bx,bz),rr=Math.max(length,separatingDistance(support.yaw,out.yaw,angle,out.pitch));
   bx=Math.cos(angle)*rr;bz=Math.sin(angle)*rr;
  }
  out.x=support.x+bx;out.z=support.z+bz;
 }
 function rebuildPath(f){
  const support=feet.find(x=>x!==f),path=f.path;
  let x=f.startX,y=0,z=f.startZ,total=0;path[0]=0;
  for(let i=1;i<path.length;i++){
   pathPoint(f,support,i/(path.length-1),swingPoint);
   total+=Math.hypot(swingPoint.x-x,swingPoint.y-y,swingPoint.z-z);path[i]=total;
   x=swingPoint.x;y=swingPoint.y;z=swingPoint.z;
  }
  f.pathLength=total;f.pathX=f.endX;f.pathZ=f.endZ;f.pathYaw=f.endYaw;f.pathArc=f.arcEnd;
 }
 function pathPhase(f){
  if(f.swing>=1)return 1;
  const path=f.path,d=arcPhase(f.swing)*f.pathLength;
  if(d<=0||f.pathLength<1e-5)return f.swing;
  for(let i=1;i<path.length;i++)if(path[i]>=d)return Math.max(f.poseU,(i-1+C((d-path[i-1])/Math.max(1e-6,path[i]-path[i-1]),0,1))/(path.length-1));
  return 1;
 }
 function step(root,dt,dx,dz,rolling=false,engaged=false,bounds=17,sprinting=false){
  if(rolling){g.valid=false;g.active=null;g.impulse=g.sprintPace=0;g.sprinting=false;return;}
  if(!g.valid)reset(root);
  const distance=Math.hypot(dx,dz),speed=distance/Math.max(dt,.001),moving=speed>.045;
  const turnSpeed=Math.abs(wrap(root.heading-(g.lastHeading??root.heading)))/Math.max(dt,.001);g.lastHeading=root.heading;
  const turnUrgency=C(turnSpeed*.26,0,1);
  const reversal=moving&&g.move>.12?C((1-(dx*g.dx+dz*g.dz)/distance)*2.5,0,1):0;
  const acceleration=C((speed-(g.lastSpeed??speed))/Math.max(dt,.001)/8,0,1);g.lastSpeed=speed;
  // Retain directional reversal (not acceleration-only) briefly so an
  // overextended planted support can hand off during a sharp travel turn.
  g.directionChange=Math.max(reversal,g.directionChange*Math.exp(-dt*2));
  g.agility=Math.max(turnUrgency,reversal,acceleration,(g.agility??0)*Math.exp(-dt*3));
  const agility=g.agility;
  const forward=moving?(dx*Math.sin(root.heading)+dz*Math.cos(root.heading))/distance:0;
  const side=moving?Math.abs(dx*Math.cos(root.heading)-dz*Math.sin(root.heading))/distance:0;
  // Backpedal and lateral travel need shorter support exchanges than
  // forward running; do not turn every direction into the same long stride.
  const rhythm=Math.max(agility,C(-forward,0,1)*.58,side*.31);
  // Match step distance to observed root travel, without changing speed.
  // A steady forward gait has room to swing longer. Brief starts, sharp
  // turns, reversals and combat strafes retain the proven short rhythm.
  const clearance=Number.isFinite(bounds)?C((bounds-Math.hypot(root.x,root.z)-1.3)/0.8,0,1):1;
  const spacious=C((forward-.55)/.45,0,1)*C(1-agility*1.8,0,1)*clearance;
  const extended=extendedRun?spacious*locomotionBlend(C(speed/TOP_SPEED,0,1)).run:0;
  g.sprinting=!!sprinting&&moving;
  const sprintSpeed=g.sprinting?smooth(C((speed/TOP_SPEED-.85)/.40,0,1)):0;
  const sprintStyle=spacious*sprintSpeed,sprintTurn=sprintSpeed*C(side/.8,0,1)*(1-.3*agility);
  g.sprintPace+=(sprintSpeed-g.sprintPace)*(1-Math.exp(-dt*(g.sprinting?9:13)));
  // A sprint is not just a faster run animation: slightly larger contacts
  // alternate at a higher cadence while the planted IK remains authoritative.
  const strideMul=1+.48*spacious*C(speed/2,0,1)+.25*extended+.10*sprintStyle;
  const baseDuration=(.30-speed*.043)*(1-rhythm)+(.20-speed*.029)*rhythm;
  const durationCap=.27+.07*spacious+.04*extended;
  const paceDuration=C(baseDuration*strideMul*(1-.12*sprintTurn),.11-.015*sprintTurn,durationCap);
  g.travel+=distance;g.stride+=distance*(Math.PI*2/1.43);
  const observedPace=C(speed/TOP_SPEED,0,1);g.move+=(observedPace-g.move)*(1-Math.exp(-dt*13));
  // Presentation-only carry filters: gameplay movement and step clocks are unchanged.
  g.carryPace+=(observedPace-g.carryPace)*(1-Math.exp(-dt*5.4));g.carryThreat+=((engaged?1:0)-g.carryThreat)*(1-Math.exp(-dt*6.8));
  if(moving){g.dx=dx/distance;g.dz=dz/distance;}
  g.impulse*=Math.exp(-dt*13);
  for(const f of feet)f.age+=dt;
  if(g.active){
   const f=g.active;
   // Retarget airborne feet only, during the first 2/3 of the swing.
   // Bounded endpoint correction follows the observed turn/reversal without
   // dragging the previously planted stance foot or changing actor motion.
   // A step started during a slow commitment cannot monopolize the
   // next support transfer once movement accelerates after recovery.
   if(moving){
    const fixed=feet.find(x=>x!==f),distanceToSupport=Math.hypot(fixed.x-root.x,fixed.z-root.z);
    const urgent=C((distanceToSupport-(.52+.04*spacious+.10*extended+.025*sprintStyle-.055*sprintTurn))/.20,0,1);
    const correction=C((g.directionChange-.005)/.04,0,1)*C((distanceToSupport-.40)/.16,0,1);
    const planned=C(baseDuration*strideMul*(1-.12*sprintTurn)*(1-Math.max(urgent*.25,correction*.85)),.095,durationCap);
    f.duration=Math.min(f.duration,Math.max(planned,f.duration-dt*(.9+correction*.4)));}
   if(f.swing<.68&&agility>.02&&moving){
    const remaining=Math.max(0,(1-f.swing)*f.duration),n=neutral(f,root),lead=C(speed*(remaining+.035),.035,.33);
    const blend=(1-Math.exp(-dt*10))*agility*(1-smooth(C((f.swing-.44)/.24,0,1)));
    const wantX=n.x+g.dx*lead,wantZ=n.z+g.dz*lead;
    const ex=wantX-f.endX,ez=wantZ-f.endZ,ed=Math.hypot(ex,ez),max=dt*2.5;
    const k=ed>max?Math.min(blend,max/ed):blend;
    f.endX+=ex*k;f.endZ+=ez*k;f.endYaw+=wrap(root.heading-f.endYaw)*blend;safeEndpoint(f,root);
    if(Math.hypot(f.endX-f.pathX,f.endZ-f.pathZ)>.018||Math.abs(wrap(f.endYaw-f.pathYaw))>.04||Math.abs(f.arcEnd-f.pathArc)>.04)rebuildPath(f);
   }
   // Long corrective arcs need a duration floor proportional to path length,
   // preventing a rapid pivot from whipping the boot through the air.
   f.swing=C(f.swing+dt/Math.max(f.duration,f.pathLength>.9?f.pathLength/(8+1.8*(f.sprintStyle??0)+3.8*(f.sprintTurn??0)):0),0,1);
   f.poseU=pathPhase(f);pathPoint(f,feet.find(x=>x!==f),f.poseU,f);
   const u=f.poseU,target=f.phaseStart+f.phaseDirection*Math.PI*u+f.phaseBias*(1-smooth(u));
   // Prop-swing phase follows the actual airborne boot. It has no
   // authority over actors, feet, attacks or resource clocks.
   g.contactPhase+=C(wrap(target-g.contactPhase),-dt*22,dt*22);
   if(f.swing>=1){f.y=f.pitch=0;f.age=0;f.plant++;g.active=null;g.next=-f.side;g.impulse=moving?C(speed*.30,.28,1):.20;g.landings++;}
  }
  if(!g.active){
   const candidates=feet.map(f=>{const n=neutral(f,root);const d=Math.hypot(f.x-n.x,f.z-n.z);return {f,n,d,turn:Math.abs(wrap(root.heading-f.yaw))};})
      .sort((a,b)=>(b.d+(b.f.side===g.next?.035:0))-(a.d+(a.f.side===g.next?.035:0)));
   const m=candidates[0],threshold=moving?C((.100+speed*.045)*(1-rhythm)+(.072+speed*.026-.025)*rhythm,.06,.23):.125;
   if(m.d>threshold||m.turn>.62){
    // Predict the landing relative to the advancing root, not its present
    // position. The modest additional forward plant lets the root pass over
    // a real planted contact rather than landing beside/behind the chassis.
    const f=m.f;const runStyle=spacious*locomotionBlend(C(speed/TOP_SPEED,0,1)).run;let lead=moving?C(speed*((.172-rhythm*.06)*(1-spacious)+paceDuration*(1.26+.30*extended+.10*sprintStyle)*spacious)+.065*runStyle+.055*sprintTurn,.045,.49+.36*spacious+.065*runStyle+.35*extended+.10*sprintStyle+.11*sprintTurn):0;
    // On approach to a hard arena boundary, the root cannot advance the
    // full predicted distance. Limit a long forward plant to the available
    // travel plus a modest terminal lead, without moving the planted support.
    if(moving&&spacious>.001&&Number.isFinite(bounds)){
     const dot=root.x*g.dx+root.z*g.dz,edge=-dot+Math.sqrt(Math.max(0,dot*dot+bounds*bounds-root.x*root.x-root.z*root.z));
     if(edge>=0&&dot>0)lead=Math.min(lead,Math.max(.045,edge+.16));
    }
    f.duration=moving?paceDuration:C(.22-agility*.05,.15,.22);
    f.startX=f.x;f.startZ=f.z;f.startYaw=f.yaw;
    f.endX=m.n.x+g.dx*lead;f.endZ=m.n.z+g.dz*lead;f.endYaw=root.heading;f.sprintStyle=moving?sprintStyle:0;f.sprintTurn=moving?sprintTurn:0;
    const support=feet.find(x=>x!==f);f.arcStart=Math.atan2(f.startZ-support.z,f.startX-support.x);f.arcEnd=f.arcStart;safeEndpoint(f,root,true);
    f.drive=g.dx*Math.sin(root.heading)+g.dz*Math.cos(root.heading);
    // Larger knee/ankle clearance at run speed, modest lift at walk.
    // Never exaggerate evasive footwork or sharp turns.
    const pace=locomotionBlend(C(speed/TOP_SPEED,0,1));
    f.runStyle=moving?runStyle:0;f.sprintStyle=moving?sprintStyle:0;
    f.height=moving?C(.055+speed*.024+spacious*(.010*pace.jog+.024*pace.run)+.100*f.runStyle+.035*f.sprintStyle+.020*f.sprintTurn,.065,.26+.055*f.sprintStyle):.065;
    f.swing=0;f.poseU=0;
    const canonical=f.side>0?Math.PI:0,near=wrap(g.contactPhase-canonical),far=wrap(g.contactPhase-(canonical+Math.PI));
    // A corrective repeat of the same boot can traverse its half-wave
    // backward from the nearer endpoint; never jump the arm pose by π.
    const reverse=Math.abs(far)<Math.abs(near);
    f.phaseStart=canonical+(reverse?Math.PI:0);f.phaseDirection=reverse?-1:1;f.phaseBias=reverse?far:near;
    rebuildPath(f);g.active=f;
   }
  }
  const c=Math.cos(root.heading),s=Math.sin(root.heading);
  const a=1-Math.exp(-dt*15), weight=moving?1:.46;
  const u=g.active?.poseU??0, shift=g.active?-g.active.side*Math.sin(Math.PI*u)*weight:0;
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
 const q=new T.Quaternion(), footQ=new T.Quaternion(), pitchQ=new T.Quaternion(), pelvisTurn=new T.Quaternion(),inversePelvisTurn=new T.Quaternion(), up=new T.Vector3(0,1,0), pitchAxis=new T.Vector3(1,0,0);
 const reach=T.MathUtils;
 const hipRig=rig.hips;
 const rootOfRig=hipRig.parent;
 function orient(node,child,dest,swivel=false){
  node.parent.worldToLocal(local.copy(dest));local.sub(node.position).normalize();
  if(swivel)local.applyQuaternion(inversePelvisTurn);
  rest.copy(child.position).normalize();node.quaternion.setFromUnitVectors(rest,local);
  if(swivel)node.quaternion.premultiply(pelvisTurn);
  node.updateWorldMatrix(false,true);
 }
 return function solve(g,heading,crouch=0){
  if(!g.valid||!rootOfRig)return;
  let legHeading=heading,swiveling=false;
  // The robot's lower socket carriage can turn under the rigid upper
  // and hip shell. Keep terminal armor and weapon clearance unrotated;
  // only the actual leg sockets and bend plane follow planted footprints.
  // The normal pose restores authored socket positions for roll/preview.
  const articulated=rig.legs.every(l=>l.hipSocketRest);
  if(articulated)for(const leg of rig.legs)leg.thigh.position.copy(leg.hipSocketRest);
  if(!g.profile&&articulated){
   const left=g.feet.find(f=>f.side<0),right=g.feet.find(f=>f.side>0);
   if(left&&right){
    const dx=right.x-left.x,dz=right.z-left.z,c=Math.cos(heading),s=Math.sin(heading);
    const error=Math.atan2(-(dx*s+dz*c),dx*c-dz*s);
    // Sharper changes in footprint bearing require more lower articulation;
    // retain mild torso/counterstep intent during ordinary walking.
    const pivotUrgency=C(g.agility??(g.contact==='gait turnover'?.92:0),0,1);
    const stationaryPivot=pivotUrgency*C(1-(g.move??0)/.35,0,1);
    const yaw=error-(1-.72*pivotUrgency)*(1-.85*stationaryPivot)*Math.sin(error);
    if(Math.abs(yaw)>1e-5){
     pelvisTurn.setFromAxisAngle(up,yaw);inversePelvisTurn.copy(pelvisTurn).invert();
     // Confine the sockets to the real chassis depth, keeping the
     // junction seated even at a roughly sideways lower chassis.
     const seat=.023*Math.abs(Math.sin(yaw));
     for(const leg of rig.legs){
      leg.thigh.position.applyQuaternion(pelvisTurn);
      leg.thigh.position.z*=.68;leg.thigh.position.y+=seat;
     }
     legHeading+=yaw;swiveling=true;
    }
   }
  }
  // Measure reach using the real standing joint chain and lower the hip only when necessary.
  // Three.js r180 getWorldPosition/worldToLocal update their own ancestor
  // chains. Do not walk the entire roster hierarchy twice before IK.
  rootOfRig.updateWorldMatrix(true,false);
  let safe=1.061;
  for(const leg of rig.legs){
   const f=g.feet.find(x=>x.side===leg.s);if(!f)continue;
   leg.thigh.getWorldPosition(start);
   const h=Math.hypot(start.x-f.x,start.z-f.z),l=leg.knee.position.length()+leg.ankle.position.length()-.020;
   const y=Math.sqrt(Math.max(l*l-h*h,.25))+f.y+.163;
   safe=Math.min(safe,hipRig.position.y+y-start.y);
  }
  // A locked lateral sprint needs a compact, lower athletic stance so
  // the human retargeted leg can cross without stretching its planted or
  // airborne sole. The same driver correction feeds the prop IK.
  const sprintCrouch=.045*C(g.sprintPace??0,0,1)*Math.abs(g.lateral??0);
  const height=C(safe-.024*g.move-sprintCrouch,.76-sprintCrouch,1.061);
  hipRig.position.y=C(height-C(crouch,0,.12),.76-sprintCrouch,1.061);
  rootOfRig.updateWorldMatrix(true,false);
  for(const leg of rig.legs){
   const f=g.feet.find(x=>x.side===leg.s);if(!f)continue;
   const a=leg.knee.position.length(),b=leg.ankle.position.length();
   leg.thigh.getWorldPosition(start);end.set(f.x,.163+f.y,f.z);
   axis.copy(end).sub(start);const raw=axis.length();
   if(raw<.001)continue;
   const d=reach.clamp(raw,.055,a+b-.006);axis.multiplyScalar(1/raw);
   pole.set(Math.sin(legHeading),.045,Math.cos(legHeading));side.copy(pole).addScaledVector(axis,-pole.dot(axis));
   if(side.lengthSq()<.005)side.set(Math.cos(legHeading),0,-Math.sin(legHeading)).addScaledVector(axis,-(Math.cos(legHeading)*axis.x-Math.sin(legHeading)*axis.z));
   side.normalize();
   const along=(a*a-b*b+d*d)/(2*d);
   joint.copy(start).addScaledVector(axis,along).addScaledVector(side,Math.sqrt(Math.max(0,a*a-along*along)));
   point.copy(start).addScaledVector(axis,d);
   orient(leg.thigh,leg.knee,joint,swiveling);orient(leg.knee,leg.ankle,point);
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
 const {jog,run}=locomotionBlend(g.carryPace??m);
 const advance=C(f/Math.max(.001,m),0,1)*(1-C(g.agility??0,0,1)),strideEnergy=advance*(jog*.35+run),extendedLean=g.extendedRun?advance*run:0;
 const sprint=C(g.sprintPace??0,0,1)*(1-C(g.agility??0,0,1)*.70),drive=sprint*C(f/Math.max(.10,m),-.30,1),cross=sprint*s;
 // Run has more torso drive and counter-rotation, but retains an upright
 // chest and balanced center of mass; actual weapon grip is solved later.

 h.position.x+=C(g.plantX*.19+p*.018-s*.010,-.044,.044)+idleBank*.21;
 h.position.z+=C(g.plantZ*.19+f*.006-load*.012,-.038,.028)-idlePitch*.15;
 h.rotation.x+=f*.013-load*.016-idlePitch*.18+strideEnergy*.009+extendedLean*.020+drive*.035;
 h.rotation.y+=p*.073;
 h.rotation.z-=p*.054+s*.053-idleBank*.28+cross*.025;
 if(t){t.x+=f*.021+load*.025+strideEnergy*.027+extendedLean*.090+drive*.14;t.y-=p*(.148+.06*strideEnergy+.035*sprint);t.z+=p*.086-s*.025-cross*.105;}
 if(head){head.x-=f*.022+load*.018+strideEnergy*.023+extendedLean*.010+drive*.035;head.y+=p*.042;head.z+=s*.052-p*.019;}
 for(const limb of rig.legs??[]){
  const k=limb.s,a=limb.shoulder?.rotation,e=limb.elbow?.rotation;
  if(a){
   a.x+=k*p*(f<-.1?-.23:.26-.48*strideEnergy)*m-.086*load+k*p*-.21*sprint;
   a.y+=k*.082*s;
   a.z-=k*(.08*Math.abs(s)+.03*load);
  }
  if(e)e.x-=m*(.095*Math.abs(s)+.076*load+k*p*.068+strideEnergy*(.20+k*p*.14)+sprint*(.085+k*p*.055));
 }
 return .019*load*(1-.65*strideEnergy-.16*sprint)+.018*Math.abs(s)+i*(.006*Math.max(0,idle?.breath??0)+.036*Math.abs(idlePitch));
}
