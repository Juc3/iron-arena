import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {ARMORY_RECORDS} from './dist/armory-records.js';
import {IMPACT_STYLES,makeCombatFX} from './dist/combat-fx.js';
import {makeWeaponSound} from './dist/weapon-sound.js';
import {WEAPONS} from './dist/combat-core.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
for(const [id,spec] of Object.entries(WEAPONS)){
 const art=ARMORY_RECORDS[id],style=IMPACT_STYLES[id];
 assert(art.archive.length>12&&art.story.length>70&&art.parts.length===3,id);
 assert.equal(new Set(art.parts.map(row=>row[0])).size,3);
 assert(style.duration>.17&&style.count<=8&&style.puffs<=3);
 const prop=createArmament(T,id), bounds=new T.Box3().setFromObject(prop), size=bounds.getSize(new T.Vector3());
 assert(Math.min(size.x,size.y,size.z)>.1,id+' has a finite volumetric assembly');
 const maxMove=new Map();
 prop.traverse(n=>{if(n.isGroup)maxMove.set(n,[n.position.clone(),n.quaternion.clone(),n.scale.clone()]);});
 const distance=([n,[pos,q,scale]])=>Math.max(n.position.distanceTo(pos),n.quaternion.angleTo(q),n.scale.distanceTo(scale));
 let delta=0;
 for(const phase of ['windup','active','recovery']){poseArmamentDetail(prop,phase,.64,false);delta=Math.max(delta,...[...maxMove].map(distance));}
 assert(delta>.001,id+' moves authored parts');
 poseArmamentDetail(prop,'active',.7,true);
 for(const pair of maxMove)assert(distance(pair)<1e-6,id+' is static when reduced');
 assert(spec.damage>0&&spec.cost>0&&spec.range>0);
}
const world=new T.Scene(),fx=makeCombatFX(T,world);
fx.emit(0,1,0,0,'anvil','foe');
fx.emit(1,1,0,1,'aegis','player');
fx.draw(.02);
for(const name of ['Opponent contact','Praetor contact']){
 const group=world.getObjectByName(name);
 assert(group.getObjectByName('Contact chips').visible);
 assert(group.getObjectByName('Local contact smoke').visible);
}
const eye=new T.OrthographicCamera();eye.rotation.set(.4,.7,0);
fx.draw(.01,{reduced:true,camera:eye});
assert(world.getObjectByName('Local contact arc').quaternion.angleTo(eye.quaternion)<1e-6);
assert(!world.getObjectByName('Contact chips').visible&&!world.getObjectByName('Local contact smoke').visible);
assert(world.getObjectByName('Local contact arc').visible);
fx.clear();assert(!world.getObjectByName('Local contact arc').visible);
let tones=0,instances=0;
const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
class AudioMock{
 constructor(){instances++;this.state='suspended';this.currentTime=1;this.destination={};}
 resume(){this.state='running';return Promise.resolve();}
 createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){tones++;},stop(){}};}
 createGain(){return {gain:param(),connect(){},disconnect(){}};}
}
const audio=makeWeaponSound({AudioContext:AudioMock});
audio.hit('anvil');assert.equal(instances,0);assert.equal(tones,0);
assert(await audio.setEnabled(true));audio.hit('anvil');assert.equal(tones,2);
assert(!(await audio.setEnabled(false)));audio.hit('anvil');assert.equal(tones,2);
assert.equal(await makeWeaponSound({}).setEnabled(true),false);
let resume;
class Delayed extends AudioMock{resume(){return new Promise(resolve=>{resume=()=>{this.state='running';resolve();};});}}
const toggle=makeWeaponSound({AudioContext:Delayed});
const pending=toggle.setEnabled(true);
await toggle.setEnabled(false);resume();assert.equal(await pending,false);assert.equal(toggle.state,'off');
console.log('PASS five armory records/volumetric animated mechanisms, two bounded contact lanes, reduced-motion and clear, and opt-in audio contract.');
