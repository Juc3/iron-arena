import {elementalPalette} from './elemental-fx.js';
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
// Two actual mesh-local vertices from each of the authored relics, not the
// placeholder family stations. Named nodes permit the moving Rift light
// facet to carry its own ribbon. Cast-only foci intentionally have no strip.
const station=(node,a,b,family)=>Object.freeze({node,a:Object.freeze(a),b:Object.freeze(b),life:TRACE_STATIONS[family].life,alpha:.48});
export const RELIC_TRACE_STATIONS=Object.freeze({
 'sunken-crown':station('arsenal-sunken-crown-edges',[.109212,.625620,.000787],[.009792,1.088277,.000884],'rivet'),
 'ashglass-crescent':station('arsenal-ashglass-crescent-edges',[-.070560,.492113,-.003274],[-.133930,.960577,-.002556],'rivet'),
 'oathglass-rapier':station('arsenal-oathglass-rapier-edges',[.013429,.505567,-.000232],[.000008,1.091869,-.000080],'rivet'),
 'eclipse-talon':station('arsenal-eclipse-talon-edges',[.035605,.311723,.000032],[.017793,.574205,-.000227],'weavers'),
 thornwheel:station('arsenal-thornwheel-edges',[.021996,.983926,-.000753],[.403008,1.309167,-.002997],'survey'),
 'carillon-maul':station('base/carillon-bell-side',[0,.620630,-.338680],[0,.620630,.338680],'anvil'),
 'caldera-axe':station('base/caldera-side',[.041500,.563099,.346132],[.041500,.976069,.266886],'anvil'),
 'lantern-glaive':station('base/lantern-head',[-.254469,1.421898,-.038000],[.179064,1.531867,-.033540],'survey'),
 gateward:station('base/gate-front',[-.254488,-.226353,.149959],[.254488,.226353,.149959],'aegis'),
 'rift-talons':station('rift-light/rift-facet',[.132787,.393583,.024206],[.106377,.599500,.009284],'weavers')
});
// One contiguous five-column ribbon per hand. The narrow luminous crest
// and colored wake share a draw so paired relics still cost only two draws.
const COUNT=8,COLUMNS=5,MAX_VERTICES=COUNT*COLUMNS,SEGMENT_INDICES=(COLUMNS-1)*6,MAX_INDICES=(COUNT-1)*SEGMENT_INDICES;
const ACROSS=Object.freeze([0,.20,.65,.86,1]),ALPHA=Object.freeze([.08,.82,.97,1,.12]);
export const TRACE_BUDGET=Object.freeze({lanes:2,maxSamples:COUNT,columns:COLUMNS,maxDraws:2,maxTriangles:112,maxAlpha:.48});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function makeForgeMotionTrace(T,world){
 const group=new T.Group();group.name='Mounted action traces';group.visible=false;world.add(group);
 let celMode=false,previousMove=null,lastT=-1,lastProgress=-1,lastX=NaN,lastZ=NaN,lastWeapon=null,lastEquipment=null;
 const pointA=new T.Vector3(),pointB=new T.Vector3(),shadeA=new T.Color(),shadeB=new T.Color(),crest=new T.Color();
 const lanes=[buildLane('Lead mounted path'),buildLane('Paired mounted path')];
 function buildLane(name){
  const geo=new T.BufferGeometry(),positions=new Float32Array(MAX_VERTICES*3),colors=new Float32Array(MAX_VERTICES*4),indices=new Uint16Array(MAX_INDICES);
  for(let i=0;i<COUNT-1;i++)for(let c=0;c<COLUMNS-1;c++){
   const v=i*COLUMNS+c,k=i*SEGMENT_INDICES+c*6;
   indices.set([v,v+1,v+COLUMNS,v+1,v+COLUMNS+1,v+COLUMNS],k);
  }
  const position=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  const color=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);geo.setAttribute('color',color);
  // UV carries across-edge crest and wake age; one fixed typed array.
  const traceUV=new T.BufferAttribute(new Float32Array(MAX_VERTICES*2),2).setUsage(T.DynamicDrawUsage);geo.setAttribute('uv',traceUV);geo.setIndex(new T.BufferAttribute(indices,1));geo.setDrawRange(0,0);
  const material=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
  material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTraceUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTraceUv=uv;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTraceUv;').replace('#include <color_fragment>',`#include <color_fragment>
    // Existing strip spans actual mounted blade vertices. Narrow hot
    // ridge above HDR threshold plus a textured colored wake. No range
    // expansion, extra geometry, or contact inference.
    float wave=.035*sin(vTraceUv.y*24.)+.025*sin(vTraceUv.y*47.);
    float ridge=1.-smoothstep(.012,.095,abs(vTraceUv.x-.86-wave));
    float body=1.-smoothstep(.15,.51,abs(vTraceUv.x-.48+wave));
    float flow=.76+.24*sin(vTraceUv.y*23.+vTraceUv.x*17.);
    diffuseColor.rgb*=1.+(1.8*ridge+1.35*body*flow)*(1.-vTraceUv.y*.42);
    diffuseColor.a*=.80+.20*flow;
   `);
  };
  material.customProgramCacheKey=()=> 'iron-mounted-ribbon-v3';
  const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=-5;group.add(mesh);
  return {mesh,geo,position,color,traceUV,history:new Float32Array(COUNT*6),timestamps:new Float64Array(COUNT),head:0,size:0,cachedProp:null,cachedNode:null};
 }
 function resetLane(l){l.head=0;l.size=0;l.cachedProp=l.cachedNode=null;l.mesh.visible=false;l.geo.setDrawRange(0,0);}
 function clear(){
  for(const l of lanes)resetLane(l);
  group.visible=false;previousMove=null;lastT=lastProgress=-1;lastWeapon=lastEquipment=null;lastX=lastZ=NaN;
 }
 function sample(l,prop,q,t,shade,progress,gain,palette){
  if(!prop||prop.visible===false){resetLane(l);return;}
  // Read the actual rendered root (including paired mirroring), not a
  // guessed animation arc or the authoritative abstract damage footprint.
  if(l.cachedProp!==prop){l.cachedProp=prop;l.cachedNode=q.node?prop.getObjectByName(q.node):prop;}
  const node=l.cachedNode;
  if(!node||!node.visible){resetLane(l);return;}
  node.updateWorldMatrix(true,false);
  pointA.set(...q.a).applyMatrix4(node.matrixWorld);pointB.set(...q.b).applyMatrix4(node.matrixWorld);
  if(!Number.isFinite(pointA.x+pointA.y+pointA.z+pointB.x+pointB.y+pointB.z)){resetLane(l);return;}
  if(l.size){
   const last=(l.head+l.size-1)%COUNT,index=last*6,h=l.history,
    dA=Math.hypot(pointA.x-h[index],pointA.y-h[index+1],pointA.z-h[index+2]),
    dB=Math.hypot(pointB.x-h[index+3],pointB.y-h[index+4],pointB.z-h[index+5]);
   // A root discontinuity (camera reset/reload/dropped state) is not a
   // swept visual path. Don't bridge it with a long translucent triangle.
   if(t-l.timestamps[last]>.085||Math.max(dA,dB)>1.15){resetLane(l);}
   else if(t===l.timestamps[last]||Math.max(dA,dB)<.012){
    drawLane(l,q,t,shade,progress,gain,palette);return;
   }
  }
  const k=(l.head+l.size)%COUNT;
  if(l.size===COUNT)l.head=(l.head+1)%COUNT;else l.size++;
  const off=k*6,h=l.history;
  h[off]=pointA.x;h[off+1]=pointA.y;h[off+2]=pointA.z;h[off+3]=pointB.x;h[off+4]=pointB.y;h[off+5]=pointB.z;l.timestamps[k]=t;
  drawLane(l,q,t,shade,progress,gain,palette);
 }
 function drawLane(l,q,t,shade,progress,gain,palette){
  while(l.size&&t-l.timestamps[l.head]>q.life){l.head=(l.head+1)%COUNT;l.size--;}
  const n=l.size;l.mesh.visible=n>=2;l.geo.setDrawRange(0,Math.max(0,(n-1)*SEGMENT_INDICES));if(n<2)return;
  shadeA.setHex(palette?.dark??shade);shadeB.setHex(palette?.bright??shade);crest.setHex(palette?.white??0xf6efff);
  // Fade in/out within active. Use subdued opacity so target ring, warning,
  // and confirmed contact FX always carry more visual priority.
  const envelope=clamp(progress/.13,0,1)*clamp((1-progress)/.11,0,1);
  for(let i=0;i<n;i++){
   const j=(l.head+i)%COUNT,src=j*6,h=l.history;
   const age=clamp((t-l.timestamps[j])/q.life,0,1);
   // Taper the older wake toward the outer station; the newest sample
   // stays on the live mesh, both ends exactly as sampled.
   const taper=i===n-1?1:1-age*.39;
   let opacity=Math.pow(1-age,1.45)*q.alpha*envelope*gain;
   if(celMode)opacity=opacity>q.alpha*.48?q.alpha*.72:opacity>q.alpha*.16?q.alpha*.34:0;
   if(i===n-1)opacity*=.71;
   for(let v=0;v<COLUMNS;v++){
    const m=1-(1-ACROSS[v])*taper,k=(i*COLUMNS+v),dst=k*3,c=k*4;
    for(let xyz=0;xyz<3;xyz++)l.position.array[dst+xyz]=h[src+xyz]+(h[src+3+xyz]-h[src+xyz])*m;
    const color=v===0?shadeA:v===3?crest:shadeB;
    l.color.array[c]=color.r;l.color.array[c+1]=color.g;l.color.array[c+2]=color.b;
    l.color.array[c+3]=Math.min(TRACE_BUDGET.maxAlpha,opacity*ALPHA[v]);
    l.traceUV.setXY(k,ACROSS[v],age);
   }
  }
  l.position.needsUpdate=true;l.color.needsUpdate=true;l.traceUV.needsUpdate=true;
 }
 function update(frame,{weapon,equipment=weapon,propAt=null,reduced=false,enabled=true,moving=0,x=0,z=0,rolling=false}={}){
  const q=Object.hasOwn(RELIC_TRACE_STATIONS,equipment)?RELIC_TRACE_STATIONS[equipment]:equipment===weapon&&Object.hasOwn(TRACE_STATIONS,weapon)?TRACE_STATIONS[weapon]:null;
  const family=TRACE_STATIONS[weapon],palette=elementalPalette(equipment,null);
  if(!enabled||reduced||rolling||!q||!family||!propAt||frame?.phase!=='active'||frame.move?.id!==weapon||
    !Number.isFinite(frame.t)||!Number.isFinite(frame.phaseProgress)||!Number.isFinite(x+z)||moving>.18){clear();return;}
  const t=frame.t,p=clamp(frame.phaseProgress,0,1);
  if(previousMove!==frame.move||lastWeapon!==weapon||lastEquipment!==equipment||t<lastT||p<lastProgress||t-lastT>.085||Math.hypot(x-lastX,z-lastZ)>.24)clear();
  previousMove=frame.move;lastWeapon=weapon;lastEquipment=equipment;lastT=t;lastProgress=p;lastX=x;lastZ=z;
  // Geometry is history of active *presentation*, not a damage indicator.
  // During non-damaging parts of active the strip is even more subdued.
  const gain=frame.canHit?1:.60;
  const lead=propAt(0),off=weapon==='weavers'?propAt(1):null;
  if(equipment!==weapon&&lead?.userData?.arsenalId!==equipment){clear();return;}
  sample(lanes[0],lead,q,t,family.color,p,gain,palette);
  if(weapon==='weavers'&&(equipment===weapon||off?.userData?.arsenalId===equipment))sample(lanes[1],off,q,t,family.off,p,gain,palette);else resetLane(lanes[1]);
  group.visible=lanes[0].mesh.visible||lanes[1].mesh.visible;
 }
 function stats(){return {draws:group.visible?lanes.filter(l=>l.mesh.visible).length:0,samples:lanes.map(l=>l.size),triangles:lanes.reduce((n,l)=>n+(l.mesh.visible?Math.max(0,(l.size-1)*(COLUMNS-1)*2):0),0)};}
 return {group,update,clear,stats,setCel(enabled){celMode=!!enabled;}};
}
