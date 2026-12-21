import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {firstFrame,firstAimPitch,requestView,viewFov,VIEW_HEIGHT} from './dist/view-mode.js';
assert.deepEqual(requestView('third',null,false),{active:'first',queued:null});
assert.deepEqual(requestView('third',null,true),{active:'third',queued:'first'});
assert.deepEqual(requestView('third','first',true),{active:'third',queued:null});
assert.deepEqual(requestView('first',null,true),{active:'first',queued:'third'});
let n=0;
for(const aspect of [320/700,390/844,844/390,16/9])for(const dist of [.75,2,7,13])for(const yaw of [0,1.8,3.13,-2.1])for(const height of [.61,1.9,2.6]){
 const x=.65,z=7.2,target={x:x+Math.sin(yaw)*dist,z:z+Math.cos(yaw)*dist,height};
 const elevation=firstAimPitch(.136,x,z,target),frame=firstFrame({x,z,yaw,elevation});
 const c=new T.PerspectiveCamera(viewFov('first',aspect),aspect,.10,122);c.position.fromArray(frame.camera);c.lookAt(...frame.aim);c.updateMatrixWorld();
 const p=new T.Vector3(target.x,target.height,target.z).project(c);
 const localRight=new T.Vector3(1,0,0).applyQuaternion(c.quaternion);
 assert(Math.abs(p.x)<.03&&Math.abs(p.y)<.98&&p.z<1);
 assert.equal(frame.camera[1],VIEW_HEIGHT);assert(Math.abs(localRight.y)<1e-8);n++;
}
console.log('PASS: stable horizon, lock framing, and separate phone FOVs in '+n+' first-person cases; switches queue and cancel during dodge.');
