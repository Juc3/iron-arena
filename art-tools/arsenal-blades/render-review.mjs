import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';import {tmpdir} from 'node:os';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=resolve('dist'),output=resolve(process.argv[2]??resolve(tmpdir(),'arsenal-blades-review'));
await mkdir(output,{recursive:true});
const html=`<!doctype html><html><head><style>html,body{margin:0;background:#121518;color:white;font-family:system-ui}canvas{display:block}</style></head><body><script type="module">
import * as T from '/vendor/three.module.min.js';
import * as B from '/arsenal-blades.js';const {createBladeProp,BLADE_PROP_IDS}=B;
const scene=new T.Scene();scene.background=new T.Color(0x222225);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(440,720);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.3;document.body.append(r.domElement);
scene.add(new T.HemisphereLight(0xe9f1ff,0x998572,2.3));
for(const sign of [-1,1]){
 const key=new T.DirectionalLight(0xffebd2,2.8);key.position.set(-3,4,6*sign);scene.add(key);
 const fill=new T.DirectionalLight(0xd0e3ff,.85);fill.position.set(4,-1,4*sign);scene.add(fill);
}
const prop=new T.Group();scene.add(prop);const p=new T.OrthographicCamera(-1,1,1,-1,.01,30);p.position.set(0,0,7);
let assetsLoaded=false;T.DefaultLoadingManager.onLoad=()=>window.assetsLoaded=true;
if(B.primeBlade)await Promise.all(BLADE_PROP_IDS.map(id=>B.primeBlade(T,id)));
const assets=Object.fromEntries(BLADE_PROP_IDS.map(id=>[id,createBladeProp(T,id)]));
window.allMapsReady=()=>Object.values(assets).every(a=>{let ok=true;a.traverse(o=>{if(o.isMesh)for(const t of Object.values(o.material))if(t?.isTexture){const im=t.image;if(!im||!(im.naturalWidth??im.width)||(im.complete!==undefined&&!im.complete))ok=false;}});return ok;});
window.ids=BLADE_PROP_IDS;
window.show=(id,yaw,pitch=0,roll=0,small=false,pair=false)=>{
 prop.clear();prop.rotation.set(0,0,0);prop.updateMatrixWorld(true);
 const a=assets[id].clone(true);prop.add(a);
 if(pair){const b=assets[id].clone(true);b.scale.x=-1;b.position.x=.38;prop.add(b);}
 const box=new T.Box3().setFromObject(prop),size=new T.Vector3();box.getSize(size);const center=new T.Vector3();box.getCenter(center);
 for(const child of prop.children)child.position.sub(center);
 prop.rotation.set(0,0,roll);prop.updateMatrixWorld(true);
 p.position.set(7*Math.sin(yaw)*Math.cos(pitch),7*Math.sin(pitch),7*Math.cos(yaw)*Math.cos(pitch));p.lookAt(0,0,0);p.updateMatrixWorld(true);
 let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
 const v=new T.Vector3();prop.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(p.matrixWorldInverse);
  loX=Math.min(loX,v.x);hiX=Math.max(hiX,v.x);loY=Math.min(loY,v.y);hiY=Math.max(hiY,v.y);
 }});
 const h=Math.max(hiY-loY,(hiX-loX)*720/440)*1.15*(small?6:1),cx=(loX+hiX)*.5,cy=(loY+hiY)*.5;
 p.left=cx-h*440/720/2;p.right=cx+h*440/720/2;p.top=cy+h/2;p.bottom=cy-h/2;p.updateProjectionMatrix();
 r.render(scene,p);const stats=r.info.render;return {calls:stats.calls,triangles:stats.triangles,size:size.toArray()};
};
window.ready=true;
</script></body></html>`;
const types={'.js':'text/javascript','.webp':'image/webp','.html':'text/html'};
const server=createServer(async(req,res)=>{try{if(req.url==='/review'){res.writeHead(200,{'Content-Type':'text/html'}).end(html);return;}const f=resolve(root,'.'+new URL(req.url,'http://x').pathname);if(!f.startsWith(root+sep))throw Error('path');res.writeHead(200,{'Content-Type':types[extname(f)]??'application/octet-stream'}).end(await readFile(f));}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:440,height:720},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400&&r.url().includes('arsenal-'))errors.push('HTTP '+r.status()+' '+r.url())});
try{
 await page.goto('http://127.0.0.1:'+server.address().port+'/review');await page.waitForFunction(()=>window.ready&&window.allMapsReady(),{timeout:60000});
 const ids=await page.evaluate(()=>window.ids);
 const results=[];
 for(const id of ids){
 const front=id==='thornwheel'?0:Math.PI,roll=id==='thornwheel'?0:Math.PI;
 const angles=[['front',front,0,roll,false,false],['threequarter',front+.58,.12,roll+(id==='thornwheel'?.38:-.53),false,false],['side',front+Math.PI/2,0,roll,false,false],['back',front+Math.PI,0,roll,false,false],['underside',front+.74,-.84,roll,false,false],['game-distance',front+.58,.72,roll,true,false]];
 if(id==='eclipse-talon')angles.push(['paired',front,0,roll,false,true]);
 for(const [name,yaw,pitch,rollAngle,small,pair] of angles){
  const result=await page.evaluate(([id,yaw,pitch,rollAngle,small,pair])=>window.show(id,yaw,pitch,rollAngle,small,pair),[id,yaw,pitch,rollAngle,small,pair]);results.push({id,name,...result});await page.screenshot({path:resolve(output,id+'-'+name+'.png')});
 }}
 assert.deepEqual(errors,[]);console.log(JSON.stringify(results,null,2));
}finally{await browser.close();server.close();}
