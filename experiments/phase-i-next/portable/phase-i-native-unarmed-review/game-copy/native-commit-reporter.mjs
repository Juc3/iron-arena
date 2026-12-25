// Presentation-only commit reporter. A failed native observer cannot relatch
// within this session, and only a completed world draw becomes an active badge.
export function makeNativeCommitReporter({badge,canvas,requested=false}={}){
 let failed='',synced=null,last={kind:'pending',reason:'Waiting for private unarmed review'},published='';
 const errorText=e=>String(e?.message??e??'unknown presentation failure').slice(0,180);
 function publish(){
  const key=[last.kind,last.reason].join('|');
  if(key===published)return;published=key;if(!requested){if(badge)badge.hidden=true;return;}
  const label=last.kind==='native'?'PRIVATE · UNARMED ONLY — native visual':last.kind==='native-roll'?'PRIVATE · UNARMED ONLY — native roll diagnostic':last.kind==='original'?(failed?'PRIVATE · UNARMED ONLY — original fallback (native unavailable)':'PRIVATE · UNARMED ONLY — original visual'):last.kind==='draw-failed'?'PRIVATE · UNARMED ONLY — display error':'PRIVATE · UNARMED ONLY — original pending';
  if(canvas?.dataset){canvas.dataset.nativeReview=last.kind;canvas.dataset.nativeReviewReason=last.reason;}
  if(badge){badge.hidden=!requested;badge.dataset.mode=last.kind;badge.textContent=label;badge.title=last.reason;}
 }
 function record(kind,reason){last={kind,reason};publish();return {...last};}
 function fail(reason){if(!failed)failed=errorText(reason);synced=null;record('pending',failed);return failed;}
 function invalidate(reason){synced=null;return record('pending',failed||errorText(reason));}
 function inspectSync({eligible,result,tick}){
  synced=null;if(!eligible?.ok)return {ok:false,reason:eligible?.reason??'unqualified source context'};
  if(failed)return {ok:false,reason:failed};
  if(result?.active!==true||result.tick!==tick)return {ok:false,reason:fail(result?.reason??'Native fixed sync not committed')};
  synced={tick,kind:eligible.kind};return {ok:true};
 }
 function original(draw,reason){
  try{const value=draw();record('original',failed||reason||'Original context');return {active:false,value};}
  catch(e){record('draw-failed',errorText(e));throw e;}
 }
 function draw({attempt,eligible,tick,nativeDraw,originalDraw,onFailure=()=>{},fallbackReason='Unsupported or not yet qualified'}){
  if(!attempt||failed||!synced||synced.tick!==tick||!eligible?.ok)return original(originalDraw,fallbackReason);
  let result;
  try{result=nativeDraw();}catch(e){
   const reason=fail(e);onFailure(reason);return original(originalDraw,reason);
  }
  if(result?.active===true&&result.tick===tick){record(eligible.kind?.startsWith('forward-roll')?'native-roll':'native',eligible.kind);return result;}
  // Transaction active:false means it already completed an original draw.
  // Unknown return is not a commitment; issue one explicit original draw.
  const reason=fail(result?.reason??'Native render transaction not committed');
  onFailure(reason);
  if(result?.active===false){record('original',reason);return result;}
  return original(originalDraw,reason);
 }
 publish();
 return {inspectSync,draw,fail,invalidate,get failed(){return failed;},get status(){return {...last};}};
}
