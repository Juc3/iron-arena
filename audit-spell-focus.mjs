import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {GLTFLoader} from './dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {createArmament,poseArmamentDetail} from './dist/combat-art.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {makeGait,buildFootIK} from './dist/foot-gait.js';
import {SPELLS} from './dist/combat-spells.js';
import {spellVisuals,spellFocus} from './dist/spell-fx.js';
import {isoFrame,isoScreen,ISO_NEAR} from './dist/isometric.js';
const read=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const asset=await readRosterAsset(new GLTFLoader(),'praetor',read,'standard');
const hero=makeFoundryHero(T,asset),world=new T.Scene();world.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),gait=makeGait(),solve=buildFootIK(T,hero.rig),controller=makeForgeCastArt();
const draw=spellVisuals(T,world),fx=world.getObjectByName('Foundry protocol effects');
const cue=fx.getObjectByName('Cast windup'),[rim,under,tick]=cue.children;
const countNodes=()=>{let nodes=0;fx.traverse(o=>{if(o.isMesh)nodes++;});return nodes;};
const countVisible=()=>{let nodes=0;fx.traverseVisible(o=>{if(o.isMesh)nodes++;});return nodes;};
const total=countNodes();assert.equal(total,14);
const v=()=>new T.Vector3(),q=new T.Quaternion(),focus=v();
const camera=new T.OrthographicCamera(-5,5,5,-5,ISO_NEAR,122);
const p={x:.4,z:-1.1,heading:0};
const ids=['rivet','anvil','survey','weavers','aegis'];
let samples=0,maxCenterOffset=0,minRadius=Infinity,maxRadius=0;
for(const id of ids){
 pose.equip(id);
 for(const [spell,spec] of Object.entries(SPELLS))for(const heading of [0,1.3])for(const progress of [0,.32,.68,.93,1]){
  p.heading=heading;gait.reset(p);hero.group.position.set(p.x,0,p.z);hero.group.rotation.y=heading;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:0,grounded:true,time:.7});
  const pending={id:spell,left:spec.windup*(1-progress)},art=controller.sample(pending,{dt:1/60}),c=art.channels;
  const sy=solve(gait.data,heading,c[6])??0;
  hero.rig.torso.rotation.x+=c[0];hero.rig.torso.rotation.y+=c[1];hero.rig.torso.rotation.z+=c[2];
  hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
  pose.draw({time:.7,leanX:c[0],leanZ:c[2],stanceY:sy,castArt:art});
  world.updateMatrixWorld(true);
  const source=spellFocus(hero.rig,spell,id,focus);
  assert(source===focus&&source.toArray().every(Number.isFinite));
  let expected;
  if(spell==='shell')expected=hero.rig.torso.localToWorld(v().set(0,.35,0));
  else{
   const side=id==='rivet'?-1:id==='aegis'?1:spell==='flux'&&id==='weavers'?-1:1;
   const limb=hero.rig.legs.find(a=>a.s===side),wrist=limb.elbow.getObjectByName('combat-grip-'+(side>0?'R':'L'));
   expected=wrist.visible?wrist.getWorldPosition(v()):limb.elbow.localToWorld(v().set(0,-.335,.042));
  }
  assert(source.distanceTo(expected)<1e-10,'visual focus detached from actual posed source');
  for(const [w,h] of [[390,844],[844,390]])for(const zoom of [100,145]){
   const view=isoFrame({x:p.x,z:p.z,aspect:w/h,yaw:Math.PI/4,zoom});
   camera.position.fromArray(view.camera);camera.lookAt(...view.aim);
   Object.assign(camera,{left:-view.halfWidth,right:view.halfWidth,top:view.halfHeight,bottom:-view.halfHeight,far:view.far});
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   draw({pending},p,true,false,.7,source,camera);world.updateMatrixWorld(true);
   assert.equal(countNodes(),total);assert.equal(countVisible(),3);
   assert(rim.visible&&under.visible&&tick.visible);assert.equal(cue.position.y,.078);
   assert(Math.abs(rim.scale.x-(1-.26*progress))<1e-12,'ground windup uses exact spell duration');
   assert(Math.abs(tick.quaternion.dot(camera.quaternion.clone().multiply(q.setFromAxisAngle(v().set(0,0,1),progress*Math.PI/2))))>1-1e-9);
   const center=tick.getWorldPosition(v()),f=isoScreen(view,source),k=isoScreen(view,center);
   const delta=Math.hypot((f.x-k.x)*w/2,(f.y-k.y)*h/2);
   maxCenterOffset=Math.max(maxCenterOffset,delta);assert(delta<5,'projected tick strays away from source');
   const pxPerMeter=h/(2*view.halfHeight),radius=.33*tick.scale.x*pxPerMeter;
   minRadius=Math.min(minRadius,radius);maxRadius=Math.max(maxRadius,radius);
   assert(radius>4&&radius<25,'origin glyph too tiny or dominates player');
   assert(center.distanceTo(source)<1.22);
   draw({pending},p,true,true,.7,source,camera);assert(!tick.visible&&rim.visible&&under.visible);assert.equal(rim.scale.x,1);assert.equal(countVisible(),2);
   samples++;
  }
 }
}
draw({pending:null},p,true,false,1,focus,camera);assert(!cue.visible&&!fx.visible);
draw({pending:{id:'arc',left:.2}},p,false,false,1,focus,camera);assert(!cue.visible&&!fx.visible);
console.log(JSON.stringify({samples,total,maxCenterOffset,minRadius,maxRadius},null,2));
