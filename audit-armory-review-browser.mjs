// Actual phone-sized browser control and renderer audit (not physical iPhone).
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/iron-armory-browser');
await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{
 try{const name=new URL(req.url,'http://127.0.0.1').pathname,path=resolve(root,'.'+(name==='/'?'/index.html':name));if(!path.startsWith(root+sep))throw Error('path');
 let data=await readFile(path);
 if(path.endsWith('/game.js')){
  // Skip repeated expensive software rasterization, but retain every real scene update and on-demand captures.
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data+="\nwindow.qaArmoryState=()=>({mode:armoryIndex,frame:armoryMotion.frame?.move?.action,variant:armoryMotion.frame?.presentationVariant,clock:armoryMotion.clock,hp:combatant.hp,weapon:lab.weapon});";
 }
 res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(120000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('#loading').waitFor({state:'hidden',timeout:120000});
 // Fixture clicks through real event handlers; layout checks verify every hit target.
 await page.evaluate(()=>{document.getElementById('audit').click();document.getElementById('inspectWeapon').click();});
 await page.locator('#armoryPreviewOptions').waitFor({state:'visible'});
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  await page.setViewportSize({width,height});
  const result=await page.evaluate(()=>{
   const ids=['modelPrev','modelNext','playSwing','replaySwing','previewVariation','previewRate','modelExit'];
   return ids.map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{id,x:r.x,y:r.y,w:r.width,h:r.height,hit:e===hit||e.contains(hit)};});
  });
  for(const r of result){assert(r.x>=0&&r.y>=0&&r.x+r.w<=width+.1&&r.y+r.h<=height+.1,JSON.stringify(r));assert(r.w>=44&&r.h>=44,JSON.stringify(r));assert(r.hit,JSON.stringify(r));}
  await page.evaluate(()=>window.qaForceComposite=true);await page.waitForFunction(()=>window.qaForceComposite===false);
  await page.screenshot({path:resolve(out,width+'x'+height+'.png'),animations:'disabled'});
  console.log(width,height,result);
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('#previewVariation').selectOption('2');await page.locator('#previewRate').selectOption('0.5');
 const prior=await page.evaluate(()=>window.qaArmoryState());
 await page.locator('#playSwing').tap();await page.waitForFunction(()=>window.qaArmoryState().frame==='rivet-sweep');
 const playing=await page.evaluate(()=>window.qaArmoryState());assert.equal(playing.variant,2);
 await page.waitForFunction(()=>!window.qaArmoryState().frame);await page.locator('#replaySwing').tap();await page.waitForFunction(()=>window.qaArmoryState().frame==='rivet-sweep');
 await page.locator('#modelExit').tap();assert.equal((await page.evaluate(()=>window.qaArmoryState())).hp,prior.hp);
 assert.equal((await page.evaluate(()=>window.qaArmoryState())).weapon,prior.weapon);assert.deepEqual(errors,[]);
 console.log('PASS real Armory selection, current move replay, phone layout and unchanged gameplay state');
}finally{await browser?.close();server.close();}
