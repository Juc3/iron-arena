import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const repo=process.argv[2]||process.cwd(),imp=f=>import(pathToFileURL(repo+'/'+f).href);
const T=await imp('dist/vendor/three.module.min.js'),{GLTFLoader}=await imp('dist/vendor/addons/loaders/GLTFLoader.js'),{readRosterAsset}=await imp('dist/roster-assets.js'),{makeFoundryHero}=await imp('dist/roster-runtime.js'),{createState,step}=await imp('dist/motion.js'),{makeCombatPose}=await imp('dist/combat-pose.js'),{createArsenalProp,poseArsenalDetail}=await imp('dist/arsenal-props.js'),{arsenalEntry}=await imp('dist/arsenal-registry.js');
const before=await imp('research/graphics-audit/run-review-baseline.js'),after=await imp('dist/foot-gait.js');
const reader=async u=>{const b=fs.readFileSync(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const materialMap=new Map(),geometryMap=new Map(),materials=[],geos=[],frames=[];
function getMaterial(m){const k=JSON.stringify([m.color?.toArray(),m.roughness,m.metalness,m.emissive?.toArray(),m.emissiveIntensity]);if(!materialMap.has(k)){materialMap.set(k,materials.length);materials.push({color:m.color?.toArray()??[.6,.6,.6],roughness:m.roughness??.5,metalness:m.metalness??0,emissive:m.emissive?.toArray()??[0,0,0],emissiveIntensity:m.emissiveIntensity??0});}return materialMap.get(k);}
function getGeo(g){if(geometryMap.has(g))return geometryMap.get(g);const id=geos.length;geometryMap.set(g,id);const p=g.attributes.position,ix=g.index,verts=[],indices=[];for(let i=0;i<p.count;i++)verts.push([p.getX(i),p.getY(i),p.getZ(i)]);for(let i=0;i<(ix?.count??p.count);i+=3)indices.push(ix?[ix.getX(i),ix.getX(i+1),ix.getX(i+2)]:[i,i+1,i+2]);geos.push({verts,indices,groups:g.groups});return id;}
for(const [row,armed,module] of [[0,false,before],[1,false,after],[2,true,before],[3,true,after]]){
 const h=makeFoundryHero(T,await readRosterAsset(new GLTFLoader(),'praetor',reader,'standard')),g=module.makeGait(),solve=module.buildFootIK(T,h.rig),r=createState();r.x=r.z=r.heading=0;g.reset(r);
 const pose=armed?makeCombatPose(T,h.rig,createArsenalProp,poseArsenalDetail,arsenalEntry('sunken-crown')):null;
 const scene=new T.Scene();scene.add(h.group);if(pose)pose.equip('rivet','sunken-crown');
 let start=-1,landings=0;
 for(let i=0;i<280;i++){
  const ox=r.x,oz=r.z;step(r,{x:0,z:1,faceYaw:0},1/60,1000);g.step(r,1/60,r.x-ox,r.z-oz,false,false,1000);
  if(i>200 && start<0 && g.data.landings>landings)start=i;
  landings=g.data.landings;
  if(start<0||(i-start)%4!==0)continue;
  h.group.position.set(r.x,0,r.z);h.group.rotation.y=r.heading;h.rig.hips.position.x=h.rig.hips.position.z=0;
  h.pose({phase:g.data.contactPhase,move:g.data.move,time:i/60,grounded:true,strideBalance:true});solve(g.data,r.heading,module.applyGroundedArt(h.rig,g.data));
  if(pose)pose.draw({time:i/60,move:g.data.move,carryPhase:g.data.contactPhase,carrySupport:g.data.support,carryLoad:g.data.load,carryLateral:g.data.lateral,carryForward:g.data.forward,carryPace:g.data.carryPace,carryThreat:g.data.carryThreat});
  scene.updateMatrixWorld(true);
  const inverse=h.group.matrixWorld.clone().invert(),items=[];h.group.traverseVisible(o=>{if(!o.isMesh)return;const mats=(Array.isArray(o.material)?o.material:[o.material]).map(getMaterial),geo=getGeo(o.geometry),mt=inverse.clone().multiply(o.matrixWorld);if(o.isInstancedMesh){const m=new T.Matrix4();for(let k=0;k<o.count;k++){o.getMatrixAt(k,m);items.push({geo,mats,mat:mt.clone().multiply(m).toArray()});}}else{items.push({geo,mats,mat:mt.toArray()});}});
  frames.push({row,col:(i-start)/4,tick:i,phase:g.data.active?.poseU??0,items});if((i-start)/4===7)break;
 }
}
fs.writeFileSync('/tmp/rvr-pose-export.json',JSON.stringify({geos,materials,frames}));console.log('Exported',frames.length,'actual runtime poses',geos.length,'geometry resources');
