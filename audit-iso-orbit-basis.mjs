import assert from 'node:assert/strict';
import { OrthographicCamera,Vector3 } from './dist/vendor/three.module.min.js';
import { ISO_YAW,ISO_NEAR,ISO_ELEVATION,ISO_ELEVATION_MIN,ISO_ELEVATION_MAX,isoOrbitGesture,isoLock,isoAxes,isoFrame,isoScreen,isoTap } from './dist/isometric.js';

const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);
const hero={x:2,z:-3}, screen={left:11,top:13,width:320,height:568};
const F=Math.sin(ISO_YAW), C=Math.cos(ISO_YAW);
const defaultAxis=isoAxes(.37,-.71);
assert.deepEqual(defaultAxis,{x:.37*-C-.71*F,z:.37*F-.71*C});
const legacyDefault=isoFrame({...hero,aspect:screen.width/screen.height});
assert.deepEqual(legacyDefault.aim,[2,1,-3]);
assert.deepEqual(isoScreen(Object.fromEntries(Object.entries(legacyDefault).filter(([k])=>k!=='yaw')),{x:2,y:1,z:-3}),isoScreen(legacyDefault,{x:2,y:1,z:-3}));

let probes=0;
for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]])
 for(let i=0;i<8;i++){
  const yaw=i*Math.PI/4, right=isoAxes(1,0,yaw), up=isoAxes(0,1,yaw), stride=isoAxes(.6,.8,yaw);
  close(Math.hypot(stride.x,stride.z),1);
  close(right.x*up.x+right.z*up.z,0);
  for(let j=0;j<8;j++){
   const direction=j*Math.PI/4,target={x:hero.x+Math.sin(direction)*12.65,z:hero.z+Math.cos(direction)*12.65,height:1.91,radius:.9,range:13};
   for(const holdCenter of [false,true]){
    const frame=isoFrame({...hero,aspect:width/height,target,yaw,holdCenter});
    const camera=new OrthographicCamera(-frame.halfWidth,frame.halfWidth,frame.halfHeight,-frame.halfHeight,ISO_NEAR,frame.far);
    camera.position.fromArray(frame.camera);camera.lookAt(new Vector3(...frame.aim));camera.updateMatrixWorld();
    if(holdCenter)assert.deepEqual(frame.aim,[hero.x,1,hero.z]);
    const tapPoint={...target,y:target.height*.58};const aim=isoScreen(frame,tapPoint);
    assert(Math.abs(aim.x)<1&&Math.abs(aim.y)<1&&aim.depth>=ISO_NEAR);
    assert.strictEqual(isoTap([target],hero,frame,{...screen,width,height},screen.left+(1+aim.x)*width/2,screen.top+(1-aim.y)*height/2)?.target,target);
    const pivot={x:hero.x,y:1,z:hero.z};
    const A=isoScreen(frame,pivot);
    const R=isoScreen(frame,{...pivot,x:pivot.x+right.x,z:pivot.z+right.z});
    const U=isoScreen(frame,{...pivot,x:pivot.x+up.x,z:pivot.z+up.z});
    assert(R.x>A.x&&U.y>A.y);close(R.y,A.y);close(U.x,A.x);
    for(const world of [pivot,tapPoint,{...target,y:0},{x:-4,y:3,z:-7}]){
     const p=new Vector3(world.x,world.y,world.z), q=p.clone().project(camera), model=isoScreen(frame,world);
     close(q.x,model.x);close(q.y,model.y);close(-p.applyMatrix4(camera.matrixWorldInverse).z,model.depth);
     probes++;
    }
   }
  }
 }
console.log(`PASS: ${probes} Three.js/dynamic-yaw projection probes, centered and combined framing, screen-aligned movement, tap target and legacy projection.`);

// Hold-drag axes stay independent; upward is closer.
const far=isoOrbitGesture(ISO_YAW,100,0,500,390);
const near=isoOrbitGesture(ISO_YAW,100,0,-500,390);
const side=isoOrbitGesture(ISO_YAW,115,80,0,390);
const diagonal=isoOrbitGesture(ISO_YAW,115,80,-40,390);
assert.equal(far.zoom,80);assert.equal(near.zoom,145);
close(far.yaw,ISO_YAW);close(near.yaw,ISO_YAW);
assert.equal(side.zoom,115);assert.notEqual(side.yaw,ISO_YAW);
assert.equal(diagonal.yaw,side.yaw);assert.equal(diagonal.zoom,133);
let tiltProbes=0;
for(const aspect of [.23,320/568,2.2])for(const elevation of [ISO_ELEVATION_MIN,ISO_ELEVATION,ISO_ELEVATION_MAX])
 for(const yaw of [0,ISO_YAW,3])for(const zoom of [80,100,145])for(const holdCenter of [false,true]){
  const target={x:hero.x+7,z:hero.z-5,height:2.4,radius:.8};
  const frame=isoFrame({...hero,aspect,elevation,yaw,zoom,holdCenter,target});
  const camera=new OrthographicCamera(-frame.halfWidth,frame.halfWidth,frame.halfHeight,-frame.halfHeight,ISO_NEAR,frame.far);
  camera.position.fromArray(frame.camera);camera.lookAt(new Vector3(...frame.aim));camera.updateMatrixWorld();
  const body={...target,y:target.height*.58}, screenPos=isoScreen(frame,body);
  const actual=new Vector3(body.x,body.y,body.z).project(camera);
  close(screenPos.x,actual.x);close(screenPos.y,actual.y);
  assert.equal(isoLock([target],hero,frame),target);
  assert.equal(isoTap([target],hero,frame,screen,screen.left+(1+actual.x)*screen.width/2,screen.top+(1-actual.y)*screen.height/2)?.target,target);
  for(const edgeY of [-1,1]){
   const groundForward=(edgeY*frame.halfHeight+frame.aim[1]*Math.cos(elevation))/Math.sin(elevation);
   const point={x:frame.aim[0]+groundForward*Math.sin(yaw),y:0,z:frame.aim[2]+groundForward*Math.cos(yaw)};
   const p=isoScreen(frame,point);
   close(p.y,edgeY);assert(p.depth>ISO_NEAR&&p.depth<frame.far);
  }
  tiltProbes++;
 }
console.log(`PASS: ${tiltProbes} variable-pitch projections, floor margins, target locks, taps, and independent gesture axes.`);
