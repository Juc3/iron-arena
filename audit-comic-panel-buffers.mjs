import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeComicHero} from './dist/comic-hero.js';
const fixture={rig:{head:new T.Group(),legs:[{s:-1,shoulder:new T.Group(),knee:new T.Group()},{s:1,shoulder:new T.Group(),knee:new T.Group()}]}};
const x=makeComicHero(T,fixture);assert.equal(x.groups.length,5);
x.set(true);
for(const mesh of x.groups){
 const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color');
 assert.equal(mesh.visible,true,mesh.name);
 assert(p&&n&&c,mesh.name);
 assert.equal(p.count%3,0,mesh.name);
 assert.equal(n.count,p.count,mesh.name);
 assert.equal(c.count,p.count,mesh.name);
 // This authored geometry intentionally has no UV input; if future panels
 // include UVs/tangents, their per-vertex attribute span must match.
 for(const [key,a] of Object.entries(g.attributes)){
  assert.equal(a.count,p.count,mesh.name+' '+key);
  assert([...a.array].every(Number.isFinite),mesh.name+' '+key+' nonfinite');
 }
 assert(!g.index||[...g.index.array].every(i=>i<p.count),mesh.name+' index');
}
x.set(false);assert(x.groups.every(m=>!m.visible));
console.log('PASS all 5 comic armor panels have matching position/color/normal and any optional UV/other attributes; finite vertices, visibility reversible.');
