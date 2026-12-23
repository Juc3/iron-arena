import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {COMPARE_MOVE as move,COMPARE_ANCHOR,COMPARE_RANGE,COMPARE_STEP,compareFrame,candidateClipTime,compareTargetPoint,comparisonView,replayComparisonSamples} from './dist/motion-comparison.js';
import {forgeMoveFor} from './dist/forge-moves.js';
import {inAttackFootprint} from './dist/combat-core.js';
globalThis.self=globalThis;

const bytes=await readFile(new URL('./dist/motion-lab/die-drop-motion-ab.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
assert.equal(asset.animations.length,1);
const [clip]=asset.animations;
assert.equal(clip.name,'Praetor_Maul_Overhead');
const m=new T.AnimationMixer(asset.scene), action=m.clipAction(clip).setLoop(T.LoopOnce,1);
action.clampWhenFinished=true;
assert.equal(move,forgeMoveFor('anvil',0));
assert.equal(compareFrame(0).phase,'windup');
assert.equal(compareFrame(move.windup).phase,'active');
assert.equal(compareFrame(move.windup+move.active).phase,'recovery');
assert.equal(compareFrame(move.duration+6).phaseProgress,1);
assert.equal(candidateClipTime(0,clip.duration),1/30);
assert.equal(candidateClipTime(move.duration,clip.duration),clip.duration);
const contactMid=move.windup+move.active*(move.contactFrom+move.contactTo)/2;
assert(Math.abs(candidateClipTime(contactMid,clip.duration)-22/30)<1e-8);
let prev=0;
for(let i=0;i<=100;i++){
 const next=candidateClipTime(i*move.duration/100,clip.duration);
 assert(next>=prev);prev=next;
}
let dtTotal=0,elapsed;
replayComparisonSamples(contactMid,COMPARE_STEP,(f,dt)=>{dtTotal+=dt;elapsed=f.t;});
assert(Math.abs(elapsed-contactMid)<1e-8&&Math.abs(dtTotal-contactMid)<1e-8);
const target=compareTargetPoint();
assert(Math.hypot(target.x-COMPARE_ANCHOR.x,target.z-COMPARE_ANCHOR.z)-COMPARE_RANGE<1e-8);
assert(inAttackFootprint(move,COMPARE_ANCHOR.heading,COMPARE_ANCHOR,target));
const root=new T.Group();root.add(asset.scene);
asset.scene.position.y=-new T.Box3().setFromObject(asset.scene,true).min.y;
root.position.set(COMPARE_ANCHOR.x,0,COMPARE_ANCHOR.z);root.rotation.y=COMPARE_ANCHOR.heading;
for(const aspect of [320/568,390/844,844/390,16/9]){
 const v=comparisonView(aspect,Math.PI/4), c=new T.OrthographicCamera(-v.halfWidth,v.halfWidth,v.halfHeight,-v.halfHeight,4,122);
 c.position.fromArray(v.camera);c.lookAt(new T.Vector3().fromArray(v.aim));c.updateMatrixWorld();c.updateProjectionMatrix();
 const center=new T.Vector3(target.x,.5,target.z).project(c);
 assert(Math.abs(center.x)<.9&&Math.abs(center.y)<.9);
 for(let i=0;i<=72;i++){
  action.reset().play();m.setTime(candidateClipTime(move.duration*i/72,clip.duration));
  const ext=new T.Box3().setFromObject(root,true);
  for(const x of [ext.min.x,ext.max.x])for(const y of [ext.min.y,ext.max.y])for(const z of [ext.min.z,ext.max.z]){
   const q=new T.Vector3(x,y,z).project(c);
   assert(Math.abs(q.x)<1&&Math.abs(q.y)<1,'candidate fits at '+aspect+' / '+i);
  }
 }
}
console.log('PASS: unchanged Die Drop spec, monotone matched GLB contact, exact scrub/replay clock, fixed in-reach target and candidate camera bounds at four layouts.');
