// Geometry is saved in normalized safe-screen coordinates, independently for
// portrait and landscape. Layout editing never sends an event to game controls.
const one=(id,label,x,y,size=52,group='all')=>Object.freeze({id,label,x,y,size,group});
export const TOUCH_LAYOUT_CONTROLS=Object.freeze([
 one('stick','Joystick',.13,.88,82,'field'),one('orbit','Camera',.11,.73,49,'field'),
 one('roll','Dodge / sprint',.88,.88,82,'field'),
 one('attack','Main attack',.65,.90,56,'combat'),
 one('attackAlt1','Attack 2',.57,.79,46,'combat'),one('attackAlt2','Attack 3',.71,.79,46,'combat'),
 one('protocolCast','Combat cast',.89,.71,48,'combat'),
 one('cast','Cast',.68,.89,54,'annex'),
 one('practice','Practice',.11,.135,54),one('lock','Lock',.72,.055,48,'field'),
 one('cycle','Next target',.55,.055,48,'field'),
 one('audit','Debug',.91,.055,48,'field'),
 one('retryEndless','Retry Endless',.35,.13,64,'endless'),
 one('retryRail','Retry drill',.35,.13,64,'rail'),
 one('modelExit','Exit model',.90,.055,58,'model'),
 one('modelPrev','Previous model',.24,.88,48,'model'),
 one('modelNext','Next model',.76,.88,48,'model'),
 one('playSwing','Play model move',.50,.91,50,'model'),
]);
const specs=new Map(TOUCH_LAYOUT_CONTROLS.map(x=>[x.id,x]));
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
// Original, corner-anchored Forge Arc: one deterministic geometry contract
// serves the live field, hidden controls and the editor. All dimensions CSS px.
export const TOUCH_HUD_SCHEMES=Object.freeze(['forge','mirror','classic']);
export function forgeTouchLayout(w,h,mirror=false){
 const out={},compact=w<350||h<330;
 const add=(id,x,y,size)=>{out[id]=fitTouchControl({x:(mirror?w-x:x)/w,y:y/h,size},w,h);};
 const sizes=compact?{stick:76,main:64,roll:60,alt:48,util:44}:{stick:84,main:70,roll:66,alt:52,util:48};
 const {stick,main,roll,alt,util}=sizes;
 const bot=Math.max(main,roll)/2+9, right=roll/2+9, mainX=right+roll/2+main/2+11;
 const upper=bot+main/2+alt/2+9, rail=upper+alt/2+util/2+9;
 add('stick',stick/2+10,h-stick/2-11,stick);
 add('orbit',util/2+10,h-stick-11-util/2-11,util);
 add('roll',w-right,h-bot,roll);add('attack',w-mainX,h-bot,main);
 add('attackAlt1',w-mainX,h-upper,alt);add('attackAlt2',w-right,h-upper,alt);
 add('protocolCast',w-right,h-rail,util);add('cast',w-right,h-rail,util);
 add('lock',w-right-util-10,h-rail,util);add('cycle',w-right-2*(util+10),h-rail,util);
 return out;
}
export function cleanTouchHud(data,saved){
 const raw=data?.hud;
 const scheme=side=>TOUCH_HUD_SCHEMES.includes(raw?.[side])?raw[side]:Object.keys(saved[side]).length?'classic':'forge';
 return {portrait:scheme('portrait'),landscape:scheme('landscape'),opacity:limit(Number.isFinite(raw?.opacity)?Math.round(raw.opacity):100,72,100),movement:raw?.movement==='fixed'?'fixed':'floating'};
}
export function cleanTouchLayout(data){
 const out={portrait:{},landscape:{}};
 for(const orientation of Object.keys(out))for(const [id,p] of Object.entries(data?.[orientation]??{})){
  if(!specs.has(id)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isFinite(p?.size))continue;
  out[orientation][id]={x:limit(p.x,0,1),y:limit(p.y,0,1),size:limit(Math.round(p.size),44,126)};
 }
 return out;
}
export function fitTouchControl(p,w,h){
 const size=limit(Math.round(p.size),Math.min(44,w,h),Math.min(126,w,h));
 const rx=size/2/w,ry=size/2/h;
 return {x:limit(p.x,rx,1-rx),y:limit(p.y,ry,1-ry),size};
}
export function sharesTouchView(a,b){
 if(a==='all'||b==='all'||a===b)return true;
 if(a==='model'||b==='model')return false;
 if(a==='field'||b==='field')return true;
 if(a==='annex'||b==='annex')return false;
 return !(a==='rail'&&b==='endless'||a==='endless'&&b==='rail');
}
export function touchLayoutConflict(id,p,all,w,h){
 const a=specs.get(id);if(!a)return null;
 for(const [other,b] of Object.entries(all)){
  if(other===id||!specs.has(other)||!sharesTouchView(a.group,specs.get(other).group))continue;
  const r=(p.size+b.size)*.5+3;
  if(Math.abs(p.x-b.x)*w<r&&Math.abs(p.y-b.y)*h<r)return other;
 }
 return null;
}

// Reflow only an incompatible modern custom anchor set when viewport size
// changes. Never overwrite the saved coordinates. Classic stays v1-compatible.
export function resolveForgeAnchors(w,h,scheme,overrides={}){
 const preset=forgeTouchLayout(w,h,scheme==='mirror'),points={...preset};
 for(const id of Object.keys(preset))if(overrides[id])points[id]=fitTouchControl(overrides[id],w,h);
 const conflict=Object.entries(points).some(([id,p])=>touchLayoutConflict(id,p,points,w,h)!==null);
 return {points:conflict?preset:points,fallback:conflict};
}
export function installTouchLayout(doc,{pause=()=>{},onViewport=()=>{},storage}={}){
 const get=id=>doc.getElementById(id),dialog=get('touchLayoutEditor'),edit=get('editTouchLayout');
 if(!dialog?.querySelector||!edit?.addEventListener||typeof globalThis.getComputedStyle!=='function')return;
 const area=get('touchLayoutMap'),safe=get('touchLayoutSafe'),report=get('report');
 try{storage??=globalThis.localStorage;}catch{}
 const select=get('touchLayoutControl'),scale=get('touchLayoutSize'),readout=get('touchLayoutReadout');
 const heading=get('touchLayoutOrientation'),status=get('touchLayoutStatus');
 let saved=cleanTouchLayout(null),hud=cleanTouchHud(null,saved);
 const key='iron-arena-touch-layout-v1';
 try{const raw=JSON.parse(storage?.getItem(key)??'null');saved=cleanTouchLayout(raw);hud=cleanTouchHud(raw,saved);}catch{}
 const preset=get('touchLayoutPreset'),opacity=get('touchLayoutOpacity'),opacityValue=get('touchLayoutOpacityValue'),movement=get('touchLayoutMovement');
 let draft=null,draftHud=null,active=TOUCH_LAYOUT_CONTROLS[0].id,points={},defaults={},drag=null;
 const nodes=new Map();
 // iOS can report a transient zero safe rect or the previous orientation's
 // fixed rect after the viewport dimensions change. Never turn that into a
 // persistent one-pixel layout; let native CSS carry the field until settled.
 let lastScreen=null,lastAppliedSide=null,lastAppliedViewport=null,touchCapable=false,editorScreen=null,layoutValid=false;
 const validSize=(w,h)=>Number.isFinite(w)&&Number.isFinite(h)&&w>=160&&h>=160;
 function readScreen(){
  const r=safe?.getBoundingClientRect();if(!r||!validSize(r.width,r.height)||!Number.isFinite(r.left)||!Number.isFinite(r.top))return null;
  const iw=globalThis.innerWidth,ih=globalThis.innerHeight,dw=doc.documentElement?.clientWidth,dh=doc.documentElement?.clientHeight;
  const viewport=validSize(iw,ih)?[iw,ih]:validSize(dw,dh)?[dw,dh]:null;
  if(validSize(iw,ih)&&validSize(dw,dh)&&(iw>ih)!==(dw>dh))return null;
  const vv=globalThis.visualViewport,modal=dialog.open||report?.open||doc.querySelector?.('#game dialog[open]');
  // A visual viewport can rotate first, before inner dimensions and the
  // fixed safe rectangle. Ignore pinch/keyboard changes in modal readers.
  if(!modal&&viewport&&validSize(vv?.width,vv?.height)&&Math.abs((vv.scale??1)-1)<.02&&(vv.width>vv.height)!==(viewport[0]>viewport[1]))return null;
  if(viewport&&(r.left< -2||r.top< -2||r.left+r.width>viewport[0]+2||r.top+r.height>viewport[1]+2||(r.width>r.height)!==(viewport[0]>viewport[1])))return null;
  const side=viewport?(viewport[0]>viewport[1]?'landscape':'portrait'):(r.width>r.height?'landscape':'portrait');
  return lastScreen={r:{left:r.left,top:r.top,width:r.width,height:r.height},w:r.width,h:r.height,side,vw:viewport?.[0]??r.width,vh:viewport?.[1]??r.height};
 }
 const screen=()=>readScreen()??lastScreen??{r:{left:0,top:0,width:320,height:568},w:320,h:568,side:'portrait'};
 function refreshTouchCapability(){
  const mq=q=>!!globalThis.matchMedia?.(q)?.matches,nav=globalThis.navigator;
  // Stable on genuine touch screens even if Safari temporarily reclassifies
  // its primary pointer during rotation. Narrow mouse-only windows continue
  // to use the existing CSS width query, not a sticky desktop change.
  touchCapable||=mq('(pointer:coarse)')||mq('(any-pointer:coarse)')||((nav?.maxTouchPoints??0)>0&&(mq('(max-width:1024px)')||/iPhone|iPad|iPod|Android/i.test(nav?.userAgent??'')));
  if(touchCapable)get('game')?.setAttribute('data-touch-ui','true');
 }
 function clearOverrides(){
  for(const {id} of TOUCH_LAYOUT_CONTROLS){
   const el=get(id);el?.classList.remove('touch-relocated');el?.classList.remove('touch-anchored');el?.removeAttribute?.('data-compact');
   for(const property of ['--touch-x','--touch-y','--touch-size'])el?.style.removeProperty(property);
  }
 }
 function place(id,entry,r,w,h,custom){
  const el=get(id),p=fitTouchControl(entry,w,h);if(!el)return;
  el.style.setProperty('--touch-x',(r.left+p.x*w).toFixed(2)+'px');
  el.style.setProperty('--touch-y',(r.top+p.y*h).toFixed(2)+'px');
  el.style.setProperty('--touch-size',p.size+'px');el.setAttribute('data-compact',String(p.size<=48));el.classList.add(custom?'touch-relocated':'touch-anchored');
 }
 function apply(){
  refreshTouchCapability();
  const current=readScreen();
  // Removing only geometric overrides restores visible safe-area CSS defaults
  // during malformed/stale frames without touching saved custom layouts.
  if(!current){layoutValid=false;clearOverrides();return false;}
  clearOverrides();layoutValid=true;
  const {r,w,h,side}=current,scheme=hud[side];
  if(lastAppliedSide!==null&&lastAppliedSide!==side)pause();
  lastAppliedSide=side;
  const viewportKey=current.vw+'x'+current.vh;
  if(lastAppliedViewport!==viewportKey){lastAppliedViewport=viewportKey;onViewport();}
  const resolved=scheme==='classic'?null:resolveForgeAnchors(w,h,scheme,saved[side]);
  if(resolved)for(const [id,p] of Object.entries(resolved.points))place(id,p,r,w,h,!resolved.fallback&&!!saved[side][id]);
  for(const [id,p] of Object.entries(saved[side]))if(!resolved||!Object.hasOwn(resolved.points,id)){
   get(id)?.classList.remove('touch-anchored');place(id,p,r,w,h,true);
  }
  const game=get('game'),stick=get('stick');
  game?.setAttribute('data-touch-layout-fallback',String(!!resolved?.fallback));
  game?.style.setProperty('--touch-opacity',String(hud.opacity/100));
  stick?.setAttribute('data-movement',hud.movement);
  return true;
 }
 // When editing from a guided drill, the Combat control is hidden. Match
 // its real right-rail anchors rather than guessing from portrait fractions.
 function hiddenRightRailDefault(id,r,w,h){
  if(id!=='protocolCast'&&id!=='lock')return null;
  const vw=doc.documentElement?.clientWidth||w,vh=doc.documentElement?.clientHeight||h;
  const safeR=Math.max(0,vw-r.left-w),safeB=Math.max(0,vh-r.top-h);
  const desktop=vw>670&&!touchCapable&&globalThis.matchMedia?.('(pointer:fine)').matches;
  if(desktop)return null;
  const bottom=Math.max(45,safeB+20)+Math.max(72,Math.min(vw*.19,105))+12;
  const cast=id==='protocolCast',size=cast?48:70;
  return {x:(vw-Math.max(cast?16:17,safeR)-size/2-r.left)/w,
   y:(vh-bottom-(cast?66:0)-24-r.top)/h,size:cast?48:70};
 }
 function measure(){
  const current=readScreen();if(!current){editorScreen=null;return false;}
  const {r,w,h,side}=current;
  editorScreen=current;
  area.style.aspectRatio=w+'/'+h;
  // A preview always represents the whole current safe-screen rectangle.
  // The actual controls stay inert under the modal.
  clearOverrides();
  defaults={};points={};
  const scheme=draftHud[side],anchors=scheme==='classic'?{}:forgeTouchLayout(w,h,scheme==='mirror');
  for(const spec of TOUCH_LAYOUT_CONTROLS){
   if(!get(spec.id))continue;
   const box=get(spec.id)?.getBoundingClientRect();
   const live=box?.width>0&&box?.height>0;
   const r0=anchors[spec.id]??(live?
    {x:(box.left+box.width/2-r.left)/w,y:(box.top+box.height/2-r.top)/h,size:Math.max(box.width,box.height)}:(hiddenRightRailDefault(spec.id,r,w,h)??spec));
   defaults[spec.id]=fitTouchControl(r0,w,h);
   points[spec.id]=fitTouchControl(draft[side][spec.id]??defaults[spec.id],w,h);
  }
  heading.textContent=side==='landscape'?'Landscape':'Portrait';
  if(preset)preset.value=scheme;if(opacity)opacity.value=String(draftHud.opacity);if(opacityValue)opacityValue.textContent=draftHud.opacity+'%';if(movement)movement.value=draftHud.movement;
  apply();return true;
 }
 function paint(){
  const {w,h}=screen(),p=points[active];
  if(!p)return;
  select.value=active;scale.value=String(p.size);readout.textContent=p.size+' px';
  for(const [id,el] of nodes){
   const entry=points[id];
   el.style.left=(100*entry.x)+'%';el.style.top=(100*entry.y)+'%';
   el.style.width=(100*entry.size/w)+'%';el.style.height=(100*entry.size/h)+'%';
   // Only show controls that can coexist with the selected control.
   // Mode-specific buttons remain selectable from the list.
   el.style.setProperty('--preview-opacity',String(draftHud.opacity/100));
   const a=specs.get(active).group,g=specs.get(id).group;
   const context=a==='all'||a==='field'?'combat':a;
   el.hidden=(g==='model'&&context!=='model')||
    (g==='field'&&context==='model')||
    (g!=='all'&&g!=='field'&&g!==context&&!(g==='combat'&&['combat','endless','rail'].includes(context)));

   el.setAttribute('aria-pressed',String(active===id));
  }
 }
 function readyEditor(){
  const current=readScreen();
  if(!draft||!current||!editorScreen||current.side!==editorScreen.side||Math.abs(current.w-editorScreen.w)>.5||Math.abs(current.h-editorScreen.h)>.5){
   if(draft)status.textContent='Screen is rotating. Wait for the layout to settle.';
   return null;
  }
  return current;
 }
 function choose(id){
  const current=readyEditor();if(!specs.has(id)||!current)return false;
  active=id;const {w,h,side}=current,scheme=draftHud[side];
  status.textContent=scheme!=='classic'&&resolveForgeAnchors(w,h,scheme,draft[side]).fallback?
   'Saved anchors overlap at this screen size. The live preset is used temporarily; adjust or reset before saving.':'Drag the highlighted icon, tap a free spot, or use the size slider.';paint();return true;
 }
 function set(next){
  if(!draft)return false;
  const current=readyEditor();if(!current)return false;
  const {w,h,side}=current;
  const p=fitTouchControl(next,w,h),other=touchLayoutConflict(active,p,points,w,h);
  if(other){status.textContent='Move away from '+specs.get(other).label+' to keep both controls tappable.';paint();return false;}
  points[active]=p;
  draft[side][active]=p;
  status.textContent=specs.get(active).label+' updated. Save to apply.';paint();return true;
 }
 for(const spec of TOUCH_LAYOUT_CONTROLS){
  if(!get(spec.id))continue; // tolerate obsolete v1 saved IDs without showing phantom buttons
  const option=doc.createElement('option');option.value=spec.id;option.textContent=spec.label;select.append(option);
  const b=doc.createElement('button');b.type='button';b.textContent=({
   stick:'✥',orbit:'↻',roll:'ROLL',attack:'ATK',attackAlt1:'2',attackAlt2:'3',cast:'CAST',protocolCast:'CAST',
   practice:'P',lock:'L',cycle:'N',audit:'D',retryEndless:'E',retryRail:'R',modelExit:'×',modelPrev:'‹',modelNext:'›',playSwing:'▶'
  })[spec.id];b.setAttribute('aria-label',spec.label);
  b.addEventListener('pointerdown',e=>{
   if(!draft||e.button>0||drag||!choose(spec.id))return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:{...points[active]}};
   b.setPointerCapture(e.pointerId);e.preventDefault();b.focus({preventScroll:true});
  });
  b.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return;
   const r=area.getBoundingClientRect();
   if(r.width>0&&r.height>0)set({...points[active],x:drag.p.x+(e.clientX-drag.x)/r.width,y:drag.p.y+(e.clientY-drag.y)/r.height});
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(e.pointerId===drag?.id)drag=null;});
  b.addEventListener('click',()=>choose(spec.id));
  b.addEventListener('keydown',e=>{
   const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
   const v=offsets[e.key];if(!v)return;
   e.preventDefault();e.stopPropagation();const current=readyEditor();if(!current)return;if(active!==spec.id&&!choose(spec.id))return;
   const {w,h}=current,p=points[active],n=e.shiftKey?10:3;
   set({...p,x:p.x+v[0]*n/w,y:p.y+v[1]*n/h});
  });
  area.append(b);nodes.set(spec.id,b);
 }
 area.addEventListener('click',e=>{
  if(!draft||drag||e.target!==area)return;
  const r=area.getBoundingClientRect();
  if(r.width>0&&r.height>0)set({...points[active],x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height});
 });
 function cancel(){if(!draft)return;draft=null;draftHud=null;drag=null;editorScreen=null;dialog.close();pause();apply();report.showModal();edit.focus();}
 dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
 edit.addEventListener('click',()=>{
  pause();draft=cleanTouchLayout(saved);draftHud={...hud};
  report.close();dialog.showModal();if(measure())choose(active);else status.textContent='Screen is rotating. Wait for the layout to settle.';select.focus();
 });
 select.addEventListener('change',()=>choose(select.value));
 scale.addEventListener('input',()=>set({...points[active],size:Number(scale.value)}));
 get('touchLayoutCancel').addEventListener('click',cancel);
 get('touchLayoutReset').addEventListener('click',()=>{
  const current=readyEditor();if(!current)return;
  const {side}=current;draft[side]={};draftHud[side]='forge';measure();paint();
  status.textContent='Restored '+side+' defaults in the preview. Save to apply.';
 });
 preset?.addEventListener('change',()=>{
  const current=readyEditor();if(!current||!TOUCH_HUD_SCHEMES.includes(preset.value))return;
  const {side}=current;draftHud[side]=preset.value;draft[side]={};measure();paint();
  status.textContent='Preset preview: Save to apply, or Cancel to keep your layout.';
 });
 opacity?.addEventListener('input',()=>{
  if(!draft)return;draftHud.opacity=limit(Math.round(Number(opacity.value)||100),72,100);opacityValue.textContent=draftHud.opacity+'%';
  paint();status.textContent='Opacity preview. Save to apply.';
 });
 movement?.addEventListener('change',()=>{
  if(!draft)return;draftHud.movement=movement.value==='fixed'?'fixed':'floating';
  status.textContent='Movement preference ready to save.';
 });
 get('touchLayoutSave').addEventListener('click',()=>{
  if(!readyEditor())return;
  try{storage?.setItem(key,JSON.stringify({...draft,hud:draftHud}));}catch{status.textContent='Could not save this layout on this device.';return;}
  saved=draft;hud=draftHud;cancel();
 });
 const refresh=()=>{if(draft){drag=null;if(measure())paint();else{status.textContent='Screen is rotating. Wait for the layout to settle.';apply();}}else apply();};
 let raf=null,retries=[];
 function reflow(){
  refresh();
  if(raf===null&&typeof globalThis.requestAnimationFrame==='function')raf=globalThis.requestAnimationFrame(()=>{raf=null;refresh();});
  // Safari can settle safe areas / viewport after the last delivered resize.
  // Bounded retries only recalculate HUD geometry, never the renderer.
  for(const timer of retries)globalThis.clearTimeout(timer);
  retries=[80,180,350].map(delay=>globalThis.setTimeout(refresh,delay));
 }
 globalThis.addEventListener('resize',reflow,{passive:true});
 globalThis.addEventListener('orientationchange',reflow,{passive:true});
 globalThis.screen?.orientation?.addEventListener?.('change',reflow,{passive:true});
 globalThis.visualViewport?.addEventListener('resize',reflow,{passive:true});
 if(typeof globalThis.ResizeObserver==='function'&&safe)new globalThis.ResizeObserver(reflow).observe(safe);
 reflow();
 // A viewport can settle without a delivered resize event. Reuse the
 // existing game render call, instead of creating a second animation loop.
 // Only compare scalar dimensions on normal frames; expensive measurements
 // occur once on a change, with bounded retry pacing if safe geometry lags.
 let watchedViewport=null,watchAt=-Infinity;
 return {checkViewport(now){
  const w=globalThis.innerWidth,h=globalThis.innerHeight;
  if(!validSize(w,h))return false;
  const key=w+'x'+h;
  if(layoutValid&&key===lastAppliedViewport){watchedViewport=key;return false;}
  if(key===watchedViewport&&now-watchAt<400)return false;
  watchedViewport=key;watchAt=now;reflow();return true;
 }};
}
