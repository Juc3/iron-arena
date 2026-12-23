import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isoAxes,isoFrame,isoScreen,normalizeIsoZoom} from './dist/isometric.js';
const html=fs.readFileSync(new URL('./dist/index.html',import.meta.url),'utf8'),css=fs.readFileSync(new URL('./dist/arena.css',import.meta.url),'utf8');
assert.match(html,/<input id="cameraZoom" type="range" min="80" max="145" step="1"[^>]*aria-orientation="vertical"/);
assert.match(css,/#cameraZoom\{[^}]*writing-mode:vertical-lr;direction:rtl/);
assert.equal(normalizeIsoZoom(-1),80);assert.equal(normalizeIsoZoom(900),145);assert.equal(normalizeIsoZoom('unavailable'),100);
let pairs=0;for(const aspect of [320/640,390/844,844/390,16/9])for(const yaw of [0,.7854,1.8,3.14]){
 const q={x:0,z:0,aspect,yaw};
 const wide=isoFrame({...q,zoom:80}),normal=isoFrame(q),close=isoFrame({...q,zoom:145});
 assert(wide.halfWidth>normal.halfWidth&&normal.halfWidth>close.halfWidth);
 for(const f of [wide,normal,close]){assert.deepEqual(f.aim,normal.aim);assert.deepEqual(isoAxes(.4,-.2,f.yaw),isoAxes(.4,-.2,yaw));}
 for(const holdCenter of [false,true])for(const zoom of [80,100,145])for(const [x,z] of [[3,2],[8,-3],[-5,8]]){
  const f=isoFrame({...q,zoom,holdCenter,target:{x,z}});
  for(const point of [{x,z,y:1.7},{x:0,z:0,y:1.4}]){
   const p=isoScreen(f,point);assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.depth>4&&p.depth<f.far,JSON.stringify({point,f,p}));
  }
  pairs++;
 }
}
console.log('Vertical camera zoom: '+pairs+' pair-framing checks; unchanged yaw/move basis and clamped preferences.');
