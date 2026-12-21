import assert from 'node:assert/strict';
import {isoFrame,isoScreen,isoAxes,isoTap} from './dist/isometric.js';
import {readFileSync} from 'node:fs';
const hero={x:0,z:-7}, subject={id:'bellrook',height:1.91,radius:.86,range:13,x:0,z:-3,group:{visible:true}};
const cssPoint=(f,r,t)=>{const p=isoScreen(f,{x:t.x,y:t.height*.58,z:t.z});return [r.left+(1+p.x)*r.width/2,r.top+(1-p.y)*r.height/2];};
for(const [width,height] of [[320,568],[390,844],[430,932],[568,320],[844,390],[1280,800]]){
 const rect={left:11,top:13,width,height};
 const frame=isoFrame({...hero,aspect:width/height,target:subject});
 const [x,y]=cssPoint(frame,rect,subject);
 assert.equal(isoTap([subject],hero,frame,rect,x,y).target,subject);
 assert.equal(isoTap([subject],hero,frame,rect,x+18,y).target,subject);
 assert.equal(isoTap([subject],hero,frame,rect,x,y+18).target,subject);
 assert.equal(isoTap([subject],hero,frame,rect,rect.left-1,y),null);
 assert.equal(isoTap([subject],hero,frame,rect,x,y-height*.38),null);
 const hidden={...subject,group:{visible:false}};
 assert.equal(isoTap([hidden],hero,frame,rect,x,y),null);
 const far={...subject,range:2};
 assert.equal(isoTap([far],hero,frame,rect,x,y).inRange,false);
 const side=isoAxes(1,0), second={...subject,id:'kilnback',x:subject.x+side.x*1.5,z:subject.z+side.z*1.5};
 const p=cssPoint(frame,rect,second);
 assert.equal(isoTap([subject,second],hero,frame,rect,...p).target,second);
}
const src=readFileSync(new URL('./dist/game.js',import.meta.url),'utf8');
assert.match(src,/Grounded target lock ring/);
assert.match(src,/lockRing\.rotation\.x=-Math\.PI\/2/);
assert.match(src,/lockRing\.position\.set\(locked\.x,\.034,locked\.z\)/);
assert.doesNotMatch(src,/lockRing\.quaternion\.copy/);
console.log('PASS direct isometric picking across six viewport shapes, CSS pixel padding, clear boundaries, range, hidden targets, nearest overlapping tap and grounded cue contract.');
