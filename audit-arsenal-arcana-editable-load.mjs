// Actual browser GLTFLoader import of standalone offline artist exchange
// files. One minimal studio render, no full game or device FPS claim.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const assets=resolve(process.argv[2]),out=resolve(process.argv[3]),repo=resolve('dist');await mkdir(out,{recursive:true});
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const html=`<!doctype html><body><script type=module>
import * as T from '/vendor/three.module.min.js';
import {GLTFLoader} from '/vendor/addons/loaders/GLTFLoader.js';
const ids=['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary'],loader=new GLTFLoader();
window.loadArcana=async()=>{const scene=new T.Scene();scene.background=new T.Color(0x252729);scene.add(new T.HemisphereLight(0xd4e3ff,0x8d7050,2.0));for(const [x,y,z,c,v] of [[-3,5,4,0xffdfb1,3.4],[3,2,4,0xd2eaff,1.3]]){const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l);}
const rows=[];
for(let i=0;i<ids.length;i++){const id=ids[i],gltf=await loader.loadAsync('/assets/'+id+'.glb'),p=gltf.scene;let triangles=0,meshes=0,finite=true,maps=[];p.traverse(n=>{if(!n.isMesh)return;meshes++;const g=n.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3;finite&&=g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite)&&g.attributes.uv.array.every(Number.isFinite);for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(n.material[k]){const t=n.material[k];maps.push({slot:k,w:t.image?.width??0,h:t.image?.height??0});}});p.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(p),center=bounds.getCenter(new T.Vector3());p.position.set((i-2)*1.30-center.x,-center.y,-center.z);scene.add(p);rows.push({id,triangles,meshes,finite,maps,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}});}
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1200,560,false);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.10;const cam=new T.OrthographicCamera(-3.5,3.5,1.63,-1.63,.01,20);cam.position.set(.45,.15,7);cam.lookAt(0,0,0);r.render(scene,cam);return {rows,png:r.domElement.toDataURL('image/png').split(',')[1]};};
</script></body>`;
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://local').pathname;if(path==='/'){res.end(html);return;}let base,rel;if(path.startsWith('/assets/')){base=assets;rel=path.slice('/assets/'.length);}else if(path.startsWith('/vendor/')){base=repo;rel=path.slice(1);}else throw Error('path');const p=resolve(base,rel);if(!p.startsWith(base+sep))throw Error('path');const data=await readFile(p);res.writeHead(200,{'content-type':extname(p)==='.js'?'text/javascript':'model/gltf-binary'}).end(data);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/tmp/iron-qa-chrome/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1200,height:560}}),errors=[],external=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:')&&!r.url().startsWith('blob:'))external.push(r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.loadArcana);const result=await page.evaluate(()=>window.loadArcana());for(const row of result.rows){assert(row.finite&&row.triangles>0&&row.meshes>0&&row.maps.length>0);assert(row.maps.every(m=>m.w>0&&m.h>0),'embedded texture decode '+row.id);}assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await writeFile(resolve(out,'actual-gltf-import.png'),Buffer.from(result.png,'base64'));const report={rows:result.rows,externalRequests:external,errors,renderer:'Three.js GLTFLoader r180 actual Chromium WebGL2'};await writeFile(resolve(out,'actual-gltf-import.json'),JSON.stringify(report,null,2)+'\n');console.log(result.rows.map(x=>({id:x.id,triangles:x.triangles,meshes:x.meshes,maps:x.maps.length})));
}finally{await browser?.close();server.close();}
