// Character-local effects from confirmed simulation contact. Nothing here
// changes damage, handling, the authoritative warning, or the camera.
import {ARMAMENT_PHYSICS} from './forge-physics.js';
const style=(color,kind,count,duration,spread,reach)=>Object.freeze({color,kind,count,duration,spread,reach,puffs:kind==='crush'||kind==='fan'?3:kind==='shock'?2:0});
export const IMPACT_STYLES=Object.freeze({
 rivet:style(0xffe0ae,'shear',7,.23,.92,.35),
 anvil:style(0xffb05f,'crush',8,.33,1.02,.26),
 survey:style(0xa1ecff,'pierce',6,.22,.36,1.15),
 weavers:style(0xd9bbff,'split',8,.25,.76,.52),
 aegis:style(0x9bf3df,'shock',6,.29,.87,.42),
 'rook-nod':style(0xf4b064,'crush',8,.31,.87,.26),
 'rook-sweep':style(0xffd972,'shear',7,.25,.95,.38),
 'kilnback-stamp':style(0xff843e,'crush',8,.34,1.14,.22),
 'kilnback-vent':style(0xffbc57,'fan',8,.33,1.18,.49),
 'loomstalker-snip':style(0xfcad89,'split',8,.22,.68,.39),
 'loomstalker-thread':style(0xe9a5ff,'pierce',6,.22,.29,1.16),
 'trunnion-rail':style(0x88dcff,'pierce',6,.26,.32,.97),
 'trunnion-spade':style(0xf2a881,'shock',7,.29,.88,.46),
 'ray-sweep':style(0xa8b3ff,'fan',8,.29,.95,.54),
 'ray-fold':style(0xc5f4f0,'split',8,.23,.64,.73),
 impact:style(0xffd092,'shock',7,.24,.76,.47),
 dodged:style(0xa5d5eb,'dodge',0,.23,0,0)
});
const actions=Object.freeze({
 'rivet-cleave':'crush','rivet-return':'split','anvil-ram':'shock','anvil-upper':'fan',
 'survey-rake':'shear','weavers-double':'split','aegis-swipe':'shear','aegis-drop':'crush'
});
const maxChips=8;
const speeds=new Float32Array(maxChips),lifts=new Float32Array(maxChips);
for(let i=0;i<maxChips;i++){speeds[i]=.72+(i%4)*.15;lifts[i]=.38+(i%3)*.26;}

export function makeCombatFX(T,world){
 const chip=new T.OctahedronGeometry(.045,0),rim=new T.RingGeometry(.23,.265,24);
 const pose=new T.Object3D();let celMode=false;
 // Two contacts per side allow the second of a paired strike to coexist with
 // the first. Expired slots are reused before any live slot is overwritten.
 const lanes=[makeLane('Opponent contact'),makeLane('Opponent contact follow-up'),makeLane('Praetor contact'),makeLane('Praetor contact follow-up')];
 function makeLane(name){
  const material=(color)=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:0});
  const sparkMat=material(0xffcf90),ringMat=material(0xffe1a2);
  const sparks=new T.InstancedMesh(chip,sparkMat,maxChips),ring=new T.Mesh(rim,ringMat);
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.name='Contact chips';ring.name='Local contact arc';
  const dustGeo=new T.BufferGeometry(),dustPos=new T.BufferAttribute(new Float32Array(9),3);
  dustPos.setUsage(T.DynamicDrawUsage);dustGeo.setAttribute('position',dustPos);
  const dustMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,uniforms:{life:{value:0},ink:{value:0}},
   vertexShader:'uniform float life;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=6.+life*20.;}',
   fragmentShader:'uniform float life,ink;void main(){float a=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));if(ink>.5)a=a>.72?.94:a>.26?.45:0.;gl_FragColor=vec4(.44,.36,.30,a*.23*(1.-life));}'
  });
  const smoke=new T.Points(dustGeo,dustMat);smoke.name='Local contact smoke';
  const group=new T.Group();group.name=name;
  for(const o of [sparks,ring,smoke]){o.visible=false;o.frustumCulled=false;group.add(o);}
  world.add(group);
  return {sparks,ring,smoke,dustGeo,dustPos,dustMat,sparkMat,ringMat,center:new T.Vector3(),yaw:0,since:Infinity,load:.3,style:IMPACT_STYLES.impact,kind:'shock',incoming:false};
 }
 function emit(x,y,z,yaw,type='impact',side='foe',action){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||!Number.isFinite(yaw))return;
  const incoming=side==='player',i=incoming?2:0,a=lanes[i],b=lanes[i+1];
  const lane=a.since>=a.style.duration?a:b.since>=b.style.duration?b:a.since>=b.since?a:b;
  const spec=Object.hasOwn(IMPACT_STYLES,type)?IMPACT_STYLES[type]:IMPACT_STYLES.impact;
  lane.load=Object.hasOwn(ARMAMENT_PHYSICS,type)?ARMAMENT_PHYSICS[type].mass:.35;
  lane.style=spec;lane.kind=Object.hasOwn(actions,action)?actions[action]:spec.kind;
  lane.since=0;lane.center.set(x,y,z);lane.yaw=yaw;lane.incoming=incoming;
  lane.sparkMat.color.setHex(spec.color);
  lane.ringMat.color.setHex(incoming&&spec.kind!=='dodge'?0xf38a78:spec.color);
  lane.sparks.count=spec.count;lane.dustGeo.setDrawRange(0,spec.puffs);
 }
 function draw(dt,{reduced=false,visible=true,camera=null,ink=celMode}={}){
  dt=Number.isFinite(dt)?Math.max(0,Math.min(dt,.067)):0;
  for(const lane of lanes){
   const {style:spec,kind,ring,sparks,smoke,dustMat,dustPos,center,yaw,incoming}=lane;
   lane.since+=dt;
   const u=lane.since/spec.duration,active=visible&&u<1;
   ring.visible=active;sparks.visible=active&&!reduced&&spec.count>0;smoke.visible=active&&!reduced&&spec.puffs>0;
   if(!active)continue;
   const fade=(1-u)*(1-u),ease=1-(1-u)*(1-u),fx=Math.sin(yaw),fz=Math.cos(yaw);
   const floorShock=!reduced&&kind==='crush';
   ring.position.set(center.x,center.y,center.z);
   if(floorShock)ring.position.y=Math.max(.075,center.y-.31*ease);
   if(reduced&&camera)ring.quaternion.copy(camera.quaternion);
   else if(floorShock)ring.rotation.set(-Math.PI/2,0,yaw);
   else if(kind==='dodge'&&camera)ring.quaternion.copy(camera.quaternion);
   else ring.rotation.set(0,yaw,kind==='shear'?-.35:0);
   const radius=reduced?.61:.53+ease*(kind==='crush'?.91:kind==='dodge'?.49:.54);
   ring.scale.set(radius*(reduced?1:kind==='shear'||kind==='fan'?1.32:1),
    radius*(reduced?1:kind==='shear'?.43:kind==='pierce'?.57:1),radius);
   // Reduced Motion is strictly stationary and does not pulse or drift.
   lane.ringMat.opacity=reduced?.57:(incoming?.75:.66)*fade;
   if(smoke.visible){
    dustMat.uniforms.life.value=u;dustMat.uniforms.ink.value=ink?1:0;
    for(let j=0;j<spec.puffs;j++){
     const theta=j*2.399+yaw;
     dustPos.setXYZ(j,center.x+Math.cos(theta)*ease*.20,center.y-.14+u*(.15+j*.056),center.z+Math.sin(theta)*ease*.20);
    }
    dustPos.needsUpdate=true;
   }
   if(!sparks.visible)continue;
   lane.sparkMat.opacity=.89*(ink?Math.ceil(fade*4)/4:fade);
   const drift=lane.since,drag=1.65-lane.load*.64,loft=-Math.expm1(-drift*drag)/drag;
   const drop=(.72+lane.load*1.33)*drift*drift;
   const stretch=kind==='pierce'?2.6:kind==='split'?1.80:kind==='shear'?1.58:1.15;
   const leftSign=incoming?-1:1;
   for(let j=0;j<spec.count;j++){
    const t=j/(spec.count-1||1),s=t*2-1,angle=j*2.399;
    let lateral=s*spec.spread,forward=leftSign*spec.reach*speeds[j],lift=lifts[j];
    if(kind==='crush'){lateral=Math.cos(angle)*spec.spread;forward=Math.sin(angle)*spec.spread;lift*=1.28;}
    else if(kind==='split'){lateral=Math.sign(s)*(.32+Math.abs(s)*.47)*spec.spread;lift*=.74;}
    else if(kind==='fan'){forward*=1.24-Math.abs(s)*.68;lift*=1.18;}
    else if(kind==='pierce'){forward*=1.26;lateral*=.63;lift*=.51;}
    else if(kind==='shear'){lift*=.52+Math.abs(s)*.29;}
    pose.position.set(center.x+(fz*lateral+fx*forward)*loft,center.y+lift*loft-drop,center.z+(-fx*lateral+fz*forward)*loft);
    pose.rotation.set(kind==='pierce'?Math.PI*.43:0,yaw+u*.83,s*1.1+.22);
    const size=1-u*.73;
    pose.scale.set(size*.39,size*stretch,size*.47);pose.updateMatrix();sparks.setMatrixAt(j,pose.matrix);
   }
   sparks.instanceMatrix.needsUpdate=true;
  }
 }
 function clear(){for(const lane of lanes)lane.since=Infinity;draw(0);}
 return {emit,draw,clear,setCel(enabled){celMode=!!enabled;}};
}
