// Short visual-only histories from the renderer's actual fictional prop meshes.
// A trace does not predict, broaden, or test a contact. No gameplay reads it.
// Two verified art vertices per family, in each prop's authored local
// coordinates. Weavers' second root supplies its own mirrored transform.
export const TRACE_STATIONS=Object.freeze({
 rivet:Object.freeze({a:Object.freeze([-.00742,.64,.028]),b:Object.freeze([-.01621,.912,.007]),color:0x8dd9ff,life:.12,alpha:.25}),
 anvil:Object.freeze({a:Object.freeze([0,.817,-.183]),b:Object.freeze([0,.817,.157]),color:0xffad64,life:.12,alpha:.22}),
 survey:Object.freeze({a:Object.freeze([-.03696,1.24053,.0145]),b:Object.freeze([.03696,1.24053,-.0145]),color:0x8ce9ff,life:.095,alpha:.25}),
 weavers:Object.freeze({a:Object.freeze([.18509,.396,-.0285]),b:Object.freeze([.14293,.675,.0025]),color:0xc8a9ff,off:0xafe6fc,life:.11,alpha:.24}),
 aegis:Object.freeze({a:Object.freeze([-.06396,-.18324,.19282]),b:Object.freeze([0,.149,.2285]),color:0xa4f0dc,life:.09,alpha:.21})
});
const COUNT=8,MAX_VERTICES=COUNT*2,MAX_INDICES=(COUNT-1)*6;
export const TRACE_BUDGET=Object.freeze({lanes:2,maxSamples:COUNT,maxDraws:2,maxTriangles:28});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function makeForgeMotionTrace(T,world){
 const group=new T.Group();group.name='Mounted action traces';group.visible=false;world.add(group);
 let celMode=false,previousMove=null,lastT=-1,lastProgress=-1,lastX=NaN,lastZ=NaN,lastWeapon=null;
 const pointA=new T.Vector3(),pointB=new T.Vector3(),tint=new T.Color();
 const lanes=[buildLane('Lead mounted path'),buildLane('Paired mounted path')];
 function buildLane(name){
  const geo=new T.BufferGeometry(),positions=new Float32Array(MAX_VERTICES*3),colors=new Float32Array(MAX_VERTICES*4),indices=new Uint16Array(MAX_INDICES);
  for(let i=0;i<COUNT-1;i++){const v=i*2,k=i*6;indices.set([v,v+1,v+2,v+1,v+3,v+2],k);}
  const position=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  const color=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);geo.setAttribute('color',color);geo.setIndex(new T.BufferAttribute(indices,1));geo.setDrawRange(0,0);
  const material=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
  const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=-5;group.add(mesh);
  return {mesh,geo,position,color,history:new Float32Array(COUNT*6),timestamps:new Float64Array(COUNT),head:0,size:0};
 }
 function resetLane(l){l.head=0;l.size=0;l.mesh.visible=false;l.geo.setDrawRange(0,0);}
 function clear(){
  for(const l of lanes)resetLane(l);
  group.visible=false;previousMove=null;lastT=lastProgress=-1;lastWeapon=null;lastX=lastZ=NaN;
 }
 function sample(l,prop,q,t,shade,progress,gain){
  if(!prop||prop.visible===false){resetLane(l);return;}
  // Read the actual rendered root (including paired mirroring), not a
  // guessed animation arc or the authoritative abstract damage footprint.
  prop.updateWorldMatrix(true,false);
  pointA.set(...q.a).applyMatrix4(prop.matrixWorld);pointB.set(...q.b).applyMatrix4(prop.matrixWorld);
  if(!Number.isFinite(pointA.x+pointA.y+pointA.z+pointB.x+pointB.y+pointB.z)){resetLane(l);return;}
  if(l.size){
   const last=(l.head+l.size-1)%COUNT,index=last*6,h=l.history,
    dA=Math.hypot(pointA.x-h[index],pointA.y-h[index+1],pointA.z-h[index+2]),
    dB=Math.hypot(pointB.x-h[index+3],pointB.y-h[index+4],pointB.z-h[index+5]);
   // A root discontinuity (camera reset/reload/dropped state) is not a
   // swept visual path. Don't bridge it with a long translucent triangle.
   if(t-l.timestamps[last]>.085||Math.max(dA,dB)>1.15){resetLane(l);}
   else if(t===l.timestamps[last]||Math.max(dA,dB)<.012){
    drawLane(l,q,t,shade,progress,gain);return;
   }
  }
  const k=(l.head+l.size)%COUNT;
  if(l.size===COUNT)l.head=(l.head+1)%COUNT;else l.size++;
  const off=k*6,h=l.history;
  h[off]=pointA.x;h[off+1]=pointA.y;h[off+2]=pointA.z;h[off+3]=pointB.x;h[off+4]=pointB.y;h[off+5]=pointB.z;l.timestamps[k]=t;
  drawLane(l,q,t,shade,progress,gain);
 }
 function drawLane(l,q,t,shade,progress,gain){
  while(l.size&&t-l.timestamps[l.head]>q.life){l.head=(l.head+1)%COUNT;l.size--;}
  const n=l.size;l.mesh.visible=n>=2;l.geo.setDrawRange(0,Math.max(0,(n-1)*6));if(n<2)return;
  tint.setHex(shade);
  // Fade in/out within active. Use subdued opacity so target ring, warning,
  // and confirmed contact FX always carry more visual priority.
  const envelope=clamp(progress/.13,0,1)*clamp((1-progress)/.11,0,1);
  for(let i=0;i<n;i++){
   const j=(l.head+i)%COUNT,src=j*6,dst=i*6;
   for(let c=0;c<6;c++)l.position.array[dst+c]=l.history[src+c];
   const age=clamp((t-l.timestamps[j])/q.life,0,1);
   let opacity=(1-age)*(1-age)*q.alpha*envelope*gain;
   if(celMode)opacity=opacity>q.alpha*.48?q.alpha*.60:opacity>q.alpha*.16?q.alpha*.27:0;
   // Suppress the leading sample's alpha so we don't obscure the live mesh.
   if(i===n-1)opacity*=.50;
   for(let v=0;v<2;v++){const c=(i*2+v)*4;l.color.array[c]=tint.r;l.color.array[c+1]=tint.g;l.color.array[c+2]=tint.b;l.color.array[c+3]=Math.min(.24,opacity*(v===1?1.25:.42));}
  }
  l.position.needsUpdate=true;l.color.needsUpdate=true;
 }
 function update(frame,{weapon,propAt=null,reduced=false,enabled=true,moving=0,x=0,z=0,rolling=false}={}){
  const q=Object.hasOwn(TRACE_STATIONS,weapon)?TRACE_STATIONS[weapon]:null;
  if(!enabled||reduced||rolling||!q||!propAt||frame?.phase!=='active'||frame.move?.id!==weapon||
    !Number.isFinite(frame.t)||!Number.isFinite(frame.phaseProgress)||!Number.isFinite(x+z)||moving>.18){clear();return;}
  const t=frame.t,p=clamp(frame.phaseProgress,0,1);
  if(previousMove!==frame.move||lastWeapon!==weapon||t<lastT||p<lastProgress||t-lastT>.085||Math.hypot(x-lastX,z-lastZ)>.24)clear();
  previousMove=frame.move;lastWeapon=weapon;lastT=t;lastProgress=p;lastX=x;lastZ=z;
  // Geometry is history of active *presentation*, not a damage indicator.
  // During non-damaging parts of active the strip is even more subdued.
  const gain=frame.canHit?1:.60;
  sample(lanes[0],propAt(0),q,t,q.color,p,gain);
  if(weapon==='weavers')sample(lanes[1],propAt(1),q,t,q.off,p,gain);else resetLane(lanes[1]);
  group.visible=lanes[0].mesh.visible||lanes[1].mesh.visible;
 }
 function stats(){return {draws:group.visible?lanes.filter(l=>l.mesh.visible).length:0,samples:lanes.map(l=>l.size),triangles:lanes.reduce((n,l)=>n+(l.mesh.visible?Math.max(0,(l.size-1)*2):0),0)};}
 return {group,update,clear,stats,setCel(enabled){celMode=!!enabled;}};
}
