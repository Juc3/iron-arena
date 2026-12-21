export const TRAINING_TARGET=Object.freeze({x:0,z:12.0,radius:1.05,height:1.9,range:13.0});
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function targetBearing(x,z,target=TRAINING_TARGET){
 return Math.atan2(target.x-x,target.z-z);
}
export function easeHeading(from,to,dt){
 const turn=((to-from+Math.PI)%TAU+TAU)%TAU-Math.PI;
 return from+turn*(1-Math.exp(-Math.max(0,dt)*11));
}
export function lockFrame({x,z,yaw,pitch,portrait,locked},target=TRAINING_TARGET){
 const d=Math.hypot(target.x-x,target.z-z),fx=Math.sin(yaw),fz=Math.cos(yaw);
 const spread=(portrait?5.0:4.65)+(locked?clamp((d-3)*.32,0,2.45):0);
 const ahead=locked?clamp(d*.38,.82,4.30):.92;
 return {camera:[x-fx*spread+fz*.30,1.9+(pitch+.12)*spread+(locked?.40:0),z-fz*spread-fx*.30],
  aim:[x+fx*ahead,locked?1.34:1.34+Math.max(0,.145-pitch)*.70,z+fz*ahead]};
}
export function clearTargetOverlap(state,oldX,oldZ,target=TRAINING_TARGET){
 const px=state.x-target.x,pz=state.z-target.z,d=Math.hypot(px,pz);
 if(d>=target.radius)return;
 let nx=oldX-target.x,nz=oldZ-target.z;
 const base=Math.hypot(nx,nz);
 if(base>.0001){nx/=base;nz/=base;}else{nx=Math.sin(state.heading+Math.PI);nz=Math.cos(state.heading+Math.PI);}
 state.x=target.x+nx*target.radius;state.z=target.z+nz*target.radius;
 const toward=state.vx*nx+state.vz*nz;
 if(toward<0){state.vx-=toward*nx;state.vz-=toward*nz;}
}
