// Geometry is saved in normalized safe-screen coordinates, independently for
// portrait and landscape. Layout editing never sends an event to game controls.
const one=(id,label,x,y,size=52,group='all')=>Object.freeze({id,label,x,y,size,group});
export const TOUCH_LAYOUT_CONTROLS=Object.freeze([
 one('stick','Joystick',.13,.88,82,'field'),one('orbit','Camera',.11,.73,49,'field'),
 one('roll','Dodge roll',.88,.88,82,'field'),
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

export function installTouchLayout(doc,{pause=()=>{},storage}={}){
 const get=id=>doc.getElementById(id),dialog=get('touchLayoutEditor'),edit=get('editTouchLayout');
 if(!dialog?.querySelector||!edit?.addEventListener||typeof globalThis.getComputedStyle!=='function')return;
 const area=get('touchLayoutMap'),safe=get('touchLayoutSafe'),report=get('report');
 try{storage??=globalThis.localStorage;}catch{}
 const select=get('touchLayoutControl'),scale=get('touchLayoutSize'),readout=get('touchLayoutReadout');
 const heading=get('touchLayoutOrientation'),status=get('touchLayoutStatus');
 let saved=cleanTouchLayout(null);
 const key='iron-arena-touch-layout-v1';
 try{saved=cleanTouchLayout(JSON.parse(storage?.getItem(key)??'null'));}catch{}
 let draft=null,active=TOUCH_LAYOUT_CONTROLS[0].id,points={},defaults={},drag=null;
 const nodes=new Map();
 const screen=()=>{
  const r=safe.getBoundingClientRect();
  return {r,w:Math.max(1,r.width),h:Math.max(1,r.height),side:r.width>r.height?'landscape':'portrait'};
 };
 function clearOverrides(){
  for(const {id} of TOUCH_LAYOUT_CONTROLS){
   const el=get(id);el?.classList.remove('touch-relocated');
   for(const property of ['--touch-x','--touch-y','--touch-size'])el?.style.removeProperty(property);
  }
 }
 function apply(){
  clearOverrides();
  const {r,w,h,side}=screen();
  for(const [id,entry] of Object.entries(saved[side])){
   const el=get(id),p=fitTouchControl(entry,w,h);if(!el)continue;
   el.style.setProperty('--touch-x',(r.left+p.x*w).toFixed(2)+'px');
   el.style.setProperty('--touch-y',(r.top+p.y*h).toFixed(2)+'px');
   el.style.setProperty('--touch-size',p.size+'px');el.classList.add('touch-relocated');
  }
 }
 // When editing from a guided drill, the Combat control is hidden. Match
 // its real right-rail anchors rather than guessing from portrait fractions.
 function hiddenRightRailDefault(id,r,w,h){
  if(id!=='protocolCast'&&id!=='lock')return null;
  const vw=doc.documentElement?.clientWidth||w,vh=doc.documentElement?.clientHeight||h;
  const safeR=Math.max(0,vw-r.left-w),safeB=Math.max(0,vh-r.top-h);
  const desktop=vw>670&&globalThis.matchMedia?.('(pointer:fine)').matches;
  if(desktop)return null;
  const bottom=Math.max(45,safeB+20)+Math.max(72,Math.min(vw*.19,105))+12;
  const cast=id==='protocolCast',size=cast?48:70;
  return {x:(vw-Math.max(cast?16:17,safeR)-size/2-r.left)/w,
   y:(vh-bottom-(cast?66:0)-24-r.top)/h,size:cast?48:70};
 }
 function measure(){
  const {r,w,h,side}=screen();
  area.style.aspectRatio=w+'/'+h;
  // A preview always represents the whole current safe-screen rectangle.
  // The actual controls stay inert under the modal.
  clearOverrides();
  defaults={};points={};
  for(const spec of TOUCH_LAYOUT_CONTROLS){
   const box=get(spec.id)?.getBoundingClientRect();
   const live=box?.width>0&&box?.height>0;
   const r0=live?
    {x:(box.left+box.width/2-r.left)/w,y:(box.top+box.height/2-r.top)/h,size:Math.max(box.width,box.height)}:(hiddenRightRailDefault(spec.id,r,w,h)??spec);
   defaults[spec.id]=fitTouchControl(r0,w,h);
   points[spec.id]=fitTouchControl(draft[side][spec.id]??defaults[spec.id],w,h);
  }
  heading.textContent=side==='landscape'?'Landscape':'Portrait';
  apply();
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
   const a=specs.get(active).group,g=specs.get(id).group;
   const context=a==='all'||a==='field'?'combat':a;
   el.hidden=(g==='model'&&context!=='model')||
    (g==='field'&&context==='model')||
    (g!=='all'&&g!=='field'&&g!==context&&!(g==='combat'&&['combat','endless','rail'].includes(context)));

   el.setAttribute('aria-pressed',String(active===id));
  }
 }
 function choose(id){
  if(!specs.has(id))return;
  active=id;status.textContent='Drag the highlighted icon, or use the size slider.';paint();
 }
 function set(next){
  if(!draft)return false;
  const {w,h,side}=screen();
  const p=fitTouchControl(next,w,h),other=touchLayoutConflict(active,p,points,w,h);
  if(other){status.textContent='Move away from '+specs.get(other).label+' to keep both controls tappable.';paint();return false;}
  points[active]=p;
  draft[side][active]=p;
  status.textContent=specs.get(active).label+' updated. Save to apply.';paint();return true;
 }
 for(const spec of TOUCH_LAYOUT_CONTROLS){
  const option=doc.createElement('option');option.value=spec.id;option.textContent=spec.label;select.append(option);
  const b=doc.createElement('button');b.type='button';b.textContent=({
   stick:'✥',orbit:'↻',roll:'ROLL',attack:'ATK',attackAlt1:'2',attackAlt2:'3',cast:'CAST',protocolCast:'CAST',
   practice:'P',lock:'L',cycle:'N',audit:'D',retryEndless:'E',retryRail:'R',modelExit:'×',modelPrev:'‹',modelNext:'›',playSwing:'▶'
  })[spec.id];b.setAttribute('aria-label',spec.label);
  b.addEventListener('pointerdown',e=>{
   if(!draft||e.button>0||drag)return;choose(spec.id);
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
   e.preventDefault();e.stopPropagation();if(active!==spec.id)choose(spec.id);
   const {w,h}=screen(),p=points[active],n=e.shiftKey?10:3;
   set({...p,x:p.x+v[0]*n/w,y:p.y+v[1]*n/h});
  });
  area.append(b);nodes.set(spec.id,b);
 }
 function cancel(){if(!draft)return;draft=null;drag=null;dialog.close();pause();apply();report.showModal();edit.focus();}
 dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
 edit.addEventListener('click',()=>{
  pause();draft=cleanTouchLayout(saved);
  report.close();dialog.showModal();measure();choose(active);select.focus();
 });
 select.addEventListener('change',()=>choose(select.value));
 scale.addEventListener('input',()=>set({...points[active],size:Number(scale.value)}));
 get('touchLayoutCancel').addEventListener('click',cancel);
 get('touchLayoutReset').addEventListener('click',()=>{
  if(!draft)return;
  const {side}=screen();draft[side]={};measure();paint();
  status.textContent='Restored '+side+' defaults in the preview. Save to apply.';
 });
 get('touchLayoutSave').addEventListener('click',()=>{
  if(!draft)return;
  try{storage?.setItem(key,JSON.stringify(draft));}catch{status.textContent='Could not save this layout on this device.';return;}
  saved=draft;cancel();
 });
 const refresh=()=>{if(draft){drag=null;measure();paint();}else apply();};
 globalThis.addEventListener('resize',refresh,{passive:true});
 globalThis.visualViewport?.addEventListener('resize',refresh,{passive:true});
 apply();
}
