// Isolated Phase D render adapter architecture; source authority stays intact.
const rootOf=o=>{for(;o?.parent;o=o.parent){}return o;};
const drawable=o=>o?.isMesh||o?.isLine||o?.isPoints||o?.isSprite;
const isAncestor=(a,b)=>{for(let p=b;p;p=p.parent)if(p===a)return true;return false;};
const visibleThrough=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const equalMat=(a,b)=>a.elements.every((v,i)=>Math.abs(v-b.elements[i])<1e-10);
export const NATIVE_OCCLUSION_LAYER=31;
export function makeStage(T,world){
 const staging=new T.Scene(),renderParent=new T.Group();
 staging.name='Isolated native presentation staging scene';renderParent.name='Private native render transaction';
 staging.add(renderParent);staging.updateMatrixWorld(true);world.updateMatrixWorld(true);
 if(!equalMat(world.matrixWorld,staging.matrixWorld))throw Error('World/staging root transforms differ; no native overlay');
 return{staging,renderParent};
}
// Current actual Phase D armed-source overlap is not qualified. Independent
// context permit is NOT a query parameter or inferred from relic ID.
export function phaseDNativeEligibility(c){
 if(!c?.requested)return{ok:false,reason:'disabled'};
 if(!c.sourceEnabled||!c.graphEnabled||!c.analogEnabled)return{ok:false,reason:'requires exact Phase D source flags'};
 if(c.rolling||c.attack||c.cast||c.charge||c.hit||c.locked||c.preview||c.staged||c.reduced||c.comic||c.mode!=='free'||c.artStyle!=='original'||c.graphicsPaused||c.documentHidden)return{ok:false,reason:'action/mode/style outside qualified source scope'};
 if(!c.fixed||!c.sourceActive||!c.sourceEligible||!c.actorVisible)return{ok:false,reason:'no actual qualified fixed source pose'};
 if(c.sourcePropVisible)return{ok:false,reason:'armed visual not permitted in Phase D source'};
 if(!c.independentUnarmedPermit)return{ok:false,reason:'actual Phase D native unarmed geometry audit not qualified'};
 return{ok:true,reason:'private qualified unarmed source',kind:'unarmed'};
}
export function snapshotBindWrists(T,sourceRoot){
 // Raw original GLTF before any presentation mutation. Lightweight two-bone
 // snapshot preserves original local quaternion and independent world bind.
 sourceRoot.updateMatrixWorld(true);
 const result=new T.Group();result.name='Original anatomical bind wrist snapshot';
 for(const side of ['l','r']){
  const src=sourceRoot.getObjectByName('hand_'+side);if(!src?.isBone)throw Error('Actual original bind wrist missing');
  const b=new T.Bone();b.name=src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);
  b.matrixAutoUpdate=false;b.matrix.copy(src.matrixWorld);result.add(b);
 }
 result.updateMatrixWorld(true);return result;
}
export function createRenderTransaction(T,{world,sourceRoot,staging,renderParent,adapter,mount,kind='armed-pilot',getAuthorityProp=null,onTransition=()=>{}}){
 if(rootOf(sourceRoot)!==world||rootOf(renderParent)!==staging||renderParent.parent!==staging||staging===world||!adapter?.native||!isAncestor(renderParent,adapter.native))throw Error('Actual source and isolated visual staging invalid');
 function ancestorInvalid(){return isAncestor(sourceRoot,renderParent)||isAncestor(renderParent,sourceRoot);}
 if(ancestorInvalid())throw Error('Visual/source roots overlap');
 let lastTick=-1,ready=false,prepared=null,disposed=false,lastRendered=false,rendering=false,reason='not yet synchronized';
 function fail(why){ready=false;prepared=null;reason=why;}
 function syncAfterFixed({tick,eligible,carryContext=null,rollArt=null}){
  if(disposed)throw Error('Disposed presentation transaction');
  if(rendering||renderParent.parent!==staging)throw Error('Fixed simulation during native world render');
  if(!Number.isSafeInteger(tick)||tick<=lastTick)throw Error('Fixed-tick visual sequence must be strictly monotonic');
  lastTick=tick;
  if(!eligible?.ok){fail(eligible?.reason??'unqualified fixed context');return{active:false,reason,tick};}
  try{
   if(!visibleThrough(sourceRoot))throw Error('source not visible');
   prepared=adapter.syncAfterBody({tick,rollArt,carryContext});mount?.update();
   if(kind==='unarmed'){if(prepared.entry!==null||prepared.rows.length||adapter.props.length||Object.values(prepared.states).some(s=>s!=='open')||(getAuthorityProp&&getAuthorityProp(0)))throw Error('unarmed native source cannot show any prop or closed hand');}
   else{if(prepared.entry!=='sunken-crown'||prepared.rows.some(r=>!r.visible||r.phase!=='held'))throw Error('actual supported held source absent');if(!adapter.props.length||adapter.props.some(p=>!p.source||rootOf(p.source)!==world||!visibleThrough(p.source)||p.holder.visible!==true||(getAuthorityProp&&getAuthorityProp(p.st.lane)!==p.source)))throw Error('actual source prop isolation or visibility changed');}
   for(const p of adapter.props){let extra=false;p.clone.traverse(o=>{if(o.isLight||o.isCamera||o.isAudio||o.isPositionalAudio)extra=true;});if(extra)throw Error('cloned source prop contains independent effect/light/audio');}
   ready=true;reason='qualified staged visual';return{active:true,reason,tick,prepared};
  }catch(e){fail(e.message);return{active:false,reason,tick};}
 }
 function transition(active){if(lastRendered!==active){lastRendered=active;onTransition(active);}}
 function draw({camera,renderer,eligible,drawWorld}){
  if(disposed||rendering)throw Error('Invalid nested/disposed native render transaction');
  if(typeof drawWorld!=='function')throw Error('Original world draw callback required');
  // Never render stale staged rows after mode/equipment/visibility changes.
  if(!ready||!eligible?.ok||renderParent.parent!==staging||!visibleThrough(sourceRoot)||(kind==='unarmed'&&getAuthorityProp&&getAuthorityProp(0))||adapter.props.some(p=>rootOf(p.source)!==world||!visibleThrough(p.source)||!p.holder.visible||(getAuthorityProp&&getAuthorityProp(p.st.lane)!==p.source))){
   transition(false);return{active:false,reason:eligible?.ok?reason:eligible?.reason??reason,value:drawWorld()};
  }
  world.updateWorldMatrix(false,false);staging.updateWorldMatrix(false,false);if(!equalMat(world.matrixWorld,staging.matrixWorld)||ancestorInvalid()){fail('World/staging identity no longer valid');transition(false);return{active:false,reason,value:drawWorld()};}
  const hiddenMask=1<<NATIVE_OCCLUSION_LAYER;
  if(camera.layers.mask&hiddenMask){fail('Native source suppression layer already visible to camera');transition(false);return{active:false,reason,value:drawWorld()};}
  // Temporary render-only flags. Authoritative visible, pose/trace/mount
  // transforms, materials, gameplay and all original effects remain intact.
  const old=new Map(),mute=o=>{if(drawable(o)&&!old.has(o)){old.set(o,{mask:o.layers.mask,cast:o.castShadow});o.layers.set(NATIVE_OCCLUSION_LAYER);o.castShadow=false;}};
  const roots=[sourceRoot,...adapter.props.map(p=>p.source)];let value;
  rendering=true;
  try{
   for(const r of roots)r.traverse(mute);
   world.add(renderParent);renderParent.updateWorldMatrix(true,true);transition(true);
   value=drawWorld(); // Entire original direct or composer world draw.
   if(value?.then)throw Error('Async world render callback is unsafe');
  }finally{
   if(renderParent.parent===world)staging.add(renderParent);
   for(const [o,b]of old){o.layers.mask=b.mask;o.castShadow=b.cast;}
   renderParent.updateWorldMatrix(true,true);rendering=false;
  }
  return{active:true,reason,tick:lastTick,value,muted:old.size};
 }
 function invalidate(why='context/equipment changed'){fail(why);transition(false);}
 function dispose(){if(disposed)return;if(rendering)throw Error('Cannot dispose during draw');invalidate('disposed');mount?.restore();adapter.dispose();renderParent.removeFromParent();disposed=true;}
 return{syncAfterFixed,draw,invalidate,dispose,stage:staging,renderParent,status:()=>({ready,reason,lastTick,lastRendered,disposed})};
}
