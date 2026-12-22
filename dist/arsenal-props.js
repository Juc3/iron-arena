// Factory dispatch only; every new geometry is authored by its own art group.
import {createArmament,poseArmamentDetail} from './combat-art.js';
import * as BladeAssets from './arsenal-blades.js';
import * as HeavyAssets from './arsenal-heavy.js';
import * as ArcanaAssets from './arsenal-arcana.js';
import {NEW_ARSENAL,arsenalIsFocus} from './arsenal-registry.js';
const creators=new Map(NEW_ARSENAL.map((item,i)=>[item.id,i<5?BladeAssets.createBladeProp:i<10?HeavyAssets.createHeavyProp:ArcanaAssets.createArcanaProp]));
const primers=new Map(NEW_ARSENAL.map((item,i)=>[item.id,i<5?BladeAssets.primeBlade:i<10?HeavyAssets.primeHeavy:ArcanaAssets.primeArcana]));
export function primeArsenalProp(T,id){const prime=primers.get(id);return typeof prime==='function'?prime(T,id):null;}
// Blade and Heavy packets require successful preparation; Arcana retains
// its explicit exact procedural fallback on missing/corrupt packets.
export const arsenalRequiresPrepared=id=>typeof primers.get(id)==='function'&&NEW_ARSENAL.findIndex(x=>x.id===id)<10;
export function createArsenalProp(T,id,options={}){
 const factory=creators.get(id);
 if(!factory)return createArmament(T,id,options);
 const prop=factory(T,id,options);
 if(!prop?.isGroup)throw Error('Missing authored prop '+id);
 prop.userData.arsenalId=id;prop.userData.armamentId=id;prop.userData.arcanaFocus=arsenalIsFocus(id);
 for(const m of prop.userData.arsenalIdleMotion??[]){const node=prop.getObjectByName(m.name);if(node&&['x','y','z'].includes(m.axis))m.base=m.mode==='float'?node.position[m.axis]:node.rotation[m.axis];}
 prop.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.userData.arsenalConceptColor=true;});
 return prop;
}
export function poseArsenalDetail(prop,phase,progress,reduced=false,time=0){
 if(!prop?.userData?.arsenalId){poseArmamentDetail(prop,phase,progress,reduced);return;}
 for(const m of prop.userData.arsenalIdleMotion??[]){
  const node=prop.getObjectByName(m.name),axis=m.axis;
  if(!node||!['x','y','z'].includes(axis))continue;
  const state=Number.isFinite(time)?time:0;
  const angle=reduced?0:Math.sin(state*(m.speed??1)+(m.phase??0));
  if(m.mode==='float')node.position[axis]=(m.base??0)+angle*(m.amplitude??.02);
  else if(m.mode==='rotate')node.rotation[axis]=(m.base??0)+(reduced?0:state*(m.speed??.3)+(m.phase??0));
 }
}
