// Isolated real-WebGL floor presentation audit. Not included in dist.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const req=createRequire(import.meta.url),{chromium}=req(process.env.PLAYWRIGHT_ROOT||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=resolve('dist'),out=resolve(process.argv[2]||'/tmp/eclipse-floor-preview');
await mkdir(out,{recursive:true});
const html=`<!doctype html><html><head><style>body{margin:0;background:#10141d;overflow:hidden}canvas{display:block}</style><script type="importmap">{"imports":{"three":"/vendor/three.module.min.js"}}</script></head><body><script type=module>
import * as T from 'three';
import {makeEclipseFloor} from '/eclipse-floor.js';
import {HDRLoader} from '/vendor/addons/loaders/HDRLoader.js';
import {isoFrame} from '/isometric.js';
const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.append(render.domElement);
render.setSize(innerWidth,innerHeight);render.setPixelRatio(1);render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.21;
const world=new T.Scene();world.background=new T.Color(0x131b28);
const court=new T.Group();world.add(court);const floor=makeEclipseFloor(T,court);
const hemi=new T.HemisphereLight(0xa7bedc,0x37323b,1.15),moon=new T.DirectionalLight(0xc5d9ff,2.0);moon.position.set(-18,28,12);world.add(hemi,moon);
for(const [x,z] of [[14,12],[-12,-12]]){const light=new T.PointLight(0xff773e,42,8,2);light.position.set(x,2.5,z);world.add(light);}
let hdr;try{hdr=await new HDRLoader().loadAsync('/lighting/qwantani-night-1k.hdr');hdr.mapping=T.EquirectangularReflectionMapping;world.environment=hdr;world.environmentIntensity=.85}catch{}
for(let n=0;n<80&&floor.audit.mapUploads<4;n++){floor.applyPending();await new Promise(r=>setTimeout(r,30));}
const camera=new T.OrthographicCamera(-9,9,9,-9,.1,122);
window.view=(mode)=>{if(mode==='overview'){
 const a=innerWidth/innerHeight,h=18.8;camera.left=-h*a;camera.right=h*a;camera.top=h;camera.bottom=-h;camera.position.set(-29,31,-28);camera.lookAt(0,0,0);
 }else{const p=isoFrame({x:0,z:mode==='drain'?12:-1,aspect:innerWidth/innerHeight,zoom:100});camera.left=-p.halfWidth;camera.right=p.halfWidth;camera.top=p.halfHeight;camera.bottom=-p.halfHeight;camera.position.fromArray(p.camera);camera.lookAt(...p.aim);}
 camera.updateProjectionMatrix();render.render(world,camera);return {...floor.audit,calls:render.info.render.calls,renderTriangles:render.info.render.triangles};
};
window.ready=true;window.view('overview');
</script></body></html>`;
const mimes={'.js':'application/javascript','.png':'image/png','.hdr':'application/octet-stream','.webp':'image/webp'};
const server=createServer(async (q,s)=>{const path=new URL(q.url,'http://localhost').pathname;if(path==='/'){s.writeHead(200,{'content-type':'text/html'}).end(html);return;}try{const f=resolve(root,'.'+path);if(!f.startsWith(root+sep))throw Error();s.writeHead(200,{'content-type':mimes[extname(f)]||'application/octet-stream'}).end(await readFile(f));}catch{s.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
if(process.env.SERVE_ONLY){console.log('FLOOR_FIXTURE http://127.0.0.1:'+server.address().port);await new Promise(()=>{});}
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:960,height:640}}),errs=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errs.push(m.text())});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready===true,{timeout:60000});
 const stats=await page.evaluate(()=>window.view('overview'));assert.equal(stats.mapUploads,4);assert.equal(stats.calls,4);assert.equal(stats.renderTriangles,stats.mainTriangles);
 await page.screenshot({path:out+'/overview.png'});
 await page.setViewportSize({width:390,height:844});await page.reload();await page.waitForFunction(()=>window.ready===true);
 for(const pos of ['center','drain']){await page.evaluate(m=>window.view(m),pos);await page.screenshot({path:out+'/phone-'+pos+'.png'});}
 assert.deepEqual(errs,[]);console.log(JSON.stringify(stats));
}finally{await browser.close();server.close();}
