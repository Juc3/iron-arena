// A single touch owner with mutually exclusive tap/hold outcomes. The
// wall-clock gesture threshold is independent of fixed simulation ticks or
// the selected gameplay tempo. No timeout can outlive cancellation.
export const DODGE_HOLD_MS=190;
// WebKit has supplied epoch and relative timestamps; normalize both into
// the performance clock so events queued behind a slow frame retain the
// physical press duration. Invalid/synthetic zero stamps use dispatch time.
export function dodgeEventTime(stamp,now,timeOrigin){
 const t=stamp>1e10?stamp-timeOrigin:stamp;
 return Number.isFinite(t)&&t>0&&t<=now+100?t:now;
}
export function makeDodgeHold(threshold=DODGE_HOLD_MS){
 let pointerId=null,started=0;
 const active=(id)=>pointerId!==null&&pointerId===id;
 const held=(now)=>pointerId!==null&&Number.isFinite(now)&&now-started>=threshold;
 function reset(){const id=pointerId;pointerId=null;started=0;return id;}
 return Object.freeze({
  get pointerId(){return pointerId;},
  press(id,now){if(pointerId!==null||id==null||!Number.isFinite(now))return false;pointerId=id;started=now;return true;},
  held,
  release(id,now,{cancelled=false}={}){
   if(!active(id))return null;
   const result=cancelled||!Number.isFinite(now)||now<started?'cancel':held(now)?'hold':'tap';
   reset();return result;
  },
  reset
 });
}
// Presentation/FX use actual post-collision travel, not a button alone.
export function resolvedSprint(command,dx,dz,dt,aimX,aimZ){
 if(!command||!Number.isFinite(dx+dz+dt+aimX+aimZ)||dt<=0)return false;
 const travel=Math.hypot(dx,dz),intent=Math.hypot(aimX,aimZ);
 return travel/dt>.045&&intent>.13&&(dx*aimX+dz*aimZ)>.35*travel*intent;
}
