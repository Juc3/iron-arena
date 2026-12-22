// Isolated concept prop turntable; no gameplay changes or physical device claim.
import {createRequire} from 'node:module';import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const out=resolve(process.argv[2]||'/tmp/iron-heavy-turntable');await mkdir(out,{recursive:true});
const root=resolve('dist');
const html=`<!doctype html><style>html,body{margin:0;background:#211d1b;color:#ddd;font:16px system-ui;overflow:hidden;}#name{position:fixed;top:14px;left:20px;letter-spacing:.2em;font-weight:600;}#labels{position:absolute;bottom:14px;display:flex;width:100%;text-align:center;}#labels span{flex:1;}</style><div id="name"></div><div id="labels"><span>3/4</span><span>FRONT</span><span>PROFILE</span><span>BACK</span><span>UNDERSIDE 3/4</span></div>
<script type="module">
import * as T from '/vendor/three.module.min.js';import {createHeavyProp,HEAVY_PROP_IDS,heavyTexturesReady,primeHeavy} from '/arsenal-heavy.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(2250,720);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;renderer.autoClear=false;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x201c1a);
const hemi=new T.HemisphereLight(0xe4e7ff,0x8d6d52,1.5);scene.add(hemi);
const key=new T.DirectionalLight(0xffdeb0,3.3);key.position.set(-3,5,6);scene.add(key);
const rim=new T.DirectionalLight(0xb9cfff,2.0);rim.position.set(4,3,-3);scene.add(rim);
const fill=new T.DirectionalLight(0xffba90,1.2);fill.position.set(1,-.5,4);scene.add(fill);
window.ids=HEAVY_PROP_IDS;
window.draw=async id=>{
 if(!await primeHeavy(T,id))throw Error("failed model packet");
 let model=createHeavyProp(T,id);
 let center=new T.Box3().setFromObject(model).getCenter(new T.Vector3());
 let box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
 let group=new T.Group();group.add(model);model.position.sub(center);
 // Art-facing model coordinates are quarter-turned for anvil rig only.
 if(id==='carillon-maul'||id==='caldera-axe')group.rotation.y=Math.PI/2;
 scene.add(group);
 const h=Math.max(size.y,Math.min(1.6,Math.max(size.x,size.z)*1.5))*.66;
 const views=[[.65,.25,1],[0,0,1],[1,0,0],[0,0,-1],[-.6,-.4,-1]];
 renderer.setScissorTest(true);
 views.forEach(([x,y,z],i)=>{
   const camera=new T.OrthographicCamera(-h*450/720,h*450/720,h,-h,.01,30);
   camera.position.set(x*4,y*4,z*4);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
   renderer.setViewport(450*i,0,450,720);renderer.setScissor(450*i,0,450,720);renderer.clear(true,true,true);renderer.render(scene,camera);
 });
 renderer.setScissorTest(false);scene.remove(group);document.getElementById('name').textContent=id.replaceAll('-',' ').toUpperCase();
 let triangles=0,meshes=0;model.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 return {id,triangles,meshes,size:size.toArray(),center:center.toArray(),calls:renderer.info.render.calls};
};
if(!await heavyTexturesReady(T))throw new Error("heavy textures failed");await window.draw(window.ids[0]);window.texturesReady=true;
</script>`;
const server=createServer(async(req,res)=>{
 try{const name=new URL(req.url,'http://127.0.0.1').pathname;if(name==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end(html);return;}
 const path=resolve(root,'.'+name);if(!path.startsWith(root+sep))throw Error('path');
 const type={'.js':'text/javascript','.png':'image/png','.webp':'image/webp','.css':'text/css'}[extname(path)]??'application/octet-stream';
 res.writeHead(200,{'Content-Type':type}).end(await readFile(path));
 }catch{res.writeHead(404).end();}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:2250,height:720},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.draw!==undefined&&window.texturesReady===true);
 const rows=[];
 for(const id of await page.evaluate(()=>window.ids)){const row=await page.evaluate(id=>window.draw(id),id);await page.screenshot({path:resolve(out,id+'.png'),timeout:180000});rows.push(row);console.log(row);}
 assert.deepEqual(errors,[]);await writeFile(resolve(out,'stats.json'),JSON.stringify(rows,null,2));console.log('PASS five real Three.js artifact turntables; desktop software WebGL only');
}finally{await browser?.close();server.close();}
