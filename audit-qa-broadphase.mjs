// Test-only exact equivalence of conservative broad-phase candidates, using
// the original parity ray and synthetic transformed body/prop meshes.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import * as T from './dist/vendor/three.module.min.js';
import {checkSpatial as exact} from './qa-mesh-containment-exact.mjs';
import {checkSpatial as broad} from './qa-mesh-containment.mjs';
const material=new T.MeshBasicMaterial(),boxGeometry=new T.BoxGeometry(.24,.20,.13,3,3,3);
const bodyGeometry=new T.BoxGeometry(.5,.42,.40,2,2,2);
const mk=(offset,rotation,instanced,seed)=>{
 const assembly=new T.Group();assembly.rotation.set(.2,-.32,.14);assembly.position.set(-1.3,.8,2.1);
 const prop=new T.Group();prop.userData.armamentId='rivet';prop.position.set(0,.3,.15);prop.rotation.set(.2,.1,-.15);
 const part=new T.Mesh(boxGeometry,material);part.name='prop-test';prop.add(part);assembly.add(prop);
 for(let k=0;k<24;k++){
  const body=new T.Mesh(bodyGeometry,material);body.name='distant-'+k;
  body.position.set(Math.sin(k*1.7+seed)*6,3+Math.cos(k+seed)*3,4+Math.sin(k*.53+seed)*3);body.rotation.set(k*.1,k*.2,k*.06);assembly.add(body);
 }
 if(instanced){
  const body=new T.InstancedMesh(bodyGeometry,material,2);body.name='body-test';
  body.setMatrixAt(0,new T.Matrix4().compose(new T.Vector3(offset,.32,.15),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(1,1,1)));
  body.setMatrixAt(1,new T.Matrix4().makeTranslation(2,4,9));assembly.add(body);
 }else{
  const body=new T.Mesh(bodyGeometry,material);body.name='body-test';body.position.set(offset,.32,.15);body.rotation.set(...rotation);
  assembly.add(body);
 }
 return assembly;
};
const examine=(fn,mesh)=>{try{fn(mesh,false,'rivet',{pace:0,step:{phase:'synthetic',phaseProgress:0},variant:0,weight:0,reaction:0});return 'pass';}catch(e){return e.message;}};
let tests=0,positive=0,negative=0,exactMs=0,broadMs=0;
for(let i=0;i<180;i++){
 const offset=i%3===0?0:i%3===1?.185:1.1;
 const a=mk(offset,[Math.sin(i)*.65,Math.cos(i*.31)*.65,Math.sin(i*.48)*.34],!!(i%2),i);
 let t=performance.now();const x=examine(exact,a);exactMs+=performance.now()-t;
 t=performance.now();const y=examine(broad,a);broadMs+=performance.now()-t;
 assert.equal(y,x,'AABB broad phase changed exact containment outcome');
 if(x==='pass')negative++;else positive++;
 tests++;
}
assert(positive>60&&negative>50);
console.log(JSON.stringify({tests,positive,negative,exactMs,broadMs,speedup:exactMs/broadMs},null,2));
