// Original machine silhouettes and fixed-commitment display.
// See research/foundry-combat-design.md: show gather/commit/settle on a machine
// part, and never rely on the floor cue alone in first person.
import {sampleMachineMotion} from './forge-machines.js';
import {sampleEnemyPose} from './enemy-motion.js';
import {sampleSignature,sampleSignatureFeet} from './machine-signature.js';
const PI = Math.PI, STEPS = 128;
const EDGE_CORNERS=[[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]];
// CSS-pixel widths: use the renderer's logical viewport, never its back buffer.
export const WARNING_EDGE = Object.freeze({core:1.1,key:2.4,outer:3.0});
const edgeVertex = `
attribute vec3 edgeOther;
attribute vec2 edgeCorner;
uniform vec2 edgeViewport;
uniform vec3 edgeWidths;
varying float edgeSide;
void main(){
 vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.);
 vec4 b=projectionMatrix*modelViewMatrix*vec4(edgeOther,1.);
 float nearA=a.z+a.w, nearB=b.z+b.w;
 edgeSide=edgeCorner.x;
 if(nearA<0. && nearB<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(nearA<0.)a=mix(a,b,nearA/(nearA-nearB));
 if(nearB<0.)b=mix(b,a,clamp(nearB/(nearB-(a.z+a.w)),0.,1.));
 vec2 d=(b.xy/max(b.w,.00001)-a.xy/max(a.w,.00001))*edgeViewport;
 float l=max(length(d),.001);
 vec2 normal=vec2(-d.y,d.x)/l;
 a.xy+=(normal*edgeCorner.x*edgeCorner.y)*(edgeWidths.z*2./edgeViewport)*a.w;
 gl_Position=a;
}
`;
const edgeFragment = `
uniform vec3 edgeColor;
uniform vec3 edgeWidths;
uniform float edgeOpacity;
varying float edgeSide;
void main(){
 float p=abs(edgeSide)*edgeWidths.z;
 float key=1.-smoothstep(edgeWidths.y,edgeWidths.z,p);
 float core=1.-smoothstep(edgeWidths.x-.35,edgeWidths.x+.45,p);
 gl_FragColor=vec4(mix(vec3(.007,.010,.019),edgeColor,core),key*edgeOpacity);
 #include <colorspace_fragment>
}
`;
const SHAPES = Object.freeze({
  bellrook: {arm:'rook', socket:'head', anchor:[0,-.09,.36], pivot:[0,0,0], scale:.83, h:2.30, color:0xfad384},
  kilnback: {arm:'kilnback', socket:'body', anchor:[0,1.23,.71], pivot:[0,1.08,0], h:1.81, color:0xffb57c},
  loomstalker: {arm:'loomstalker', socket:'body', anchor:[0,1.18,.70], pivot:[0,1.11,0], h:1.97, color:0xd5ead1},
  trunnion: {arm:'trunnion', socket:'body', anchor:[0,.56,.94], pivot:[0,.47,0], h:1.27, color:0xf9d392},
  lanternray: {arm:'ray', socket:'ventral_sensor', anchor:[0,-.04,.22], pivot:[0,1.06,0], h:1.75, color:0xc5f0ff},
});
const clamp = n=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
const smooth = n=>{n=clamp(n);return n*n*(3-2*n);};
const setXYZ = (a,i,x,y,z)=>{a[i++]=x;a[i++]=y;a[i++]=z;return i;};
/** Ray on the gameplay footprint; positive theta is local +X, +Z is forward. */
export function footprintRadius(move,theta){
  const lateral=Math.abs(Math.sin(theta));
  return Math.min(move.range, move.width>0 && lateral>1e-9 ? move.width/lateral : Infinity);
}

export function makeCombatMobs(T,scene,opponents,createArmament){
  let state=null,drawnMove=null;
  const stencil=new T.Group();
  stencil.name='Combat cue: authored footprint';
  stencil.visible=false;
  scene.add(stencil);
  const makeGeometry=(count)=>{
    const g=new T.BufferGeometry(),p=new Float32Array(count*3);
    g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
    return [g,p];
  };
  const [fillGeo,fillPoints]=makeGeometry(STEPS*6);
  const borderPoints=new Float32Array((STEPS*4+4)*3);
  const [borderGeo,borderVertices]=makeGeometry((STEPS*2+2)*6);
  const borderOther=new Float32Array(borderVertices.length),borderCorners=new Float32Array(borderVertices.length/3*2);
  borderGeo.setAttribute('edgeOther',new T.BufferAttribute(borderOther,3).setUsage(T.DynamicDrawUsage));
  borderGeo.setAttribute('edgeCorner',new T.BufferAttribute(borderCorners,2).setUsage(T.DynamicDrawUsage));
  const edgeViewport=new T.Vector4(),edgeSize=new T.Vector2();
  const borderUniforms={edgeViewport:{value:new T.Vector2(390,844)},edgeWidths:{value:new T.Vector3(WARNING_EDGE.core,WARNING_EDGE.key,WARNING_EDGE.outer)},edgeColor:{value:new T.Color(0xffdf8b)},edgeOpacity:{value:.8}};
  const fillMat=new T.MeshBasicMaterial({color:0xffad5d,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.13,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const borderMat=new T.ShaderMaterial({uniforms:borderUniforms,vertexShader:edgeVertex,fragmentShader:edgeFragment,
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true});
  const fill=new T.Mesh(fillGeo,fillMat), border=new T.Mesh(borderGeo,borderMat);
  border.onBeforeRender=renderer=>{
    if(typeof renderer.getViewport==='function'){
      renderer.getViewport(edgeViewport);
      borderUniforms.edgeViewport.value.set(Math.max(1,edgeViewport.z),Math.max(1,edgeViewport.w));
    }else if(typeof renderer.getSize==='function'){
      renderer.getSize(edgeSize);borderUniforms.edgeViewport.value.set(Math.max(1,edgeSize.x),Math.max(1,edgeSize.y));
    }
  };
  fill.frustumCulled=border.frustumCulled=false;
  fill.renderOrder=5; border.renderOrder=6;
  stencil.add(fill,border);

  // Broad, high-mounted split halo points to the machine even when the floor is
  // outside first-person FOV. Normal depth testing preserves occlusion.
  const haloMat=new T.MeshBasicMaterial({color:0xfadc98,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
  const halo=new T.Group();halo.name='Combat cue: high silhouette';halo.visible=false;scene.add(halo);
  const brackets=[];
  for(let side=0;side<4;side++){
    const wedge=new T.Mesh(new T.RingGeometry(.38,.439,10,1,PI/16,PI*3/8),haloMat);
    wedge.rotation.z=side*PI/2;halo.add(wedge);brackets.push(wedge);
  }

  function rebuild(move){
    let f=0,b=0,theta=-move.angle;
    const px=new Float64Array(4),pz=new Float64Array(4);
    function point(n,a,r){px[n]=Math.sin(a)*r;pz[n]=Math.cos(a)*r;}
    const put=(arr,i,n)=>setXYZ(arr,i,px[n],0,pz[n]);
    const min=move.minRange??0;
    const full=move.angle>=PI-1e-6;
    for(let j=0;j<STEPS;j++){
      const next=-move.angle+(j+1)*2*move.angle/STEPS;
      const to=footprintRadius(move,next),from=footprintRadius(move,theta);
      if(from>=min && to>=min){
        point(0,theta,from);point(1,next,to);point(2,theta,min);point(3,next,min);
        f=put(fillPoints,put(fillPoints,put(fillPoints,f,0),2),1);
        if(min>0)f=put(fillPoints,put(fillPoints,put(fillPoints,f,2),3),1);
        b=put(borderPoints,b,0);b=put(borderPoints,b,1);
        if(min>0){b=put(borderPoints,b,2);b=put(borderPoints,b,3);}
        if(!full && j===0){b=put(borderPoints,b,0);b=put(borderPoints,b,2);}
        if(!full && j===STEPS-1){b=put(borderPoints,b,1);b=put(borderPoints,b,3);}
      }
      theta=next;
    }
    // Triangles carry the original exact endpoints. Only visual coverage is
    // expanded in clip space; the existing footprint and fill never move.
    let v=0;
    for(let n=0;n<b;n+=6)for(const [end,side] of EDGE_CORNERS){
      const a=n+end*3,o=n+(1-end)*3;
      for(let k=0;k<3;k++){borderVertices[v*3+k]=borderPoints[a+k];borderOther[v*3+k]=borderPoints[o+k];}
      borderCorners[v*2]=side;borderCorners[v*2+1]=end?-1:1;v++;
    }
    fillGeo.setDrawRange(0,f/3);borderGeo.setDrawRange(0,v);
    fillGeo.attributes.position.needsUpdate=borderGeo.attributes.position.needsUpdate=true;
    borderGeo.attributes.edgeOther.needsUpdate=borderGeo.attributes.edgeCorner.needsUpdate=true;
  }

  const caches=new Map();
  const q=new T.Quaternion(), euler=new T.Euler(), delta=new T.Vector3();
  const pivot=new T.Vector3(), original=new T.Vector3();
  function home(s){
    if(!s)return;
    for(const part of s.parts){part.n.quaternion.copy(part.q);part.n.position.copy(part.p);}
    s.prop.rotation.set(0,0,0);s.prop.position.fromArray(s.spec.anchor);
    for(const {n,p,q} of s.actuators){n.position.copy(p);n.quaternion.copy(q);}
    for(const {n,q} of s.fins)n.quaternion.copy(q);
  }
  function cache(target){
    const old=caches.get(target);
    if(old)return old;
    const spec=SHAPES[target.id],asset=target.group.children[0];
    if(!spec||!asset)return null;
    const socket=asset.getObjectByName(spec.socket)||asset;
    const prop=createArmament(T,spec.arm);
    if(!prop)return null;
    prop.name='Signature mechanism: '+spec.arm;
    prop.position.fromArray(spec.anchor);prop.scale.multiplyScalar(spec.scale??1);socket.add(prop);
    const jointNames=['actuator','actuator-secondary',...Array.from({length:6},(_,i)=>'iris-'+i)];
    const actuators=jointNames.map(name=>prop.getObjectByName(name)).filter(Boolean)
      .map(n=>({n,p:n.position.clone(),q:n.quaternion.clone()}));
    const isRay=target.id==='lanternray';
    const changing=target.id==='bellrook' ? [socket] : isRay ? [asset,socket] : socket.children.filter(n=>n.isMesh||n.name==='body_mesh');
    const parts=changing.map(n=>({n,q:(n.userData.enemyNeutral?.q??n.quaternion).clone(),p:(n.userData.enemyNeutral?.p??n.position).clone()}));
    const fins=isRay?['fin_L','fin_R'].map(name=>asset.getObjectByName(name)).filter(Boolean).map((n,i)=>({n,q:n.quaternion.clone(),side:i?1:-1})):[];
    const rig=opponents.rigs?.find(r=>r.t===target);
    const rayBoxes=[];
    if(isRay)asset.traverse(n=>{
      if(!n.isMesh||!n.geometry?.getAttribute('position'))return;
      if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
      rayBoxes.push({n,positions:n.geometry.getAttribute('position'),c:n.geometry.boundingBox.getCenter(new T.Vector3()),h:n.geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)});
    });
    const data={target,prop,spec,parts,actuators,fins,rig,asset,rayBoxes};
    caches.set(target,data);
    return data;
  }

  function setTarget(target){
    if(state?.target===target)return;
    if(state){home(state);state.prop.visible=false;}
    stencil.visible=halo.visible=false;
    state=target?cache(target):null;
    if(state)state.prop.visible=true;
  }
  const motion={load:0,drive:0,settle:1,power:0,body:0};
  const authored={},signature=new Float64Array(6),signatureFeet={};
  function draw({target,frame,active=true,visible=true,camera=null,reduced=false,weight=null,bodyId=null,time=0}={}){
    setTarget(active?target:null);
    const s=state;
    if(!s)return;
    s.prop.visible=visible;
    const move=frame?.move;
    const windup=frame?.phase==='windup', hit=frame?.phase==='active', recover=frame?.phase==='recovery';
    const u=clamp(Number.isFinite(frame?.phaseProgress)?frame.phaseProgress:windup?frame.t/move.windup:hit?(frame.t-move.windup)/move.active:recover?(frame.t-move.windup-move.active)/move.recovery:0);
    if(!visible||!move&&!weight){home(s);stencil.visible=halo.visible=false;return;}
    const sprung=weight&&!reduced;
    if(!move){motion.load=motion.drive=motion.power=motion.body=0;motion.settle=1;}
    else sampleMachineMotion(bodyId,frame,motion);
    const angles=sampleEnemyPose(target.id,frame,time,authored,reduced);
    const rx=angles.rx+(sprung?weight.forward.value*.64:0),
     ry=angles.ry,rz=angles.rz+(reduced?0:motion.body*.56)+(sprung?weight.side.value*.55:0),
     dy=angles.dy+(sprung?weight.impact.value:0),dz=angles.dz;
    q.setFromEuler(euler.set(rx,ry,rz));
    pivot.fromArray(s.spec.pivot);
    for(const p of s.parts){
      if(target.id==='lanternray' && p.n===s.prop.parent){
        // Bank the rotor-supported frame as a unit without touching its patrol root;
        // the lens counter-pitches for the sweep and folds with the frame otherwise.
        const fold=move?.pose==='fold';
        p.n.quaternion.copy(p.q).multiply(q.setFromEuler(euler.set(rx*(fold?.48:-.37),ry*.25,rz*-.35)));
        p.n.position.copy(p.p);
        continue;
      }
      p.n.quaternion.copy(q).multiply(p.q);
      if(p.n!==s.prop.parent)p.n.position.copy(delta.copy(p.p).sub(pivot).applyQuaternion(q).add(pivot)).add(original.set(0,dy,dz));
      else p.n.position.copy(p.p).add(original.set(0,dy,dz));
    }
    const selfMoves=s.parts.some(p=>p.n===s.prop.parent);
    if(!selfMoves){
      s.prop.rotation.set(rx,ry,rz);
      s.prop.position.copy(delta.fromArray(s.spec.anchor).sub(pivot).applyQuaternion(q).add(pivot)).add(original.set(0,dy,dz));
    }
    for(const {n,side,q:base} of s.fins){
      // Stabilize the hinged fins against the chassis bank during the
      // machine's own authored load/drive/recovery. Zero at idle joins;
      // the body/iris attack silhouette and original game clock survive.
      const work=clamp(Math.max(Math.abs(angles.load),Math.abs(angles.drive),Math.abs(angles.echo)));
      const bankComp=.95*work;
      n.quaternion.copy(base).multiply(q.setFromEuler(euler.set(0,side*.24*angles.fan,side*angles.fan-bankComp*rz)));
    }
    for(const {n,p,q:base} of s.actuators){
      sampleSignature(frame,n.name,signature,reduced);
      n.rotation.set(0,0,0);n.quaternion.copy(base).multiply(q.setFromEuler(euler.set(signature[0],signature[1],signature[2])));
      n.position.copy(p).add(original.set(signature[3],signature[4],signature[5]));
    }
    if(target.id==='lanternray'){
      // Existing root and hazard stay on the game floor. Correct only
      // this visible airborne assembly, using actual transformed supports.
      s.asset.updateWorldMatrix(true,true);
      let lowest=.18;
      for(const {n,positions:p,c,h} of s.rayBoxes){
        if(!n.visible)continue;
        const e=n.matrixWorld.elements;
        const bound=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13]-Math.abs(e[1])*h.x-Math.abs(e[5])*h.y-Math.abs(e[9])*h.z;
        // The local AABB is a safe lower bound; actual vertex support only
        // needed for parts whose bound beats the best known support.
        if(bound>=lowest)continue;
        for(let i=0;i<p.count;i++)lowest=Math.min(lowest,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13]);
      }
      const gap=.12-lowest;
      const lift=gap<=-.06?0:gap>=.06?gap:(gap+.06)*(gap+.06)/.24;
      s.asset.position.y+=lift;
    }
    if(move&&s.rig?.feet.signature){
      sampleSignatureFeet(frame,signatureFeet,reduced);
      s.rig.feet.signature(move.id,signatureFeet,target.group.rotation.y);
    }

    if(!move){stencil.visible=halo.visible=false;return;}
    if(drawnMove!==move){drawnMove=move;rebuild(move);}
    stencil.visible=windup||hit;
    if(stencil.visible){
      stencil.position.set(target.x,.035,target.z);
      stencil.rotation.y=frame.yaw;
      fillMat.opacity=hit?.29:.09+.06*u;
      borderUniforms.edgeOpacity.value=hit?1:.84+.14*u;
      borderUniforms.edgeColor.value.setHex(hit?0xfff4c8:0xffd88d);
    }
    halo.visible=windup||hit;
    if(halo.visible){
      const cameraDistance=camera?Math.hypot(camera.position.x-target.x,camera.position.z-target.z):Infinity;
      const centerHeight=Math.min(s.spec.h+.21,target.height+Math.max(.20,cameraDistance*.24));
      halo.position.set(target.x,(target.group.position.y||0)+centerHeight,target.z);
      if(camera)halo.quaternion.copy(camera.quaternion);
      else halo.rotation.y=frame.yaw;
      halo.scale.setScalar(reduced?1:hit?.81:1.18-.32*smooth(u));
      haloMat.color.setHex(hit?0xffefd0:s.spec.color);
      haloMat.opacity=hit?.97:.50+.37*u;
      halo.rotation.z=PI/4;
      for(let i=0;i<brackets.length;i++)brackets[i].visible=hit||i%2===0;
    }
  }
  return {setTarget,draw};
}
