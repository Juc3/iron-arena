import assert from 'node:assert/strict';
import {cleanTouchLayout,fitTouchControl,installTouchLayout,forgeTouchLayout,resolveForgeAnchors,cleanTouchHud,sharesTouchView,TOUCH_LAYOUT_CONTROLS,touchLayoutConflict} from './dist/touch-layout.js';
const required=['stick','orbit','roll','attack','attackAlt1','attackAlt2','protocolCast','cast','practice','lock','cycle','audit','retryEndless','retryRail','modelExit','modelPrev','modelNext','playSwing'];
assert.deepEqual(TOUCH_LAYOUT_CONTROLS.map(x=>x.id),required);
const clean=cleanTouchLayout({landscape:{attack:{x:99,y:-2,size:10},noise:{x:1,y:1,size:120}},portrait:{stick:{x:0,y:0,size:500},roll:{x:'0',y:1,size:50}}});
assert.deepEqual(clean,{landscape:{attack:{x:1,y:0,size:44}},portrait:{stick:{x:0,y:0,size:126}}});
for(const [w,h] of [[306,620],[382,795],[769,341]])for(const x of [0,.2,.9,1])for(const y of [0,.3,.9,1]){
 const p=fitTouchControl({x,y,size:90},w,h);
 assert(p.x*w+1e-9>=p.size/2&&p.y*h+1e-9>=p.size/2&&p.x*w+p.size/2<=w+1e-9&&p.y*h+p.size/2<=h+1e-9);
}
assert(sharesTouchView('combat','rail')&&!sharesTouchView('annex','combat'));
assert.equal(touchLayoutConflict('attack',{x:.5,y:.5,size:65},{roll:{x:.51,y:.5,size:70}},390,844),'roll');
assert.equal(touchLayoutConflict('cast',{x:.5,y:.5,size:65},{attack:{x:.51,y:.5,size:70}},390,844),null);
class Element{
 constructor(){this.ev={};this.children=[];this.style={setProperty:(a,b)=>this.style[a]=b,removeProperty:a=>delete this.style[a]};const s=new Set();this.classList={add:c=>s.add(c),remove:c=>s.delete(c),contains:c=>s.has(c)};this.attrs={};this.rect={left:0,top:0,width:0,height:0};}
 addEventListener(e,f){this.ev[e]=f;}
 setAttribute(a,b){this.attrs[a]=b;}
 querySelector(){return this;}
 append(n){this.children.push(n);}
 focus(){}
 showModal(){this.open=true;}
 close(){this.open=false;}
 getBoundingClientRect(){return this.rect;}
 setPointerCapture(){}
}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
const doc={getElementById:get,createElement:()=>new Element()};
const safe=get('touchLayoutSafe'),area=get('touchLayoutMap');
safe.rect={left:9,top:13,width:372,height:792};area.rect={left:100,top:50,width:180,height:380};
let pauses=0,renderSyncs=0,resize,stored=null,coarse=false,rafCallback=null,observerCallback=null;
const eventCallbacks={},viewportCallbacks={},orientationCallbacks={},timers=new Map();let timerId=0;
globalThis.getComputedStyle=()=>({});globalThis.addEventListener=(e,f)=>{eventCallbacks[e]=f;if(e==='resize')resize=f;};
globalThis.matchMedia=q=>({matches:(q.includes('coarse')&&coarse)});
globalThis.visualViewport={addEventListener:(e,f)=>viewportCallbacks[e]=f};globalThis.screen={orientation:{addEventListener:(e,f)=>orientationCallbacks[e]=f}};
globalThis.requestAnimationFrame=f=>{rafCallback=f;return 1;};globalThis.setTimeout=(f,ms)=>{timers.set(++timerId,{f,ms});return timerId;};globalThis.clearTimeout=id=>timers.delete(id);
globalThis.ResizeObserver=class{constructor(f){observerCallback=f;}observe(){}};
const settle=()=>{if(rafCallback){const f=rafCallback;rafCallback=null;f();}for(const [id,{f}] of [...timers]){timers.delete(id);f();}};
const watchdog=installTouchLayout(doc,{pause:()=>pauses++,onViewport:()=>renderSyncs++,storage:{getItem:()=>stored,setItem:(k,v)=>{stored=v;}}});
get('report').showModal();get('editTouchLayout').ev.click();
assert(get('touchLayoutEditor').open&&!get('report').open);
const select=get('touchLayoutControl');select.value='stick';select.ev.change();
const slider=get('touchLayoutSize');slider.value='63';slider.ev.input();
const stick=area.children[0];stick.ev.pointerdown({pointerId:1,button:0,clientX:123,clientY:385,preventDefault(){}});
stick.ev.pointermove({pointerId:1,clientX:145,clientY:375});stick.ev.pointerup({pointerId:1});
get('touchLayoutSave').ev.click();
assert(get('report').open&&!get('touchLayoutEditor').open);assert(pauses>=2);
assert.equal(JSON.parse(stored).portrait.stick.size,63);
assert(JSON.parse(stored).portrait.stick.y<forgeTouchLayout(372,792).stick.y);
assert.equal(get('stick').style['--touch-size'],'63px');
safe.rect={left:14,top:0,width:810,height:385};resize();assert(!get('stick').classList.contains('touch-relocated'));
safe.rect={left:9,top:13,width:372,height:792};resize();assert(get('stick').classList.contains('touch-relocated'));
get('editTouchLayout').ev.click();get('touchLayoutReset').ev.click();get('touchLayoutCancel').ev.click();
assert(get('stick').classList.contains('touch-relocated'));
get('editTouchLayout').ev.click();get('touchLayoutReset').ev.click();get('touchLayoutSave').ev.click();
assert(!get('stick').classList.contains('touch-relocated')&&get('stick').classList.contains('touch-anchored'));
console.log('PASS touch editor: coverage, safe bounds, overlap block, drag, resize, persistence, cancel/reset and orientation separation.');

// The editor can open from a mode where both controls are hidden. Its
// fallback must reconstruct the same safe-area right rail as the runtime.
const {readFileSync}=await import('node:fs');
const css=readFileSync(new URL('./dist/arena.css',import.meta.url),'utf8');
assert.match(css,/#lock\{[^}]*bottom:var\(--touch-lock-bottom\)[^}]*min-height:48px/);
assert.match(css,/#protocolCast\{[^}]*bottom:calc\(var\(--touch-lock-bottom\) \+ 66px\)[^}]*min-height:48px/);
get('editTouchLayout').ev.click();
for(const [w,h,left,right,bottom] of [[320,568,0,0,0],[390,844,0,0,34],[499,856,0,0,0],[844,390,44,44,21],[568,320,0,0,0]]){
 doc.documentElement={clientWidth:w,clientHeight:h};
 safe.rect={left,top:0,width:w-left-right,height:h-bottom};resize();
 const read=id=>{
  const el=area.children[required.indexOf(id)],style=el.style;
  return {x:parseFloat(style.left)/100,y:parseFloat(style.top)/100,size:parseFloat(style.width)/100*safe.rect.width};
 };
 const cast=read('protocolCast'),lock=read('lock');
 assert(Math.abs((lock.y-cast.y)*safe.rect.height)<1e-7);
 assert(Math.abs(lock.x-cast.x)*safe.rect.width>=44);
 assert.equal(touchLayoutConflict('protocolCast',cast,{lock},safe.rect.width,safe.rect.height),null);
}
get('touchLayoutCancel').ev.click();
const priorLayout={portrait:{roll:{x:.8,y:.75,size:65}},landscape:{lock:{x:.8,y:.2,size:59}}};
assert.deepEqual(cleanTouchLayout(priorLayout),priorLayout);
console.log('PASS Forge Arc Cast/Unlock separation at five phone viewports with safe areas; legacy layouts unchanged.');

// Preset geometry, handedness, size and compatibility use one contract.
const rects=[[310,558],[280,486],[365,657],[380,787],[420,872],[558,310],[657,365],[750,364],[814,409],[768,1024],[1024,768]];
for(const [w,h] of rects)for(const mirrored of [false,true]){
 const p=forgeTouchLayout(w,h,mirrored),other=forgeTouchLayout(w,h,!mirrored);
 for(const [id,a] of Object.entries(p)){assert(a.size>=44);assert(a.x*w-a.size/2>=-1e-8&&a.x*w+a.size/2<=w+1e-8&&a.y*h-a.size/2>=-1e-8&&a.y*h+a.size/2<=h+1e-8);assert(Math.abs(a.x+other[id].x-1)<1e-8);assert.equal(touchLayoutConflict(id,a,p,w,h),null,id);}
}
assert.equal(cleanTouchHud(null,priorLayout).portrait,'classic');assert.equal(cleanTouchHud(null,{portrait:{},landscape:{}}).portrait,'forge');
const savedOverlap={attack:{x:.30,y:.85,size:64},roll:{x:.50,y:.85,size:64}};
const fallback=resolveForgeAnchors(320,568,'forge',savedOverlap);assert(fallback.fallback);assert.deepEqual(fallback.points,forgeTouchLayout(320,568));assert.equal(savedOverlap.attack.x,.30);
doc.documentElement={clientWidth:390,clientHeight:844};safe.rect={left:9,top:13,width:372,height:792};resize();get('editTouchLayout').ev.click();get('touchLayoutPreset').value='mirror';get('touchLayoutPreset').ev.change();get('touchLayoutOpacity').value='72';get('touchLayoutOpacity').ev.input();get('touchLayoutMovement').value='fixed';get('touchLayoutMovement').ev.change();get('touchLayoutSave').ev.click();
assert.equal(JSON.parse(stored).hud.portrait,'mirror');assert.equal(JSON.parse(stored).hud.opacity,72);assert.equal(JSON.parse(stored).hud.movement,'fixed');
assert.equal(get('game').style['--touch-opacity'],'0.72');assert.equal(get('stick').attrs['data-movement'],'fixed');
console.log('PASS 22 geometry cases, mirror, 44px min, collision fallback, v1 preservation and appearance/movement persistence.');

get('editTouchLayout').ev.click();select.value='stick';select.ev.change();
area.ev.click({target:area,clientX:190,clientY:240});get('touchLayoutSave').ev.click();
assert.equal(JSON.parse(stored).portrait.stick.x,.5);assert.equal(JSON.parse(stored).portrait.stick.y,.5);
console.log('PASS single-pointer tap placement without dragging.');

// Browser double-tap recognition must be suppressed before pointerdown on the
// full gameplay root and actual control surfaces, rather than by blocking all zoom.
const markup=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8');
const viewport=markup.match(/<meta name="viewport" content="([^"]+)"/)[1];
assert(!/user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:[,\s]|$)/i.test(viewport));
assert.match(css,/html:has\(#game\):not\(:has\(#game dialog\[open\]\)\),#game:not\(:has\(dialog\[open\]\)\)\{touch-action:none\}/);
assert.match(css,/html:has\(#game\),#game\{touch-action:manipulation\}/);
assert.match(css,/#game > :is\(#view,#hud,#fieldTools,#controls,#combatHud,#stamina,#modelControls,#motionCompareControls\)\{touch-action:none\}/);
assert.match(css,/#game :is\(#hud,#fieldTools,#controls,#modelControls,#motionCompareControls\) button\{touch-action:none\}/);
assert.match(css,/#game dialog\{touch-action:manipulation\}/);
assert.match(css,/#touchLayoutMap\{[^}]*touch-action:none/);
console.log('PASS gameplay double-tap policy, direct surfaces and modal pinch allowance; viewport remains scalable.');

// Safari-like orientation lifecycle: viewport updates before fixed safe-area
// layout, sometimes reports zero, then settles after its final resize event.
get('report').close();coarse=true;resize();settle();assert.equal(get('game').attrs['data-touch-ui'],'true');
const storedBeforeRotation=stored,activeIds=['stick','roll','attack','attackAlt1','attackAlt2','orbit'];
const bounded=()=>{for(const id of activeIds){const el=get(id),size=parseFloat(el.style['--touch-size']),x=parseFloat(el.style['--touch-x']),y=parseFloat(el.style['--touch-y']);assert(size>=44,id);assert(x-size/2>=safe.rect.left-.03&&x+size/2<=safe.rect.left+safe.rect.width+.03,id);assert(y-size/2>=safe.rect.top-.03&&y+size/2<=safe.rect.top+safe.rect.height+.03,id);}};
bounded();const beforePause=pauses,beforeRenderSync=renderSyncs;
coarse=false;doc.documentElement={clientWidth:844,clientHeight:390};eventCallbacks.orientationchange();
for(const id of activeIds){assert(!get(id).classList.contains('touch-anchored'));assert(!get(id).classList.contains('touch-relocated'));assert.equal(get(id).style['--touch-size'],undefined);}
assert.equal(get('game').attrs['data-touch-ui'],'true');
safe.rect={left:0,top:0,width:0,height:0};viewportCallbacks.resize();
for(const id of activeIds)assert.equal(get(id).style['--touch-size'],undefined);
safe.rect={left:46,top:5,width:752,height:364};settle();bounded();assert.equal(pauses,beforePause+1);assert.equal(stored,storedBeforeRotation);
// Rotation back, without a window resize, via screen.orientation then the safe rect observer.
doc.documentElement={clientWidth:390,clientHeight:844};orientationCallbacks.change();
assert.equal(get('stick').style['--touch-size'],undefined);
safe.rect={left:9,top:13,width:372,height:792};observerCallback();settle();bounded();
assert.equal(pauses,beforePause+2);assert.equal(renderSyncs,beforeRenderSync+2);assert.equal(stored,storedBeforeRotation);assert.equal(get('stick').attrs['data-movement'],'fixed');
assert.equal(parseFloat(get('stick').style['--touch-x']),195);assert.equal(parseFloat(get('stick').style['--touch-y']),409);
assert.match(css,/#game\[data-touch-ui=true\] #controls #stick\{display:grid/);
assert.match(css,/#game\[data-touch-ui=true\] :is\(\.touch-relocated,\.touch-anchored\)\{position:fixed/);
console.log('PASS portrait→stale/zero landscape→silent settle→portrait, sticky touch UI, preserved custom coordinates, fixed movement, exactly one input cleanup per valid side change.');

// visualViewport can report the new orientation first (innerWidth/doc still old).
Object.assign(globalThis.visualViewport,{width:844,height:390,scale:1});viewportCallbacks.resize();
assert.equal(get('stick').style['--touch-size'],undefined);assert.equal(stored,storedBeforeRotation);
// Returning to the original dimensions silently must restore the custom layout.
Object.assign(globalThis.visualViewport,{width:390,height:844,scale:1});settle();bounded();
assert.equal(pauses,beforePause+2);assert.equal(renderSyncs,beforeRenderSync+2);
// An edit dialog opened mid-rotation cannot reset or save the wrong profile.
doc.documentElement={clientWidth:844,clientHeight:390};get('report').showModal();get('editTouchLayout').ev.click();
get('touchLayoutReset').ev.click();get('touchLayoutPreset').value='classic';get('touchLayoutPreset').ev.change();get('touchLayoutSave').ev.click();
assert(get('touchLayoutEditor').open);assert.equal(stored,storedBeforeRotation);
Object.assign(globalThis.visualViewport,{width:844,height:390,scale:1});safe.rect={left:46,top:5,width:752,height:364};observerCallback();settle();
get('touchLayoutCancel').ev.click();assert.equal(stored,storedBeforeRotation);bounded();
console.log('PASS visualViewport-first orientation, silent recovery, editor save/reset/preset guarded while geometry is unsettled.');

// Independent fallback: dimensions change without events, invalid zero values
// do not mutate the stored layout, and stale safe geometry can settle late.
let prevRender=renderSyncs,prevPause=pauses;
globalThis.innerWidth=844;globalThis.innerHeight=390;
assert.equal(watchdog.checkViewport(1000),false);
assert.equal(renderSyncs,prevRender);assert.equal(pauses,prevPause);
globalThis.innerWidth=390;globalThis.innerHeight=844;
doc.documentElement={clientWidth:390,clientHeight:844};
Object.assign(globalThis.visualViewport,{width:390,height:844,scale:1});
safe.rect={left:9,top:13,width:372,height:792};
assert.equal(watchdog.checkViewport(1020),true);settle();bounded();
assert.equal(renderSyncs,prevRender+1);assert.equal(pauses,prevPause+1);
for(let i=0;i<360;i++)assert.equal(watchdog.checkViewport(1030+i*16),false);
assert.equal(renderSyncs,prevRender+1);assert.equal(pauses,prevPause+1);
globalThis.innerWidth=0;globalThis.innerHeight=0;
assert.equal(watchdog.checkViewport(8000),false);bounded();
assert.equal(stored,storedBeforeRotation);
globalThis.innerWidth=390;globalThis.innerHeight=844;
safe.rect={left:0,top:0,width:0,height:0};resize();settle();
assert.equal(get('stick').style['--touch-size'],undefined);
assert.equal(watchdog.checkViewport(8500),true);
assert.equal(watchdog.checkViewport(8510),false);
safe.rect={left:9,top:13,width:372,height:792};
settle();bounded();assert.equal(watchdog.checkViewport(9000),false);
assert.equal(renderSyncs,prevRender+1);assert.equal(pauses,prevPause+1);
assert.equal(stored,storedBeforeRotation);
console.log('PASS watchdog silent viewport change, 360 same-size no-op frames, invalid-zero guard, same-size stale safe geometry recovery, no duplicate cleanup and stored layouts unchanged.');
