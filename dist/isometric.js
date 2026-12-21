// A fixed diagonal orthographic view, with screen-relative ground input.
export const ISO_YAW = Math.PI / 4;
export const ISO_ELEVATION = Math.atan(Math.SQRT1_2);
export const ISO_DISTANCE = 18;
export const ISO_NEAR = 4;
const s=Math.sin(ISO_YAW), c=Math.cos(ISO_YAW);
const rise=Math.sin(ISO_ELEVATION), run=Math.cos(ISO_ELEVATION);
const forwardX=s, forwardZ=c, rightX=-c, rightZ=s;
export function isoAxes(sx,sz){
 return {x:sx*rightX+sz*forwardX,z:sx*rightZ+sz*forwardZ};
}
export function isoFrame({x,z,aspect,target}){
 const a=Math.max(.23,aspect), height=1.0;
 const dx=(target?.x??x)-x,dz=(target?.z??z)-z;
 const distance=Math.hypot(dx,dz);
 const pair=!!target&&distance<16;
 const centerX=x+(pair?dx*.37:0),centerZ=z+(pair?dz*.37:0);
 const right=pair?Math.abs(dx*rightX+dz*rightZ):0;
 const up=pair?Math.abs((dx*forwardX+dz*forwardZ)*rise):0;
 // Use world-space height for wide displays and a minimum width for phones.
 const halfHeight=Math.max(6.8,4.8/a,(right*.64+2)/a,up*.64+2.65);
 return {camera:[centerX-forwardX*run*ISO_DISTANCE,height+rise*ISO_DISTANCE,centerZ-forwardZ*run*ISO_DISTANCE],
  aim:[centerX,height,centerZ],halfWidth:halfHeight*a,halfHeight};
}
export function isoScreen(frame,{x,y=0,z}){
 const rx=x-frame.aim[0],ry=y-frame.aim[1],rz=z-frame.aim[2];
 const forward=rx*forwardX+rz*forwardZ;
 return {x:(rx*rightX+rz*rightZ)/frame.halfWidth,y:(forward*rise+ry*run)/frame.halfHeight,
  depth:ISO_DISTANCE+forward*run-ry*rise};
}
export function isoLock(targets,state,frame,{soleFallback=false}={}){
 let best=null,score=Infinity;
 for(const t of targets){
  const d=Math.hypot(state.x-t.x,state.z-t.z);if(d>(t.range??13))continue;
  const p=isoScreen(frame,{x:t.x,y:t.height*.7,z:t.z});
  if(!(soleFallback&&targets.length===1)&&(Math.abs(p.x)>.97||Math.abs(p.y)>.93||p.depth<ISO_NEAR))continue;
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
  if(dx<.04||Math.abs(p.x)>.98||Math.abs(p.y)>.93||p.depth<ISO_NEAR)continue;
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
 const px=rect.width/(2*frame.halfWidth),py=rect.height/(2*frame.halfHeight);
 let best=null,bestScore=Infinity;
 for(const target of targets){
  if(target.group?.visible===false)continue;
  const anchor=isoScreen(frame,{x:target.x,y:target.height*.58,z:target.z});
  if(anchor.depth<ISO_NEAR||anchor.depth>122)continue;
  const sx=(anchor.x+1)*rect.width*.5,sy=(1-anchor.y)*rect.height*.5;
  const width=Math.max(22,px*target.radius*(target.id==='lanternray'?1.58:1.08));
  const height=Math.max(22,py*(target.radius*.64+target.height*.49));
  if(sx+width<0||sx-width>rect.width||sy+height<0||sy-height>rect.height)continue;
  const dx=(x-sx)/width,dy=(y-sy)/height,d=dx*dx+dy*dy;
  if(d>1)continue;
  const inRange=Math.hypot(target.x-state.x,target.z-state.z)<=(target.range??13);
  const score=d+anchor.depth*.0004;
  if(score<bestScore){best={target,inRange};bestScore=score;}
 }
 return best;
}
