import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {makeCelMaterials} from './dist/cel-materials.js';
const cel=makeCelMaterials(T),map=new T.Texture(),compile=m=>{const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader};m.onBeforeCompile(shader,{});return shader;};
const rows=[];
for(const flag of [false,true])for(const mapped of [false,true]){
 const mat=new T.MeshStandardMaterial({map:mapped?map:null});if(flag)mat.userData.arsenalConceptColor=true;
 assert(cel.add(mat));const sh=compile(mat);assert.equal(sh.uniforms.ironConceptReadable.value,flag&&mapped?1:0);
 assert.match(sh.fragmentShader,/if \(ironConceptReadable > 0.5\)/);assert.match(sh.fragmentShader,/dotNL < 0\.36/);assert.doesNotMatch(sh.fragmentShader,/vIronInkLocal|float crease|crossInk/);
 cel.set(true);assert.equal(sh.uniforms.ironCelEnabled.value,1);cel.set(false);assert.equal(sh.uniforms.ironCelEnabled.value,0);
 assert(!cel.add(mat));rows.push({flag,mapped,readable:sh.uniforms.ironConceptReadable.value});
}
const fallback=new T.MeshStandardMaterial({map});fallback.userData.arsenalConceptColor=true;cel.add(fallback);assert.equal(compile(fallback).uniforms.ironConceptReadable.value,1);fallback.map=null;assert.equal(compile(fallback).uniforms.ironConceptReadable.value,0);
console.log(JSON.stringify({rows,fallbackDisablesNewBranch:true}));
