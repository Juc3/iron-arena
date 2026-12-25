export const AUTO_LOCK_IN=5;
export const AUTO_LOCK_OUT=5.4;
// Manual locks are never replaced by nearby enemies. A manual unlock
// suppresses re-acquisition until the immediate encounter is left.
export function nearbyLock(targets,hero,current,source,suppressed=false){
 if(current&&source!=='auto')return {target:current,suppressed};
 let nearest=null,distances=Infinity;
 for(const t of targets){
  const distance=(t.x-hero.x)**2+(t.z-hero.z)**2;
  if(distance<distances){nearest=t;distances=distance;}
 }
 if(suppressed&&distances<=AUTO_LOCK_OUT**2)return {target:null,suppressed:true};
 if(current&&targets.includes(current)&&(current.x-hero.x)**2+(current.z-hero.z)**2<=AUTO_LOCK_OUT**2){
  return {target:current,suppressed:false};
 }
 return {target:distances<=AUTO_LOCK_IN**2?nearest:null,suppressed:false};
}
