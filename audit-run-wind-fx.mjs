import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from './dist/vendor/three.module.min.js';
import {makeRunWindFX,runWindTarget,RUN_WIND_BUDGET} from './dist/run-wind-fx.js';
import {createState,step,TOP_SPEED} from './dist/motion.js';
import {makeGait} from './dist/foot-gait.js';
import {FORGE_DT} from './dist/forge-physics.js';
import {gameTempoForMode} from './dist/game-tempo.js';
assert.equal(runWindTarget(TOP_SPEED,1,0,1,0),1);
for(const input of [[TOP_SPEED,1,0,-1,0],[TOP_SPEED,1,0,0,0],[0,1,0,1,0],[TOP_SPEED*.8,1,0,1,0],[TOP_SPEED,1,0,.8,0],[NaN,1,0,1,0]])assert.equal(runWindTarget(...input),0);
assert.equal(RUN_WIND_BUDGET.triangles,120);
const world=new T.Scene(),torso=new T.Object3D();torso.position.y=1.19;world.add(torso);
const fx=makeRunWindFX(T,world),mesh=fx.mesh,geometry=mesh.geometry,material=mesh.material;
assert(material.vertexColors&&material.transparent&&material.depthTest&&!material.depthWrite&&material.forceSinglePass);
assert.equal(geometry.attributes.color.itemSize,4);assert.equal(geometry.attributes.position.count,RUN_WIND_BUDGET.vertices);assert.equal(geometry.index.count/3,120);
const opts={speed:TOP_SPEED,travelX:0,travelZ:1,intentX:0,intentZ:1,torso};
let measurements=0,maxAlpha=0,maxLength=0;
function geometryAudit(x,z){
 const p=geometry.attributes.position.array,c=geometry.attributes.color.array;
 assert(p.every(Number.isFinite)&&c.every(Number.isFinite));
 for(let lane=0;lane<6;lane++){
  const first=(lane*18+1)*3,last=(lane*18+16)*3,dx=p[last]-p[first],dz=p[last+2]-p[first+2];
  const along=-(dx*x+dz*z);maxLength=Math.max(maxLength,along);assert(along>=0&&along<=RUN_WIND_BUDGET.maxLength);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){const a=c[(lane*18+i*3+j)*4+3];maxAlpha=Math.max(maxAlpha,a);assert(a>=0&&a<=.241);if(j!==1||i===0||i===5)assert(a<1e-6);}
 }
 measurements++;
}
// Real fixed-step motion + grounded gait sampled at render presentation cadence.
function drive(fps,tempo,stick,duration,start=null,yaw=.67){
 fx.clear();const state=createState();state.x=start?.x??0;state.z=start?.z??0;
 const gait=makeGait();gait.reset(state);let acc=0;const x=Math.cos(yaw)*stick,z=Math.sin(yaw)*stick;
 let visible=0,first=-1;for(let frame=0;frame<Math.round(duration*fps);frame++){
  acc+=gameTempoForMode('free',tempo)/fps;
  while(acc+1e-9>=FORGE_DT){const a=state.x,b=state.z;step(state,{x,z},FORGE_DT,17);gait.step(state,FORGE_DT,state.x-a,state.z-b,false,false,17);acc-=FORGE_DT;}
  torso.position.set(state.x,1.19,state.z);torso.rotation.y=state.heading;
  fx.update(1/fps,{speed:gait.data.lastSpeed,travelX:gait.data.dx,travelZ:gait.data.dz,intentX:x,intentZ:z,torso,ink:frame%11===0});
  if(mesh.visible){visible++;if(first<0)first=(frame+1)/fps;geometryAudit(gait.data.dx,gait.data.dz);}
 }
 return {fps,tempo,stick,visible,first,gain:fx.stats().gain,speed:gait.data.lastSpeed};
}
const rows=[];for(const fps of [30,60,120])for(const tempo of [100,115,125]){
 const run=drive(fps,tempo,1,1.3);assert(run.visible>0&&run.first>=.13&&run.first<.6&&run.gain>.97);rows.push(run);
 for(const stick of [.0,.4,.72,.8])assert.equal(drive(fps,tempo,stick,1.1).visible,0);
 const blocked=drive(fps,tempo,1,1.1,{x:17,z:0},0);assert.equal(blocked.visible,0);assert(blocked.speed<.01);
}
// Release fades rather than snaps while the chassis is genuinely still
// moving. Full stop, debug pause, roll and reduced motion clear immediately.
for(let i=0;i<35;i++)fx.update(1/60,opts);assert(mesh.visible);
const before=fx.stats().gain;fx.update(1/60,{...opts,intentZ:0});assert(mesh.visible&&fx.stats().gain<before&&fx.stats().gain>0);
fx.update(1/60,{...opts,speed:0});assert(!mesh.visible&&fx.stats().gain===0);
for(const stop of [{rolling:true},{reduced:true},{enabled:false},{speed:0},{torso:null}]){
 for(let i=0;i<35;i++)fx.update(1/60,opts);assert(mesh.visible);fx.update(1/60,{...opts,...stop});assert(!mesh.visible&&fx.stats().gain===0);
}
for(let i=0;i<35;i++)fx.update(1/60,opts);
fx.update(1/60,{...opts,travelZ:-1,intentZ:-1});assert(!mesh.visible&&fx.stats().turnHold>0);
for(let i=0;i<4;i++)fx.update(1/60,{...opts,travelZ:-1,intentZ:-1});assert(!mesh.visible);
for(let i=0;i<32;i++)fx.update(1/60,{...opts,travelZ:-1,intentZ:-1});assert(mesh.visible);geometryAudit(0,-1);
fx.clear();assert.equal(world.children.length,2);assert.equal(mesh.geometry,geometry);assert.equal(mesh.material,material);assert.equal(fx.stats().draws,0);
const game=readFileSync(new URL('./dist/game.js',import.meta.url),'utf8');
assert.match(game,/speed:gait\.data\.lastSpeed,travelX:gait\.data\.dx,travelZ:gait\.data\.dz/);assert.match(game,/runWind\?\.clear\(\);chargePerformance/);assert.match(game,/rolling:!!r,reduced:reduce\.matches,ink:comicOn/);
console.log(JSON.stringify({rows,measurements,maxAlpha,maxLength,draws:1,triangles:120,stationaryBlockedQuiet:true,clearAndReverse:true}));
