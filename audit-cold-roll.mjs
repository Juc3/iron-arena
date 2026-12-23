// Deterministic DOM/renderer seam, real game loop and Blender asset loader.
// Models pointer capture failure and actual context events; not an iPhone GPU run.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const gameURL = new URL('./dist/game.js', import.meta.url);
const game = fs.readFileSync(gameURL, 'utf8');
const html = fs.readFileSync(new URL('./dist/index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('./dist/arena.css', import.meta.url), 'utf8');
assert.equal((html.match(/id="rollAccent"/g) ?? []).length, 1, 'one decorative screen accent');
assert.match(css, /#rollAccent\{[^}]*pointer-events:none/);
assert.doesNotMatch(game, /makeMotionLens\(|lens\.draw\(/, 'isometric loop has no dormant offscreen lens');

const bindings = {};
for (const [, decl, path] of game.matchAll(/^import (.*?) from ['"](.*?)['"];$/gm)) {
  const loaded = await import(new URL(path, gameURL));
  if (decl.startsWith('* as ')) bindings[decl.slice(5)] = loaded;
  else for (const name of decl.slice(1, -1).split(',').map(s => s.trim())) {
    assert(Object.hasOwn(loaded, name), `missing test harness import ${name}`);
    bindings[name] = loaded[name];
  }
}
for (const setting of [{enabled:false},{reduced:true},{steady:true},{hardCut:true},{rolling:false}]) {
  const sample = {rolling:true, rollPhase:.4, enabled:true, reduced:false, steady:false, hardCut:false};
  assert(bindings.isoRollAccent(sample)>.98);
  assert.equal(bindings.isoRollAccent({...sample,...setting}),0,'accent off for '+Object.keys(setting)[0]);
}
const readRoster = bindings.loadRoster;
bindings.loadRoster = (callback, decoder, detail = false) => readRoster(callback, async url => {
  const b = await fs.promises.readFile(url);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}, detail);

const els = new Map(), frames = [], worldFrames = [], targetSamples = [];
const grad = {addColorStop(){}};
const ctx = {createLinearGradient(){return grad;}, createRadialGradient(){return grad;},
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
  putImageData(){},fillRect(){},beginPath(){},ellipse(){},stroke(){},moveTo(){},lineTo(){},closePath(){}};
let now = 100, failCapture = false, focused = null;
const listeners = () => ({
  map: new Map(),
  addEventListener(name, fn){this.map.set(name, [...(this.map.get(name) ?? []), fn]);},
  fire(name, event){for(const fn of this.map.get(name) ?? []) fn(event);},
});
const element = (id = '') => {
  const flags = new Set();
  return {...listeners(), id, style:{}, dataset:{}, captures:new Set(), flags, hidden:false,
    classList:{add:v=>flags.add(v),remove:v=>flags.delete(v),contains:v=>flags.has(v)},
    setPointerCapture(pointer){if(failCapture)throw new DOMException('capture unavailable','NotFoundError');this.captures.add(pointer);},
    hasPointerCapture(pointer){return this.captures.has(pointer);},
    releasePointerCapture(pointer){this.captures.delete(pointer);},
    getBoundingClientRect(){return id==='view'?{left:0,top:0,width:390,height:844}:{left:20,top:687,width:78,height:78};},
    focus(){focused=id;}, setAttribute(k,v){this[k]=v;}, removeAttribute(k){delete this[k];},
    querySelector(){return element();}, append(){}, replaceChildren(){}, getContext(){return ctx;},
    showModal(){this.open=true;}, close(){this.open=false;},};
};
const doc = {...listeners(), hidden:false, getElementById(id){
  if (!els.has(id)) els.set(id, element(id));
  return els.get(id);
}, createElement:() => element()};
const eventHost = listeners();
class Renderer {
  constructor(){
    this.isWebGLRenderer=true; this.shadowMap={}; this.info={render:{calls:1}};
    this.target=null; this.debug={};
    // Startup fallback skips PMREM; after the first scene, advertise float target
    // support so a reintroduced roll lens cannot hide behind unavailable hardware.
    this.extensions={has:()=>worldFrames.length>0};
  }
  setPixelRatio(){} setSize(){}
  setRenderTarget(target){this.target=target;}
  getRenderTarget(){return this.target;}
  render(scene, camera){
    assert(Number.isFinite(camera.position.x));
    if(scene.children.length > 8) worldFrames.push({now, target:this.target});
    if(this.target) targetSamples.push(this.target);
    scene.updateMatrixWorld();
  }
}
Object.assign(bindings,{
  T:{...bindings.T,WebGLRenderer:Renderer}, document:doc, window:{}, HTMLButtonElement:class{},
  innerWidth:390,innerHeight:844,devicePixelRatio:3, navigator:{maxTouchPoints:5},
  matchMedia:q=>({matches:q.includes('coarse')}),
  requestAnimationFrame:fn=>frames.push(fn), addEventListener:eventHost.addEventListener.bind(eventHost),
  performance:{now:()=>now}, localStorage:{getItem:()=>JSON.stringify({quality:'auto',blur:true}),setItem(){}},
});
const unbind = /^import .*;\s*$/gm;
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
// The browser primes only its selected relic. This CPU harness uses the
// same decoded source model with no network/image requests before faking DOM.
const defaultPrepared=await bindings.primeArsenalProp(bindings.T,bindings.DEFAULT_EQUIPMENT);
assert(defaultPrepared);bindings.primeArsenalProp=(T,id)=>id===bindings.DEFAULT_EQUIPMENT&&defaultPrepared;
const savedDoc = global.document;
global.document = doc;
try {
  const get = await new AsyncFunction(...Object.keys(bindings), game.replace(unbind,'') +
    '\nreturn ()=>({state,graphicsPaused,gameplayReady,rollID,rollQueued,sky,firstDodge});')(...Object.values(bindings));
  const view = els.get('view'), roll = els.get('roll'), load = els.get('loading');
  const accent = els.get('rollAccent'), retry=els.get('retryLoad');
  const evt = pointerId => ({pointerType:'touch', pointerId, button:0, clientX:330, clientY:746,
    timeStamp:now, preventDefault(){}});
  const frame = ms => {
    assert.equal(frames.length, 1, 'exactly one pending animation callback');
    const draw = frames.shift();
    draw(now += ms);
  };
  const tap = n => {roll.fire('pointerdown',evt(n));roll.fire('pointerup',evt(n));};
  const before = {...get().state};
  assert.equal(get().gameplayReady,false);
  tap(1); frame(160);
  assert.equal(get().state.rolls,0,'touch before boot does not get queued behind the overlay');
  assert.equal(get().gameplayReady,true);
  assert.equal(load.hidden,true);

  // Immediately tap the first usable frame: no warm-up, no reduced motion.
  failCapture=true; tap(2); failCapture=false;
  assert.equal(get().rollID,null,'capture failure cannot retain pointer ownership');
  assert(!roll.flags.has('held'));
  const opacity = [];
  for(let i=0;i<28;i++){
    frame(160);
    opacity.push(Number(accent.style.opacity));
  }
  assert.equal(get().state.rolls,1,'one press starts exactly one roll despite slow frames');
  assert.equal(get().state.rollTime,null,'roll completes despite repeated 160 ms foreground stalls');
  assert.equal(get().firstDodge.maxGap,160);
  assert(get().firstDodge.submitted!==null&&get().firstDodge.finish!==null);
  assert(Math.hypot(get().state.x-before.x,get().state.z-before.z)>3.0,'roll actually travels');
  assert.equal(opacity[0],0);
  assert.equal(opacity.at(-1),0);
  assert(opacity.some(n=>n>0),'the Safari-safe accent appears during the roll');
  assert(opacity.every(n=>n>=0&&n<=.14));
  assert.equal(opacity.filter((n,i)=>n>0 && !(opacity[i-1]>0)).length,1,'one rising accent');
  assert.equal(opacity.filter((n,i)=>n===0 && opacity[i-1]>0).length,1,'one falling accent');
  assert(worldFrames.length>=26); // Frame gap has not stalled rendering itself.
  assert(worldFrames.every(f=>f.target===null),'world scene never rendered to offscreen framebuffer');
  assert(targetSamples.every(t=>!t.depthBuffer),'permitted weather panorama only, no full-screen depth/lens allocation');

  const pending=evt(3);
  roll.fire('pointerdown',pending);
  assert.equal(get().rollID,3);
  let prevented=false;
  view.fire('webglcontextlost',{preventDefault(){prevented=true;}});
  assert(prevented,'restore must stay allowed');
  assert(get().graphicsPaused);
  assert.equal(get().rollID,null);
  assert.equal(get().rollQueued,false);
  assert.equal(get().gameplayReady,false);
  assert.equal(load.hidden,false);
  assert.equal(retry.hidden,false);
  assert.equal(focused,'retryLoad');
  const paused=worldFrames.length;
  frame(160);frame(160);tap(4);frame(160);
  assert.equal(worldFrames.length,paused,'no draw attempted against lost context');
  assert.equal(get().state.rolls,1);
  view.fire('webglcontextrestored',{});
  frame(160);
  assert(!get().graphicsPaused);
  assert.equal(get().gameplayReady,true);
  assert.equal(load.hidden,true);
  assert.equal(get().state.rolls,1,'restoration cannot replay stale pointer');
  assert(worldFrames.length>paused);

  const cancel=evt(5);
  roll.fire('pointerdown',cancel);roll.fire('pointercancel',cancel);
  frame(160);assert.equal(get().state.rolls,1,'pointercancel flushes an unconsumed edge');
  tap(6);for(let i=0;i<28;i++)frame(160);
  assert.equal(get().state.rolls,2,'fresh touch works after restart and cancellation');
  assert.equal(get().state.rollTime,null);
  assert.equal(get().rollID,null);
  assert(!roll.captures.size);
  assert(worldFrames.every(f=>f.target===null));
  console.log('Cold first roll and context recovery: one full dodge and one bounded accent at repeated 160 ms gaps, valid fresh input after restore, no offscreen world/lens pass (DOM/GPU mocked).');
} finally {
  global.document = savedDoc;
}
