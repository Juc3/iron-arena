import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeCinematicPost} from './dist/cinematic-post.js';
const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,8,-8,.1,122);
camera.position.set(0,6,9);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
let renderTarget=null,draws=[],w=390,h=844,extensions=true,complete=true,simulateShaderFailure=false,oldFace=0,oldMip=0;
const renderer={
 isWebGLRenderer:true,toneMappingExposure:1.10,
 debug:{onShaderError:null},
 extensions:{has(){return extensions}},
 getContext(){return {FRAMEBUFFER:19,FRAMEBUFFER_COMPLETE:17,checkFramebufferStatus(){return complete?17:4}}},
 getRenderTarget:()=>renderTarget,getActiveCubeFace:()=>oldFace,getActiveMipmapLevel:()=>oldMip,
 getDrawingBufferSize(v){return v.set(w,h)},
 setRenderTarget(t,f=0,m=0){renderTarget=t;oldFace=f;oldMip=m},
 render(s,c){c.updateMatrixWorld(true);draws.push({main:s===scene,rt:renderTarget?.texture?.uuid??null,uniforms:s===scene?null:s.children[0].material.uniforms});if(simulateShaderFailure&&s!==scene){this.debug.onShaderError?.();simulateShaderFailure=false;}}
};
const pp=makeCinematicPost(T,renderer), rows=[];
function frame(label,settings,expect){draws=[];pp.render(scene,camera,settings);const x=pp.stats();assert.equal(x.active,expect);assert.equal(renderTarget,null);assert.equal(draws.filter(d=>d.main).length,1);assert.equal(draws.length,expect?5:1);if(expect){assert.equal(draws[0].rt,draws.at(-1).rt===null?draws[0].rt:undefined);assert(draws[0].rt!==null);assert.equal(draws.at(-1).rt,null);assert.deepEqual(x.bloomResolution,[Math.round(w/4),Math.round(h/4)]);assert.equal(x.passes,4)}else assert.equal(x.passes,0);rows.push({label,...x});return x;}
frame('auto',{},true);
frame('steady',{mode:'steady'},false);
frame('cel',{style:'ink-and-brass'},false);
frame('disabled',{enabled:false},false);
frame('detail-first',{mode:'detail',motionBlur:true},true);
camera.position.x+=.05; camera.lookAt(0,0,0);
assert.equal(frame('camera-moved',{mode:'detail',motionBlur:true},true).cameraBlur,true);
camera.position.x+=.05; camera.lookAt(0,0,0);
assert.equal(frame('hard-cut',{mode:'detail',motionBlur:true,hardCut:true},true).cameraBlur,false);
camera.position.x+=.05; camera.lookAt(0,0,0);
assert.equal(frame('after-hard-cut',{mode:'detail',motionBlur:true},true).cameraBlur,false);
camera.position.x+=.05; camera.lookAt(0,0,0);
assert.equal(frame('reduced',{mode:'detail',motionBlur:true,reduced:true},true).cameraBlur,false);
w=844;h=390;
assert.deepEqual(frame('landscape',{mode:'detail'},true).resolution,[844,390]);
w=1920;h=1440;frame('pixel-budget',{},false);frame('detail-higher-pixel-budget',{mode:'detail'},true);w=2160;h=1920;frame('detail-hard-pixel-budget',{mode:'detail'},false);
w=390;h=844;extensions=false;frame('no-hdr',{},false);
extensions=true;complete=false;frame('incomplete-framebuffer',{},false);
complete=true;frame('fallback persists',{},false);
pp.invalidateGPU();frame('GPU recovery',{},true);
pp.dispose();
console.log(JSON.stringify(rows,null,2));
