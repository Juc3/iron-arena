// Offline source GLB validation through actual Three.js GLTFLoader and a
// matched procedural render. No runtime source/export assets are shipped.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const source=resolve(process.argv[2]),out=resolve(process.argv[3]);await mkdir(out,{recursive:true});
const root=resolve('dist');
const html=`<!doctype html><style>html,body{margin:0;background:#211d1b;color:#ddd;font:15px system-ui;overflow:hidden;}#labels{position:absolute;bottom:8px;display:flex;width:100%;text-align:center;}#labels span{flex:1;}#name{position:absolute;top:8px;left:12px;font-weight:600;}</style><div id="name"></div><div id="labels"><span>AUTHORED RUNTIME</span><span>IMPORTED OFFLINE GLB</span></div>
<script type="module">
import * as T from '/vendor/three.module.min.js';
import {GLTFLoader} from '/vendor/addons/loaders/GLTFLoader.js';
import {createHeavyProp,HEAVY_PROP_IDS,heavyTexturesReady} from '/arsenal-heavy.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(900,540);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;renderer.autoClear=false;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x201c1a);
const hemi=new T.HemisphereLight(0xe4e7ff,0x8d6d52,1.5);scene.add(hemi);
for(const [c,p,pos] of [[0xffdeb0,3.3,[-3,5,6]],[0xb9cfff,2,[4,3,-3]],[0xffba90,1.2,[1,-.5,4]]]){const l=new T.DirectionalLight(c,p);l.position.fromArray(pos);scene.add(l);}
const measure=m=>{let triangles=0,meshes=0,ready=true;
 m.traverse(o=>{if(!o.isMesh)return;meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const key of ['map','normalMap','emissiveMap'])if(o.material[key]?.isTexture&&!o.material[key].image)ready=false;});
 const box=new T.Box3().setFromObject(m);return {triangles,meshes,ready,size:box.getSize(new T.Vector3()).toArray()};
};
window.ids=HEAVY_PROP_IDS;
window.compare=async(id,front)=>{
 const raw=createHeavyProp(T,id);if(!await heavyTexturesReady(T,id))throw Error('failed runtime maps');
 const imported=(await new GLTFLoader().loadAsync('/offline-glb/'+id+'.glb')).scene;
 const sourceStats=measure(raw),glbStats=measure(imported),size=new T.Vector3().fromArray(sourceStats.size);
 const half=Math.max(size.y,Math.min(1.6,Math.max(size.x,size.z)*1.5))*.66;
 const camera=new T.OrthographicCamera(-half*450/540,half*450/540,half,-half,.01,30);
 camera.position.set(front?0:2.6,front?0:1,4);camera.lookAt(0,0,0);
 renderer.setScissorTest(true);
 [raw,imported].forEach((model,i)=>{
  const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3()),group=new T.Group();
  group.add(model);model.position.sub(center);
  if(id==='carillon-maul'||id==='caldera-axe')group.rotation.y=Math.PI/2;
  scene.add(group);renderer.setViewport(450*i,0,450,540);renderer.setScissor(450*i,0,450,540);renderer.clear(true,true,true);renderer.render(scene,camera);scene.remove(group);
 });
 renderer.setScissorTest(false);document.getElementById('name').textContent=id.replaceAll('-',' ').toUpperCase();
 return {id,sourceStats,glbStats};
};
window.ready=true;
</script>`;
const server=createServer(async(req,res)=>{
 try{
  const name=new URL(req.url,'http://127.0.0.1').pathname;if(name==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end(html);return;}
  const offline=name.startsWith('/offline-glb/'),dir=offline?source:root;
  const path=resolve(dir,offline?name.slice('/offline-glb/'.length):'.'+name);
  if(!path.startsWith(dir+sep))throw Error('path');
  const type={'.js':'text/javascript','.glb':'model/gltf-binary','.webp':'image/webp'}[extname(path)]??'application/octet-stream';
  res.writeHead(200,{'Content-Type':type}).end(await readFile(path));
 }catch{res.writeHead(404).end();}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:900,height:540},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.setDefaultTimeout(180000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.ready===true);
 const rows=[];
 for(const id of await page.evaluate(()=>window.ids)){
  const row=await page.evaluate(id=>window.compare(id,false),id);assert.equal(row.sourceStats.triangles,row.glbStats.triangles);
  assert.equal(row.sourceStats.meshes,row.glbStats.meshes);assert.equal(row.glbStats.ready,true);
  for(let i=0;i<3;i++)assert(Math.abs(row.sourceStats.size[i]-row.glbStats.size[i])<.00001);
  await page.screenshot({path:resolve(out,id+'.png'),timeout:180000});rows.push(row);console.error(id,row.glbStats);
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(out,'stats.json'),JSON.stringify(rows,null,2));
 console.log('PASS 5 offline source GLBs loaded and rendered with actual GLTFLoader');
}finally{await browser?.close();server.close();}
