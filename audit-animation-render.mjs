// Offline pose sheets using the production GLB loader, movement layers, attack
// paths and hand solver; Chromium/SwiftShader screenshots, not device FPS.
// Usage: PLAYWRIGHT_ROOT=... node audit-animation-render.mjs <baseline repo> <output dir> [action ...]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile, mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const old=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'/tmp/iron-animation-sheets');
const root=resolve(fileURLToPath(new URL('.',import.meta.url))), requested=process.argv.slice(4);
let script=String.raw`
const panel=document.querySelector('#sheet'),ctx=panel.getContext('2d');
const status=document.querySelector('#status');
const width=220,height=220,header=30;
const sets={};
async function get(prefix){
 if(sets[prefix])return sets[prefix];
 const mod=f=>import('/'+prefix+'/'+f);
 const T=await mod('vendor/three.module.min.js'),{readRosterAsset}=await mod('roster-assets.js');
 const {GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js');
 const {makeFoundryHero}=await mod('roster-runtime.js');
 const {createArmament,poseArmamentDetail}=await mod('combat-art.js'),{makeCombatPose}=await mod('combat-pose.js');
 const {sampleForgeStance}=await mod('forge-stance.js'),{makeForgeFootwork}=await mod('forge-footwork.js');
 const {makeGait,buildFootIK}=await mod('foot-gait.js'),{FORGE_MOVES}=await mod('forge-moves.js');
 const support=(await mod('forge-support-balance.js').catch(()=>({}))).applyForgeSupportBalance;
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',undefined,'standard');
 const hero=makeFoundryHero(T,asset),scene=new T.Scene(),actor=new T.Group();
 scene.background=new T.Color(0x18242e);
 scene.add(actor);actor.add(hero.group);
 const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig);
 const hemi=new T.HemisphereLight(0xc8dbff,0x837351,2.2);scene.add(hemi);
 for(const [color,intensity,x,y,z] of [[0xffe6cf,3.4,4,5,3],[0x8fc5f9,1.7,-4,2,-3]]){
  const light=new T.DirectionalLight(color,intensity); light.position.set(x,y,z);scene.add(light);
 }
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x344653,roughness:1}));
 floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
 const grid=new T.GridHelper(20,20,0x62747c,0x43515a);grid.position.y=.002;scene.add(grid);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(width,height,false);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 const camera=new T.OrthographicCamera(-1.8,1.8,1.8,-1.8,.1,30);
 const items=Object.values(FORGE_MOVES).flat();
 function frameAt(move,t){
  if(t<0||t>=move.duration)return null;
  if(t<move.windup)return {move,t,phase:'windup',phaseProgress:t/move.windup,yaw:0};
  if(t<move.windup+move.active)return {move,t,phase:'active',phaseProgress:(t-move.windup)/move.active,yaw:0};
  return {move,t,phase:'recovery',phaseProgress:(t-move.windup-move.active)/move.recovery,yaw:0};
 }
 let seqAction=null,seqTime=-Infinity,seqGait=null,seqFoot=null,seqSt=null;
 function select(action,t,angle,sequential=false){
  const move=items.find(m=>m.action===action);
  if(!move)throw Error('unknown '+action);
  let gait,foot,st,times=[];
  if(sequential){
   if(seqAction!==action||t<seqTime-1e-8){
    pose.equip(move.id);seqAction=action;seqTime=-Infinity;seqGait=makeGait();seqFoot=makeForgeFootwork();seqSt={x:0,z:0,crouch:0};seqGait.reset({x:0,z:0,heading:0});
   }
   gait=seqGait;foot=seqFoot;st=seqSt;
   if(t>seqTime+1e-8){const first=Number.isFinite(seqTime)?Math.round(seqTime*60)+1:Math.round(t*60);for(let i=first;i<=Math.round(t*60);i++)times.push(i/60);seqTime=t;}
  }else{
   pose.equip(move.id);gait=makeGait();foot=makeForgeFootwork();gait.reset({x:0,z:0,heading:0});st={x:0,z:0,crouch:0};
   const n=Math.max(1,Math.ceil(Math.max(0,t)*60));for(let i=0;i<=n;i++)times.push(t<0?t:i===n?t:Math.max(0,i/60));
  }
  for(const time of times){
   const f=frameAt(move,time);
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;
   hero.pose({time:.4+time,grounded:true,move:0,strideBalance:!f});
   const authored=hero.rig.hips.position.y;
   const brace=sampleForgeStance(f,st,true);
   const stanceTurn=brace?(st.turn??0):0;
   if(brace){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;}
   const g=foot.sample(brace?f:null,gait.data,0,1/60);
   if(brace&&f.phase!=='active'&&support?.(st,g,0,0,0,f)){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;}
   let y=solve(g,0,st.crouch)??0;
   if(brace){const p=f.phaseProgress,u=p*p*(3-2*p);const env=f.phase==='windup'?u:f.phase==='active'?1:1-u;y+=(hero.rig.hips.position.y-authored-y)*env;}
   pose.draw({frame:f,time:.4+time,move:0,stanceX:st.x,stanceY:y,stanceZ:st.z,stanceTurn,authoredMotion:true,carryPhase:0,carrySupport:0,carryLoad:0});
  }
  camera.position.set(Math.sin(angle)*5,3.6,Math.cos(angle)*5);camera.lookAt(0,1.35,.12);
  renderer.render(scene,camera);return renderer.domElement;
 }
 return sets[prefix]={select,items,renderer};
}
window.makeSheet=async action=>{
 const b=await get('before'),a=await get('after'),m=a.items.find(v=>v.action===action);
 const c=(m.hitWindows?.[0]??[m.contactFrom,m.contactTo]);
 const points=[['Ready',-.02],['Load',m.windup*.94],['Contact',m.windup+m.active*(c[0]+c[1])*.5],['Follow',m.windup+m.active*.96],['Release',m.windup+m.active+m.recovery*.48]];
 panel.width=width*points.length;panel.height=(height+header)*4;
 ctx.fillStyle='#17212b';ctx.fillRect(0,0,panel.width,panel.height);
 for(const [row,[api,label,angle]] of [[b,'Before front',Math.PI/5],[a,'After front',Math.PI/5],[b,'Before reverse',-Math.PI*.65],[a,'After reverse',-Math.PI*.65]].entries()){
  for(const [col,[phase,t]] of points.entries()){
   const x=col*width,y=row*(height+header);
   ctx.fillStyle='#c7d8dd';ctx.font='13px system-ui';ctx.fillText(label+' • '+phase,x+6,y+19);
   ctx.drawImage(api.select(action,t,angle),x,y+header,width,height);
  }
 }
 status.textContent=action+' • matched rig/camera/phase/light';return {name:action,frames:20};
};
window.listActions=async()=> (await get('after')).items.map(v=>v.action);
window.playbackCatalog=async()=> (await get('after')).items.map(v=>({action:v.action,name:v.name,duration:v.duration}));
window.makePlaybackFrame=async (action,t)=>{
 const before=await get('before'),after=await get('after'),m=after.items.find(v=>v.action===action);
 const left='Public baseline',right='Candidate',labels=[left,right],angles=window.playbackOneAngle?[Math.PI/5]:[Math.PI/5,-Math.PI*.65];
 panel.width=width*2;panel.height=(height+header)*angles.length+24;
 ctx.fillStyle='#17212b';ctx.fillRect(0,0,panel.width,panel.height);
 ctx.font='13px system-ui';ctx.fillStyle='#c7d8dd';ctx.fillText(m.name+' • '+Math.max(0,Math.min(m.duration,t)).toFixed(2)+' / '+m.duration.toFixed(2)+' seconds',7,17);
 for(const [row,angle] of angles.entries())for(const [col,api] of [before,after].entries()){
  const x=col*width,y=24+row*(height+header);
  ctx.fillStyle='#c7d8dd';ctx.fillText(labels[col]+' • '+(row?'reverse':'front'),x+6,y+19);
  ctx.drawImage(api.select(action,t,angle,true),x,y+header,width,height);
 }
 return panel.toDataURL('image/png').split(',')[1];
};
`;
if(process.env.IRON_PLAYBACK==='1'){if(process.env.IRON_PLAYBACK_ONE_ANGLE==='1')script='window.playbackOneAngle=true;'+script;const size=Math.round(Math.max(160,Math.min(400,Number(process.env.IRON_PLAYBACK_SIZE)||220)));script=script.replace('const width=220,height=220','const width='+size+',height='+size);}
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
 const page=await browser.newPage({viewport:{width:1100,height:1030},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>typeof window.listActions==='function');
 const actions=requested.length?requested:await page.evaluate(()=>window.listActions());
 if(process.env.IRON_PLAYBACK==='1'){
  const catalog=await page.evaluate(()=>window.playbackCatalog()),fps=Number(process.env.IRON_PLAYBACK_FPS)||30;
  const tempo=Number(process.env.IRON_PLAYBACK_TEMPO)||1;let frame=0;const manifest=[];
  if(!(tempo>0&&tempo<=1.5))throw Error('Invalid review tempo');
  for(const action of actions){
   const spec=catalog.find(v=>v.action===action);if(!spec)throw Error('unknown '+action);
   const start=frame;
   // Native wall duration at the stated simulation tempo. Each visible frame
   // samples a real 60Hz authored tick (no interpolated video frames).
   for(let i=-Math.round(.18*fps);i<=Math.ceil((spec.duration/tempo+.15)*fps);i++){
    const t=Math.floor(i/fps*tempo*60+1e-8)/60;
    const data=await page.evaluate(({action,t})=>window.makePlaybackFrame(action,t),{action,t});
    await writeFile(resolve(out,String(frame++).padStart(5,'0')+'.png'),Buffer.from(data,'base64'));
   }
   const row={action,duration:spec.duration,wallDuration:spec.duration/tempo,tempo,fps,start,count:frame-start};manifest.push(row);console.log(JSON.stringify(row));
   // Save complete action checkpoints so long software-rendered reviews can
   // be split across runs without losing the actual timing evidence.
   await writeFile(resolve(out,'playback-manifest.json'),JSON.stringify({reference:process.env.IRON_REFERENCE_REVISION??'unspecified reference',candidate:process.env.IRON_SOURCE_REVISION??'working candidate',fps,tempo,oneAngle:process.env.IRON_PLAYBACK_ONE_ANGLE==='1',frames:frame,actions:manifest},null,2));
  }
 }else for(const action of actions){
  const result=await page.evaluate(a=>window.makeSheet(a),action);
  await page.locator('#sheet').screenshot({path:resolve(out,action+'.png'),timeout:60000});
  console.log(JSON.stringify(result));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();server.close();}
