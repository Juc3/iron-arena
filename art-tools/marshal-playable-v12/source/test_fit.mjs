import * as T from '../marshal-body-v12-game/dist/vendor/three.module.min.js';
import {makeMarshalFitCorrectives} from './marshal-fit-correctives.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bytes=readFileSync('../marshal-body-v12-game-research/marshal-runtime-packed.glb');
const j=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))),jointIds=new Set(j.skins[0].joints);
const all=j.nodes.map((n,i)=>{
 const o=jointIds.has(i)?new T.Bone():new T.Group();o.name=n.name||'';
 if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
 else {if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
 if(n.mesh!==undefined){
  const m=j.meshes[n.mesh],names=m.extras?.targetNames;
  if(names)for(let i=0;i<m.primitives.length;i++){const p=new T.Group();p.name=o.name+'-primitive-'+i;p.morphTargetDictionary=Object.fromEntries(names.map((x,k)=>[x,k]));p.morphTargetInfluences=names.map(()=>0);o.add(p);}
 }
 return o;
});
j.nodes.forEach((n,i)=>n.children?.forEach(c=>all[i].add(all[c])));
const src=new T.Group(),stage=new T.Group();stage.add(src);for(const i of j.scenes[j.scene??0].nodes)src.add(all[i]);
stage.rotation.y=.85;stage.scale.setScalar(1.17);stage.updateMatrixWorld(true);
const by=new Map(all.filter(o=>o.isBone).map(o=>[o.name,o])),fit=makeMarshalFitCorrectives(T,src,{headAngleDeg:6});
const h=by.get('head'),rest=h.quaternion.clone(),l=by.get('foot_l'),r=by.get('foot_r'),pel=by.get('pelvis');
const orig=new Map([l,r,pel].map(x=>[x,x.position.clone()]));
function setFootZ(bone,z){const p=src.worldToLocal(bone.getWorldPosition(new T.Vector3()));p.z=z;src.localToWorld(p);bone.parent.worldToLocal(p);bone.position.copy(p);bone.updateWorldMatrix(false,true);}
function restore(){for(const [b,p]of orig)b.position.copy(p);h.quaternion.copy(rest);stage.updateMatrixWorld(true);}
fit.update();assert(fit.stats.cloakPrimitives===9);assert(fit.stats.activeStrideR===0&&fit.stats.activeStrideL===0);
for(const s of [1,-1]){restore();setFootZ(l,s*.24);setFootZ(r,-s*.24);fit.update();assert((s>0?fit.stats.activeStrideR:fit.stats.activeStrideL)>.99);assert.equal(s>0?fit.stats.activeStrideL:fit.stats.activeStrideR,0);}
for(const ax of [[1,0,0],[0,1,0],[0,0,1],[1,1,1],[-1,.4,.3]]){
 restore();h.quaternion.copy(rest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(...ax).normalize(),Math.PI/9));stage.updateMatrixWorld(true);fit.update();assert(rest.angleTo(h.quaternion)<=Math.PI/30+1e-7);
}
fit.setEnabled(false);assert.equal(fit.stats.activeStrideR,0);assert.equal(fit.stats.activeStrideL,0);fit.setEnabled(true);restore();
const before=new Map([...by].filter(([name])=>name!=='head').map(([name,b])=>[name,b.matrixWorld.toArray()]));
h.quaternion.copy(rest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.4));stage.updateMatrixWorld(true);fit.update();
for(const [name,b]of by)if(name!=='head'&&!name.startsWith('eye')){const prev=before.get(name);assert(prev.every((v,i)=>Math.abs(v-b.matrixWorld.elements[i])<1e-12),name);}
console.log(JSON.stringify(fit.stats,null,2));
