// Actual game environment/rendering, controlled visual roll phase only.
// Browser route instrumentation keeps software renderer jobs bounded; no
// production source edits and no gameplay timing/physical-device claim.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {stat,createReadStream,readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const require=createRequire(import.meta.url),{chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const out=resolve(process.argv[2]||'/tmp/iron-roll-context-r4b');await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{
 const root=resolve('dist'),raw=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+(raw==='/'?'/index.html':raw));
 if(!path.startsWith(root+sep))return res.writeHead(403).end();
 stat(path,(err,entry)=>{if(err||!entry.isFile())return res.writeHead(404).end();const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});createReadStream(path).pipe(res);});
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1, reducedMotion:'no-preference'});
 page.setDefaultTimeout(180000);
 const errors=[],responses=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text())});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))responses.push([r.status(),r.url()]);});
 const raw=readFileSync('dist/game.js','utf8');let source=raw;
 function one(a,b){assert.equal(source.split(a).length,2,'expected exact one QA hook');source=source.replace(a,b);}
 one("powerPreference:'high-performance'","preserveDrawingBuffer:true,powerPreference:'high-performance'");
 one(" const r=state.rollTime===null?null:rollPose(state.rollTime,state.rollSpec);"," const qaRoll=window.__qaVisualRoll; if(Number.isFinite(window.__qaYaw))cameraYaw=window.__qaYaw;\n const r=qaRoll?rollPose(ROLL.duration*qaRoll.u,DIRECTIONAL_ROLLS[qaRoll.direction][qaRoll.variant]):state.rollTime===null?null:rollPose(state.rollTime,state.rollSpec);");
 one("const deltaYaw=Math.atan2(state.rollX,state.rollZ)-actualHeading;","const deltaYaw=qaRoll?({forward:0,back:Math.PI,left:Math.PI/2,right:-Math.PI/2})[qaRoll.direction]:Math.atan2(state.rollX,state.rollZ)-actualHeading;");
 const sky=/ sky\.update\(visualTime,eye,state,\{[^;]+\);/;assert(sky.test(source));source=source.replace(sky,m=>' const qaCompose=!loading.hidden||window.__qaForceComposite;\n if(qaCompose)'+m.trim());
 one(" silhouette.renderMask(renderer,eye);\n renderer.render(world,eye);"," if(qaCompose){silhouette.renderMask(renderer,eye);renderer.render(world,eye);window.__qaFrameData={weapon:lab.weapon,phase:qaRoll?.u??null,direction:qaRoll?.direction??null,programs:renderer.info.programs.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};window.__qaForceComposite=false;}");
 await page.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:source}));
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
 await page.locator('#loading').waitFor({state:'hidden'});console.log('actual context booted',await page.locator('#view').evaluate(e=>({...e.dataset})));
 await page.locator('#audit').tap();
 await page.locator('#debugVisuals').tap();
 const zoom=page.locator('#cameraZoom');await zoom.focus();await zoom.press('End');
 assert.equal(await zoom.inputValue(),'145');await page.locator('#close').tap();
 const records=[];
 async function equip(id){
  await page.locator('#audit').tap();await page.locator('#debugCombat').tap();await page.locator('#equipWeapon').selectOption(id);await page.locator('#close').tap();
  await page.waitForFunction(id=>document.querySelector('#view').dataset.weapon===id,id);
 }
 async function capture(id,label,u,yaw=.785){
  await page.evaluate(({u,yaw})=>{window.__qaYaw=yaw;window.__qaVisualRoll=u===null?null:{u,direction:'forward',variant:1};window.__qaForceComposite=true;},{u,yaw});
  await page.waitForFunction(({id,u})=>window.__qaForceComposite===false&&window.__qaFrameData?.weapon===id&&window.__qaFrameData.phase===u,{id,u});
  const frame=await page.evaluate(()=>({data:window.__qaFrameData,png:document.querySelector('#view').toDataURL('image/png')}));
  await writeFile(resolve(out,id+'-'+label+'.png'),Buffer.from(frame.png.split(',')[1],'base64'));records.push({...frame.data,label,yaw});console.log(id,label,frame.data);
 }
 await equip('anvil');await capture('anvil','ready',null);await capture('anvil','docked',.35);
 await equip('survey');await capture('survey','ready',null);await capture('survey','docked',.35);
 await equip('aegis');await capture('aegis','ready',null,-2.356);await capture('aegis','entry-hidden',.045,-2.356);await capture('aegis','docked',.16);
 assert.deepEqual(errors,[]);assert.deepEqual(responses,[]);
 await writeFile(resolve(out,'context-frames.json'),JSON.stringify({controlledVisualPhase:true,viewport:{width:390,height:844,zoom:145},softwareRenderer:true,records},null,2));
 console.log('actual context controlled visual phases captured; no page errors. Gameplay simulation not modified by visual sampling.');
}finally{await browser?.close();server.close();}
