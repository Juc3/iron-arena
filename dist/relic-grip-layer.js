// Optional, presentation-only layer on the existing Marshal adapter. Data is
// fitted from the actual authored digital relic surfaces. Never moves arm,
// wrist, mount, root, weapon or any gameplay state. No real-world dimensions.
export async function loadRelicGripBank(){
 const [fit,bank]=await Promise.all([fetch(new URL('./character-lab-assets/relic-grip-fit.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Grip fit asset unavailable');return r.json();}),fetch(new URL('./character-lab-assets/handcraft-retargeted.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Handcraft bank unavailable');return r.json();})]);
 if(fit.model!==bank.target_original||fit.optimized!==bank.target_optimized||!fit.relics||bank.fps!==60)throw Error('Grip bank model contract mismatch');
 for(const [id,sides] of Object.entries(fit.relics))for(const [side,p] of Object.entries(sides)){if(!['l','r'].includes(side)||!Number.isFinite(p.weight)||p.weight<0||p.weight>1||!Number.isFinite(p.gain)||p.gain<0||p.gain>.35||!Array.isArray(p.quaternions)||p.quaternions.length!==15||p.quaternions.some(q=>q.length!==4||q.some(x=>!Number.isFinite(x))||Math.abs(Math.hypot(...q)-1)>.001))throw Error('Invalid fitted grip '+id+'/'+side);}
 return {fit,bank};
}
export function makeRelicGripLayer(T,data){
 const {fit,bank}=data,goal=new T.Quaternion(),a=new T.Quaternion(),b=new T.Quaternion(),ref=new T.Quaternion(),delta=new T.Quaternion(),turn=new T.Quaternion();
 const scratch=new T.Quaternion();let last={relic:null,applied:[],withheld:[]};
 function clipQ(clip,track,f,out){const i=Math.floor(f),j=Math.min(i+1,clip.frames-1),seq=clip.tracks[track];out.fromArray(seq,i*4);scratch.fromArray(seq,j*4);return out.slerp(scratch,f-i).normalize();}
 function apply(marshal,{id,time=0,phase=null,enabled=true,reduced=false,allowExperimental=false}={}){
  last={relic:id,applied:[],withheld:[]};if(!enabled||!marshal||!Number.isFinite(time)||Math.abs(marshal.bodyScale()-1)>1e-6)return last;
  const rows=fit.relics[id];if(!rows)return last;let changed=false;
  for(const side of marshal.sides){const hand=side.hand.name.at(-1),p=rows[hand],socket=side.d.elbow.getObjectByName(side.d.s>0?'combat-grip-R':'combat-grip-L');if(!socket?.visible||!p)continue;
   if(!p.runtime&&!allowExperimental){last.withheld.push(hand);continue;}const weight=p.runtime?p.weight:p.experimentalWeight??0,gain=reduced||!p.runtime?0:p.gain;if(weight<=0&&gain<=0){last.withheld.push(hand);continue;}
   // Time is a display-only cyclic hold envelope; never changes attacks/charges/stamina.
   const span=p.mode==='floating'?61:85,start=p.mode==='floating'?24:63,reference=p.mode==='floating'?44:63;
   const f=start+(phase!==null?Math.max(0,Math.min(1,phase)):((time%1.4166667+1.4166667)%1.4166667)/1.4166667)*span;const env=Math.sin(Math.PI*(f-start)/span)**2;const clip=bank.clips[(p.mode==='floating'?'Fan':'Handle')+'_'+hand];
   for(let i=0;i<15;i++){const bone=side.fingers[i];goal.fromArray(p.quaternions[i]).normalize();bone.quaternion.slerp(goal,weight).normalize();if(gain&&clip){clipQ(clip,bone.name,f,a);ref.fromArray(clip.tracks[bone.name],reference*4).normalize();delta.copy(ref).invert().multiply(a);turn.identity().slerp(delta,gain*env).normalize();bone.quaternion.multiply(turn).normalize();}}changed=true;last.applied.push({side:hand,weight,gain,mode:p.mode??'grip',experimental:!p.runtime});
  }
  if(changed)marshal.group.updateWorldMatrix(true,true);return last;
 }
 return {apply,stats:()=>last,fit};
}
