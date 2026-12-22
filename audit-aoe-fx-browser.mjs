// Isolated actual WebGL layer validation. Phone-sized software browser,
// not a physical iPhone and not the full arena's occlusion/composition.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const root=resolve('dist'),out=resolve(process.argv[2]||'/tmp/arsenal-aoe-render');await mkdir(out,{recursive:true});
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#201a18;overflow:hidden}</style><script type="module">
import * as T from '/vendor/three.module.min.js';import {aoeVisuals} from '/aoe-protocol-fx.js';import {AOE_SPELLS} from '/aoe-protocols.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0x231e21);
const world=new T.Scene();const floor=new T.Mesh(new T.CircleGeometry(18,100),new T.MeshBasicMaterial({color:0x655343}));floor.rotation.x=-Math.PI/2;world.add(floor);
const guide=new T.Mesh(new T.RingGeometry(17.94,18,100),new T.MeshBasicMaterial({color:0xb78b4c}));guide.rotation.x=-Math.PI/2;guide.position.y=.018;world.add(guide);
const player=new T.Mesh(new T.BoxGeometry(.65,1.8,.5),new T.MeshBasicMaterial({color:0x25364a}));world.add(player);
const enemy=new T.Mesh(new T.BoxGeometry(.9,1.4,.85),new T.MeshBasicMaterial({color:0x884740}));world.add(enemy);
const camera=new T.OrthographicCamera(-5.6,5.6,5.6*innerHeight/innerWidth,-5.6*innerHeight/innerWidth,.1,80),draw=aoeVisuals(T,world);
window.review=(id,age,reduced=false,edge=false)=>{const spec=AOE_SPELLS[id],x=edge?17.25:0,z=0;player.position.set(x,.9,z);enemy.position.set(x-1.7,.7,z+1.3);camera.position.set(x+10,15,z+12);camera.lookAt(x,0,z);draw({aoe:{id,x,z,age,duration:spec.duration,phase:.42}},{x,z},true,reduced,age);renderer.render(world,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs.length};};window.ready=true;
</script>`;
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'content-type':'text/html'}).end(html);return;}const f=resolve(root,'.'+path);if(!f.startsWith(root+sep))throw Error('path');res.writeHead(200,{'content-type':extname(f)==='.js'?'text/javascript':'application/octet-stream'}).end(await readFile(f));}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready);const rows=[];
 for(const id of ['sparks','waltz','halo'])for(const reduced of [false,true])for(const edge of [false,true]){
  const age={sparks:.86,waltz:.68,halo:.62}[id],row=await page.evaluate(({id,age,reduced,edge})=>window.review(id,age,reduced,edge),{id,age,reduced,edge});rows.push({id,age,reduced,edge,...row});
  await page.screenshot({path:resolve(out,`${engine}-${id}-${reduced?'quiet':'full'}-${edge?'edge':'center'}.png`)});
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,rows}));assert(rows.every(r=>r.calls<=9));
}finally{await browser?.close();server.close();}
