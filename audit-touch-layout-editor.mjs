import assert from 'node:assert/strict';
import {cleanTouchLayout,fitTouchControl,installTouchLayout,sharesTouchView,TOUCH_LAYOUT_CONTROLS,touchLayoutConflict} from './dist/touch-layout.js';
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
let pauses=0,resize,stored=null;
globalThis.getComputedStyle=()=>({});globalThis.addEventListener=(e,f)=>{if(e==='resize')resize=f;};
installTouchLayout(doc,{pause:()=>pauses++,storage:{getItem:()=>stored,setItem:(k,v)=>{stored=v;}}});
get('report').showModal();get('editTouchLayout').ev.click();
assert(get('touchLayoutEditor').open&&!get('report').open);
const select=get('touchLayoutControl');select.value='stick';select.ev.change();
const slider=get('touchLayoutSize');slider.value='63';slider.ev.input();
const stick=area.children[0];stick.ev.pointerdown({pointerId:1,button:0,clientX:123,clientY:385,preventDefault(){}});
stick.ev.pointermove({pointerId:1,clientX:132,clientY:370});stick.ev.pointerup({pointerId:1});
get('touchLayoutSave').ev.click();
assert(get('report').open&&!get('touchLayoutEditor').open);assert(pauses>=2);
assert.equal(JSON.parse(stored).portrait.stick.size,63);
assert(JSON.parse(stored).portrait.stick.y<.88);
assert.equal(get('stick').style['--touch-size'],'63px');
safe.rect={left:14,top:0,width:810,height:385};resize();assert(!get('stick').classList.contains('touch-relocated'));
safe.rect={left:9,top:13,width:372,height:792};resize();assert(get('stick').classList.contains('touch-relocated'));
get('editTouchLayout').ev.click();get('touchLayoutReset').ev.click();get('touchLayoutCancel').ev.click();
assert(get('stick').classList.contains('touch-relocated'));
get('editTouchLayout').ev.click();get('touchLayoutReset').ev.click();get('touchLayoutSave').ev.click();
assert(!get('stick').classList.contains('touch-relocated'));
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
 assert(Math.abs((lock.y-cast.y)*safe.rect.height-66)<1e-7);
 assert.equal(touchLayoutConflict('protocolCast',cast,{lock},safe.rect.width,safe.rect.height),null);
}
get('touchLayoutCancel').ev.click();
const priorLayout={portrait:{roll:{x:.8,y:.75,size:65}},landscape:{lock:{x:.8,y:.2,size:59}}};
assert.deepEqual(cleanTouchLayout(priorLayout),priorLayout);
console.log('PASS right-rail Cast/Unlock separation at five phone viewports with safe areas; legacy layouts unchanged.');
