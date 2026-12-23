// Actual playable entry, software Chromium smoke for the Eclipse exterior.
// The only instrumentation pauses extra frame rendering between screenshots
// and supplies deterministic reachable camera/user positions for inspection.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const require=createRequire(import.meta.url),{chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const root=resolve('dist'),out=resolve(process.argv[2]||'/tmp/eclipse-horizon-browser');await mkdir(out,{recursive:true});
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.hdr':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{
 const rel=new URL(req.url,'http://localhost').pathname;
 const path=resolve(root,'.'+(rel==='/'?'/index.html':rel));if(!path.startsWith(root+sep))throw Error('path');
 let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false')
   .replace('requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;','requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;if(gameplayReady&&!window.eclipseCapture)return;')
   .replace('if(!gameplayReady){gameplayReady=true;accum=0;loading.hidden=true;}','if(!gameplayReady){gameplayReady=true;accum=0;loading.hidden=true;} window.eclipseCapture=false;');
  data+='\nwindow.eclipsePose=(a,weather)=>{state.x=Math.sin(a)*16;state.z=Math.cos(a)*16;cameraYaw=a;cameraManual=true;cameraZoom=80;viewSnap=true;changeSky(weather);window.eclipseCapture=true;};window.eclipseStats=()=>({horizon:horizon.audit,sky:skySelect.value,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,contextLost:renderer.getContext().isContextLost(),actor:[state.x,state.z]});';
 }
 res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
 await page.addInitScript(()=>localStorage.setItem('iron-arena-art-settings',JSON.stringify({quality:'steady',meshLevel:'base',maxGraphicsProfile:1,sky:'moonlit-night',art:'original',filmEffects:false})));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden',timeout:120000});
 for(const [i,a,weather] of [[1,0,'moonlit-night'],[2,Math.PI/2,'moonlit-night'],[3,Math.PI,'rain-squall']]){
  await page.evaluate(([a,w])=>window.eclipsePose(a,w),[a,weather]);
  await page.waitForFunction(()=>window.eclipseCapture===false,{},{timeout:120000});
  const stats=await page.evaluate(()=>window.eclipseStats());assert.equal(stats.sky,weather);assert(!stats.contextLost);assert(stats.horizon.furnaceWindows>=40);assert.equal(stats.horizon.collisions,0);
  await page.screenshot({path:resolve(out,'view'+i+'.png'),animations:'disabled'});console.log(JSON.stringify({i,weather,stats}));
 }
 assert.equal(errors.length,0,errors.join('\n'));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
