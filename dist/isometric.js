// A diagonal orthographic view, with optional yaw and elevation and screen-relative ground input.
export const ISO_YAW = Math.PI / 4;
export const ISO_ELEVATION = Math.atan(Math.SQRT1_2);
export const ISO_ELEVATION_MIN = 29 * Math.PI / 180;
export const ISO_ELEVATION_MAX = 60 * Math.PI / 180;
export const clampIsoElevation=value=>Number.isFinite(value)?Math.max(ISO_ELEVATION_MIN,Math.min(ISO_ELEVATION_MAX,value)):ISO_ELEVATION;
export function isoOrbitGesture(yaw,elevation,dx,dy,width){
 const angle=yaw-dx*((2*Math.PI)/Math.max(370,width*.92));
 return {yaw:Math.atan2(Math.sin(angle),Math.cos(angle)),elevation:clampIsoElevation(elevation-dy*(Math.PI/550))};
}
export const ISO_DISTANCE = 18;
export const ISO_NEAR = 4;
export const ISO_FAR = 122;
const s=Math.sin(ISO_YAW), c=Math.cos(ISO_YAW);
const defaultRise=Math.sin(ISO_ELEVATION), defaultRun=Math.cos(ISO_ELEVATION);
export function isoAxes(sx,sz,yaw=ISO_YAW){
 const sy=yaw===ISO_YAW?s:Math.sin(yaw),cy=yaw===ISO_YAW?c:Math.cos(yaw);
 return {x:sx*-cy+sz*sy,z:sx*sy+sz*cy};
}
export const normalizeIsoZoom=value=>Number.isFinite(Number(value))&&value!==null&&value!==""?Math.max(80,Math.min(145,Math.round(Number(value)))):100;
export function isoFrame({x,z,aspect,target,yaw=ISO_YAW,elevation=ISO_ELEVATION,holdCenter=false,zoom=100}){
 const a=Math.max(.23,aspect), height=1.0;
 elevation=clampIsoElevation(elevation);
 const rise=elevation===ISO_ELEVATION?defaultRise:Math.sin(elevation),run=elevation===ISO_ELEVATION?defaultRun:Math.cos(elevation);
 const sy=yaw===ISO_YAW?s:Math.sin(yaw),cy=yaw===ISO_YAW?c:Math.cos(yaw);
 const dx=(target?.x??x)-x,dz=(target?.z??z)-z;
 const targetDistance=Math.hypot(dx,dz);
 const pair=!!target&&targetDistance<16;
 const centerX=x+(pair&&!holdCenter?dx*.37:0),centerZ=z+(pair&&!holdCenter?dz*.37:0);
 const right=pair?Math.abs(dx*-cy+dz*sy):0;
 const up=pair?Math.abs((dx*sy+dz*cy)*rise):0;
 // Use world-space height for wide displays and a minimum width for phones.
 // When orbiting on the player instead of the pair midpoint, fit the full offset.
 const fit=holdCenter?1:.64;
 const base=Math.max(6.8,4.8/a);
 const paired=pair?Math.max((right*fit+2)/a,up*fit+2.65):0;
 const halfHeight=Math.max(base/(normalizeIsoZoom(zoom)/100),paired);
 // A portrait locked view can grow taller than the old fixed near plane
 // allowed. Retreat along the orthographic axis (no change to screen x/y)
 // so the foreground and distant floor continue past every viewport edge.
 const depthReach=halfHeight*run/rise;
 const distance=Math.max(ISO_DISTANCE,ISO_NEAR+depthReach+1.25);
 const far=Math.max(ISO_FAR,distance+depthReach+22);
 return {camera:[centerX-sy*run*distance,height+rise*distance,centerZ-cy*run*distance],
  aim:[centerX,height,centerZ],halfWidth:halfHeight*a,halfHeight,yaw,elevation,distance,far};
}
export function isoScreen(frame,{x,y=0,z}){
 const yaw=frame.yaw??ISO_YAW, elevation=frame.elevation??ISO_ELEVATION;
 const rise=elevation===ISO_ELEVATION?defaultRise:Math.sin(elevation),run=elevation===ISO_ELEVATION?defaultRun:Math.cos(elevation);
 const sy=yaw===ISO_YAW?s:Math.sin(yaw),cy=yaw===ISO_YAW?c:Math.cos(yaw);
 const rx=x-frame.aim[0],ry=y-frame.aim[1],rz=z-frame.aim[2];
 const forward=rx*sy+rz*cy;
 return {x:(rx*-cy+rz*sy)/frame.halfWidth,y:(forward*rise+ry*run)/frame.halfHeight,
  depth:(frame.distance??ISO_DISTANCE)+forward*run-ry*rise};
}
export function isoLock(targets,state,frame,{soleFallback=false}={}){
 let best=null,score=Infinity;
 for(const t of targets){
  const d=Math.hypot(state.x-t.x,state.z-t.z);if(d>(t.range??13))continue;
  const p=isoScreen(frame,{x:t.x,y:t.height*.7,z:t.z});
  if(!(soleFallback&&targets.length===1)&&(Math.abs(p.x)>.97||Math.abs(p.y)>.93||p.depth<ISO_NEAR||p.depth>(frame.far??ISO_FAR)))continue;
  const rank=d+.35*Math.hypot(p.x,p.y);
  if(rank<score){score=rank;best=t;}
 }
 return best;
}
export function isoSwipe(targets,state,frame,active,direction){
 if(!active||!direction)return active;
 const start=isoScreen(frame,{x:active.x,y:active.height*.7,z:active.z});
 let chosen=active,best=Infinity;
 for(const t of targets){
  if(t===active||Math.hypot(t.x-state.x,t.z-state.z)>(t.range??13)+1)continue;
  const p=isoScreen(frame,{x:t.x,y:t.height*.7,z:t.z});
  const dx=(p.x-start.x)*direction;
  if(dx<.04||Math.abs(p.x)>.98||Math.abs(p.y)>.93||p.depth<ISO_NEAR||p.depth>(frame.far??ISO_FAR))continue;
  const score=dx+Math.abs(p.y-start.y)*.36;
  if(score<best){best=score;chosen=t;}
 }
 return chosen;
}

// Trim only foreground architecture, never the floor, actors, FX or shadows.
// The underlying arena geometry and colliders are untouched.
export function installIsoCutaway(arena){
 const cut={value:0}, materials=new Set();
 arena.group.traverse(o=>{
  if(!o.isInstancedMesh)return;
  for(const mat of Array.isArray(o.material)?o.material:[o.material])materials.add(mat);
 });
 for(const material of materials){
  const prior=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|iso-cutaway-1';
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.uniforms.isoCutDepth=cut;
   shader.vertexShader='varying vec2 vIsoWall;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 isoLocal=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     isoLocal=instanceMatrix*isoLocal;
    #endif
    vIsoWall=vec2(-mvPosition.z,(modelMatrix*isoLocal).y);`);
   shader.fragmentShader='uniform float isoCutDepth;\nvarying vec2 vIsoWall;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(vIsoWall.x<isoCutDepth && vIsoWall.y>.23)discard;`);
  };
  material.needsUpdate=true;
 }
 return (frame,hero,target)=>{
  if(!frame){cut.value=0;return;}
  const hd=isoScreen(frame,{x:hero.x,y:1.4,z:hero.z}).depth;
  const td=target?isoScreen(frame,{x:target.x,y:1.4,z:target.z}).depth:hd;
  cut.value=Math.max(ISO_NEAR,Math.min(hd,td)-1.5);
 };
}

// Project the machine's visible footprint in CSS pixels, not device pixels.
// A 44 px minimum hit width/height helps touch; the actual closest body wins.
export function isoTap(targets,state,frame,rect,clientX,clientY){
 if(!frame||rect.width<=0||rect.height<=0)return null;
 const x=clientX-rect.left,y=clientY-rect.top;
 if(x<0||x>rect.width||y<0||y>rect.height)return null;
 const elevation=frame.elevation??ISO_ELEVATION;
 const px=rect.width/(2*frame.halfWidth),py=rect.height/(2*frame.halfHeight);
 let best=null,bestScore=Infinity;
 for(const target of targets){
  if(target.group?.visible===false)continue;
  const anchor=isoScreen(frame,{x:target.x,y:target.height*.58,z:target.z});
  if(anchor.depth<ISO_NEAR||anchor.depth>(frame.far??ISO_FAR))continue;
  const sx=(anchor.x+1)*rect.width*.5,sy=(1-anchor.y)*rect.height*.5;
  const width=Math.max(22,px*target.radius*(target.id==='lanternray'?1.58:1.08));
  const height=Math.max(22,py*(target.radius*1.1*Math.sin(elevation)+target.height*.6*Math.cos(elevation)));
  if(sx+width<0||sx-width>rect.width||sy+height<0||sy-height>rect.height)continue;
  const dx=(x-sx)/width,dy=(y-sy)/height,d=dx*dx+dy*dy;
  if(d>1)continue;
  const inRange=Math.hypot(target.x-state.x,target.z-state.z)<=(target.range??13);
  const score=d+anchor.depth*.0004;
  if(score<bestScore){best={target,inRange};bestScore=score;}
 }
 return best;
}
