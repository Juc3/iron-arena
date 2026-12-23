// Optional matched production-asset armed-idle presentation QA; no runtime changes.
// PLAYWRIGHT_ROOT=playwright BROWSER_BINARY=/path/to/chromium node audit-armed-idle-render.mjs <previous checkout> <output folder>
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
if(!process.argv[2])throw Error('Provide the previous production checkout to compare.');
const root=resolve(fileURLToPath(new URL('.',import.meta.url))),out=resolve(process.argv[3]||'/tmp/iron-idle-sheets');
const dir={before:resolve(process.argv[2],'dist'),after:resolve(root,'dist')};
const script=String.raw`
const panel=document.querySelector('#sheet'),ctx=panel.getContext('2d'),sets={};const width=330,height=300,header=24;
const points=[['Ready','idle',1],['Wrist check','wrist-diagnostic',1],['Collar check','collar-check',1],['Hydraulic brace','hydraulic-brace',1]];
async function get(prefix){
 if(sets[prefix])return sets[prefix];
 const mod=f=>import('/'+prefix+'/'+f);
 const T=await mod('vendor/three.module.min.js'),{readRosterAsset}=await mod('roster-assets.js');
 const {GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {createArmament,poseArmamentDetail}=await mod('combat-art.js'),{makeCombatPose}=await mod('combat-pose.js');
 const {makeGait,buildFootIK,applyGroundedArt}=await mod('foot-gait.js');
 const {makeIdleDirector,applyIdleArt}=await mod('hero-idles.js');
 const idleFactory=prefix==='after'?(await mod('armed-idle-art.js')).makeArmedIdleArt:null;
 const controller=idleFactory?.();
 const d=makeIdleDirector(0x137a73),samples=new Map();let n=0;
 while(n++<2400){const p=d.update({dt:.1,active:true});if(!p.variant&&p.variant!==0)continue;
  if(p.side!==1)continue;const v=Math.hypot(...p.channel);
  const old=samples.get(p.action)?.norm??0;
  if(v>old)samples.set(p.action,{...p,norm:v,channel:Float32Array.from(p.channel)});
 }
 const neutral={action:'idle',variant:null,weight:1,side:1,breath:0,channel:new Float32Array(14)};


 const asset=await readRosterAsset(new GLTFLoader(),'praetor',undefined,'standard');
 const hero=makeFoundryHero(T,asset),scene=new T.Scene(),actor=new T.Group();scene.background=new T.Color(0x18242e);scene.add(actor);actor.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig);
 scene.add(new T.HemisphereLight(0xc8dbff,0x837351,2.2));
 for(const [color,intensity,x,y,z] of [[0xffe6cf,3.4,4,5,3],[0x8fc5f9,1.7,-4,2,-3]]){const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);}
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x344653,roughness:1}));floor.rotation.x=-Math.PI/2;scene.add(floor);
 const grid=new T.GridHelper(20,20,0x62747c,0x43515a);grid.position.y=.002;scene.add(grid);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(width,height,false);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;
 const camera=new T.OrthographicCamera(-1.62,1.62,1.62*height/width,-1.62*height/width,.1,30);
 function select(weapon,gesture,angle){
  pose.equip(weapon);const gait=makeGait(),state={x:0,z:0,heading:0};gait.reset(state);
  const p=samples.get(gesture)??neutral,art=controller?.sample(p,weapon),view=art?.view??p;
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({time:.61,grounded:true,move:0,phase:gait.data.stride,strideBalance:true});
  applyIdleArt(hero.rig,view);
  const crouch=applyGroundedArt(hero.rig,gait.data,view),stanceY=solve(gait.data,state.heading,crouch)??0;
  pose.draw({time:.61,move:0,stanceY,leanX:art?.leanX??0,leanZ:art?.leanZ??0,idleLeanY:art?.leanY??0,armedIdle:art});
  camera.position.set(Math.sin(angle)*5,3.25,Math.cos(angle)*5);camera.lookAt(0,1.26,.09);
  renderer.render(scene,camera);return renderer.domElement;
 }
 return sets[prefix]={select};
}
window.sheet=async (weapon,lockedMode=false)=>{

 const before=await get('before'),after=await get('after');panel.width=width*points.length;panel.height=(height+header)*4;
 ctx.fillStyle='#17212b';ctx.fillRect(0,0,panel.width,panel.height);
 for(const [row,[api,label,angle]] of [[before,'Old front',.60],[after,'New front',.60],[before,'Old reverse',-.85],[after,'New reverse',-.85]].entries()){
  for(const [col,[name,gesture]] of points.entries()){
   const x=col*width,y=row*(height+header);ctx.fillStyle='#d7e3e7';ctx.font='15px system-ui';ctx.fillText(label+' • '+name,x+7,y+17);
   ctx.drawImage(api.select(weapon,gesture,angle),x,y+header,width,height);
  }
 }
};
`;
(async()=>{await mkdir(out,{recursive:true});const server=createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html'}).end('<!DOCTYPE html><meta charset=utf-8><body style="margin:0"><canvas id=sheet></canvas><script type=module>'+script+'</script>');return;}
 const [,p,...parts]=u.pathname.split('/');if(!Object.hasOwn(dir,p))throw Error('Invalid path');const root=dir[p],f=resolve(root,...parts);if(!f.startsWith(root+sep))throw Error('Invalid path');
 const mime={'.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
 res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f));}catch{res.writeHead(404).end('Missing');}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const lockedMode=true;
 const page=await browser.newPage({viewport:{width:lockedMode?1320:990,height:1300},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof window.sheet==='function');
 for(const weapon of ['rivet','anvil','survey','weavers','aegis']){await page.evaluate(([w,locked])=>window.sheet(w,locked),[weapon,lockedMode]);const png=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));await writeFile(resolve(out,weapon+'-idle.png'),Buffer.from(png.split(',')[1],'base64'));console.log(weapon+' idle sheet');}if(errors.length)throw Error(errors.join('\n'));}
 finally{await browser?.close();server.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
