// Browser interaction + actual rendered checkpoints on phone-width software
// Chromium/WebKit. This fixture is not included in dist or public game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/arsenal-browser');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const raw=new URL(req.url,'http://localhost').pathname,rel=raw==='/'?'/index.html':raw,path=resolve(root,'.'+rel);if(!path.startsWith(root+sep))throw Error('path');let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data=data.replace('if(preview){\n  const rate=', 'if(preview){\n  if(window.qaFreezePreviewAt&&preview.protocol.pending&&1-preview.protocol.pending.left/ALL_SPELLS[preview.protocol.pending.id].windup>=window.qaFreezePreviewAt)return;\n  const rate=');
  data+=`\nwindow.qaArsenal=()=>{const prop=weaponPose.traceProp(),other=weaponPose.traceProp(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,model:armoryIndex,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,previewProgress:armoryMotion.cast?.protocol.pending?1-armoryMotion.cast.protocol.pending.left/ALL_SPELLS[armoryMotion.cast.protocol.pending.id].windup:null,residency:weaponPose.residencyStats(),mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,hp:combatant.hp,reserve:state.stamina,attack:combatant.attack?.spec?.action??null,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,cooldown:protocol.cooldown,roll:state.rollTime,mode:practice.mode,resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};`;
 }
 res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});const errors=[],conceptRequests=[],assetRequests=[];page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||String(e));errors.push(e.stack||String(e));});page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>{if(r.url().includes('/arsenal/concepts/'))conceptRequests.push(r.url().split('/').at(-1));if(r.url().includes('/arsenal-textures/')||r.url().includes('/arsenal/materials/')||r.url().includes('/arsenal-models/'))assetRequests.push(r.url().split('/').at(-1));});page.setDefaultTimeout(120000);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});
 assert.equal(conceptRequests.length,0);assert(assetRequests.length>0&&assetRequests.every(name=>name.startsWith('sunken-crown')),'only current default relic may fetch at startup');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id),select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArsenal());
 const waitMounted=id=>page.waitForFunction(id=>window.qaArsenal().mounted===id,id);
 const composite=async name=>{await page.evaluate(()=>window.qaForceComposite=true);await page.waitForFunction(()=>window.qaForceComposite===false);if(name&&process.env.IRON_BROWSER_NO_SCREENSHOT!=='1')await page.screenshot({path:resolve(out,engine+'-'+name+'.png'),animations:'disabled'});return status();};
 const openReport=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');await click('debugCombat');};
 const closeReport=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 if(process.env.IRON_BROWSER_STEADY==='1'){await openReport();await click('debugSystem');await select('quality','steady');await closeReport();}
 await click('practice');await click('mode-combat');await page.waitForFunction(()=>window.qaArsenal().mode==='combat');
 const results=[],cycles=[];let expectedConcepts=0;const maxCycles=process.env.IRON_BROWSER_ONE_CYCLE==='1'?1:2;
 for(let cycle=0;cycle<maxCycles;cycle++){
  for(const item of ARSENAL){
   await openReport();await select('equipWeapon',item.id);await page.waitForFunction(id=>window.qaArsenal().equipment===id,item.id);
   if(cycle===0){assert.equal(await page.locator('#recordName').textContent(),item.name);assert.equal(await page.locator('#recordConcept').evaluate(e=>e.hidden),!item.concept);if(item.spells){assert.match(await page.locator('#equipNote').textContent(),/Cast-only focus/);assert(await page.locator('#forgeCharge').isDisabled());}else assert(!await page.locator('#forgeCharge').isDisabled());}
   await closeReport();await waitMounted(item.id);
   if(cycle===0){const row=await composite(item.id+'-field');assert.equal(row.equipment,item.id);assert.equal(row.family,item.family);assert.equal(row.mounted,item.id);assert.equal(row.offhand,item.family==='weavers'?item.id:null);results.push({id:item.id,family:item.family,resources:row.resources,draws:row.draws,triangles:row.triangles});console.error('equipped',item.id,row.resources);}
   else {await composite();console.error('cycled',item.id);}
  }
  // Return to same current relic and let shared resource caches settle identically.
  await openReport();await select('equipWeapon','sunken-crown');await page.waitForFunction(()=>window.qaArsenal().equipment==='sunken-crown');await closeReport();await waitMounted('sunken-crown');await composite();cycles.push((await status()).resources);
 }
 assert.equal(conceptRequests.length,0,'unopened artwork cannot load at startup or select');
 if(maxCycles>1)assert.deepEqual(cycles[1],cycles[0],'full 15-item second cycle must not allocate more GPU geometries/textures/materials/programs');console.error('cycles',JSON.stringify(cycles));
 // Equipment and family remain distinct throughout actual armory preview. Art only loads on toggle.
 await openReport();await select('equipWeapon','sunken-crown');await page.waitForFunction(()=>window.qaArsenal().equipment==='sunken-crown');await page.locator('#armoryRecord').evaluate(e=>e.open=true);await page.locator('#recordConcept').evaluate(e=>e.open=true);expectedConcepts++;
 await page.waitForFunction(()=>document.getElementById('recordConceptImage').complete&&document.getElementById('recordConceptImage').naturalWidth>0);assert.equal(conceptRequests.length,expectedConcepts);
 await click('inspectWeapon');await page.waitForFunction(()=>window.qaArsenal().preview==='sunken-crown');
 for(const item of ARSENAL){
  await page.waitForFunction(id=>window.qaArsenal().preview===id,item.id);await waitMounted(item.id);assert.equal(await page.locator('#modelName').textContent(),item.name);
  assert.equal(await page.locator('#playSwing').evaluate(e=>e.hidden),false);if(item.spells){const before=await status();await page.evaluate(()=>window.qaFreezePreviewAt=.6);await click('playSwing');await page.waitForFunction(()=>window.qaArsenal().previewProgress>=.6);await composite(item.id+'-armory-cast');await page.evaluate(()=>window.qaFreezePreviewAt=null);await page.waitForFunction(()=>!window.qaArsenal().previewBusy);const after=await status();assert.equal(after.reserve,before.reserve);assert.equal(after.cooldown,before.cooldown);assert.equal(after.attack,before.attack);}
  if(item.id==='sunken-crown'){assert.equal(await page.locator('#armoryConcept').evaluate(e=>e.hidden),false);await click('armoryConcept');await page.waitForFunction(()=>document.getElementById('armoryConceptDialog').open&&document.getElementById('armoryConceptImage').complete&&document.getElementById('armoryConceptImage').naturalWidth>0);await click('armoryConceptClose');assert(!await page.locator('#armoryConceptDialog').evaluate(e=>e.open));}
  await composite(item.id+'-armory');console.error('armory',item.id);await click('modelNext');
 }
 await click('modelExit');await closeReport();await waitMounted('sunken-crown');assert.equal((await status()).equipment,'sunken-crown');
 // Reset preserves selected custom prop; roll restores same mounted prop.
 await page.keyboard.press('KeyR');await waitMounted('sunken-crown');await page.locator('#roll').tap();await page.waitForFunction(()=>window.qaArsenal().roll!==null);await page.waitForFunction(()=>window.qaArsenal().roll===null);await waitMounted('sunken-crown');
 // Actual focus shortcut handler via keyboard/touch. No physical attack starts.
 for(const item of ARSENAL.filter(x=>x.spells)){
  await openReport();await select('equipWeapon',item.id);await closeReport();await waitMounted(item.id);
  await page.keyboard.press('KeyR');await waitMounted(item.id);
  // Select slot that doesn't require a lock to test cast-only path in empty lab.
  const n=item.spells.findIndex(x=>['sparks','halo','shell','waltz'].includes(x));assert(n>=0);
  const id=['attack','attackAlt1','attackAlt2'][n];await page.locator('#'+id).tap();
  await page.waitForFunction(x=>window.qaArsenal().pending===x||window.qaArsenal().aoe===x||window.qaArsenal().cooldown>0,item.spells[n]);
  assert.equal((await status()).attack,null);await page.waitForFunction(()=>window.qaArsenal().cooldown>0);await composite(item.id+'-cast');
 }
 // All six spell choices available. New AoE effects cast and clear, old ones still selectable.
 await openReport();assert.equal(await page.locator('#protocolSelect option').count(),6);await select('equipWeapon','sunken-crown');await page.waitForFunction(()=>window.qaArsenal().equipment==='sunken-crown');
 for(const spell of ['sparks','waltz','halo']){
  await select('protocolSelect',spell);await closeReport();await page.keyboard.press('KeyR');await page.locator('#protocolCast').tap();
  await page.waitForFunction(id=>window.qaArsenal().aoe===id,spell);await composite('aoe-'+spell);await page.waitForFunction(()=>window.qaArsenal().aoe===null);await openReport();
 }
 for(const [width,height] of [[320,568],[390,844],[844,390]]){await page.setViewportSize({width,height});for(const id of ['equipWeapon','protocolSelect']){const r=await page.locator('#'+id).boundingBox();assert(r&&r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=width+.1);}}
 await closeReport();assert.deepEqual(errors,[]);const report={engine,results,cycles,conceptRequests,textureRequests:assetRequests.length};console.log(JSON.stringify(report,null,2));
}finally{await browser?.close();server.close();}
