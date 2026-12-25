// Subtle, sprint-only body-local wind drawn from *measured* collision-corrected travel.
// No particles emitted into the world, history buffers, fake camera shake,
// damage cues or locomotion authority. One bounded vertex-alpha ribbon batch.
import {TOP_SPEED} from './motion.js';
const SIDES=6,SAMPLES=6,ROWS=3,N=SIDES*SAMPLES*ROWS,TRIANGLES=SIDES*(SAMPLES-1)*(ROWS-1)*2;
export const RUN_WIND_BUDGET=Object.freeze({draws:1,ribbons:SIDES,vertices:N,triangles:TRIANGLES,maxLength:1.48});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=(x,a,b)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q);};
// A held Dodge that is actually sprinting is required; neither ordinary
// running nor input alone may activate wind. Use corrected simulated speed.
export function runWindTarget(speed,travelX,travelZ,intentX,intentZ,maxSpeed=TOP_SPEED,sprinting=false){
 if(!sprinting||!Number.isFinite(speed+travelX+travelZ+intentX+intentZ+maxSpeed)||speed<=0||maxSpeed<=0)return 0;
 const travel=Math.hypot(travelX,travelZ),intent=Math.hypot(intentX,intentZ);
 if(travel<1e-5||intent<.08)return 0;
 const aligned=(travelX*intentX+travelZ*intentZ)/(travel*intent);
 return ease(speed/maxSpeed,.84,.96)*ease(Math.min(1,intent),.86,.97)*ease(aligned,.35,.88);
}
export function makeRunWindFX(T,world){
 const positions=new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage);
 const colors=new T.BufferAttribute(new Float32Array(N*4),4).setUsage(T.DynamicDrawUsage);
 const indices=new Uint16Array(TRIANGLES*3);let k=0;
 for(let lane=0;lane<SIDES;lane++)for(let s=0;s<SAMPLES-1;s++)for(let j=0;j<ROWS-1;j++){
  const b=lane*SAMPLES*ROWS+s*ROWS+j;indices.set([b,b+1,b+ROWS,b+1,b+ROWS+1,b+ROWS],k);k+=6;
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',positions);geo.setAttribute('color',colors);geo.setIndex(new T.BufferAttribute(indices,1));
 const mat=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
 const mesh=new T.Mesh(geo,mat);mesh.name='Sprint body wind';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=-4;world.add(mesh);
 const center=new T.Vector3();let gain=0,t=0,lastX=0,lastZ=0,turnHold=0,lastDir=false;
 function clear(){gain=0;t=0;lastX=lastZ=0;lastDir=false;turnHold=0;mesh.visible=false;}
 function update(dt,{speed=0,travelX=0,travelZ=0,intentX=0,intentZ=0,maxSpeed=TOP_SPEED,torso=null,enabled=true,sprinting=false,reduced=false,rolling=false,ink=false}={}){
  if(!enabled||!sprinting||reduced||rolling||!torso||!Number.isFinite(dt+speed+travelX+travelZ+intentX+intentZ+maxSpeed)||speed<.10||maxSpeed<=0){clear();return;}
  dt=clamp(dt,0,.062);const n=Math.hypot(travelX,travelZ);if(n<1e-5){clear();return;}
  const dx=travelX/n,dz=travelZ/n;
  if(lastDir&&dx*lastX+dz*lastZ<.58){gain=0;turnHold=.09;mesh.visible=false;}
  lastDir=true;lastX=dx;lastZ=dz;turnHold=Math.max(0,turnHold-dt);
  const target=turnHold>0?0:runWindTarget(speed,dx,dz,intentX,intentZ,maxSpeed,sprinting);
  gain+=(target-gain)*(-Math.expm1(-dt*(target>gain?9:15)));
  if(gain<.008){mesh.visible=false;return;}
  // Read the actual posed upper body, not the abstract gameplay root. Use
  // the corrected travel basis so strafing and backwards movement trail
  // correctly even while the robot faces a locked target.
  torso.localToWorld(center.set(0,.32,0));if(!Number.isFinite(center.x+center.y+center.z)){clear();return;}
  t+=dt;const sx=dz,sz=-dx,position=positions.array,color=colors.array;
  for(let lane=0;lane<SIDES;lane++){
   const side=lane%2===0?-1:1,band=lane>>1,offset=lane*1.83;
   const pulse=.87+.13*Math.sin(t*7.4+offset),length=(.94+.16*band+.12*Math.sin(t*4.6+offset))*gain;
   const lateral=side*(.32+.055*band),start=-.04-.10*band;
   for(let i=0;i<SAMPLES;i++){
    const u=i/(SAMPLES-1),trail=start-length*u;
    // A restrained, continuously advected curved filament. Alpha vanishes
    // at source, tip and both strip edges; no detached solid streak.
    const drift=side*(.035*u+.09*u*u)+.027*Math.sin(t*9.1+offset-u*6.4)*u;
    const height=.17-.235*band+.027*Math.sin(t*7+offset-u*4)*u-.055*u;
    const width=(.043+.011*band)*Math.sin(Math.PI*u)*(.84+.16*pulse);
    let opacity=.29*gain*pulse*Math.pow(Math.sin(Math.PI*u),.80)*(1-.26*u)*(1-.08*band);
    if(ink)opacity=Math.floor((opacity+1e-6)/.026)*.026;
    for(let row=0;row<ROWS;row++){
     const w=row-1,v=(lane*SAMPLES*ROWS+i*ROWS+row),a=v*3,b=v*4,q=lateral+drift+w*width;
     position[a]=center.x+dx*trail+sx*q;position[a+1]=center.y+height+w*width*.24;position[a+2]=center.z+dz*trail+sz*q;
     color[b]=.78+.15*(row===1);color[b+1]=.85+.12*(row===1);color[b+2]=.92+.07*(row===1);color[b+3]=row===1?opacity:0;
    }
   }
  }
  positions.needsUpdate=true;colors.needsUpdate=true;mesh.visible=true;
 }
 return {mesh,update,clear,stats(){return {visible:mesh.visible,gain,draws:mesh.visible?1:0,triangles:mesh.visible?TRIANGLES:0,turnHold};}};
}
