// Scoped isolated measured 90 degree source-transition owner.
// Source row authority is immutable; gameplay remains normal outside admitted source.
export function makeMeasuredTurnOwner(T,marshal,actor,body,base,normal,bank){
 if(bank.schema!=='measured-turn-contact-v1'||bank.modelSHA!=='c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9'||bank.rate!==60||bank.boneNames.length!==53)throw Error('turn identity');
 const by=new Map(),meshes=new Map();marshal.group.traverse(n=>{if(n.isBone){if(by.has(n.name))throw Error('duplicate bone');by.set(n.name,n);}if(n.isSkinnedMesh)meshes.set(n.name,n);});
 const bones=bank.boneNames.map(n=>{const b=by.get(n);if(!b)throw Error('missing '+n);return b;});
 const capture=()=>bones.map(b=>({p:b.position.toArray(),q:b.quaternion.toArray(),s:b.scale.toArray()}));
 const put=pose=>pose.forEach((p,i)=>{bones[i].position.fromArray(p.p);bones[i].quaternion.fromArray(p.q).normalize();bones[i].scale.fromArray(p.s);});
 const diff=(a,b)=>Math.max(...a.map((p,i)=>Math.max(...p.p.map((v,j)=>Math.abs(v-b[i].p[j])),...p.s.map((v,j)=>Math.abs(v-b[i].s[j])),new T.Quaternion(...p.q).normalize().angleTo(new T.Quaternion(...b[i].q).normalize()))));
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const map2=(x,z,a)=>[Math.cos(a)*x+Math.sin(a)*z,-Math.sin(a)*x+Math.cos(a)*z];
 const world=(r,start,origin,yaw)=>{const d=map2(r.root[0]-start.root[0],r.root[1]-start.root[1],yaw);return [origin[0]+d[0],origin[1]+d[1]];};
 const station=(p,start,origin,yaw)=>{const d=map2(p[0]-start.root[0],p[2]-start.root[1],yaw);return [origin[0]+d[0],p[1],origin[1]+d[1]];};
 const seam=(a,b)=>diff(a.pose,b.pose)<=1e-5&&['l','r'].every(k=>{const x=a.contacts[k],y=b.contacts[k];if(x.planted!==y.planted)return false;if(!x.planted)return true;return x.owner&&y.owner&&x.owner.mesh===y.owner.mesh&&x.owner.vertex===y.owner.vertex&&Math.hypot(x.station[0]-a.root[0]-(y.station[0]-b.root[0]),x.station[1]-y.station[1],x.station[2]-a.root[1]-(y.station[2]-b.root[1]))<1e-5;});
 for(const b of bank.branches){
  if(b.turn.length<3||b.egressInitial.length<2||b.egressCycle.length!==61||![-1,1].includes(b.sign)||!seam(b.turn.at(-1),b.egressInitial[0])||!seam(b.egressInitial.at(-1),b.egressCycle[0])||!seam(b.egressCycle.at(-1),b.egressCycle[0])||diff(b.approach.at(-1).pose,b.turn[0].pose)>1e-5)throw Error('turn/egress authority seam');
  for(let i=1;i<b.turn.length;i++){const x=b.turn[i],y=b.turn[i-1];if(Math.hypot(x.root[0]-y.root[0],x.root[1]-y.root[1])*60>2.85+1e-8)throw Error('turn peak');}
  const last=b.turn.at(-1),prev=b.turn.at(-2);if(Math.abs(angle(Math.atan2(last.root[0]-prev.root[0],last.root[1]-prev.root[1]),b.sign*Math.PI/2))>1e-5||Math.abs(angle(last.yaw,b.sign*Math.PI/2))>1e-5)throw Error('turn exit tangent');
 }
 let mode='base',branch=null,incoming=0,desired=0,origin=null,index=0,approachIndex=0,rows=null,pending=null,report='base',cycleCount=0,egressSegment=null;
 function reset(why='reset',seed=true){mode='base';branch=null;pending=null;rows=null;index=0;cycleCount=0;egressSegment=null;base.reset(why,seed);report=why;}
 function cancel(why){mode='legacy';pending=null;rows=null;base.reset('turn unqualified: '+why,false);report='legacy-unqualified: turn '+why;}
 function eligibleInput(s,input,eligible){return eligible&&!input.roll&&!input.commitRegular&&!Number.isFinite(input.faceYaw)&&s.rollTime===null&&Math.abs(Math.hypot(input.x,input.z)-1)<1e-6&&!input.sprint;}
 function forwardInput(input,yaw){return {...input,x:Math.sin(yaw),z:Math.cos(yaw)};}
 function approachAuthority(s,r){const a=base.graphAuthority;if(!a||a.mode!=='moving'||a.profile!=='run'||a.segment!=='cycle'||a.index!==r.cycleIndex||a.phase!==r.key||!a.root||!a.contacts||Math.abs(angle(a.heading,s.heading))>1e-5||Math.hypot(s.x-a.root[0],s.z-a.root[2])>1e-5||Math.hypot(s.vx-Math.sin(a.heading)*2.85,s.vz-Math.cos(a.heading)*2.85)>1e-5||diff(capture(),r.pose)>1e-5)return false;
  if(['l','r'].some(k=>r.contacts[k].planted)){let root=actor;while(root.parent)root=root.parent;root.updateMatrixWorld(true);}
  for(const k of ['l','r']){const x=r.contacts[k],y=a.contacts[k];if(!y||x.planted!==y.planted)return false;if(!x.planted){if(y.station!==null)return false;continue;}if(!x.owner||!x.station||!y.station)return false;const expected=station(x.station,r,[s.x,s.z],s.heading);if(Math.hypot(...expected.map((n,j)=>n-y.station[j]))>1e-5)return false;const mesh=meshes.get(x.owner.mesh);if(!mesh||!Number.isInteger(x.owner.vertex))return false;const p=new T.Vector3();mesh.getVertexPosition(x.owner.vertex,p);p.applyMatrix4(mesh.matrixWorld);if(p.distanceTo(new T.Vector3(...expected))>.012||Math.abs(p.y)>.010)return false;}
  return true;
 }

 function begin(s,b){branch=b;incoming=s.heading;desired=incoming+b.sign*Math.PI/2;origin=[s.x,s.z];rows=b.turn;index=0;mode='turn';base.reset('turn exact source ownership',false);report='measured 90 cut';}
 function beforeStep(s,input,eligible){pending=null;const good=eligibleInput(s,input,eligible),aim=Math.atan2(input.x,input.z);
  if(mode==='legacy'){base.beforeStep(s,input,eligible);return;}
  if(mode==='approach'){if(!good||Math.abs(angle(aim,desired))>1e-6){cancel('approach interrupted');base.beforeStep(s,input,eligible);return;}if(!approachAuthority(s,branch.approach[approachIndex])){cancel('approach lost');base.beforeStep(s,input,eligible);return;}if(approachIndex===branch.approach.length-1){begin(s,branch);}else{const f=forwardInput(input,incoming);base.beforeStep(s,f,eligible);pending={kind:'approach',input:f};return;}}
  if(mode==='base'){
   if(good&&s.naturalAccelEnabled===true&&s.naturalBrakeEnabled===true&&base.graphAuthority?.mode==='moving'&&base.graphAuthority?.profile==='run'&&base.graphAuthority?.segment==='cycle'){for(const b of bank.branches){if(Math.abs(angle(aim,s.heading+b.sign*Math.PI/2))>1e-6)continue;const a=b.approach.findIndex(r=>approachAuthority(s,r));if(a<0)continue;branch=b;incoming=s.heading;desired=incoming+b.sign*Math.PI/2;approachIndex=a;
    if(a===b.approach.length-1){begin(s,b);}else{mode='approach';const f=forwardInput(input,incoming);base.beforeStep(s,f,eligible);pending={kind:'approach',input:f};return;}break;}}
   if(mode==='base'){base.beforeStep(s,input,eligible);return;}
  }
  if(mode==='turn'||mode==='egress'){
   if(!good||Math.abs(angle(aim,desired))>1e-6){cancel('immediate action or direction interruption');base.beforeStep(s,input,eligible);return;}
   if(diff(capture(),rows[index].pose)>1e-5){cancel('pose authority lost');base.beforeStep(s,input,eligible);return;}
   if(mode==='egress'&&index===rows.length-1){rows=branch.egressCycle;index=0;origin=[s.x,s.z];egressSegment='cycle';cycleCount++;}
   const last=rows[index],next=rows[index+1];if(!next){cancel('source endpoint');base.beforeStep(s,input,eligible);return;}const yaw=mode==='turn'?incoming:desired,p=world(last,rows[0],origin,yaw);if(Math.hypot(s.x-p[0],s.z-p[1])>1e-5){cancel('actual root authority lost');base.beforeStep(s,input,eligible);return;}
   pending={kind:mode,row:next,index:index+1,origin:origin.slice(),start:rows[0],yaw,expected:world(next,rows[0],origin,yaw),pre:[s.x,s.z]};return;
  }
 }
 function step(s,input,dt,bounds){
  if(pending?.kind==='approach')return normal.step(s,pending.input,dt,bounds);
  if(pending?.kind!=='turn')return normal.step(s,input,dt,bounds);
  const p=pending;if(Math.abs(dt-1/60)>1e-9||Math.hypot(...p.expected)>bounds){cancel('clock or boundary refused');return normal.step(s,input,dt,bounds);}
  const dx=p.expected[0]-s.x,dz=p.expected[1]-s.z,dist=Math.hypot(dx,dz),speed=dist/dt;
  if(speed>2.85+1e-8){cancel('speed cap refused');return normal.step(s,input,dt,bounds);}
  s.x=p.expected[0];s.z=p.expected[1];s.vx=dx/dt;s.vz=dz/dt;s.heading=p.yaw+p.row.yaw;s.move=Math.max(0,Math.min(1,speed/2.85));s.sprinting=false;s.iFrames=false;s.phase+=dist*(2*Math.PI/1.72);s.stamina=Math.min(200,s.stamina+29*dt);s.naturalBrake=null;s.naturalBrakeBlocked=false;s.naturalAccel=null;
  return {state:s,x:s.x,z:s.z,vx:s.vx,vz:s.vz};
 }
 function apply(s,p){const previous=capture(),aPos=actor.position.clone(),aQ=actor.quaternion.clone(),bPos=body.position.clone(),bQ=body.quaternion.clone(),gPos=marshal.group.position.clone();
  actor.position.set(s.x,0,s.z);actor.rotation.y=p.yaw+p.row.yaw;body.position.set(0,1.04,0);body.quaternion.identity();marshal.group.position.set(0,0,0);put(p.row.pose);let root=actor;while(root.parent)root=root.parent;root.updateMatrixWorld(true);
  for(const k of ['l','r']){const c=p.row.contacts[k];if(!c.planted)continue;const mesh=meshes.get(c.owner?.mesh);let valid=false;if(mesh&&Number.isInteger(c.owner?.vertex)){const a=new T.Vector3();mesh.getVertexPosition(c.owner.vertex,a);a.applyMatrix4(mesh.matrixWorld);const b=new T.Vector3(...station(c.station,p.start,p.origin,p.yaw));valid=a.distanceTo(b)<=.012&&Math.abs(a.y)<=.010;}
   if(!valid){put(previous);actor.position.copy(aPos);actor.quaternion.copy(aQ);body.position.copy(bPos);body.quaternion.copy(bQ);marshal.group.position.copy(gPos);root.updateMatrixWorld(true);return false;}}
  return true;
 }
 function afterStep(s,eligible,seed=false){
  if(mode==='base'||mode==='legacy')return base.afterStep(s,eligible,seed);
  if(!eligible){cancel('context left');return false;}
  if(mode==='approach'){const p=pending;pending=null;const ok=base.afterStep(s,eligible,seed);if(!ok||p?.kind!=='approach'){cancel('approach source refused');return false;}approachIndex++;if(!approachAuthority(s,branch.approach[approachIndex])){cancel('next approach source owner refused');return false;}report='measured turn anticipation '+approachIndex;return true;}
  const p=pending;pending=null;if(!p||p.kind!==mode||Math.hypot(s.x-p.expected[0],s.z-p.expected[1])>1e-5||Math.abs(angle(s.heading,p.yaw+p.row.yaw))>1e-5){cancel('actual collision/root mismatch');return false;}
  const expectedV=mode==='turn'?[(p.expected[0]-p.pre[0])*60,(p.expected[1]-p.pre[1])*60]:[Math.sin(p.yaw)*p.row.speed,Math.cos(p.yaw)*p.row.speed];if(Math.hypot(s.vx-expectedV[0],s.vz-expectedV[1])>1e-5||!apply(s,p)){cancel('actual velocity or boot owner mismatch');return false;}index=p.index;report=mode+' source '+index+(mode==='egress'?' '+egressSegment+' '+cycleCount:'');
  if(mode==='turn'&&index===rows.length-1){mode='egress';rows=branch.egressInitial;index=0;origin=[s.x,s.z];egressSegment='initial';cycleCount=0;}
  return true;
 }
 return {beforeStep,step,afterStep,reset,get status(){return mode==='base'?base.status:report;},get mode(){return mode==='base'?base.mode:mode;},get phase(){return mode==='base'?base.phase:index;},get cycles(){return cycleCount;},get branch(){return branch?.source??null;}};
}
