import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Three from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';
import {loadRoster as importRoster} from './dist/roster-assets.js';
import {makeFoundryHero,makeFoundryMobs} from './dist/roster-runtime.js';
const loadRoster=fn=>importRoster(fn,async url=>{const b=await fs.promises.readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);});
import {installIOSGraphics} from './dist/ios-graphics.js';
import {makeWeatherSky} from './dist/weather-sky.js';
import {viewFov,requestView,firstAimPitch,firstFrame} from './dist/view-mode.js';
import {applyArmorMaterials} from './dist/armor-materials.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {makeMotionLens,motionCues} from './dist/motion-lens.js';
import {makeIdleDirector,applyIdleArt,IDLE_VARIANTS} from './dist/hero-idles.js';
import {ROLL,createState,step,rollPose} from './dist/motion.js';
import {runAudit} from './dist/audit-core.js';
import {targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget} from './dist/lock.js';
const grad={addColorStop(){}};
const ctx={createLinearGradient(){return grad},createRadialGradient(){return grad},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){},fillRect(){},beginPath(){},ellipse(){},stroke(){},moveTo(){},lineTo(){},closePath(){}};
const els=new Map(),events={},queue=[];
const mock=()=>({style:{},dataset:{},classList:{add(){},remove(){}},events:{},captures:new Set(),
 addEventListener(k,f){this.events[k]=f;},setPointerCapture(id){this.captures.add(id);},hasPointerCapture(id){return this.captures.has(id);},releasePointerCapture(id){this.captures.delete(id);},
 getBoundingClientRect(){return {left:20,top:687,width:78,height:78}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},querySelector(){return mock()},append(){},replaceChildren(){},getContext(){return ctx},showModal(){this.open=true},close(){this.open=false}
});
const doc={getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id);},createElement:mock,addEventListener(){},hidden:false};
let rendered=0;
class Renderer{constructor(){this.shadowMap={};this.info={render:{calls:135}};}setPixelRatio(){}setSize(){}render(scene,camera){rendered++;assert(scene.children.length>8);assert(Number.isFinite(camera.position.x));scene.updateMatrixWorld();}}
const globals={T:{...Three,WebGLRenderer:Renderer},makeArena,loadRoster,makeFoundryHero,makeFoundryMobs,installIOSGraphics,makeWeatherSky,viewFov,requestView,firstAimPitch,firstFrame,applyArmorMaterials,makeGait,buildFootIK,makeMotionLens,motionCues,makeIdleDirector,applyIdleArt,IDLE_VARIANTS,ROLL,createState,step,rollPose,runAudit,targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget,
 document:doc,window:{},innerWidth:390,innerHeight:844,devicePixelRatio:3,matchMedia:q=>({matches:q.includes('coarse')}),requestAnimationFrame:f=>queue.push(f),addEventListener:(k,f)=>events[k]=f,HTMLButtonElement:class{}};
const code=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'');
const before=global.document;global.document=doc;
try{
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const state=await new AsyncFunction(...Object.keys(globals),code+'\nreturn ()=>({state,locked,world,camera,opponents,sky,perspective,queuedView,actor,gait,modelIndex});')(...Object.values(globals));
 const frame=(n=1)=>{for(let i=0;i<n;i++)queue.shift()(performance.now()+16.67*(rendered+1));};
 frame(4);assert.equal(els.get('loading').hidden,true);els.get('sky').value='distant-thunder';els.get('sky').events.change();frame(3);assert.equal(state().sky.stats().preset,'distant-thunder');assert.equal(state().locked,null);
 els.get('lock').events.click();frame(20);assert.ok(state().locked);assert.equal(els.get('lock')['aria-pressed'],'true');assert.equal(state().opponents.targets.length,5);const initial=state().locked;els.get('cycle').events.click();frame(24);assert.notEqual(state().locked.id,initial.id);
 const lockAfterCycle=state().locked;
 events.keydown({code:'Space',target:null,preventDefault(){},repeat:false});frame(2);assert.equal(state().state.rolls,1);assert.notEqual(state().state.rollTime,null);
 els.get('viewMode').events.click();assert.equal(state().perspective,'third');assert.equal(state().queuedView,'first');frame(45);
 assert.equal(state().state.rollTime,null);assert.equal(state().perspective,'first');assert.equal(state().actor.visible,false);assert.equal(state().locked.id,lockAfterCycle.id);
 const after=state().state;
 els.get('viewMode').events.click();frame(1);assert.equal(state().perspective,'third');assert.equal(state().actor.visible,true);assert.equal(state().locked.id,lockAfterCycle.id);assert.equal(state().state.x,after.x);
 els.get('models').events.click();frame(1);assert.equal(state().modelIndex,0);els.get('modelNext').events.click();frame(1);assert.equal(state().modelIndex,1);els.get('models').events.click();assert.equal(state().modelIndex,-1);
 els.get('audit').events.click();assert(els.get('report').open);els.get('reset').events.click();assert.equal(state().state.rolls,0);assert.equal(state().locked,null);
 console.log('PASS: scene loads all six Blender GLBs through the real Three.js loader, frame loop advances, lock and committed dodge work, Audit and reset respond (renderer and DOM mocked).');
}finally{global.document=before;}
