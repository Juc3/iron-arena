// A single renderer changes camera geometry, not the physics or selected target.
export const VIEW_HEIGHT=1.91;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function viewFov(mode,aspect){
 return mode==='first'?(aspect<.89?76:55):(aspect<.89?54:46);
}
export function requestView(active,queued,rolling){
 const next=(queued??active)==='third'?'first':'third';
 if(rolling)return {active,queued:next===active?null:next};
 return {active:next,queued:null};
}
export function firstAimPitch(freePitch,x,z,target=null){
 if(!target)return clamp((.136-freePitch)*1.65,-.76,.70);
 const d=Math.max(.55,Math.hypot(x-target.x,z-target.z));
 return clamp(Math.atan2(target.height-VIEW_HEIGHT,d),-.65,.50);
}
export function firstFrame({x,z,yaw,elevation}){
 const dirX=Math.sin(yaw),dirZ=Math.cos(yaw);
 // Uncoupled from the mesh, gait, and roll: a steady horizon and fixed height.
 const c=[x,VIEW_HEIGHT,z],look=6*Math.cos(elevation);
 return {camera:c,aim:[x+dirX*look,VIEW_HEIGHT+6*Math.sin(elevation),z+dirZ*look]};
}
