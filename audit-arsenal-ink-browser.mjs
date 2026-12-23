// Actual WebGL comparison of previous and guarded attached-contour shader.
// Deliberately invalid coverage must not paint the entire visible hero black.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'),out=resolve(process.argv[2]??'/tmp/arsenal-ink-guard'),current=await readFile(resolve(root,'character-ink-outline.js'),'utf8');
const old=current.replace(/float within=max\(max\(l,r\),max\(b,t\)\);[\s\S]*?if\(within<\.12\)discard;/,'');assert.notEqual(old,current,'previous comparison shader removes only the guard');await mkdir(out,{recursive:true});
const html=`<!doctype html><html><body style="margin:0"><script type="module">
import * as T from '/vendor/three.module.min.js';
import {makeCharacterInkOutline as oldInk} from '/old-ink.js';
import {makeCharacterInkOutline as newInk} from '/character-ink-outline.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(390,844);renderer.setClearColor(0xf5f0d8);document.body.append(renderer.domElement);
const camera=new T.OrthographicCamera(-1.2,1.2,2.6,-2.6,.1,20);camera.position.set(2,1.2,6);camera.lookAt(0,0,0);
const scene=new T.Scene(),hero=new T.Group();scene.add(hero);
const make=(color,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));m.position.set(x,y,z);m.rotation.z=.1*x;hero.add(m);return m;};
make(0xb83775,-.27,.12,0,.84,1.05,.4);make(0x509ad0,.27,-.15,.14,.86,.98,.4);make(0xeaaf56,0,.95,.02,.53,.5,.42);
const before=oldInk(T,hero),after=newInk(T,hero);scene.add(before.mesh,after.mesh);const invalid=new T.DataTexture(new Uint8Array(4),1,1,T.RGBAFormat);invalid.needsUpdate=true;
const gl=renderer.getContext(),px=new Uint8Array(390*844*4);
window.capture=(which,empty)=>{
 const ink=which==='old'?before:after,other=which==='old'?after:before;other.update(false,390,844);ink.update(true,390,844,1.05);ink.renderMask(renderer,camera);
 if(empty)ink.mesh.material.uniforms.coverage.value=invalid;
 renderer.render(scene,camera);gl.readPixels(0,0,390,844,gl.RGBA,gl.UNSIGNED_BYTE,px);
 let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<48&&px[i+1]<48&&px[i+2]<48)dark++;
 return {dark,stats:ink.stats()};
};window.ready=true;
</script></body></html>`;
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;if(u==='/'||u==='/index.html'){res.writeHead(200,{'content-type':'text/html'}).end(html);return;}if(u==='/old-ink.js'){res.writeHead(200,{'content-type':'text/javascript'}).end(old);return;}const path=resolve(root,'.'+u);if(!path.startsWith(root+sep))throw Error('path');res.writeHead(200,{'content-type':extname(path)==='.js'?'text/javascript':'application/octet-stream'}).end(await readFile(path));}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_ROOT||'playwright');let browser;
try{browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.stack));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready);
 const results={};for(const which of ['old','new'])for(const empty of [false,true]){const key=which+'-'+(empty?'empty':'normal');results[key]=await page.evaluate(({which,empty})=>window.capture(which,empty),{which,empty});await page.screenshot({path:resolve(out,key+'.png')});}
 assert.deepEqual(errors,[]);assert(results['old-normal'].dark>100&&results['new-normal'].dark>100);assert(Math.abs(results['old-normal'].dark-results['new-normal'].dark)<=results['old-normal'].dark*.15);assert(results['old-empty'].dark>results['old-normal'].dark*4);assert.equal(results['new-empty'].dark,0);
 console.log(JSON.stringify(results));
}finally{await browser?.close();server.close();}
