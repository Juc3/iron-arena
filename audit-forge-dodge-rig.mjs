import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeComicHero} from './dist/comic-hero.js';
import {DIRECTIONAL_ROLLS,ROLL,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';

const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const hero=makeFoundryHero(T,roster.praetor), actor=new T.Group(), body=new T.Group();
body.position.y=1.04;hero.group.position.y=-1.04;body.add(hero.group);actor.add(body);
const panels=makeComicHero(T,hero);panels.set(true);
const directions={forward:0,left:Math.PI/2,right:-Math.PI/2,back:Math.PI};
const meshes=[];hero.group.traverse(o=>{
 if(o.isMesh)meshes.push([o,o.geometry.getAttribute('position')]);
});
const point=new T.Vector3(),axis=new T.Vector3();
let lowest=Infinity,baseLowest=Infinity;
function floor(){
 let min=Infinity;
 for(const [o,p] of meshes){
  const e=o.matrixWorld.elements;
  for(let i=0;i<p.count;i++)min=Math.min(min,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13]);
 }
 return min;
}
function angles(){
 return [hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee])].flatMap(n=>[n.rotation.x,n.rotation.y,n.rotation.z]);
}
const mathPoses=Object.keys(directions).map(direction=>[direction,[0,1,2].map(variant=>{
 const track=[];
 for(let i=0;i<=60;i++){
  const u=i/60,pose={direction,variant,u};
  hero.pose({roll:u});const neutral=angles();applyForgeDodgeRig(hero.rig,pose);
  const delta=angles().map((n,j)=>n-neutral[j]);
  assert(delta.every(Number.isFinite)&&Math.max(...delta.map(Math.abs))<=.35,'joint envelope');
  if(!i||i===60)assert.deepEqual(delta,Array(delta.length).fill(0),'standing endpoints fully restored');
  if(track.length)assert(Math.max(...delta.map((d,j)=>Math.abs(d-track.at(-1)[j])))<.048,'no visible joint discontinuity between nearby samples');
  track.push(delta);
 }
 return track;
})]);
for(const [id,tracks] of mathPoses)assert(new Set(tracks.map(x=>JSON.stringify(x))).size===3,id+' variants have distinct tracks');
const left=mathPoses.find(k=>k[0]==='left')[1],right=mathPoses.find(k=>k[0]==='right')[1];
function close(a,b){assert(Math.abs(a-b)<1e-8,'mirrored lateral pose should reflect exactly');}
for(let v=0;v<3;v++)for(let i=0;i<=60;i++){
 const l=left[v][i],r=right[v][i];
 for(let j=0;j<l.length;j++){
  const pair=j<6?j:j<18?j+12:j-12;
  close(l[j],r[pair]*(j%3===0?1:-1));
 }
}

let floorSamples=0;
const headings=process.env.IRON_FORGE_DODGE_FULL==='1'?Array.from({length:16},(_,i)=>i*Math.PI/8):[-.779,0,.779];
for(const [direction,yaw] of Object.entries(directions))for(const offset of headings)for(let variant=0;variant<3;variant++)for(let i=0;i<=50;i++){
 const u=i/50,base=rollPose(ROLL.duration*u),live=rollPose(ROLL.duration*u,DIRECTIONAL_ROLLS[direction][variant]);
 actor.position.y=base.lift;
 axis.set(Math.cos(yaw+offset),0,-Math.sin(yaw+offset));
 body.quaternion.setFromAxisAngle(axis,base.angle);
 hero.pose({roll:u});actor.updateMatrixWorld(true);
 const baseline=floor();
 body.quaternion.setFromAxisAngle(axis,live.angle);
 applyForgeDodgeRig(hero.rig,live);actor.position.y=live.lift+forgeDodgeLift(live);
 actor.updateMatrixWorld(true);const modified=floor();
 lowest=Math.min(lowest,modified);baseLowest=Math.min(baseLowest,baseline);floorSamples++;
}
assert(lowest>-.014,'procedural tuck sinks through the ground by '+(-lowest).toFixed(3)+' m');
console.log('Forge dodge rig: 732 joint-curve samples, 12 paths, exact left/right mirroring, '+floorSamples+' real GLB floor samples; minimum GLB floor clearance '+baseLowest.toFixed(3)+'→'+lowest.toFixed(3)+'m.');
