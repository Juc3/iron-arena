// Targeted actual browser lazy/failure/timeout/hydration and material restore
// fixture. Minimal Three scene, not full game/browser performance claim.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARCANA_BAKE_REVISION} from './dist/arsenal-arcana.js';
const out=resolve(process.argv[2]||'/tmp/arcana-primer'),root=resolve('dist');await mkdir(out,{recursive:true});
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const html=`<!doctype html><canvas></canvas><script type=module>
import * as T from '/vendor/three.module.min.js';
import {primeArcana,createArcanaProp,arcanaPrimeStatus,arcanaTextureStatus} from '/arsenal-arcana.js';
const props=new Map();
window.prime=async id=>{const t=performance.now(),results=await Promise.all([primeArcana(T,id),primeArcana(T,id)]),primeMs=performance.now()-t,count=0;const group=createArcanaProp(T,id);if(id==='thunder-reliquary')group.add(createArcanaProp(T,id,{mirror:true}));props.set(id,group);let triangles=0,meshes=0,finite=true,textureImages=[];group.traverse(n=>{if(n.isMesh){meshes++;triangles+=n.geometry.index.count/3;finite&&=n.geometry.attributes.position.array.every(Number.isFinite);for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(n.material[k])textureImages.push(n.material[k].image?.width??0);}});return {id,results,primeMs,status:arcanaPrimeStatus(T,id),meshes,triangles,finite,textureImages};};
window.textures=()=>arcanaTextureStatus(T);
window.restore=async()=>{const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(400,300,false);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;const scene=new T.Scene();scene.background=new T.Color(0x252729);scene.add(new T.HemisphereLight(0xd9e5ff,0x856b42,2));const l=new T.DirectionalLight(0xffe1b4,3);l.position.set(2,4,5);scene.add(l);const a=props.get('cinder-orrery'),b=props.get('sable-codex');a.position.x=-.4;b.position.x=.4;scene.add(a,b);const cam=new T.OrthographicCamera(-1.1,1.1,.825,-.825,.01,10);cam.position.set(1.4,1.0,4);cam.lookAt(0,.3,0);r.render(scene,cam);const before=r.domElement.toDataURL('image/png').split(',')[1],ext=r.getContext().getExtension('WEBGL_lose_context');if(!ext)return {before,supported:false};const event=(name)=>new Promise((resolve,reject)=>{const tm=setTimeout(()=>reject(Error(name+' timeout')),8000);r.domElement.addEventListener(name,e=>{if(name==='webglcontextlost')e.preventDefault();clearTimeout(tm);resolve();},{once:true});});let p=event('webglcontextlost');ext.loseContext();await p;await new Promise(r=>setTimeout(r,50));p=event('webglcontextrestored');ext.restoreContext();await p;r.render(scene,cam);const after=r.domElement.toDataURL('image/png').split(',')[1];return{before,after,supported:true,pixelParity:before===after};};
</script>`;
const requests=[],server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://local').pathname;
  if(url==='/'){res.end(html);return;}
  if(url.includes('/arsenal-models/arcana/')){
   const name=url.split('/').at(-1);requests.push(name);
   if(name.startsWith('glass-choir')){const timer=setTimeout(()=>res.writeHead(404).end('deliberate slow route'),22000);res.on('close',()=>clearTimeout(timer));return;}
   if(name.startsWith('cinder-orrery')){res.writeHead(200,{'content-length':13*1024*1024,'content-type':'application/octet-stream'});res.write(Buffer.from([31,139,0,0]));const timer=setTimeout(()=>res.end(),20000);res.on('close',()=>clearTimeout(timer));return;}
   if(name.startsWith('null-canticle')){res.writeHead(200,{'content-type':'application/octet-stream'}).end('bad geometry packet');return;}
   if(name.startsWith('thunder-reliquary')){res.writeHead(404).end('missing geometry');return;}
  }
  if(url.includes('/arsenal-textures/arcana/')&&url.endsWith('/surface.webp')){res.writeHead(404).end('missing atlas');return;}
  const file=resolve(root,'.'+url);if(!file.startsWith(root+sep))throw Error('path');res.writeHead(200,{'content-type':extname(file)==='.js'?'text/javascript':extname(file)==='.webp'?'image/webp':'application/octet-stream'}).end(await readFile(file));
 }catch(e){res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/tmp/iron-qa-chrome/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:420,height:320}}),errors=[],assets=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(r.url().includes('/arsenal-textures/arcana/'))assets.push(r.url().split('/').at(-1));});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.prime&&window.textures);
 assert.deepEqual(requests,[]);assert.deepEqual(assets,[]);const rows=[];
 for(const id of ['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary']){
  const row=await page.evaluate(id=>window.prime(id),id);assert.equal(row.results[0],row.results[1]);assert.equal(row.results[0],id==='sable-codex');assert(row.finite&&row.triangles>0&&row.meshes>0&&row.textureImages.every(w=>w>0));rows.push(row);
 }
 assert.equal(requests.length,5);assert.equal(rows[0].status.source,'authoring-fallback');assert(rows[0].primeMs>=14000&&rows[0].primeMs<22000);
 assert.match(rows[1].status.reason,/size|bound/i);assert.equal(rows[2].status.source,'authoring-fallback');assert.equal(rows[3].status.source,'baked');
 await page.waitForFunction(()=>window.textures().pending===0);const textures=await page.evaluate(()=>window.textures());assert.deepEqual(textures,{pending:0,failed:1,loaded:5});
 const restored=await page.evaluate(()=>window.restore());await writeFile(resolve(out,'fallback-before.png'),Buffer.from(restored.before,'base64'));if(restored.supported){await writeFile(resolve(out,'fallback-after.png'),Buffer.from(restored.after,'base64'));assert(restored.pixelParity);}
 assert.deepEqual(errors,[]);const {before,after,...restore}=restored;const report={revision:ARCANA_BAKE_REVISION,rows,requests,assets,textures,restore};await writeFile(resolve(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await browser?.close();server.closeAllConnections?.();server.close();}
