import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeRobot} from './dist/robot.js';
import {makeEnemies} from './dist/enemies.js';

const BASE={hero:{triangles:9476,meshes:50},enemies:{triangles:6090,meshes:36}};
const LIMIT={hero:{triangles:28428,draws:75},enemies:{triangles:24360,draws:72}};
const hero=makeRobot(T),scene=new T.Scene(),foes=makeEnemies(T,scene);
const second=makeEnemies(T,new T.Scene());
const ratio=(value,old)=>`${(value/old).toFixed(2)}×`;
const approx=(a,b,tol)=>Math.abs(a-b)<=tol;
const boxOf=o=>(o.updateMatrixWorld(true),new T.Box3().setFromObject(o,true));
const validVector=v=>v.toArray().every(Number.isFinite);
const formatBox=b=>({min:b.min.toArray().map(n=>n.toFixed(3)),max:b.max.toArray().map(n=>n.toFixed(3))});
function validBox(b,label){
 assert.ok(!b.isEmpty()&&validVector(b.min)&&validVector(b.max),`${label}: invalid bounds`);
 assert.ok(b.getSize(new T.Vector3()).length()>.15,`${label}: collapsed silhouette`);
 return b;
}
const cases=[];
const test=(name,body)=>cases.push({name,body});

function geometryStats(root,label){
 const out={meshes:0,triangles:0,draws:0,shadowBatches:0,uvMeshes:0,uvTriangles:0,degenerate:0,testedArea:0,maxNormalError:0};
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),AB=new T.Vector3(),AC=new T.Vector3();
 root.traverseVisible(o=>{
  if(!o.isMesh)return;
  const g=o.geometry, p=g.getAttribute('position'), n=g.getAttribute('normal'),uv=g.getAttribute('uv');
  const name=`${label}/${o.name||g.type}`;
  assert.ok(p&&p.itemSize===3&&p.count>=3,`${name}: missing position`);
  assert.ok(n&&n.itemSize===3&&n.count===p.count,`${name}: missing or mismatched normals`);
  for(let i=0;i<p.count;i++){
    assert.ok(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i))&&Number.isFinite(p.getZ(i)),`${name}: invalid position #${i}`);
    const length=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));
    assert.ok(Number.isFinite(length),`${name}: nonfinite normal #${i}`);
    out.maxNormalError=Math.max(out.maxNormalError,Math.abs(length-1));
    if(uv)assert.ok(Number.isFinite(uv.getX(i))&&Number.isFinite(uv.getY(i)),`${name}: nonfinite UV #${i}`);
  }
  if(uv)assert.ok(uv.itemSize===2&&uv.count===p.count,`${name}: mismatched UV`);
  const material=Array.isArray(o.material)?o.material:[o.material];
  if(material.some(m=>m&&(m.map||m.normalMap||m.bumpMap||m.roughnessMap||m.metalnessMap)))assert.ok(uv,`${name}: textured geometry requires UVs`);
  const index=g.getIndex(), count=index?.count??p.count;
  const start=Math.min(count,g.drawRange.start),end=Math.min(count,start+g.drawRange.count);
  assert.equal((end-start)%3,0,`${name}: incomplete primitive list`);
  assert.ok(end-start>=3,`${name}: empty geometry draw range`);
  const batches=Array.isArray(o.material)?g.groups.filter(k=>Math.max(start,k.start)<Math.min(end,k.start+k.count)&&material[k.materialIndex]?.visible!==false).length:(o.material?.visible===false?0:1);
  const instances=o.isInstancedMesh?o.count:1;
  out.meshes++;out.draws+=batches;out.triangles+=(end-start)*instances/3;
  if(o.castShadow)out.shadowBatches+=batches;
  if(uv){out.uvMeshes++;out.uvTriangles+=(end-start)*instances/3;}
  const vertex=i=>index?.getX(i)??i;
  for(let i=start;i<end;i+=3){
   const x=vertex(i),y=vertex(i+1),z=vertex(i+2);
   assert.ok([x,y,z].every(j=>Number.isInteger(j)&&j>=0&&j<p.count),`${name}: invalid index`);
   A.fromBufferAttribute(p,x);B.fromBufferAttribute(p,y);C.fromBufferAttribute(p,z);
   AB.subVectors(B,A);AC.subVectors(C,A);
   const a2=AB.cross(AC).lengthSq();
   out.testedArea++;
   if(a2<1e-18)out.degenerate++;
  }
 });
 return out;
}
const sum=(stats,k)=>stats.reduce((a,x)=>a+x[k],0);
const show=(label,stats,ref)=>{
 console.log(`  ${label}: ${stats.triangles.toLocaleString('en-US')} tris, ${stats.draws} draw batches, ${stats.meshes} meshes, ${stats.shadowBatches} shadow batches; ${stats.uvMeshes} UV meshes; ${stats.degenerate}/${stats.testedArea} degenerate-area triangles`);
 if(ref) console.log(`    compared with validated previous baseline: triangle ${ratio(stats.triangles,ref.triangles)}, mesh ${ratio(stats.meshes,ref.meshes)}`);
};
function surfaceQuality(s,label){
 assert.ok(s.draws>0&&s.triangles>0,`${label}: no visible surfaces`);
 assert.ok(s.maxNormalError<.03,`${label}: non-unit normals (max error ${s.maxNormalError.toFixed(4)})`);
 assert.ok(s.degenerate/s.testedArea<.005,`${label}: >0.5% collapsed triangles`);
}
test('hero mesh integrity and static art budget',()=>{
 const h=geometryStats(hero.group,'hero');
 show('Hero',h,BASE.hero);
 surfaceQuality(h,'hero');
 const b=validBox(boxOf(hero.group),'hero neutral');
 console.log(`    neutral bounds (m): ${JSON.stringify(formatBox(b))}`);
 assert.ok(b.min.y>-.065&&b.min.y<.09,'Idle stance floor alignment outside [-.065,.09] m');
 assert.ok(b.max.y>1.7&&b.max.y<3.5,'Hero stature outside [1.7,3.5] m');
 assert.ok(h.triangles<=LIMIT.hero.triangles&&h.draws<=LIMIT.hero.draws,`hero exceeds ${LIMIT.hero.triangles} triangles / ${LIMIT.hero.draws} draw batches`);
});

test('hero rest-to-walk-to-roll poses are finite, distinct and repeatable',()=>{
 let raised=false;
 const neutral={phase:0,move:0,roll:null,time:0,grounded:true};
 const sample=input=>{
  hero.pose(input);const b=validBox(boxOf(hero.group),'hero pose');
  assert.ok(b.min.y>-.2&&b.max.y<4.0,'Pose ground/height exceeded safe bounds');
  return [...b.min.toArray(),...b.max.toArray()];
 };
 const first=sample(neutral);
 for(let i=0;i<=24;i++){
  const phase=i/24*2*Math.PI;
  const result=sample({phase,move:1,roll:null,time:i/12,grounded:true});
  assert.ok(result[1]>-.10&&result[1]<.12,'Walk contact too far below/above floor');
  if(result.some((v,j)=>!approx(v,first[j],.015)))raised=true;
 }
 assert.ok(raised,'Walk silhouette did not change');
 const rollSamples=Array.from({length:13},(_,i)=>sample({phase:0,move:0,roll:i/12,time:0,grounded:true}));
 assert.ok(rollSamples.some(a=>a.some((v,i)=>!approx(v,first[i],.08))),'Roll never tucks or changes silhouette');
 assert.deepEqual(sample(neutral),first,'Returning to neutral did not reset transforms exactly');
});

test('all five enemies have valid geometry and collectively stay in art budget',()=>{
 const stats=foes.targets.map(t=>{
   const s=geometryStats(t.group,t.id); show(t.id,s);surfaceQuality(s,t.id);return s;
 });
 assert.equal(foes.targets.length,5);assert.equal(new Set(foes.targets.map(t=>t.id)).size,5);
 const keys=['triangles','meshes','draws','shadowBatches','uvMeshes','degenerate','testedArea'];
 const totals=Object.fromEntries(keys.map(k=>[k,sum(stats,k)]));
 show('All enemy rigs',totals,BASE.enemies);
 assert.ok(totals.triangles<=LIMIT.enemies.triangles&&totals.draws<=LIMIT.enemies.draws,`enemy cast exceeds ${LIMIT.enemies.triangles} triangles / ${LIMIT.enemies.draws} draw batches`);
});

test('enemy patrols have unique silhouettes, stay in lane, and are input-time deterministic',()=>{
 const origins=foes.targets.map(t=>({x:t.x,z:t.z}));
 const signatures=new Set(), maxTravel=new Array(5).fill(0);
 for(let i=0;i<=60;i++){
  const time=i/4;
  foes.update(time); second.update(time);
  foes.targets.forEach((t,j)=>{
   const copy=second.targets[j], b=validBox(boxOf(t.group), t.id);
   assert.equal(t.id,copy.id);
   assert.ok([t.x,t.z,t.height,t.radius].every(Number.isFinite),`${t.id}: malformed target`);
   assert.ok(t.radius>.2&&t.radius<2.5&&t.height>.3&&t.height<3.5,`${t.id}: implausible lock-on envelope`);
   assert.ok(approx(t.group.position.x,t.x,1e-7)&&approx(t.group.position.z,t.z,1e-7),`${t.id}: collider/model drift`);
   assert.deepEqual(t.group.position.toArray(),copy.group.position.toArray(),`${t.id}: position changed under deterministic replay`);
   const copyBox=boxOf(copy.group);
   assert.deepEqual([...b.min,...b.max],[...copyBox.min,...copyBox.max],`${t.id}: pose changed under deterministic replay`);
   assert.ok(Math.hypot(t.x,t.z)+t.radius<18.01,`${t.id}: patrol leaves training ring`);
   const d=Math.hypot(t.x-origins[j].x,t.z-origins[j].z);
   maxTravel[j]=Math.max(d,maxTravel[j]);
   if(i===0){
    const bSize=b.getSize(new T.Vector3());
    signatures.add(bSize.toArray().map(n=>n.toFixed(2)).join('/'));
    console.log(`    ${t.id} bounds (m): ${JSON.stringify(formatBox(b))}`);
   }
  });
 }
 assert.equal(signatures.size,5,'Enemy silhouettes share duplicate rounded bounds');
 assert.ok(maxTravel.every(d=>d>.12&&d<4.0),`Patrol excursion too small or large: ${maxTravel.join(', ')}`);
 foes.update(Number.NaN);
 assert.ok(foes.targets.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.z)),'Invalid clock poisoned patrol state');
});

let failed=0;
for(const {name,body} of cases){
 try{body();console.log(`PASS  ${name}`);}
 catch(e){failed++;console.error(`FAIL  ${name}\n      ${e.message}`);}
}
console.log(`${cases.length-failed}/${cases.length} CPU art checks passed. Counts are scene-graph estimates (ignore visibility/frustum and special render passes), not physical iPhone or desktop cinematic rendering tests.`);
process.exitCode=failed?1:0;
