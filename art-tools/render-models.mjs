// Run: node art-tools/render-models.mjs /tmp/iron-mesh-review.json
// Uses live Three.js constructor code, not screenshots or substitute meshes.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {loadRoster} from '../dist/roster-assets.js';
import {makeFoundryHero,makeFoundryMobs} from '../dist/roster-runtime.js';

const output = process.argv[2] || '/tmp/iron-mesh-review.json';
const world = new T.Scene();
const assets=await loadRoster(()=>{},async u=>{const b=fs.readFileSync(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);});
const hero = makeFoundryHero(T,assets.praetor);
hero.pose({time:.8,phase:0,move:0,grounded:true});
world.add(hero.group);
const enemy = makeFoundryMobs(T,world,assets);
enemy.update(0);
const armor = await import('../dist/armor-materials.js').catch(e=>{ if(e.code==='ERR_MODULE_NOT_FOUND')return null; throw e; });
if(armor) armor.applyArmorMaterials(T,[hero.group,...enemy.targets.map(t=>t.group)],{loadTextures:false});
world.updateMatrixWorld(true);

function vector(a,i) { return [a.getX(i),a.getY(i),a.getZ(i)]; }
function round(q) {return Math.round(q*100000)/100000;}
function extract(root,id,name,rot=0){
 const rootInv=root.matrixWorld.clone().invert();
 const turn=new T.Matrix4().makeRotationY(rot), parts=[];
 const v=new T.Vector3(), n=new T.Vector3();
 root.traverseVisible(o=>{
  if(!o.visible || !o.isMesh || o.material?.isMeshBasicMaterial)return;
  if(Array.isArray(o.material) || o.isInstancedMesh) throw Error('Unexpected draw structure: '+id);
  const m=o.material, g=o.geometry, p=g.getAttribute('position'), nn=g.getAttribute('normal');
  const c=g.getAttribute('color'), uv=g.getAttribute('uv'), idx=g.getIndex(), triangleCount=(idx?.count??p.count)/3;
  if(!m?.color || !Number.isInteger(triangleCount) || !nn)throw Error('Invalid drawable mesh '+id);
  const xf=turn.clone().multiply(rootInv).multiply(o.matrixWorld), normal=new T.Matrix3().getNormalMatrix(xf);
  const vertices=[], normals=[], colors=c&&m.vertexColors?[]:null, uvs=uv?[]:null;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(xf);
   n.fromBufferAttribute(nn,i).applyMatrix3(normal).normalize();
   // Blender convention: +Z up, -Y points toward camera; rotation preserves handedness.
   vertices.push([round(v.x),round(-v.z),round(v.y)]);
   normals.push([round(n.x),round(-n.z),round(n.y)]);
   if(colors)colors.push(vector(c,i).map(round));
   if(uvs)uvs.push([round(uv.getX(i)),round(uv.getY(i))]);
  }
  const faces=[];
  for(let i=0;i<triangleCount*3;i+=3)faces.push(idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2]);
  const im=m.roughnessMap?.image;
  const roughImage=im?.data&&im.width*im.height<=16384?{w:im.width,h:im.height,pixels:Array.from(im.data)}:null;
  const materialKind=m.name.match(/(ceramic|alloy) \/ etched finish$/)?.[1]??null;
  parts.push({vertices,normals,faces,colors,uvs,roughImage,materialKind,
   base:m.color.toArray(),metal:m.metalness,rough:m.roughness,
   emission:m.emissive?.toArray()??[0,0,0],energy:m.emissiveIntensity??0});
 });
 if(!parts.length)throw Error('No geometry for '+id);
 return {id,name,parts};
}
const models=[extract(hero.group,'hero-front','PRAETOR VANE  /  FRONT',-.32),extract(hero.group,'hero-rear','PRAETOR VANE  /  REAR',Math.PI+.33)];
for(const t of enemy.targets){
 // Rig faces drift around PI toward the ring entrance; show the actual front in a 3/4 view.
 models.push(extract(t.group,t.id,t.name.toUpperCase(),t.id==='lanternray'?1.19:t.x>0?-.30:.30));
}
const summary=models.map(m=>[m.name,m.parts.length,m.parts.reduce((sum,p)=>sum+p.faces.length,0)]);
fs.writeFileSync(output,JSON.stringify({models,summary,materialDir:fileURLToPath(new URL("../dist/art-materials/", import.meta.url))}));
console.log(JSON.stringify(summary));
