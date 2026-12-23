import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {buildFootIK,makeGait} from './dist/foot-gait.js';
import {FORGE_MOVES} from './dist/forge-moves.js';
import {sampleForgeStance} from './dist/forge-stance.js';
const roster=await loadRoster(()=>{},async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);});
const hero=makeFoundryHero(T,roster.praetor);
const gait=makeGait(),feet=buildFootIK(T,hero.rig),world=new T.Group();world.add(hero.group);const footPoint=new T.Vector3();
const phase=['windup','active','recovery'];
let samples=0,maxError=0,maxCrouch=0;
for(const yaw of [0,.613,2.37]){
 world.rotation.y=yaw;gait.reset({x:0,z:0,heading:yaw});
 for(const move of Object.values(FORGE_MOVES).flat()){
  const stance={};
  let prev=null;
  for(const name of phase)for(let i=0;i<=24;i++){
   assert(sampleForgeStance({move,phase:name,phaseProgress:i/24},stance));
   const current=[stance.x,stance.crouch,stance.z,stance.turn??0];
   if(prev&&i===0)assert(Math.hypot(...current.map((value,j)=>value-prev[j]))<1e-10,move.action);
   prev=current;
   hero.pose();hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=stance.turn??0;
   const lowered=feet(gait.data,yaw,stance.crouch);
   maxCrouch=Math.max(maxCrouch,-lowered);
   assert(lowered>=-.11&&lowered<=1e-10);
   for(const leg of hero.rig.legs){
    const expected=gait.data.feet.find(f=>leg.s===f.side);
    leg.ankle.getWorldPosition(footPoint);
    const error=Math.hypot(footPoint.x-expected.x,footPoint.y-(expected.y+.163),footPoint.z-expected.z);
    maxError=Math.max(error,maxError);
    assert(error<.004,move.action+' slid its planted foot '+error);
   }
   samples++;
  }
  assert(prev.every(x=>Math.abs(x)<1e-10));
 }
}
assert(maxCrouch>.1);
console.log('Forge stance: '+samples+' mode/yaw/phase samples with planted soles; max ankle drift '+maxError.toFixed(6)+' m, deepest brace '+maxCrouch.toFixed(3)+' m.');
