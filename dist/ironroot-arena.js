// Ironroot March is an original separate starter map. World x/z remain the
// authority for the existing character/combat simulation; the UV contract
// aligns with the default isometric screen, not a second gameplay grid.
import {makeIronrootTerrain,ironrootTerrainHeight} from './ironroot-terrain.js';
import {makeIronrootArchitecture} from './ironroot-architecture.js';
import {addIronrootForest} from './ironroot-forest.js';
import {makeIronrootAtmosphere} from './ironroot-atmosphere.js';
import {createEclipsePhotoAtlases,eclipseMaterialProfile} from './eclipse-photo-materials.js';
import {ironrootUV,ironrootXZ,isIronrootWalkable,resolveIronrootMotion,clampIronrootPosition,ironrootClearance,ironrootForwardClearance,IRONROOT_OBSTACLES} from './ironroot-layout.js';
import {isoScreen} from './isometric.js';
export const IRONROOT_RADIUS=28,IRONROOT_PLAYER_RADIUS=.63;
export const IRONROOT_PATROL_ORIGINS=Object.freeze({
 kilnback:Object.freeze(ironrootXZ(-3,9)),loomstalker:Object.freeze(ironrootXZ(3.5,9)),
 trunnion:Object.freeze(ironrootXZ(-6,.3)),bellrook:Object.freeze(ironrootXZ(0,5.4)),
 lanternray:Object.freeze(ironrootXZ(7,6))
});
const basePatrol=[['kilnback',1.14,.73],['loomstalker',1.04,.78],['trunnion',1.23,.70],['bellrook',.86,.86],['lanternray',1.29,1.06]];
const statValue=x=>typeof x?.stats==='function'?x.stats():x?.stats??x?.audit??{};
const batchCount=x=>Number(x?.batches??x?.batchCount??x?.instances??0)||0;
function recordBox(c){
 const {uMin=c.u0,uMax=c.u1,vMin=c.v0,vMax=c.v1}=c;
 if(![uMin,uMax,vMin,vMax].every(Number.isFinite)||uMin>=uMax||vMin>=vMax)throw Error('Invalid Ironroot collider '+(c.id??c.name??'box'));
 return Object.freeze({id:c.id??c.name??'box',uMin,uMax,vMin,vMax});
}
function applyContactVelocity(velocity,hit){
 if(!velocity||!Number.isFinite(velocity.vx)||!Number.isFinite(velocity.vz)||!hit.blocked)return;
 for(const n of hit.normals??[{x:hit.normalX,z:hit.normalZ}]){
  const dot=velocity.vx*n.x+velocity.vz*n.z;
  if(Number.isFinite(dot)&&dot<0){velocity.vx-=dot*n.x;velocity.vz-=dot*n.z;}
 }
}
function nearestFree(x,z,r,obstacles){
 if(isIronrootWalkable(x,z,r,obstacles))return {x,z};
 return clampIronrootPosition(x,z,r,obstacles);
}
function safePatrols(obstacles){
 const answer={};
 for(const [id,r,amp] of basePatrol){
  const wanted=IRONROOT_PATROL_ORIGINS[id],guard=r+amp*1.25+.06;
  // All five authored ellipse trajectories stay inside the same valid
  // collision region, preserving the original animated patrol and feet.
  const point=nearestFree(wanted.x,wanted.z,guard,obstacles);
  if(!isIronrootWalkable(point.x,point.z,guard,obstacles))throw Error('No safe Ironroot patrol '+id);
  answer[id]=Object.freeze(point);
 }
 return Object.freeze(answer);
}
function practiceMarkers(T,scene){
 const g=new T.Group();g.name='Ironroot practice beacons';g.visible=false;scene.add(g);
 const mat=new T.MeshBasicMaterial({color:0x92d9ee,transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
 const tile=new T.BoxGeometry(.12,.006,.84);
 const nodes=[];
 for(const [i,z] of [0,3.8].entries()){
  const mark=new T.Group();mark.position.set(0,.024,z);mark.rotation.y=Math.PI/4;
  for(const sign of [-1,1]){const a=new T.Mesh(tile,mat);a.position.set(sign*.27,0,0);a.rotation.y=sign*Math.PI/4;mark.add(a);}
  const dot=new T.Mesh(new T.OctahedronGeometry(.11),mat);dot.scale.y=.08;dot.position.z=.40;mark.add(dot);
  g.add(mark);nodes.push(mark);
 }
 return (mode,stage)=>{g.visible=mode==='circuit'&&stage<2;nodes.forEach((node,i)=>node.visible=g.visible&&i===stage);};
}
export function makeIronrootArena(T,world){
 const group=new T.Group();group.name='Ironroot March • starter map';world.add(group);
 const terrainRoot=new T.Group(),architectureRoot=new T.Group(),forestRoot=new T.Group();
 terrainRoot.name='Ironroot traversable terrain';architectureRoot.name='Ironroot shrine and fort';forestRoot.name='Ironroot autumn woodland';group.add(terrainRoot,architectureRoot,forestRoot);
 // One aligned same-origin atlas for all stone surfaces, plus the terrain's
 // own dirt channels. Don't request or upload the shared maps twice.
 const atlases=createEclipsePhotoAtlases(T,['floor','cutstone','masonry','iron'],{profile:eclipseMaterialProfile()});
 const terrain=makeIronrootTerrain(T,terrainRoot,{atlases});
 const architecture=makeIronrootArchitecture(T,architectureRoot,{atlases});
 const forest=addIronrootForest(T,forestRoot,{heightAt:ironrootTerrainHeight,quality:'detail'});
 const anchors=architecture.anchors?[
   ...architecture.anchors.shrines.map((p,i)=>({...p,name:'shrine guardian '+(i+1),light:true})),
   ...architecture.anchors.gates.map((p,i)=>({...p,name:'gate sentinel '+(i+1),light:true})),
   ...architecture.anchors.ravine.map((p,i)=>({...p,name:'ravine post '+(i+1),light:false}))
 ]:null;
 const gallery=makeIronrootAtmosphere(T,group,world,anchors?{anchors}:{});
 const obstacles=Object.freeze([...(IRONROOT_OBSTACLES??[]),...(terrain.colliders??[]),...(architecture.colliders??[]),...(forest.colliders??[])].map(recordBox));
 const walkable=(x,z,r=IRONROOT_PLAYER_RADIUS)=>isIronrootWalkable(x,z,r,obstacles);
 const clamp=(x,z,r=IRONROOT_PLAYER_RADIUS)=>nearestFree(x,z,r,obstacles);
 const clearance=(x,z,r=IRONROOT_PLAYER_RADIUS)=>ironrootClearance(x,z,r,obstacles);
 function resolve(body,oldX,oldZ,r=IRONROOT_PLAYER_RADIUS,slide=true,velocity=body){
  const hit=resolveIronrootMotion(oldX,oldZ,body.x,body.z,r,{slide,obstacles});
  body.x=hit.x;body.z=hit.z;applyContactVelocity(velocity,hit);return hit;
 }
 const canSee=(a,b,r=.04)=>{
  if(!a||!b||!walkable(a.x,a.z,r)||!walkable(b.x,b.z,r))return false;
  const q=resolveIronrootMotion(a.x,a.z,b.x,b.z,r,{slide:false,obstacles});
  return Math.hypot(q.x-b.x,q.z-b.z)<.012;
 };
 function spawn(player,heading,r=1.38,{distances=[4.7,4.2,3.7,3.35],turns=[0,.13,-.13,.45,-.45,Math.PI/2,-Math.PI/2,Math.PI],fallback=true}={}){
  for(const d of distances)for(const turn of turns){
   const yaw=heading+turn,x=player.x+d*Math.sin(yaw),z=player.z+d*Math.cos(yaw);
   // No unseen fall or target spawn inside a wall. Existing encounter
   // distance and near-target ranges are the first choice in open terrain.
   if(walkable(x,z,r+.12)&&canSee(player,{x,z}))return {x,z,reposition:false};
  }
  if(!fallback)return null;
  const dock={x:0,z:-7},pad=clamp(0,-2.1,r+.12);
  if(!walkable(dock.x,dock.z)||!walkable(pad.x,pad.z,r+.12)||!canSee(dock,pad))throw Error('Ironroot safe spawn pad unavailable');
  return {...pad,reposition:true};
 }
 function gaitBound(state,dx,dz){
  const n=Math.hypot(dx,dz);if(n<1e-6)return IRONROOT_RADIUS-IRONROOT_PLAYER_RADIUS;
  const clearance=ironrootForwardClearance(state.x,state.z,dx/n,dz/n,IRONROOT_PLAYER_RADIUS,3.4,obstacles);
  if(!Number.isFinite(clearance))return IRONROOT_RADIUS-IRONROOT_PLAYER_RADIUS;
  // Existing gait's open-course behavior is identical; restrict its
  // predictive stride envelope only when the actual map edge is close.
  return Math.max(0,Math.hypot(state.x,state.z)+clearance);
 }
 const markerUpdate=practiceMarkers(T,world);
 const occlusion=(forest.occlusion??[]).filter(item=>item&&typeof item.setOccluded==='function');
 function cutaway(frame,hero,target){
  // Never hide a collision-bearing wall/rail/trunk. Only per-canopy
  // decorative visibility hooks can yield, and only when their projected
  // silhouette and depth directly obstruct the player or target.
  for(const item of occlusion){
   if(!frame||!hero||![item.x,item.z,item.height,item.radius].every(Number.isFinite)){item.setOccluded(false);continue;}
   const mid=isoScreen(frame,{x:item.x,z:item.z,y:(item.y??0)+item.height*.65});
   const rx=(item.radius+.40)/frame.halfWidth,ry=(item.height*.55+item.radius*.6)/frame.halfHeight;
   const hides=[hero,target].filter(Boolean).some(p=>{
    const a=isoScreen(frame,{x:p.x,z:p.z,y:(p.height??1.8)*.6});
    return mid.depth<a.depth-.55&&Math.abs(mid.x-a.x)<rx&&Math.abs(mid.y-a.y)<ry;
   });item.setOccluded(hides);
  }
 }
 const emptyStats=()=>({total:0,loaded:0,decoded:0,failed:[],states:{}});
 const forestMapStats=()=>{
  const r=forest.textureStats?.()??forest.materials?.textureStats?.();
  if(!r){const states=forest.readiness?.()??{},values=Object.values(states);return {total:values.length,loaded:values.filter(x=>x==='applied').length,decoded:values.filter(x=>x==='decoded').length,failed:Object.keys(states).filter(k=>states[k]==='failed'),states};}
  return {...r,total:r.total??r.expected??0,loaded:r.loaded??r.applied??0,decoded:r.decoded??0,states:r.states??{}};
 };
 // The terrain reports the shared stone atlas and own dirt channels. Add
 // forest-only maps exactly once so no placeholder passes as hydrated.
 const textureStats=()=>({architecture:forestMapStats(),floor:terrain.textureStats?.()??atlases.stats(),forest:forestMapStats()});
 const textureReady=Promise.all([terrain.textureReady,architecture.textureReady,forest.textureReady].filter(Boolean));
 let forestBatches=0;forestRoot.traverse(o=>{if(o.isMesh)forestBatches++;});
 const textureAudit={source:'Ironroot physical terrain and shared same-origin PBR atlas',
  get floor(){return terrain.audit?.floor??terrain.audit?.surface??'Weathered slate and earthen paths';},
  get detail(){const {floor:a,forest:b}=textureStats();return ((a.loaded??0)+(b.loaded??0))+'/'+((a.total??0)+(b.total??0))+' map textures · shared atlas + woodland';}};
 const arena={group,radius:IRONROOT_RADIUS,walkable,clamp,clearance,resolve,canSee,spawn,gaitBound,obstacles,
  patrolOrigins:safePatrols(obstacles),cutaway,practiceMarkers:markerUpdate,gallery,terrain,architecture,forest,
  // Static visual query uses terrain and architecture only, avoiding large
  // ornamental woodland/VFX sets. Collision remains the UV union.
  staticQueryExclude:[forestRoot,gallery.group],textureReady,textureStats,
  applyBakedFloor(onTexture){return !!(terrain.applyPending?.(onTexture)||forest.applyPending?.(onTexture)||atlases.applyPending(onTexture));},
  update(t){terrain.update?.(t);architecture.update?.(t);forest.update?.(t);},
  audit:{style:'Ironroot March',floorY:0,texture:textureAudit,floor:terrain.audit??{},obstacles:obstacles.length,
   get batchCount(){return batchCount(terrain.audit)+batchCount(architecture.audit)+forestBatches;}}
 };
 const horizon={group:forestRoot,audit:{batches:forestBatches}};
 arena.horizon=horizon;
 return arena;
}
export function ironrootRouteHint(player){
 const {u,v}=ironrootUV(player.x,player.z);
 if(u>=16.05&&v>=-3&&v<=7)return ['RAVINE LOOKOUT','Survey the fallen watchtower. Return across the guarded bridge.'];
 if(u>=10&&v>=-1&&v<=5)return ['STONE BRIDGE','Cross to the lookout. Stay inside the low parapet.'];
 if(u>=4&&u<=10&&v>=13.1)return ['FORT GATE','The march ends at the ruined road. Turn back toward the court or bridge.'];
 if(v<-3.2)return ['SHRINE APPROACH','Follow the weathered path uphill to the clear court.'];
 return ['IRONROOT COURT','Practice freely; the fort gate lies uphill, the bridge lies to the right.'];
}
