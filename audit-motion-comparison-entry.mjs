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
const prepared=new Map();
for(const id of [bindings.DEFAULT_EQUIPMENT,'carillon-maul'])prepared.set(id,await bindings.primeArsenalProp(bindings.T,id));
bindings.primeArsenalProp=(T,id)=>prepared.get(id)??false;
const savedDoc = global.document;
global.document = doc;

const savedLocation=globalThis.location;
const cmp=await import('./dist/motion-comparison.js');
const {GLTFLoader}=await import('./dist/vendor/addons/loaders/GLTFLoader.js');
const asset=await fs.promises.readFile(new URL('./dist/motion-lab/die-drop-motion-ab.glb',import.meta.url));
let reads=0;
const abModule=async()=>({...cmp,loadCompareAsset:async()=>{
 reads++;return new GLTFLoader().parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'');
}});
globalThis.location={search:'?motionLab=1'};
try{
 const modified=game.replace(unbind,'').replace("import('./motion-comparison.js')",'abModule()');
 const read=await new AsyncFunction(...Object.keys(bindings),'abModule',modified+
 '\nreturn ()=>({motionCompare,state,lab,locked,combatant,world,eye:isoCamera,actor,styles,modelIndex,weaponPose});')(...Object.values(bindings),abModule);
 const frame=(ms=16.667)=>{const draw=frames.shift();assert(draw);draw(now+=ms);};
 const el=id=>els.get(id), fire=(id,event='click')=>el(id).fire(event,{});
 frame();assert.equal(read().motionCompare.open,false);assert.equal(reads,0,'no startup decode');
 const before=read(), pos=[before.state.x,before.state.z], hp=before.combatant.hp, beforeWeapon=before.lab.weapon, lock=before.locked;
 fire('audit');fire('motionCompareOpen');
 for(let i=0;i<12&&!read().motionCompare.asset;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(reads,1);assert(read().motionCompare.asset);
 frame();assert(read().motionCompare.open);assert.equal(read().weaponPose.assetRoot().userData.arsenalId,'carillon-maul');assert(read().actor.visible);assert(read().motionCompare.marker.visible);
 el('motionCompareFrame').value=550;fire('motionCompareFrame','input');frame();
 const t=read().motionCompare.time, camera=read().eye.matrixWorld.elements.slice(), target=read().motionCompare.marker.position.toArray();
 fire('motionCompareCandidate');frame();
 assert.equal(read().motionCompare.time,t);
 assert.deepEqual(read().eye.matrixWorld.elements,camera);
 assert.deepEqual(read().motionCompare.marker.position.toArray(),target);
 assert(!read().actor.visible&&read().motionCompare.asset.group.visible);
 fire('motionCompareReplay');frame();frame();
 assert(read().motionCompare.time>0&&read().motionCompare.time<t);
 fire('motionComparePause');const paused=read().motionCompare.time;frame();assert.equal(read().motionCompare.time,paused);
 fire('modelExit');frame();
 const after=read();assert(!after.motionCompare.open);assert(!after.motionCompare.asset.group.visible);
 assert(!after.motionCompare.marker.visible);assert.equal(after.modelIndex,-1);
 assert.deepEqual([after.state.x,after.state.z],pos);assert.equal(after.combatant.hp,hp);
 assert.equal(after.lab.weapon,beforeWeapon);assert.equal(after.locked,lock);
 console.log('PASS motion comparison entry, lazy decode, exact camera/target across toggle, replay/pause, and unchanged combat state on exit.');
}finally{globalThis.document=savedDoc;globalThis.location=savedLocation;}
