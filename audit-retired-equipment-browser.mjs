// Actual game entry in a phone-sized browser. Unlike the CPU integration
// fixture this exercises real lazy packets and localStorage on page reload.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url);
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const requests=[];
const server=createServer(async(req,res)=>{
 try{
  const raw=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+(raw==='/'?'/index.html':raw));
  if(!path.startsWith(root+sep))throw Error('path');
  requests.push(raw);res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(await readFile(path));
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const engine=process.env.BROWSER_ENGINE||'chromium';
let browser;
try{
 browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(120000);
 await page.addInitScript(()=>{if(!localStorage.getItem('iron-arena-art-settings'))localStorage.setItem('iron-arena-art-settings',JSON.stringify({equipment:'rivet',protocolId:'shell',quality:'steady',filmEffects:false}));});
 const base='http://127.0.0.1:'+server.address().port;
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 const equipped=id=>page.waitForFunction(id=>document.getElementById('view').dataset.equipment===id,id);
 const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iron-arena-art-settings')));
 await page.goto(base);await page.locator('#loading').waitFor({state:'hidden'});await equipped('sunken-crown');
 const options=await page.locator('#equipWeapon option').evaluateAll(opts=>opts.map(o=>o.value));
 assert.deepEqual(options,ARSENAL.map(a=>a.id));assert.equal((await prefs()).equipment,'sunken-crown');
 assert.equal(await page.locator('#protocolSelect').inputValue(),'shell');
 assert.deepEqual([...new Set(requests.filter(p=>p.includes('/arsenal-models/')))],['/arsenal-models/blades/sunken-crown.json']);
 await click('practice');await click('mode-rail');await equipped('lantern-glaive');
 assert.equal((await prefs()).equipment,'sunken-crown');
 assert.equal(await page.locator('#protocolSelect').inputValue(),'shell');
 await click('practice');await click('mode-combat');await equipped('sunken-crown');
 await click('audit');await click('debugCombat');await page.locator('#equipWeapon').selectOption('ashglass-crescent');
 await equipped('ashglass-crescent'); // UI displays committed choice before reload.
 await page.reload();await page.locator('#loading').waitFor({state:'hidden'});await equipped('ashglass-crescent');
 assert.equal((await prefs()).equipment,'ashglass-crescent');
 await click('audit');await click('debugCombat');await click('inspectWeapon');
 await page.waitForFunction(()=>document.getElementById('modelName').textContent==='Ashglass Crescent');await click('modelPrev');
 await page.waitForFunction(()=>document.getElementById('modelName').textContent==='Sunken Crown');await click('modelPrev');
 await page.waitForFunction(()=>document.getElementById('modelName').textContent==='Thunder Reliquary');
 await click('modelExit');assert.equal((await prefs()).equipment,'ashglass-crescent');
 assert.deepEqual(errors,[]);
 console.log('PASS actual mobile-width entry, legacy preference migration, 15 equipment entries, rail restored prior relic without overwriting its protocol, selection persisted, Armory wraps only the new roster.');
}finally{await browser?.close();server.close();}
