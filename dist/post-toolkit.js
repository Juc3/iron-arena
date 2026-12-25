/** A/B owner: only one post backend can have live targets at a time.
 * Classic cinematic stays intact, including depth-aware camera velocity blur.
 * pmndrs is an opt-in lazy module and never a playable-start dependency.
 */
import {makeCinematicPost} from './cinematic-post.js';
export const normalizePostBackend=value=>value==='pmndrs'?'pmndrs':'cinematic';
export function makeToolkitPost(T,renderer,{loader=()=>import('./pmndrs-post.js')}={}){
 const classic=makeCinematicPost(T,renderer);
 let alternate=null,pending=null,loadFailure='',requested='cinematic',backend='cinematic',fallbackReason='',disposed=false;
 function ensureModule(){
   if(alternate||disposed)return Promise.resolve(!!alternate);
   if(!pending&&!loadFailure)pending=Promise.resolve().then(loader).then(mod=>{
     if(disposed)return false;
     alternate=mod.makePmndrsPost(T,renderer);return true;
   }).catch(error=>{loadFailure='pmndrs unavailable: '+String(error?.message||error).slice(0,96);return false;}).finally(()=>pending=null);
   return pending||Promise.resolve(false);
 }
 function setBackend(value){
   value=normalizePostBackend(value);
   if(disposed)return Promise.resolve(false);
   if(requested!==value){
    requested=value;fallbackReason='';classic.bypass('profile changed');alternate?.bypass('profile changed');backend='cinematic';
   }
   return requested==='pmndrs'?ensureModule():Promise.resolve(true);
 }
 function render(scene,camera,options={}){
   if(disposed)return renderer.render(scene,camera);
   fallbackReason='';
   if(requested==='pmndrs'&&alternate){
    // Free old full-resolution HDR attachments before building the new
    // composer. Check known fallback first: otherwise a failed alternate
    // could destroy & re-create the classic framebuffers on every frame.
    const check=alternate.preflight(options);
    if(check.ok){
     if(backend==='cinematic'&&classic.isActive())classic.bypass('profile changed');
     if(alternate.render(scene,camera,options)){backend='pmndrs';return;}
     fallbackReason=alternate.stats().reason;
    }else{fallbackReason=check.reason;alternate.bypass(check.reason);}
   }else if(requested==='pmndrs'){
    fallbackReason=loadFailure||'pmndrs loading';
    if(!loadFailure)void ensureModule();
   }
   if(backend==='pmndrs')alternate?.bypass('fallback');
   backend='cinematic';classic.render(scene,camera,options);
 }
 function bypass(why='off'){
   classic.bypass(why);alternate?.bypass(why);backend='cinematic';fallbackReason='';
 }
 return {
   render,setBackend,bypass,
   resetHistory(){classic.resetHistory();alternate?.resetHistory();},
   invalidateGPU(){classic.invalidateGPU();alternate?.invalidateGPU();loadFailure='';fallbackReason='';backend='cinematic';if(requested==='pmndrs'&&!alternate)void ensureModule();},
   isActive:()=>backend==='pmndrs'?!!alternate?.isActive():classic.isActive(),
   dispose(){disposed=true;classic.dispose();alternate?.dispose();alternate=null;},
   stats:()=>({...((backend==='pmndrs'?alternate:classic)?.stats()??classic.stats()),backend,requested,fallbackReason,loading:!!pending})
 };
}
