// Matched 30Hz target-turn cancellation pose sheets using actual motion,
// combat core, visual turnover and GLB rig. Chromium/SwiftShader, not device FPS.
// PLAYWRIGHT_ROOT=... BROWSER_BINARY=... node audit-gait-turnover-render.mjs <baseline repo> <output dir> [action ...]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const old=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'/tmp/iron-gait-turnovers');
const root=resolve(fileURLToPath(new URL('.',import.meta.url))), requested=process.argv.slice(4);
const script=String.raw`
const panel=document.querySelector('#sheet'),ctx=panel.getContext('2d');const status=document.querySelector('#status');
const width=230,height=230,header=30,sets={};
async function get(prefix){
 if(sets[prefix])return sets[prefix];
 const mod=f=>import('/'+prefix+'/'+f);
 const T=await mod('vendor/three.module.min.js'),{readRosterAsset}=await mod('roster-assets.js'),{GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {makeGait,buildFootIK,applyGroundedArt}=await mod('foot-gait.js'),{createState,step}=await mod('motion.js');
 const {makeForgeFootwork}=await mod('forge-footwork.js'),{FORGE_MOVES}=await mod('forge-moves.js'),{createCombatant,startAttack,cancelAttack,advanceCombat}=await mod('combat-core.js'),{sampleForgeStance}=await mod('forge-stance.js'),{armamentPhysics}=await mod('forge-physics.js');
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
  default:return{x:Math.sign(Math.cos(t*4)),z:0,faceYaw:Math.sin(t*2)*Math.PI*.65};
 }}
 const solve=buildFootIK(T,hero.rig);
 function select(name,end,angle){
  const s=createState(),g=makeGait(),footwork=makeForgeFootwork(),actorState=createCombatant('p');s.x=s.z=0;g.reset(s);
  const move=Object.values(FORGE_MOVES).flat().find(m=>m.action===name),stance={x:0,z:0,crouch:0};
  startAttack(actorState,move,0);let accum=0,time=0,current=null,visual=null,heading=0;
  for(let i=0;i<=end;i++){
   accum+=1/30*1.25;
   while(accum>=1/60-1e-9){
    accum-=1/60;time+=1/60;
    if(actorState.attack&&time>=move.windup*.66){cancelAttack(actorState);current=null;}
    const freedom=actorState.attack?(current?.phase==='recovery'?.38:.12)*(1-armamentPhysics(move.id).mass*.21):1;
    const input=time>=move.windup*.45?{x:.8*freedom,z:.6*freedom}:{x:0,z:0};
    const bearing=time>=move.windup*.75?Math.PI:0,x=s.x,z=s.z;step(s,{...input,faceYaw:bearing},1/60,17);g.step(s,1/60,s.x-x,s.z-z);current=advanceCombat(actorState,1/60);
   }
   heading=current?.yaw??s.heading;actor.position.set(s.x,0,s.z);actor.rotation.y=heading;
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:g.data.stride,move:g.data.move,time:i/30,strideBalance:!current});
   const crouch=current?0:applyGroundedArt(hero.rig,g.data),braced=sampleForgeStance(current,stance);
   if(braced){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
   visual=footwork.sample(braced?current:null,g.data,heading,1/30);
   solve(visual,heading,stance.crouch+crouch);
  }
  actor.updateWorldMatrix(true,true);let error=0;
  for(let i=0;i<2;i++){const f=visual.feet[i],l=hero.rig.legs.find(l=>l.s===f.side);targets[i].position.set(f.x,.163+f.y,f.z);l.ankle.getWorldPosition(point);ankles[i].position.copy(point);error=Math.max(error,point.distanceTo(targets[i].position));}
  camera.position.set(s.x+Math.sin(angle)*5,2.7,s.z+Math.cos(angle)*5);camera.lookAt(s.x,.95,s.z);
  renderer.render(scene,camera);return {canvas:renderer.domElement,error};
 }
 return sets[prefix]={select,renderer};
}
window.makeSheet=async name=>{
 const old=await get('before'),candidate=await get('after'),center=name==='anvil-upper'?13:name==='survey-rake'?15:10,frames=[center-4,center-2,center,center+2,center+4];
 panel.width=width*frames.length;panel.height=(height+header)*4;ctx.fillStyle='#17212b';ctx.fillRect(0,0,panel.width,panel.height);
 for(const [row,[api,label,angle]] of [[old,'Before front',Math.PI/5],[candidate,'After front',Math.PI/5],[old,'Before side',-Math.PI*.55],[candidate,'After side',-Math.PI*.55]].entries()){
  for(const [col,i] of frames.entries()){
   const x=col*width,y=row*(height+header),pose=api.select(name,i,angle);
   ctx.fillStyle='#c7d8dd';ctx.font='13px system-ui';ctx.fillText(label+' • '+i+' • '+(pose.error*100).toFixed(1)+' cm',x+6,y+19);
   ctx.drawImage(pose.canvas,x,y+header,width,height);
  }
 }
 status.textContent=name+' • diagnostic green target / orange realized ankle • matched actual root';return {name,frames:20};
};
window.listActions=async()=>['anvil-upper','survey-rake','aegis-drop'];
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
  const result=await page.evaluate(a=>window.makeSheet(a),action);
  await page.locator('#sheet').screenshot({path:resolve(out,action+'.png'),timeout:60000});
  console.log(JSON.stringify(result));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();server.close();}
