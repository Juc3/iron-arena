// Actual game-route smoke test and screenshots for all five Arcana focus
// models, using Chromium software GPU at iPhone dimensions. This audit
// instruments only the local fixture response, never production source.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARCANA_PROP_IDS} from './dist/arsenal-arcana.js';
const require=createRequire(import.meta.url),{chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const out=resolve(process.argv[2]||'/tmp/arcana-game');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const fail=process.env.IRON_ARCANA_FAIL_TEXTURES==='1',badResponses=[];
const server=createServer(async(req,res)=>{
 try{
  const raw=new URL(req.url,'http://127.0.0.1').pathname,rel=raw==='/'?'/index.html':raw,p=resolve(root,'.'+rel);
  if(!p.startsWith(root+sep))throw Error('invalid path');
  if(fail&&p.includes('/arsenal-textures/arcana/')){badResponses.push(raw);res.writeHead(404).end('deliberate offline texture');return;}
  let data=await readFile(p);
  if(p.endsWith('/game.js')){
   data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
   data+=`\nimport {arcanaTextureStatus as qaArcanaTextureStatus} from './arsenal-arcana.js';window.qaArcana=()=>{const prop=weaponPose.traceProp(),other=weaponPose.traceProp(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,reserve:state.stamina,cooldown:protocol.cooldown,attack:combatant.attack?.spec?.action??null,mode:practice.mode,textureStatus:qaArcanaTextureStatus(T),resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};`;
  }
  res.writeHead(200,{'content-type':mime[extname(p)]??'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/iron-qa-chrome/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
 page.setDefaultTimeout(120000);const errors=[],requests=[],responses=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon')){if(!(fail&&m.text().includes('404')))errors.push(m.text());}});
 page.on('request',r=>{if(r.url().includes('/arsenal-textures/arcana/'))requests.push(r.url().split('/').at(-1));});
 page.on('response',r=>{if(r.url().includes('/arsenal-textures/arcana/'))responses.push({name:r.url().split('/').at(-1),status:r.status()});else if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});assert.equal(requests.length,0,'Arcana textures must not load on baseline startup');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 const select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArcana());
 const composite=async name=>{await page.evaluate(()=>window.qaForceComposite=true);await page.waitForFunction(()=>window.qaForceComposite===false);if(name)await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});return status();};
 const open=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');};
 const close=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 const waitMounted=id=>page.waitForFunction(id=>window.qaArcana().mounted===id,id);
 await click('practice');await click('mode-combat');await page.waitForFunction(()=>window.qaArcana().mode==='combat');
 const rows=[],cycles=[];
 for(let cycle=0;cycle<(fail?1:2);cycle++){
  for(const id of ARCANA_PROP_IDS){
   await open();const t=Date.now();await select('equipWeapon',id);await close();await waitMounted(id);
   const mountedMs=Date.now()-t;await page.waitForFunction(()=>window.qaArcana().textureStatus.pending===0);const readyMs=Date.now()-t;
   let row=await composite(cycle?null:id+'-field');
   assert.equal(row.equipment,id);assert.equal(row.mounted,id);assert.equal(row.attack,null);
   if(!fail)assert.equal(row.textureStatus.failed,0);else assert(row.textureStatus.failed>0);
   if(!cycle){
    await open();await page.locator('#armoryRecord').evaluate(e=>e.open=true);await click('inspectWeapon');await page.waitForFunction(id=>window.qaArcana().preview===id,id);
    await waitMounted(id);const preview=await composite(id+'-armory');await click('playSwing');await page.waitForFunction(()=>window.qaArcana().previewBusy);const casting=await composite(id+'-armory-cast');await page.waitForFunction(()=>!window.qaArcana().previewBusy);
    const after=await status();assert.equal(after.reserve,preview.reserve);assert.equal(after.cooldown,preview.cooldown);
    await click('modelExit');await close();await waitMounted(id);
    rows.push({id,mountedMs,readyMs,field:row,preview,casting});
   }
  }
  await open();await select('equipWeapon','rivet');await close();await waitMounted('rivet');await composite();cycles.push((await status()).resources);
 }
 if(!fail)assert.deepEqual(cycles[0],cycles[1],'re-equip cycle must not grow GPU allocation count');
 assert.equal(requests.length,6,'One atlas and dedicated page atlas, lazy and cached');
 assert.deepEqual(errors,[]);
 const result={engine:'Chromium software GPU',phoneDimensions:[390,844],fallback:fail,requests,responses,badResponses,rows,cycles};
 await writeFile(resolve(out,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({requests,rows:rows.map(({id,mountedMs,readyMs,field})=>({id,mountedMs,readyMs,textureStatus:field.textureStatus})),cycles},null,2));
}finally{await browser?.close();server.close();}
