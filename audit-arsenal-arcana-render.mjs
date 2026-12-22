// Offline real Three.js render of original Arcana props under matched
// orthographic studio views. Chromium/SwiftShader, not an iPhone FPS test.
// Optional --out folder; does not edit/serve the actual game.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url)),dist=resolve(root,'dist');
const out=resolve(process.argv[2]||resolve(root,'research/arcana-renders'));
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
await mkdir(out,{recursive:true});
const script=String.raw`
import * as T from '/vendor/three.module.min.js';
import {createArcanaProp,ARCANA_PROP_IDS,arcanaTextureStatus} from '/arsenal-arcana.js';
const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
const W=540,H=740;render.setSize(W,H,false);render.setPixelRatio(1);render.outputColorSpace=T.SRGBColorSpace;render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.18;
const studio=new T.Scene();studio.background=new T.Color(0x252729);
const envScene=new T.Scene();envScene.background=new T.Color(0x344053);
const panel=(w,h,x,y,z,c,amp)=>{let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(amp)}));m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m);};
panel(3,5,-4,4,3,0xffe2b8,3.2);panel(4,8,4,1,2,0xd3eaff,1.7);panel(3,9,1,2,-5,0xffdbaf,1.8);
const pm=new T.PMREMGenerator(render);studio.environment=pm.fromScene(envScene,.025).texture;studio.environmentIntensity=.9;
studio.add(new T.HemisphereLight(0xc3d5ee,0x8b7153,1.9));
for(const [x,y,z,c,v] of [[-4,6,4,0xffe4bb,3.6],[3,1,3,0xd9ebff,1.1],[4,2,-4,0xd9ebff,2]]){const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);studio.add(l);}
const canv=document.querySelector('canvas'),ctx=canv.getContext('2d');
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,200);
function cameraAt(bounds,angle,pitch=0){
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 let width=Math.abs(Math.cos(angle))*size.x+Math.abs(Math.sin(angle))*size.z;
 let h=size.y*Math.cos(pitch)+Math.hypot(size.x,size.z)*Math.abs(Math.sin(pitch));
 // Use one consistent object height scale and sufficient margin; wide
 // props fit by width, always no cropping.
 const half=Math.max(Math.hypot(size.y,Math.min(size.x,size.z))*.57,Math.max(size.x,size.z)*H/W*.60,.25);
 camera.left=-half*W/H;camera.right=half*W/H;camera.top=half;camera.bottom=-half;
 camera.position.copy(center).add(new T.Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(4));
 camera.lookAt(center);camera.updateProjectionMatrix();
}
window.makeArcanaSheet=async id=>{
 const started=performance.now();
 const group=new T.Group(),one=createArcanaProp(T,id);group.add(one);let two;
 if(id==='thunder-reliquary'){
  one.position.x=-.19;two=createArcanaProp(T,id,{mirror:true});two.position.x=.19;two.position.y=-.04;group.add(two);
 }
 const built=performance.now();studio.add(group);group.updateMatrixWorld(true);
 const deadline=performance.now()+15000;while(arcanaTextureStatus(T).pending&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));const textureStatus=arcanaTextureStatus(T);const loaded=performance.now();if(textureStatus.pending||(!window.failTextures&&textureStatus.failed))throw Error('Arcana source texture load incomplete: '+JSON.stringify(textureStatus));
 const bounds=new T.Box3().setFromObject(group);
 canv.width=W*3;canv.height=H+30;ctx.fillStyle='#252729';ctx.fillRect(0,0,canv.width,canv.height);
 ctx.font='17px system-ui';ctx.fillStyle='#c9b594';
 for(const [i,angle,pitch,label] of [[0,.52,.11,'3/4 neutral studio'],[1,0,0,'Front orthographic'],[2,Math.PI/2,0,'Side orthographic']]){
  if(two){one.position.x=-.19*Math.cos(angle);one.position.z=.19*Math.sin(angle);two.position.x=.19*Math.cos(angle);two.position.z=-.19*Math.sin(angle);group.updateMatrixWorld(true);}
  cameraAt(bounds,angle,pitch);render.render(studio,camera);ctx.drawImage(render.domElement,i*W,30);
  ctx.fillText(label,i*W+14,21);
 }
 let mesh=0,tri=0;group.traverse(o=>{if(o.isMesh){mesh++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 studio.remove(group);return {data:canv.toDataURL('image/png').split(',')[1],mesh,tri,geometryMs:built-started,textureWaitMs:loaded-built,textureStatus};
};
window.arcanaIds=ARCANA_PROP_IDS;`;
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://127.0.0.1').pathname;if(path==='/'){res.end('<!doctype html><meta charset=utf-8><canvas></canvas><script>window.failTextures='+JSON.stringify(process.env.IRON_ARCANA_FAIL_TEXTURES==='1')+'</script><script type=module>'+script+'</script>');return;}if(process.env.IRON_ARCANA_FAIL_TEXTURES==='1'&&path.includes('/arsenal-textures/arcana/')){res.writeHead(404).end('deliberately absent');return;}const file=resolve(dist,'.'+path);if(!file.startsWith(dist+'/'))throw Error('not under dist');const data=await readFile(file);res.writeHead(200,{'Content-Type':extname(file)==='.js'?'text/javascript':extname(file)==='.webp'?'image/webp':'application/octet-stream'});res.end(data);}
 catch(e){res.writeHead(404).end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1620,height:780}}),errs=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('http://127.0.0.1:'+port);await page.waitForFunction(()=>window.arcanaIds&&window.makeArcanaSheet,{},{timeout:45000});
 const rows=[];
 for(const id of await page.evaluate(()=>window.arcanaIds)){
  const r=await page.evaluate(id=>window.makeArcanaSheet(id),id);
  const {data,...stats}=r;await writeFile(resolve(out,id+'-neutral.png'),Buffer.from(data,'base64'));rows.push({id,...stats});
 }
 if(process.env.IRON_ARCANA_FAIL_TEXTURES!=='1'&&errs.length)throw Error(errs.join('\n'));
 await writeFile(resolve(out,'stats.json'),JSON.stringify({renderer:'Chromium WebGL2 SwiftShader',rows},null,2)+'\n');
 console.log(rows);
}finally{await browser?.close();server.close();}
