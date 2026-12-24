import * as T from '../marshal-body-v12-game/dist/vendor/three.module.min.js';
import {GLTFLoader} from '../marshal-body-v12-game/dist/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from '../marshal-body-v12-game/dist/roster-assets.js';
import {makeFoundryHero} from '../marshal-body-v12-game/dist/roster-runtime.js';
import {makeCombatPose} from '../marshal-body-v12-game/dist/combat-pose.js';
import {createArmament,poseArmamentDetail} from '../marshal-body-v12-game/dist/combat-art.js';
import {applyForgeDodgeRig,forgeDodgeLift} from '../marshal-body-v12-game/dist/forge-dodge-rig.js';
import {DIRECTIONAL_ROLLS,ROLL} from '../marshal-body-v12-game/dist/motion.js';
import {FORGE_MOVES} from '../marshal-body-v12-game/dist/forge-moves.js';
import {createCombatant,startAttack,advanceCombat} from '../marshal-body-v12-game/dist/combat-core.js';
import {createState,step,rollPose} from '../marshal-body-v12-game/dist/motion.js';
import {makeGait,buildFootIK,applyGroundedArt} from '../marshal-body-v12-game/dist/foot-gait.js';
import {makeForgeFootwork} from '../marshal-body-v12-game/dist/forge-footwork.js';
import {sampleForgeStance} from '../marshal-body-v12-game/dist/forge-stance.js';
import {makeMarshalPresentation} from '../marshal-body-v12-game/dist/marshal-player.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
const srcpath=new URL('../marshal-body-v12-assembly/marshal-complete-v12.glb',import.meta.url);
const mf=new URL('../marshal-body-v12-game/dist/marshal/manifest.json',import.meta.url), manifest=JSON.parse(readFileSync(mf));const data=Buffer.concat(manifest.parts.map(p=>readFileSync(new URL(p.file,mf))));const n=data.readUInt32LE(12),json=JSON.parse(data.toString('utf8',20,20+n)),bo=20+n+8;
const jointIds=new Set(json.skins[0].joints),all=json.nodes.map((n,i)=>{const o=jointIds.has(i)?new T.Bone():new T.Group();o.name=n.name||'';if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
json.nodes.forEach((n,i)=>n.children?.forEach(c=>all[i].add(all[c])));const src=new T.Group();json.scenes[json.scene].nodes.forEach(i=>src.add(all[i]));
function accessor(i){
 const a=json.accessors[i],bv=a.bufferView!==undefined?json.bufferViews[a.bufferView]:null,size={5126:4,5125:4,5123:2,5121:1,5122:2}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],stride=bv?.byteStride??size*k;
 const off=bo+(bv?.byteOffset??0)+(a.byteOffset??0);
 function read(o,type){return type===5126?data.readFloatLE(o):type===5125?data.readUInt32LE(o):type===5123?data.readUInt16LE(o):type===5122?data.readInt16LE(o):data.readUInt8(o);}
 const sparse=new Map();if(a.sparse){const ss=a.sparse,iv=json.bufferViews[ss.indices.bufferView],vv=json.bufferViews[ss.values.bufferView],isize={5125:4,5123:2,5121:1}[ss.indices.componentType],io=bo+(iv.byteOffset??0)+(ss.indices.byteOffset??0),vo=bo+(vv.byteOffset??0)+(ss.values.byteOffset??0);
  for(let n=0;n<ss.count;n++){const idx=read(io+n*isize,ss.indices.componentType),value=Array.from({length:k},(_,j)=>read(vo+(n*k+j)*size,a.componentType));sparse.set(idx,value);}
 }
 const get=(x,y)=>{let v=sparse.has(x)?sparse.get(x)[y]:bv?read(off+x*stride+y*size,a.componentType):0;if(a.normalized){v/=({5121:255,5123:65535,5122:32767}[a.componentType]||1);}return v;};
 return {count:a.count,k,get};
}
const sk=json.skins[0],ibm=accessor(sk.inverseBindMatrices),inv=sk.joints.map((_,i)=>new T.Matrix4().fromArray(Array.from({length:16},(_,k)=>ibm.get(i,k))));
const bones=sk.joints.map(i=>all[i]),matrices=bones.map(()=>new T.Matrix4());
const roots=all.filter(o=>o.isBone);const by=new Map(roots.map(o=>[o.name,o]));
const skeleton=new T.Skeleton(bones,inv);
const sourceMeshes=new Map();
for(let ni=0;ni<json.nodes.length;ni++){
 const nn=json.nodes[ni];if(nn.mesh===undefined||nn.skin===undefined)continue;
 const name=nn.name||'';
 for(let pi=0;pi<json.meshes[nn.mesh].primitives.length;pi++){
  const prim=json.meshes[nn.mesh].primitives[pi],geom=new T.BufferGeometry();
  for(const [a,key,arrType] of [['POSITION','position',Float32Array],['NORMAL','normal',Float32Array],['TEXCOORD_0','uv',Float32Array],['JOINTS_0','skinIndex',Uint16Array],['WEIGHTS_0','skinWeight',Float32Array]]){
   if(prim.attributes[a]===undefined)continue;const c=accessor(prim.attributes[a]),arr=new arrType(c.count*c.k);for(let ii=0;ii<c.count;ii++)for(let k=0;k<c.k;k++)arr[ii*c.k+k]=c.get(ii,k);geom.setAttribute(key,new T.BufferAttribute(arr,c.k));
  }
  if(prim.indices!==undefined){const c=accessor(prim.indices),arr=new Uint32Array(c.count);for(let ii=0;ii<c.count;ii++)arr[ii]=c.get(ii,0);geom.setIndex(new T.BufferAttribute(arr,1));}
  const morphNames=json.meshes[nn.mesh].extras?.targetNames??[];if(prim.targets?.length){geom.morphAttributes.position=prim.targets.map(t=>{const c=accessor(t.POSITION),arr=new Float32Array(c.count*c.k);for(let ii=0;ii<c.count;ii++)for(let k=0;k<c.k;k++)arr[ii*c.k+k]=c.get(ii,k);return new T.BufferAttribute(arr,c.k);});geom.morphTargetsRelative=true;geom.morphAttributes.position.forEach((a,i)=>a.name=morphNames[i]??String(i));}
  const mesh=new T.SkinnedMesh(geom,new T.MeshStandardMaterial());mesh.name=name+(pi?'_'+pi:'');mesh.bind(skeleton,new T.Matrix4());mesh.updateMorphTargets();all[ni].add(mesh);sourceMeshes.set(ni+':'+pi,mesh);
 }
}


const selected={sole_l:[],sole_r:[],glove_l:[],glove_r:[],neck:[],other:[]},rollGeo=[];
for(let ni=0;ni<json.nodes.length;ni++){
 const nn=json.nodes[ni];if(nn.mesh===undefined||nn.skin===undefined)continue;const name=nn.name||'';
 if(name.includes('Body_Inspection'))continue;
 for(let pi=0;pi<json.meshes[nn.mesh].primitives.length;pi++){
  const mesh=sourceMeshes.get(ni+':'+pi),pos=mesh.geometry.attributes.position,jj=mesh.geometry.attributes.skinIndex,ww=mesh.geometry.attributes.skinWeight;const stride=Math.max(1,Math.ceil(pos.count/200));
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),item={mesh,vertex:i,name};
   if(i%stride===0)rollGeo.push(item);
   if(y<.003&&Math.abs(x)>.07)selected[x>0?'sole_l':'sole_r'].push(item);
   if(i%6===0){const names=[jj.getX(i),jj.getY(i),jj.getZ(i),jj.getW(i)].map(k=>bones[k]?.name||'');const weights=[ww.getX(i),ww.getY(i),ww.getZ(i),ww.getW(i)];const dom=names[weights.indexOf(Math.max(...weights))];if(/^(hand|index|middle|ring|pinky|thumb)_/.test(dom))selected[dom.endsWith('_l')?'glove_l':'glove_r'].push(item);}
  }
 }
}
const tmp=new T.Vector3(),vertex=new T.Vector3(),outv=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion();
function skinPoint(s){s.mesh.getVertexPosition(s.vertex,outv);return s.mesh.localToWorld(outv);}
function computeMatrix(){for(let i=0;i<bones.length;i++)matrices[i].multiplyMatrices(bones[i].matrixWorld,inv[i]);}
const reader=async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const old=await readRosterAsset(new GLTFLoader(),'praetor',reader,'standard');
const hero=makeFoundryHero(T,old),scene=new T.Scene(),actor=new T.Group();scene.add(actor);actor.add(hero.group);
const weaponPose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail);
const marshal=makeMarshalPresentation(T,hero,src);
const scale=marshal.group.scale.x,cal=JSON.parse(readFileSync(new URL('rest-calibration.json',import.meta.url),'utf8'));
const results={gripSurfaceMin:Infinity,gripSurfaceUnder15mm:0,gripSurfaceUnder25mm:0,gripSurfaceSamples:0,rollMeshMin:Infinity,rollMeshBelow18mm:0,rollWorst:[],rollSamples:0,bodyScaleRanges:{},source:'exact packaged '+manifest.sha256,assetTris:json.meshes.reduce((t,m)=>t+m.primitives.reduce((z,p)=>z+json.accessors[p.indices].count/3,0),0),calibrationScale:scale,selectedSamples:Object.fromEntries(Object.entries(selected).map(([k,v])=>[k,v.length])),samples:0,held:0,gripMax:0,gripP95:0,gripOver25mm:0,gripOver70mm:0,footAnchorMax:0,footAnchorP95:0,footOver25mm:0,observedFloorMin:Infinity,plantedFloorMin:Infinity,plantedFloorMax:0,legStretchMax:0,armStretchMax:0,elbowAngleMin:180,elbowAngleMax:0,neckAngleMax:0,perAction:{},worst:[],poses:[]};
const errs=[],feet=[],bad=[],supportErrs=[];
function addBad(tag,kind,val){bad.push({tag,kind,val});}
let currentScale=1;
function measure(tag,gait=null,rolling=false,recordPose=false,roll=null){
 scene.updateMatrixWorld(true);marshal.update({roll});scene.updateMatrixWorld(true);computeMatrix();
 results.samples++;const range=results.bodyScaleRanges[currentScale]??={count:0,gripMax:0,footMax:0,plantMin:Infinity,plantMax:-Infinity};range.count++;
 const rec=results.perAction[tag.split(':')[0]]??={samples:0,gripMax:0,footMax:0,floorMin:Infinity};rec.samples++;
 for(const s of marshal.sides){const side=s.d.s>0?'l':'r',socket=s.d.elbow.getObjectByName(s.d.s>0?'combat-grip-R':'combat-grip-L');
  const wrist=s.hand.getWorldPosition(v),bore=s.hand.localToWorld(p.fromArray(cal['hand_'+side].grip_center_local_estimate).setZ(.058));
  if(socket?.visible){const target=socket.getWorldPosition(vertex),dist=bore.distanceTo(target);
   if(results.samples%4===0){const axis=new T.Vector3(0,1,0).applyQuaternion(socket.getWorldQuaternion(new T.Quaternion())).normalize();let min=Infinity,centerHits=0,nearHits=0;for(const item of selected['glove_'+side]){const dp=skinPoint(item).clone().sub(target);const along=dp.dot(axis);if(Math.abs(along)>.065)continue;const rr=dp.addScaledVector(axis,-along).length();min=Math.min(min,rr);if(rr<.015)centerHits++;if(rr<.025)nearHits++;}results.gripSurfaceMin=Math.min(results.gripSurfaceMin,min);if(centerHits)results.gripSurfaceUnder15mm++;if(nearHits)results.gripSurfaceUnder25mm++;results.gripSurfaceSamples++;}errs.push(dist);results.held++;results.gripMax=Math.max(results.gripMax,dist);rec.gripMax=Math.max(rec.gripMax,dist);range.gripMax=Math.max(range.gripMax,dist);if(dist>.025){results.gripOver25mm++;addBad(tag+':'+side,'grip',dist);}if(dist>.07)results.gripOver70mm++;
   const arm=s.upper.getWorldPosition(new T.Vector3()),el=s.lower.getWorldPosition(new T.Vector3());const ang=arm.clone().sub(el).angleTo(wrist.clone().sub(el))*180/Math.PI;results.elbowAngleMin=Math.min(results.elbowAngleMin,ang);results.elbowAngleMax=Math.max(results.elbowAngleMax,ang);
  }
  const target=s.d.ankle.localToWorld(new T.Vector3(0,-.163,.05)),actual=s.foot.localToWorld(new T.Vector3().fromArray(cal['foot_'+side].sole_contact_local)),e=target.distanceTo(actual);feet.push(e);results.footAnchorMax=Math.max(results.footAnchorMax,e);rec.footMax=Math.max(rec.footMax,e);range.footMax=Math.max(range.footMax,e);if(e>.025){results.footOver25mm++;addBad(tag+':'+side,'foot',e);}
  let floor=Infinity;for(const x of selected['sole_'+side])floor=Math.min(floor,skinPoint(x).y);results.observedFloorMin=Math.min(results.observedFloorMin,floor);rec.floorMin=Math.min(rec.floorMin,floor);
  const ground=gait?.feet?.find(f=>f.side===s.d.s);if(!rolling&&ground&&ground.y<.004){results.plantedFloorMin=Math.min(results.plantedFloorMin,floor);results.plantedFloorMax=Math.max(results.plantedFloorMax,floor);range.plantMin=Math.min(range.plantMin,floor);range.plantMax=Math.max(range.plantMax,floor);if(floor<-.018||floor>.025)addBad(tag+':'+side,'planted-floor',floor);}
  const aa=s.upper.getWorldPosition(new T.Vector3()).distanceTo(s.lower.getWorldPosition(new T.Vector3())),ab=s.lower.getWorldPosition(new T.Vector3()).distanceTo(wrist);
  const la=s.thigh.getWorldPosition(new T.Vector3()).distanceTo(s.calf.getWorldPosition(new T.Vector3())),lb=s.calf.getWorldPosition(new T.Vector3()).distanceTo(s.foot.getWorldPosition(new T.Vector3()));
  results.armStretchMax=Math.max(results.armStretchMax,Math.abs(aa-s.armA*currentScale),Math.abs(ab-s.armB*currentScale));results.legStretchMax=Math.max(results.legStretchMax,Math.abs(la-s.legA*currentScale),Math.abs(lb-s.legB*currentScale));
 }
 const neck=by.get('head'),chest=by.get('neck_01');let relative=neck.getWorldQuaternion(new T.Quaternion()).premultiply(chest.getWorldQuaternion(new T.Quaternion()).invert());
 // Track local delta against bind orientation in glTF.
 const orig=json.nodes[json.nodes.findIndex(n=>n.name==='head')].rotation,rest=new T.Quaternion().fromArray(orig??[0,0,0,1]);results.neckAngleMax=Math.max(results.neckAngleMax,relative.angleTo(rest)*180/Math.PI);
 if(rolling){results.rollSamples++;let lo=Infinity,who='';for(const item of rollGeo){let y=skinPoint(item).y;if(y<lo){lo=y;who=item.name;}}results.rollMeshMin=Math.min(results.rollMeshMin,lo);if(lo<-.018){results.rollMeshBelow18mm++;results.rollWorst.push({tag,scale:currentScale,y:lo,mesh:who});}}
 if(recordPose&&results.poses.length<140)results.poses.push({tag,boneWorld:Object.fromEntries(bones.map(b=>[b.name,b.matrixWorld.toArray()]))});
}
const gait=makeGait(),solve=buildFootIK(T,hero.rig),footwork=makeForgeFootwork();
const state=createState();state.x=state.z=state.heading=0;gait.reset(state);
for(const variantScale of [.97,1,1.03]){currentScale=variantScale;marshal.setBodyScale(currentScale);actor.position.set(0,0,0);actor.rotation.y=0;
for(const id of Object.keys(FORGE_MOVES)){
 weaponPose.equip(id);
 for(const move of FORGE_MOVES[id]){
  gait.reset(state);footwork.reset();const combat=createCombatant('p');startAttack(combat,move,state.heading);
  for(let i=0;i<=Math.ceil(move.duration*60);i+=2){
   let frame=advanceCombat(combat,1/60);if(i>0)frame=advanceCombat(combat,1/60);
   const t=i/60,stance={x:0,z:0,crouch:0,turn:0};actor.rotation.y=state.heading;hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:0,time:t,strideBalance:!frame});sampleForgeStance(frame,stance,true);hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;hero.rig.hips.rotation.y+=stance.turn??0;
   const feet=footwork.sample(frame,gait.data,state.heading,1/30);scene.updateMatrixWorld(true);const sy=solve(feet,state.heading,stance.crouch??0)??0;
   weaponPose.draw({frame,staged:false,visible:true,time:t,move:0,stanceX:stance.x,stanceY:sy,stanceZ:stance.z,stanceTurn:stance.turn??0});measure(move.action+':frame'+i,feet,false,currentScale===1&&(i===0||Math.abs(i/60-(move.windup+move.active*.55))<.019));
  }
 }
}
for(const pace of [.30,.55,.75,1]){
 const s=createState();s.x=s.z=s.heading=0;gait.reset(s);weaponPose.equip('rivet');
 for(let i=0;i<90;i++){
  const x0=s.x,z0=s.z;step(s,{x:0,z:pace,roll:false},1/60);actor.position.set(s.x,0,s.z);actor.rotation.y=s.heading;gait.step(s,1/60,s.x-x0,s.z-z0,false);hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:gait.data.move,phase:gait.data.contactPhase,time:i/60});const crouch=applyGroundedArt(hero.rig,gait.data);scene.updateMatrixWorld(true);solve(gait.data,s.heading,crouch);weaponPose.draw({frame:null,visible:true,time:i/60,move:gait.data.move,carryPhase:gait.data.contactPhase,carrySupport:gait.data.support,carryLoad:gait.data.load,carryPace:gait.data.carryPace});measure('gait-'+pace+':frame'+i,gait.data,false,currentScale===1&&i===55);
 }
}
}
// Runtime directional roll uses same rotating body hierarchy as game.
const body=new T.Group();body.position.y=1.04;actor.add(body);body.add(hero.group);hero.group.position.y=-1.04;
for(const variantScale of [.97,1,1.03]){currentScale=variantScale;marshal.setBodyScale(currentScale);weaponPose.equip('rivet');
 for(const [dir,dx,dz] of [['forward',0,1],['left',1,0],['right',-1,0],['back',0,-1]]){for(const plan of DIRECTIONAL_ROLLS[dir]){
  for(let t=0;t<=ROLL.duration+.001;t+=1/24){let r=rollPose(Math.min(t,ROLL.duration),plan);actor.position.set(0,(r.lift??0)+forgeDodgeLift(r),0);actor.rotation.y=0;body.quaternion.setFromAxisAngle(new T.Vector3(Math.cos(Math.atan2(dx,dz)),0,-Math.sin(Math.atan2(dx,dz))),r.angle);hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({roll:r.u,time:t});applyForgeDodgeRig(hero.rig,r);weaponPose.draw({frame:null,rolling:true,rollArt:r,visible:true,time:t,move:0});measure('roll-'+dir+'-'+plan.variant+':'+r.u.toFixed(3),null,true,currentScale===1&&Math.abs(r.u-.5)<.07,r);
  }
 }}
}
results.rollWorst=results.rollWorst.sort((a,b)=>a.y-b.y).slice(0,20);
function pct(arr){arr.sort((a,b)=>a-b);return arr[Math.floor(arr.length*.95)]??0;}
results.gripP95=pct(errs);results.footAnchorP95=pct(feet);results.worst=bad.sort((a,b)=>Math.abs(b.val)-Math.abs(a.val)).slice(0,20);
writeFileSync(new URL('runtime-packed-grip-final.json',import.meta.url),JSON.stringify(results,null,2));console.log(JSON.stringify({...results,poses:results.poses.map(x=>x.tag)},null,2));
