/** Marshal V12 optional presentation-only corrective layer.
 * Authored V9 cloak morphs retained byte-exact in V12 source/packed runtime.
 * Does not mutate positions, bones outside the imported head, skin weights,
 * driver state, hit checks, weapon/hand sockets, locomotion or armor sizing.
 * Neutral-collar envelope is a conservative isolated local-head diagnostic;
 * arbitrary gameplay poses and user-resized armor still require clearance QA.
 */
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function makeMarshalFitCorrectives(T,source,{headAngleDeg=6,fullStride=.32,startStride=.035}={}){
 if(!source?.traverse||!Number.isFinite(headAngleDeg)||headAngleDeg<0||headAngleDeg>15||!Number.isFinite(fullStride)||fullStride<=startStride||startStride<0)throw Error('Invalid Marshal fit corrective arguments');
 const by=new Map(),morphs=[];
 source.traverse(n=>{
  if(n.isBone)by.set(n.name,n);
  const d=n.morphTargetDictionary,a=n.morphTargetInfluences;
  if(!d||!a)return;
  const R=d.CloakStride_R,L=d.CloakStride_L,C=d.CloakCrouch;
  if([R,L,C].every(i=>Number.isInteger(i)&&i>=0&&i<a.length))morphs.push({mesh:n,R,L,C});
 });
 const head=by.get('head'),neck=by.get('neck_01'),l=by.get('foot_l'),r=by.get('foot_r'),pelvis=by.get('pelvis'),chest=by.get('spine_03');
 if([head,neck,l,r,pelvis,chest].some(x=>!x))throw Error('Marshal fit corrective bones missing');
 source.updateWorldMatrix(true,true);
 const rest=head.quaternion.clone(),scratchQ=new T.Quaternion(),inv=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),maxRad=headAngleDeg*Math.PI/180;
 function local(bone,out){return bone.getWorldPosition(out).applyMatrix4(inv);}
 inv.copy(source.matrixWorld).invert();
 const restPelvisY=local(pelvis,p).y;
 const restTorso=local(chest,q).sub(p).normalize().y;
 let enabled=true;
 const stats={samples:0,headClamped:0,maxRequestedHeadAngleDeg:0,maxAppliedHeadAngleDeg:0,cloakPrimitives:morphs.length,activeStrideR:0,activeStrideL:0,activeCrouch:0};
 function weights(R,L,C){
  // Authored slots are independent posterior corrections. Keep mutually
  // exclusive strides; crouch slot is an exact zero-delta authoring marker.
  for(const m of morphs){m.mesh.morphTargetInfluences[m.R]=R;m.mesh.morphTargetInfluences[m.L]=L;m.mesh.morphTargetInfluences[m.C]=C;}
  stats.activeStrideR=R;stats.activeStrideL=L;stats.activeCrouch=C;
 }
 function update(){
  if(!enabled){weights(0,0,0);return;}
  // Post-adapter local rotation: arbitrary-axis cap rather than accumulating
  // independent Euler limits. Rest head orientation and all other bones unchanged.
  const requested=rest.angleTo(head.quaternion);
  if(Number.isFinite(requested)){
   stats.maxRequestedHeadAngleDeg=Math.max(stats.maxRequestedHeadAngleDeg,requested*180/Math.PI);
   if(requested>maxRad+1e-8){
    scratchQ.copy(head.quaternion);head.quaternion.copy(rest).slerp(scratchQ,maxRad/requested).normalize();
    head.updateWorldMatrix(false,true);stats.headClamped++;
   }
   stats.maxAppliedHeadAngleDeg=Math.max(stats.maxAppliedHeadAngleDeg,rest.angleTo(head.quaternion)*180/Math.PI);
  }
  source.updateWorldMatrix(true,false);inv.copy(source.matrixWorld).invert();
  local(l,a);local(r,b);
  local(pelvis,p);local(chest,q);const drop=restPelvisY-p.y,up=q.sub(p).normalize().y;
  // Body-space z+ is front in glTF. Left leads => right trails; right leads => left trails.
  const diff=a.z-b.z;
  const uprightGate=smooth((up-.50)/Math.max(.15,restTorso-.50));
  // Do not amplify authored stride posterior morph on deeply compressed or rolled body.
  const compressionGate=1-smooth((drop-.22)/.21);
  const gate=uprightGate*compressionGate;
  const stride=Math.sqrt(smooth((Math.abs(diff)-startStride)/(fullStride-startStride)))*gate;
  const crouch=smooth((drop-.08)/.20)*uprightGate;
  weights(diff>0?stride:0,diff<0?stride:0,crouch);
  stats.samples++;
 }
 function reset(){weights(0,0,0);}
 function setEnabled(value){enabled=!!value;if(!enabled)reset();}
 return {update,reset,setEnabled,stats,headAngleDeg};
}
