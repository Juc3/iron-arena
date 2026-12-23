import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {spellVisuals} from './dist/spell-fx.js';
import {areaCueStyle,FOCUS_PERSPECTIVE_CUE} from './dist/aoe-protocol-fx.js';
import {ALL_SPELLS,visualSpellPending} from './dist/aoe-protocols.js';
const world=new T.Scene(),draw=spellVisuals(T,world),root=world.children[0],cue=root.getObjectByName('Cast windup'),rim=cue.children[0],ticks=cue.children[2],focus=new T.Vector3(.45,1.72,.3),p={x:0,z:0},persp=new T.PerspectiveCamera(55,.46,.1,60),ortho=new T.OrthographicCamera(-3,3,5,-5,.1,60);
for(const camera of [persp,ortho]){camera.position.set(3,3.4,5);camera.lookAt(0,1.4,0);camera.updateMatrixWorld(true);}
let cases=0;
for(const [spell,item] of [['sparks','glass-choir'],['sparks','thunder-reliquary'],['waltz','ashglass-crescent'],['waltz','caldera-axe'],['halo','null-canticle'],['halo','lantern-glaive']]){
 const spec=ALL_SPELLS[spell],pending={id:spell,left:spec.windup*.4,palette:item},style=areaCueStyle(spell,item);
 for(const camera of [persp,ortho]){
  draw({pending:visualSpellPending(pending)},p,true,false,.5,focus,camera,style);world.updateMatrixWorld(true);
  assert.equal(rim.material.color.getHex(),style.rim);assert.equal(ticks.material.color.getHex(),style.focus);assert(ticks.visible);
  const actual=ticks.getWorldPosition(new T.Vector3()),anchor=focus.clone().add(new T.Vector3(0,.055,0)),a=actual.clone().project(camera),b=anchor.project(camera);assert(Math.hypot(a.x-b.x,a.y-b.y)<.012,'focus cue must stay near projected prop');
  draw({pending:visualSpellPending(pending)},p,true,true,.5,focus,camera,style);assert(!ticks.visible);cases++;
 }
}
const pending={id:'arc',left:.18};
draw({pending},p,true,false,.4,focus,persp);assert.equal(ticks.position.y,0);assert.equal(rim.material.color.getHex(),0x71e9ff);
draw({pending},p,true,false,.4,focus,persp,FOCUS_PERSPECTIVE_CUE);assert(ticks.position.y>.5);assert.equal(rim.material.color.getHex(),0x71e9ff);
assert.equal(areaCueStyle('arc','glass-choir'),null);
console.log({cueCases:cases,legacyPerspectiveUnchanged:true});
