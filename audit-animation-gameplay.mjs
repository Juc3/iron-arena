// Matched actual game renderer and iPhone portrait viewport QA. The private
// test route freezes simulation and admits an explicit authored pose sequence;
// it does not modify production sources or claim human/physical iPhone testing.
// Usage: PLAYWRIGHT_ROOT=playwright BROWSER_BINARY=/path/to/chromium node audit-animation-gameplay.mjs <baseline repo> <output dir> [action...]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const candidate=resolve(fileURLToPath(new URL('.',import.meta.url))),baseline=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'/tmp/iron-gameplay-motion');
const wanted=process.argv.slice(4);
const all=['rivet-sweep','rivet-cleave','rivet-return','anvil-drop','anvil-ram','anvil-upper','survey-thrust','survey-rake','survey-jab','weavers-cross','weavers-shear','weavers-double','aegis-shove','aegis-swipe','aegis-drop'];
const actions=wanted.length?wanted:all;
function instrument(source){
 const original=source;
 source=source.replace('function advance(){','function advance(){if(window.qaFreeze)return;');
 source=source.replace('requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;','requestAnimationFrame(render);if(document.hidden||graphicsPaused||(window.qaFreeze&&!window.qaPoseRequested))return;if(window.qaFreeze)window.qaPoseRequested=false;');
 source=source.replace('const dt=Math.min(.062,Math.max(0,ms/1000));elapsed+=dt;','const dt=window.qaFreeze?1/60:Math.min(.062,Math.max(0,ms/1000));if(window.qaFreeze)elapsed=1+Math.max(0,window.qaPoseTime??0);else elapsed+=dt;');
 source=source.replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaCompositeDone=(window.qaCompositeDone??0)+1;}if(window.qaFreeze)window.qaPoseDone=(window.qaPoseDone??0)+1;');
 source=source.replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m);
 source=source.replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
 if(source===original||!source.includes('window.qaCompositeDone'))throw Error('fixture route did not match renderer/advance');
 source+=`
window.qaAnimationFixture=({action,t,reset=false,composite=false,variant=0})=>{
 if(!gameplayReady)return null;
 window.qaFreeze=true;window.qaPoseRequested=true;window.qaPoseTime=t;
 const spec=Object.values(FORGE_MOVES).flat().find(m=>m.action===action);if(!spec)throw Error('missing action');
 if(lab.weapon!==spec.id)setWeapon(spec.id);
 if(reset){fieldFootwork.reset();gait.reset({x:state.x,z:state.z,heading:state.heading});lab.heroFrame=null;}
 if(t<0||t>=spec.duration)lab.heroFrame=null;else{
  const end=spec.windup+spec.active,phase=t<spec.windup?'windup':t<end?'active':'recovery';
  const phaseProgress=phase==='windup'?t/spec.windup:phase==='active'?(t-spec.windup)/spec.active:(t-end)/spec.recovery;
  lab.heroFrame={move:spec,t,phase,phaseProgress,yaw:state.heading,presentationVariant:variant};
 }
 lab.variant=variant;window.qaForceComposite=composite;
 return {duration:spec.duration,windup:spec.windup,active:spec.active,recovery:spec.recovery,contact:(spec.hitWindows?.[0]??[spec.contactFrom,spec.contactTo])};
};
`;
 return source;
}
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),[,revision,...tail]=u.pathname.split('/');
  if(!['before','after'].includes(revision))throw Error('invalid route');
  const dir=resolve(revision==='before'?baseline:candidate,'dist');
  const path=resolve(dir,...(tail.length&&tail[0]?tail:['index.html']));
  if(!path.startsWith(dir+sep))throw Error('outside checkout');
  const content=await readFile(path);
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(path.endsWith('/game.js')?instrument(content.toString('utf8')):content);
 }catch(e){res.writeHead(404).end('fixture unavailable');}
});
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const revision of (process.env.IRON_GAMEPLAY_REVISION?[process.env.IRON_GAMEPLAY_REVISION]:['before','after'])){
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+revision+'/');
  await page.locator('#loading').waitFor({state:'hidden',timeout:120000});
  await page.waitForFunction(()=>typeof window.qaAnimationFixture==='function');
  // Same visual settings via actual control handlers; no new gameplay claims.
  await page.evaluate(({zoom,quality})=>{const q=document.getElementById('quality');q.value=quality;q.dispatchEvent(new Event('change'));const z=document.getElementById('cameraZoom');z.value=String(zoom);z.dispatchEvent(new Event('input'));window.qaFreeze=true;},{zoom:Number(process.env.IRON_GAMEPLAY_ZOOM)||100,quality:process.env.IRON_GAMEPLAY_QUALITY||'steady'});
  const folder=resolve(out,revision);await mkdir(folder,{recursive:true});
  let total=0;
  for(const action of actions){
   const beforeReset=await page.evaluate(()=>window.qaPoseDone??0);const spec=await page.evaluate(a=>window.qaAnimationFixture({action:a,t:-.01,reset:true}),action);await page.waitForFunction(v=>(window.qaPoseDone??0)>v,beforeReset,{timeout:120000});
   const [first,last]=spec.contact;
   const keyFrames=[['ready',-.01],['load',spec.windup*.94],['contact',spec.windup+spec.active*(first+last)*.5],['follow',spec.windup+spec.active*.95],['release',spec.windup+spec.active+spec.recovery*.50]];
   let prior=0;
   async function sample(t,composite){
    if(t>0&&t>prior){
     // Feed every fixed simulation phase into the same actual game footwork,
     // rather than jumping straight to a pose that never planted its lead foot.
     for(let k=prior;k<t-1e-5;k+=1/60){
      const old=await page.evaluate(()=>window.qaPoseDone??0);await page.evaluate(({action,t})=>window.qaAnimationFixture({action,t}),{action,t:k});await page.waitForFunction(v=>(window.qaPoseDone??0)>v,old,{timeout:120000});
     }
    }
    const prev=await page.evaluate(()=>window.qaCompositeDone??0),done=await page.evaluate(()=>window.qaPoseDone??0);
    await page.evaluate(({action,t,composite})=>window.qaAnimationFixture({action,t,composite}),{action,t,composite});
    await page.waitForFunction(v=>(window.qaPoseDone??0)>v,done,{timeout:120000});
    if(composite){await page.waitForFunction(v=>(window.qaCompositeDone??0)>v,prev,{timeout:120000});}
    prior=Math.max(0,t);
   }
   for(const [label,t] of keyFrames){
    await sample(t,true);
    await page.screenshot({path:resolve(folder,action+'-'+label+'.png'),animations:'disabled',timeout:120000});
    total++;
   }
   console.log(revision,action,'matched 5 gameplay poses');
  }
  if(errors.length)throw Error(errors.join('\n'));
  console.log(revision,total,'actual 390×844 game renderer captures');
  await page.close();
 }
}finally{await browser?.close();server.close();}
