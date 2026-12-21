// Local visual confirmation from validated simulation contact, never from a button press.
import {ARMAMENT_PHYSICS} from './forge-physics.js';
export const IMPACT_STYLES=Object.freeze({
 rivet:{color:0xffdfad,count:6,duration:.21,spread:.78,reach:.39,ring:false,puffs:0},
 anvil:{color:0xffb15e,count:8,duration:.32,spread:1.17,reach:.20,ring:true,puffs:3},
 survey:{color:0xa1ecff,count:5,duration:.21,spread:.42,reach:1.14,ring:false,puffs:0},
 weavers:{color:0xd9bbff,count:7,duration:.24,spread:.81,reach:.53,ring:false,puffs:0},
 aegis:{color:0x9bf3df,count:6,duration:.29,spread:.97,reach:.26,ring:true,puffs:2},
 impact:{color:0xffd092,count:7,duration:.24,spread:.72,reach:.47,ring:false,puffs:0},
 dodged:{color:0xa5d5eb,count:0,duration:.23,spread:0,reach:0,ring:true,puffs:0}
});
export function makeCombatFX(T,world){
 const cutShape=new T.OctahedronGeometry(.047,0),ringShape=new T.RingGeometry(.27,.30,26);
 const pose=new T.Object3D(),cuts=Array.from({length:8},(_,i)=>[Math.cos(i*2.399),.33+(i%4)*.23,Math.sin(i*2.399)]);
 const lanes=[makeLane('Opponent contact'),makeLane('Praetor contact')];
 function makeLane(name){
  const sparkMat=new T.MeshBasicMaterial({color:0xffcf90,toneMapped:false,transparent:true,depthWrite:false});
  const sparks=new T.InstancedMesh(cutShape,sparkMat,8);
  const ringMat=new T.MeshBasicMaterial({color:0xffe1a2,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:0});
  const ring=new T.Mesh(ringShape,ringMat);
  const particles=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(9),3);
  positions.setUsage(T.DynamicDrawUsage);particles.setAttribute('position',positions);
  const smokeMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,uniforms:{life:{value:0}},
   vertexShader:`uniform float life;void main(){vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(7.+life*24.,7.,30.);}`,
   fragmentShader:`uniform float life;void main(){
    vec2 uv=gl_PointCoord-.5;float rr=length(uv);
    float cloud=(1.-smoothstep(.08,.50,rr))*(.81+.19*sin(uv.x*16.+uv.y*11.+life*3.));
    gl_FragColor=vec4(.49,.46,.43,cloud*.21*(1.-life)*(1.-life));}`
  });
  const smoke=new T.Points(particles,smokeMat);
  const group=new T.Group();group.name=name;
  sparks.name='Contact chips';ring.name='Local contact arc';smoke.name='Local contact smoke';
  for(const object of [sparks,ring,smoke]){object.visible=false;object.frustumCulled=false;group.add(object);}
  world.add(group);
  return {sparks,ring,smoke,sparkMat,ringMat,positions,particles,smokeMat,center:new T.Vector3(),out:new T.Vector3(),since:Infinity,load:.25,spin:.40,style:IMPACT_STYLES.impact};
 }
 function emit(x,y,z,yaw,type='impact',side='foe'){
  if(![x,y,z,yaw].every(Number.isFinite))return;
  const lane=lanes[side==='player'?1:0],style=IMPACT_STYLES[type]??IMPACT_STYLES.impact;
  const body=Object.hasOwn(ARMAMENT_PHYSICS,type)?ARMAMENT_PHYSICS[type]:null;
  lane.load=body?.mass??.30;lane.spin=body?.inertia??.45;
  lane.style=style;lane.since=0;lane.center.set(x,y,z);lane.out.set(Math.sin(yaw),0,Math.cos(yaw));
  lane.sparkMat.color.setHex(style.color);lane.ringMat.color.setHex(style.color);
  lane.sparks.count=style.count;lane.particles.setDrawRange(0,style.puffs);
 }
 function draw(dt,{reduced=false,visible=true,camera=null}={}){
  for(const lane of lanes){
   const {style,ring,sparks,smoke,center,out,positions}=lane;
   lane.since+=Math.max(0,Math.min(dt,.067));
   const u=lane.since/style.duration,active=visible&&u<1;
   ring.visible=active&&(style.ring||reduced);
   sparks.visible=active&&!reduced&&style.count>0;
   smoke.visible=active&&!reduced&&style.puffs>0;
   if(!active)continue;
   const op=(1-u)*(1-u);
   if(ring.visible){
    ring.position.copy(center).addScaledVector(out,reduced?0:u*.16);
    if(reduced&&camera)ring.quaternion.copy(camera.quaternion);
    else ring.rotation.set(0,Math.atan2(out.x,out.z),0);
    ring.scale.setScalar(reduced?.86:.62+u*.95);lane.ringMat.opacity=.52*op;
   }
   if(sparks.visible){
    const drift=lane.since,fade=1-u*.7;lane.sparkMat.opacity=.78*op;
    const drag=1.9-lane.load*.92;
    const loft=-Math.expm1(-drift*drag)/drag;
    const drop=(1.03+lane.load*1.18)*drift*drift;
    for(let i=0;i<style.count;i++){
     const [x,y,z]=cuts[i];
     pose.position.set(center.x+(x*style.spread+out.x*style.reach)*loft,center.y+y*loft-drop,center.z+(z*style.spread+out.z*style.reach)*loft);
     pose.rotation.set(u*(3.1-lane.spin*1.28)+i,0,i*.62);
     pose.scale.set(fade*.51,fade*(1.12+i*.09),fade*.55);pose.updateMatrix();sparks.setMatrixAt(i,pose.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
   }
   if(smoke.visible){
    lane.smokeMat.uniforms.life.value=u;
    for(let i=0;i<style.puffs;i++){
     const angle=i*2.399;
     positions.setXYZ(i,center.x+Math.cos(angle)*u*.19,center.y+.06+u*(.19+i*.075),center.z+Math.sin(angle)*u*.18);
    }
    positions.needsUpdate=true;
   }
  }
 }
 function clear(){for(const lane of lanes)lane.since=Infinity;draw(0);}
 return {emit,draw,clear};
}
