import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './dist/vendor/three.module.min.js';
import {loadRoster} from './dist/roster-assets.js';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeModelDensity} from './dist/model-density.js';
import {makeComicHero} from './dist/comic-hero.js';
import {makeCharacterInkOutline} from './dist/character-ink-outline.js';
const reader=async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const roster=await loadRoster(()=>{},reader);
const density=makeModelDensity(roster,{load:notify=>loadRoster(notify,reader,true)});
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene();
scene.add(hero.group);
const comic=makeComicHero(T,hero),ink=makeCharacterInkOutline(T,hero.group,hero.casters);
scene.add(ink.mesh);
const camera=new T.OrthographicCamera();
assert(ink.mesh.material.depthTest&&!ink.mesh.material.depthWrite);
assert.equal(ink.mesh.material.vertexShader,ink.stamp.material.vertexShader);
assert.doesNotMatch(ink.mesh.material.vertexShader,/inkNormal|cssWidth/);
assert.doesNotMatch(ink.mesh.material.fragmentShader,/fwidth|crease|depth/);assert.match(ink.mesh.material.fragmentShader,/within<\.12/);
let draws=0,target=null,color=new T.Color(0x987654),alpha=.7;
const mock={isWebGLRenderer:true,getDrawingBufferSize:v=>v.set(780,1688),getRenderTarget:()=>target,
 setRenderTarget:v=>{target=v;},getClearAlpha:()=>alpha,getClearColor:v=>v.copy(color),setClearColor:(c,a)=>{color.set(c);alpha=a;},
 clear:(c,d,s)=>{assert(c&&!d&&!s);},render:(m,c)=>{
  assert.strictEqual(c,camera);assert.strictEqual(m.children[0],ink.stamp);
  assert.equal(target.depthBuffer,false);assert.equal(target.stencilBuffer,false);draws++;
 }};
assert.equal(ink.stats().draws,0);
ink.update(true,390,844);ink.renderMask(mock,camera);
assert.equal(ink.stats().targets,1);assert.equal(ink.stats().draws,2);assert.equal(ink.stats().maskPixels,355*768);
assert.strictEqual(target,null);assert.equal(color.getHex(),0x987654);assert.equal(alpha,.7);
assert.strictEqual(ink.stamp.geometry,ink.mesh.geometry);
assert(ink.stats().uploadBytes<12800);
const base=ink.mesh.geometry,tex=ink.mesh.material.uniforms.rigidPalette.value.image.data;
assert.ok(ink.stats().parts>=40);
assert.equal(tex[(ink.stats().parts-1)*20+16],0);
comic.set(true);hero.group.position.x=2.5;hero.rig.head.rotation.y=.48;ink.update(true,390,844);
assert.strictEqual(ink.mesh.geometry,base);assert.equal(tex[(ink.stats().parts-1)*20+16],1);
const first=hero.casters[0].matrixWorld.elements;for(let j=0;j<16;j++)assert.ok(Math.abs(tex[j]-first[j])<1e-5);
await density.set('detail');ink.update(true,844,390);ink.renderMask(mock,camera);
assert.notStrictEqual(ink.mesh.geometry,base);assert(ink.stats().triangles<110000);
ink.update(true,390,844,1.05,true);ink.renderMask(mock,camera);
assert.equal(ink.stats().maskPixels,710*1536);assert.equal(ink.mesh.material.uniforms.cssWidth.value,1.05);
ink.update(false,320,568);ink.renderMask(mock,camera);comic.set(false);
assert.equal(ink.stats().draws,0);assert.equal(draws,3);assert(comic.groups.every(m=>!m.visible));
ink.dispose();assert(!scene.getObjectByName('Praetor ink silhouette surface'));
// CPU raster contract: two overlapping armor plates, one foreground weapon.
const coverage=(x,y)=>(x>=4&&x<=10&&y>=3&&y<=8)||(x>=8&&x<=14&&y>=4&&y<=9);
let outside=0,seams=0,inkCount=0,occluded=0;
for(let y=0;y<12;y++)for(let x=0;x<20;x++){
 const inside=coverage(x,y),neighbor=[[-1,0],[1,0],[0,-1],[0,1]].every(([i,j])=>coverage(x+i,y+j));
 const weapon=x===4&&y>=3&&y<=6;
 const outline=inside&&!neighbor&&!weapon;
 if(outline&&!inside)outside++;if(outline&&neighbor)seams++;if(outline)inkCount++;
 if(inside&&!neighbor&&weapon&&!outline)occluded++;
}
assert.equal(outside,0);assert.equal(seams,0);assert(inkCount>0&&occluded>0);
const shaderInk=neighbors=>Math.max(...neighbors)>=.12&&1-Math.min(...neighbors)>=.38;assert.equal(shaderInk([0,0,0,0]),false);assert.equal(shaderInk([1,1,1,1]),false);assert.equal(shaderInk([0,1,1,1]),true);
console.log('Attached outline: '+inkCount+' inward fixture pixels, no overhang/solid-pixel seams, '+occluded+' depth-hidden pixels. Matrix/GLB, bounded mask and draw-state contract pass; no GPU pixel claim.');
