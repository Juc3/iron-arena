import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero,makeFoundryMobs} from './dist/roster-runtime.js';
import {applyArmorMaterials} from './dist/armor-materials.js';
import {makeArtStyles} from './dist/art-styles.js';

const scene=new T.Scene(),floor=new T.Group();
scene.add(floor);
const roster=await loadRoster(undefined,async url=>{
 const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
});
const hero=makeFoundryHero(T,roster.praetor);
const mobs=makeFoundryMobs(T,scene,roster);
const npc=mobs.targets.map(t=>t.group);
const mats=new T.MeshStandardMaterial({color:0x334464});
const cue=new T.MeshStandardMaterial({emissive:0x03fafa,emissiveIntensity:4});
const translucent=new T.MeshStandardMaterial({transparent:true});
const geometry=new T.BoxGeometry(1,1,1);
floor.add(new T.Mesh(geometry,mats));
hero.group.add(new T.Mesh(geometry,mats),new T.Mesh(geometry,cue),new T.Mesh(geometry,translucent));
scene.add(hero.group);
// Check a genuinely shared post-armor material, not one the texture pipeline clones.
applyArmorMaterials(T,[hero.group,...npc],{touch:true,deferUpload:true});
const shared=new T.MeshStandardMaterial();floor.add(new T.Mesh(geometry,shared));hero.group.add(new T.Mesh(geometry,shared));
const arena={group:floor},armor=[hero.group,...npc];
const sceneCounts=[scene.children.length,hero.group.children.length];
const styles=makeArtStyles(T,{arena,armor,subject:hero.group,scene,renderer:{}});
function materialsIn(root){
 const found=new Set();
 root.traverse(n=>{if(n.isMesh)for(const material of Array.isArray(n.material)?n.material:[n.material])found.add(material);});
 return found;
}
function compile(m,vert=T.ShaderLib.standard.vertexShader,frag=T.ShaderLib.standard.fragmentShader){
 const shader={uniforms:{},vertexShader:vert,fragmentShader:frag};m.onBeforeCompile(shader,{});return shader;
}
const external=new Set([...materialsIn(floor),...npc.flatMap(n=>[...materialsIn(n)])]);
for(const m of external)assert.equal(compile(m).uniforms.ironSubjectRim,undefined);
for(const m of [cue,translucent,shared])assert.equal(compile(m).uniforms.ironSubjectRim,undefined);

const variants=[...materialsIn(hero.group)].filter(m=>!external.has(m)&&m.isMeshStandardMaterial&&!m.transparent&&(!m.emissive?.getHex()||m.emissiveIntensity===0));
assert.ok(variants.length>=4);
const shaders=variants.map(m=>compile(m));
assert.ok(shaders.every(s=>s.uniforms.ironCelEnabled&&s.uniforms.ironSubjectRim===shaders[0].uniforms.ironSubjectRim));
assert.ok(shaders.every(s=>s.fragmentShader.indexOf('vec3 baseInk')<s.fragmentShader.indexOf('float rimNeed')));
assert.ok(shaders.every(s=>s.fragmentShader.indexOf('float rimNeed')<s.fragmentShader.indexOf('#include <tonemapping_fragment>')));
assert.equal(shaders[0].uniforms.ironSubjectRim.value,0);
assert.equal(compile(variants[0],undefined,'void main() {}').uniforms.ironSubjectRim,undefined);
const versions=variants.map(m=>m.version);
styles.setSubjectRim(true);
assert.equal(shaders[0].uniforms.ironSubjectRim.value,1);
styles.set('ink-and-brass');
assert.equal(shaders[0].uniforms.ironCelEnabled.value,1);
assert.equal(shaders[0].uniforms.ironSubjectRim.value,1);
styles.setSubjectRim(false);
assert.equal(shaders[0].uniforms.ironSubjectRim.value,0);
assert.deepEqual(variants.map(m=>m.version),versions,'state toggles do not invalidate shader or reload material');
assert.deepEqual([scene.children.length,hero.group.children.length],sceneCounts);
assert.equal(styles.stats().extraPasses,0);
console.log('PASS Midnight hero silhouette: '+variants.length+' armor materials; other models/world/cues untouched; Ink & Brass hook order, no scene objects, render passes or toggle recompile.');
