// Browser interaction + actual rendered checkpoints on phone-width software
// Chromium/WebKit. This fixture is not included in dist or public game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/arsenal-lazy-browser');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const raw=new URL(req.url,'http://localhost').pathname,rel=raw==='/'?'/index.html':raw,path=resolve(root,'.'+rel);if(!path.startsWith(root+sep))throw Error('path');let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data=data.replace('const effect=stepAllSpell(protocol,state,m,dtFixed,locked);','const effect=window.qaFreezeAoeAt&&protocol.aoe?.age>=window.qaFreezeAoeAt?null:stepAllSpell(protocol,state,m,dtFixed,locked);');
  data=data.replace('if(preview){\n  const rate=', 'if(preview){\n  if(window.qaFreezePreviewAt&&preview.protocol.pending&&1-preview.protocol.pending.left/ALL_SPELLS[preview.protocol.pending.id].windup>=window.qaFreezePreviewAt)return;\n  const rate=');
  data+=`\nwindow.qaArsenal=()=>{const prop=weaponPose.traceProp(),other=weaponPose.traceProp(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,model:armoryIndex,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,previewProgress:armoryMotion.cast?.protocol.pending?1-armoryMotion.cast.protocol.pending.left/ALL_SPELLS[armoryMotion.cast.protocol.pending.id].windup:null,equipmentPending:equipmentSelection.pending()?.id??null,armoryPending:armorySelection.pending()?.id??null,studio:armoryStudioOn,style:styles.stats().style,residency:weaponPose.residencyStats(),mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,hp:combatant.hp,reserve:state.stamina,attack:combatant.attack?.spec?.action??null,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,aoeAge:protocol.aoe?.age??null,cooldown:protocol.cooldown,roll:state.rollTime,mode:practice.mode,resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};
window.qaMaps=()=>{const prop=weaponPose.traceProp(),maps=[];prop?.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const slot of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap']){const tx=m[slot];if(tx?.isTexture){const im=tx.image;maps.push({id:tx.uuid,slot,w:im?.naturalWidth??im?.width??0,h:im?.naturalHeight??im?.height??0,ready:!!im&&(im.complete===undefined||im.complete)&&!!(im.naturalWidth??im.width),color:m.color?.getHex(),metal:m.metalness,rough:m.roughness});}}}});return maps;};`;
 }
 res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});const errors=[],conceptRequests=[],assetRequests=[];page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||String(e));errors.push(e.stack||String(e));});page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>{if(r.url().includes('/arsenal/concepts/'))conceptRequests.push(r.url().split('/').at(-1));if(r.url().includes('/arsenal-textures/'))assetRequests.push(r.url().split('/').at(-1));});page.setDefaultTimeout(120000);


 const packets=[],expectedFailures=[];await page.route('**/arsenal-models/arcana/*',async route=>{
  const url=route.request().url(),id=url.split('/').at(-1);packets.push(id);
  if(id.startsWith('glass-choir')||id.startsWith('sable-codex'))await new Promise(r=>setTimeout(r,800));
  if(id.startsWith('null-canticle')){expectedFailures.push(id);await route.fulfill({status:503,body:'offline test'});return;}
  await route.continue();
 });
 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});console.error('boot');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id),select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArsenal());
 const openReport=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');await click('debugCombat');};
 const closeReport=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 const waitEquip=id=>page.waitForFunction(id=>window.qaArsenal().equipment===id&&window.qaArsenal().mounted===id,id);
 const composite=async name=>{await page.evaluate(()=>window.qaForceComposite=true);await page.waitForFunction(()=>window.qaForceComposite===false);if(name)await page.screenshot({path:resolve(out,engine+'-'+name+'.png'),animations:'disabled'});return status();};
 assert.deepEqual(packets,[]);await click('practice');await click('mode-combat');await openReport();
 await select('equipWeapon','oathglass-rapier');await waitEquip('oathglass-rapier');assert.equal(await page.locator('#recordName').textContent(),'Oathglass Rapier');console.error('oathglass select repaired');
 await select('equipWeapon','glass-choir');assert.equal((await status()).equipment,'oathglass-rapier');assert.equal((await status()).equipmentPending,'glass-choir');
 await select('equipWeapon','cinder-orrery');await waitEquip('cinder-orrery');await page.waitForTimeout(1000);assert.equal((await status()).equipment,'cinder-orrery');assert.equal(await page.locator('#recordName').textContent(),'Cinder Orrery');console.error('last selection wins');
 await select('equipWeapon','sable-codex');assert.equal((await status()).equipment,'cinder-orrery');await select('equipWeapon','sunken-crown');await waitEquip('sunken-crown');await page.waitForTimeout(1000);assert.equal((await status()).equipment,'sunken-crown');console.error('superseded load cannot commit');
 await select('equipWeapon','null-canticle');await waitEquip('null-canticle');assert.equal(await page.locator('#recordName').textContent(),'Null Canticle');console.error('offline packet fallback');
 await select('equipWeapon','glass-choir');await waitEquip('glass-choir');await closeReport();await page.keyboard.press('KeyR');
 const b=await page.locator('#attack').boundingBox();assert(b);await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x-60,b.y-55);await page.mouse.up();await page.waitForTimeout(150);assert.equal((await status()).pending,null);assert.equal((await status()).cooldown,0);console.error('drag release canceled');
 await page.evaluate(()=>window.qaFreezeAoeAt=.65);await page.locator('#attack').tap();await page.waitForFunction(()=>window.qaArsenal().aoe==='sparks'&&window.qaArsenal().aoeAge>=.65);await composite('sparks-field');
 const before=await status();await page.evaluate(()=>{dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));window.qaFreezeAoeAt=null;});assert.equal((await status()).aoe,null);assert((await status()).cooldown>0&&(await status()).cooldown<=before.cooldown);console.error('BFCache stale area canceled');
 await openReport();await click('inspectWeapon');await page.waitForFunction(()=>window.qaArsenal().preview==='glass-choir');const live=await status();
 await page.evaluate(()=>window.qaFreezePreviewAt=.6);await click('playSwing');await page.waitForFunction(()=>window.qaArsenal().previewProgress>=.6);await composite('glass-preview-windup');
 await page.evaluate(()=>window.qaFreezePreviewAt=null);await page.waitForFunction(()=>!window.qaArsenal().previewBusy);assert.equal((await status()).reserve,live.reserve);assert.equal((await status()).cooldown,live.cooldown);
 await click('armoryStudio');let review=await composite('glass-studio');assert(review.studio&&review.style==='original');await click('armoryConcept');await page.waitForFunction(()=>document.getElementById('armoryConceptImage').complete&&document.getElementById('armoryConceptImage').naturalWidth>0);await click('armoryConceptClose');
 await click('modelExit');await closeReport();await waitEquip('glass-choir');assert.equal((await status()).style,'ink-and-brass');assert.equal((await status()).studio,false);
 const unexpected=errors.filter(e=>!e.includes('503')&&!e.includes('Failed to load resource: the server responded with a status of 503'));
 assert.deepEqual(unexpected,[]);assert.equal(packets.filter(x=>x.startsWith('glass-choir')).length,1);assert(await page.evaluate(()=>window.qaArsenal().residency.recent.length<=4));
 console.log(JSON.stringify({engine,packets,expectedFailures,conceptRequests,checks:['cold','Oathglass selection','latest selection','stale cancellation','offline fallback','drag-off cancel','BFCache clear','isolated Armory cast','Studio restoration']},null,2));
}finally{await browser?.close();server.close();}
