// Offline pose sheets using the production GLB loader, movement layers, attack
// paths and hand solver; Chromium/SwiftShader screenshots, not device FPS.
// Usage: QUICK_RENDER=1 PLAYWRIGHT_ROOT=... node audit-yaw-render.mjs <baseline repo> <output dir> [action ...]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const old=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'/tmp/iron-animation-sheets');
const root=resolve(fileURLToPath(new URL('.',import.meta.url))), requested=process.argv.slice(4);
const script=String.raw`
const panel=document.querySelector('#sheet'),ctx=panel.getContext('2d');const status=document.querySelector('#status');
const width=230,height=230,header=30,sets={};
async function get(prefix){
 if(sets[prefix])return sets[prefix];
 const mod=f=>import('/'+prefix+'/'+f);
 const T=await mod('vendor/three.module.min.js'),{readRosterAsset}=await mod('roster-assets.js'),{GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {makeGait,buildFootIK,applyGroundedArt}=await mod('foot-gait.js'),{createState,step}=await mod('motion.js');
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',undefined,'standard'),hero=makeFoundryHero(T,asset),scene=new T.Scene(),actor=new T.Group();
 scene.background=new T.Color(0x18242e);scene.add(actor);actor.add(hero.group);
 scene.add(new T.HemisphereLight(0xc8dbff,0x837351,2.2));
 for(const [color,intensity,x,y,z] of [[0xffe6cf,3.4,4,5,3],[0x8fc5f9,1.7,-4,2,-3]]){
  const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
 }
 const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:0x344653,roughness:1}));floor.rotation.x=-Math.PI/2;scene.add(floor);
 const grid=new T.GridHelper(40,80,0x62747c,0x43515a);grid.position.y=.002;scene.add(grid);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(width,height,false);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const camera=new T.OrthographicCamera(-1.4,1.4,1.4,-1.4,.1,30);
 const point=new T.Vector3();
 const targets=[-1,1].map(side=>{const m=new T.Mesh(new T.SphereGeometry(.048,8,6),new T.MeshBasicMaterial({color:0x39ebac,depthTest:false}));scene.add(m);m.renderOrder=5;return m;});
 const ankles=[-1,1].map(side=>{const m=new T.Mesh(new T.SphereGeometry(.032,8,6),new T.MeshBasicMaterial({color:0xff9f45,depthTest:false}));scene.add(m);m.renderOrder=6;return m;});
 function input(name,t){switch(name){
  case 'reversals':return {x:0,z:Math.sign(Math.cos(t*7))};
  case 'circle':return {x:Math.cos(t*3),z:Math.sin(t*3)};
  case 'rapid-lock-turn':return {x:0,z:0,faceYaw:Math.PI*(Math.floor(t*4)%2)};
  default:return{x:Math.sign(Math.cos(t*4)),z:0,faceYaw:Math.sin(t*2)*Math.PI*.65};
 }}
 const solve=buildFootIK(T,hero.rig);
 function select(name,end,angle){
  const s=createState(),g=makeGait();s.x=s.z=0;g.reset(s);
  for(let i=0;i<=end;i++){const x=s.x,z=s.z;step(s,input(name,i/60),1/60,17);g.step(s,1/60,s.x-x,s.z-z);}
  actor.position.set(s.x,0,s.z);actor.rotation.y=s.heading;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:g.data.stride,move:g.data.move,time:end/60});solve(g.data,s.heading,applyGroundedArt(hero.rig,g.data));
  actor.updateWorldMatrix(true,true);
  let error=0;
  for(let i=0;i<2;i++){const f=g.data.feet[i],l=hero.rig.legs.find(l=>l.s===f.side);targets[i].position.set(f.x,.163+f.y,f.z);l.ankle.getWorldPosition(point);ankles[i].position.copy(point);error=Math.max(error,point.distanceTo(targets[i].position));}
  camera.position.set(s.x+Math.sin(angle)*5,2.7,s.z+Math.cos(angle)*5);camera.lookAt(s.x,.95,s.z);
  renderer.render(scene,camera);return {canvas:renderer.domElement,error};
 }
 return sets[prefix]={select,renderer};
}
window.makeSheet=async (name,quick=false)=>{
 const old=await get('before'),candidate=await get('after'),center=name==='rapid-lock-turn'?16:name==='reversals'?602:name==='circle'?30:58,frames=quick?[center]:[center-4,center-2,center,center+2,center+4];
 panel.width=width*frames.length;panel.height=(height+header)*4;ctx.fillStyle='#17212b';ctx.fillRect(0,0,panel.width,panel.height);
 for(const [row,[api,label,angle]] of [[old,'Before front',Math.PI/5],[candidate,'After front',Math.PI/5],[old,'Before side',-Math.PI*.55],[candidate,'After side',-Math.PI*.55]].entries()){
  for(const [col,i] of frames.entries()){
   const x=col*width,y=row*(height+header),pose=api.select(name,i,angle);
   ctx.fillStyle='#c7d8dd';ctx.font='13px system-ui';ctx.fillText(label+' • '+i+' • '+(pose.error*100).toFixed(1)+' cm',x+6,y+19);
   ctx.drawImage(pose.canvas,x,y+header,width,height);
  }
 }
 status.textContent=name+' • diagnostic green target / orange realized ankle • matched actual root';return {name,frames:frames.length*4};
};
window.listActions=async()=>['rapid-lock-turn','reversals','lock-strafe'];
`;
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/'){
   res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#17212b;color:#c7d8dd;font:14px system-ui"><div id=status></div><canvas id=sheet></canvas><script type=module>'+script+'</script>');return;
  }
  const [,prefix,...parts]=url.pathname.split('/');
  if(!['before','after'].includes(prefix))throw Error('invalid path');
  const dir=resolve(prefix==='before'?old:root,'dist'),file=resolve(dir,...parts);
  if(!file.startsWith(dir+sep))throw Error('invalid path');
  const body=await readFile(file),types={'.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(body);
 }catch(e){res.writeHead(404).end('not found');}
});
await mkdir(out,{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1150,height:1068},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>typeof window.listActions==='function');
 const actions=requested.length?requested:await page.evaluate(()=>window.listActions());
 for(const action of actions){
  const result=await page.evaluate(([a,q])=>window.makeSheet(a,q),[action,process.env.QUICK_RENDER==='1']);
  const uri=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));await writeFile(resolve(out,action+'.png'),Buffer.from(uri.split(',')[1],'base64'));
  console.log(JSON.stringify(result));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();server.close();}
