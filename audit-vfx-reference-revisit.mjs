import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {aoeVisuals} from './dist/aoe-protocol-fx.js';
import {spellVisuals} from './dist/spell-fx.js';
import {AOE_SPELLS,AOE_SPARKS,SPARK_RADIUS,WALTZ_RADIUS,haloRadius,sparkAt,waltzAngle} from './dist/aoe-protocols.js';
import {SHAPES} from './dist/elemental-fx.js';

const world=new T.Scene(),fx=aoeVisuals(T,world),[sparks,waltz,halo]=fx.root.children;
const [support,cluster,ground,wake]=sparks.children;
const m=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3();
let minGrowth=Infinity,maxGrowth=0,pulsed=0,checks=0;
for(const id of ['sparks','waltz','halo'])for(const palette of ['glass-choir','thunder-reliquary','cinder-orrery','sunken-crown']){
 const a={id,x:1,z:-4,age:0,duration:AOE_SPELLS[id].duration,phase:.29,palette};
 for(const reduced of [false,true])for(let i=0;i<90;i++){
  a.age=a.duration*i/90;const state={aoe:a},before=JSON.stringify(state);
  fx(state,null,true,reduced);assert.equal(JSON.stringify(state),before);
  if(id==='sparks'){
   for(let j=0;j<AOE_SPARKS;j++){
    support.getMatrixAt(j,m);pos.setFromMatrixPosition(m);scale.setFromMatrixScale(m);
    const xz=sparkAt(a,j,a.age,{});
    assert(Math.hypot(pos.x-xz.x,pos.z-xz.z)<1e-6);
    assert(Math.abs(scale.x-SPARK_RADIUS)<1e-6&&Math.abs(scale.z-SPARK_RADIUS)<1e-6);
    if(!reduced){
     cluster.getMatrixAt(j,m);pos.setFromMatrixPosition(m);scale.setFromMatrixScale(m);
     assert(Math.hypot(pos.x-xz.x,pos.z-xz.z)<1e-6);
     assert(Math.abs(scale.x-SPARK_RADIUS)<1e-6&&Math.abs(scale.z-SPARK_RADIUS)<1e-6);
     if(palette==='glass-choir'){
      assert.equal(cluster.material.userData.elemental.elementShape.value,SHAPES.crystalGrowth);
      minGrowth=Math.min(minGrowth,scale.y);maxGrowth=Math.max(maxGrowth,scale.y);pulsed++;
      assert(cluster.geometry.attributes.uv.array.some(v=>v>2),'fragment role must have authored UV lane');
     }
     if(palette==='thunder-reliquary')assert.equal(wake.material.userData.elemental.elementShape.value,SHAPES.stormWake);
    }
   }
  } else if(id==='halo')assert.equal(halo.scale.x,haloRadius(a,a.age));
  else{
   assert.equal(waltz.rotation.y,reduced?0:waltzAngle(a,a.age));
   const arr=waltz.children[3].geometry.attributes.position.array;
   for(let j=0;j<arr.length;j+=3)assert(Math.hypot(arr[j],arr[j+2])<WALTZ_RADIUS+.0001);
  }
  checks++;
 }
}
assert(minGrowth<.35&&maxGrowth>.98);
const shellDraw=spellVisuals(T,world),shell=world.getObjectByName('Temper Shell'),[field,belt,crown]=shell.children;
for(const reduced of [false,true]){
 shellDraw({shell:1},{x:0,z:0},true,reduced,0,null,null,null,'glass-choir');
 assert.equal(field.visible,!reduced);assert.equal(belt.visible,reduced);assert.equal(crown.visible,reduced);
}
console.log(JSON.stringify({checks,pulsed,minGrowth,maxGrowth,exactSparkCenterAndRadius:true,originalHitArcAndHaloRadius:true,quietShellMarkers:true},null,2));
