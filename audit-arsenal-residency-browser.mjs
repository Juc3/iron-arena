// Browser interaction + actual rendered checkpoints on phone-width software
// Chromium/WebKit. This fixture is not included in dist or public game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/arsenal-residency-browser');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const raw=new URL(req.url,'http://localhost').pathname,rel=raw==='/'?'/index.html':raw,path=resolve(root,'.'+rel);if(!path.startsWith(root+sep))throw Error('path');let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data+=`\nwindow.qaArsenal=()=>{const prop=weaponPose.traceProp(),other=weaponPose.traceProp(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,model:armoryIndex,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,previewProgress:armoryMotion.cast?.protocol.pending?1-armoryMotion.cast.protocol.pending.left/ALL_SPELLS[armoryMotion.cast.protocol.pending.id].windup:null,studio:armoryStudioOn,style:styles.stats().style,residency:weaponPose.residencyStats(),mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,hp:combatant.hp,reserve:state.stamina,attack:combatant.attack?.spec?.action??null,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,cooldown:protocol.cooldown,roll:state.rollTime,mode:practice.mode,resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};
window.qaMaps=()=>{const prop=weaponPose.traceProp(),maps=[];prop?.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const slot of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap']){const tx=m[slot];if(tx?.isTexture){const im=tx.image;maps.push({id:tx.uuid,slot,w:im?.naturalWidth??im?.width??0,h:im?.naturalHeight??im?.height??0,ready:!!im&&(im.complete===undefined||im.complete)&&!!(im.naturalWidth??im.width),color:m.color?.getHex(),metal:m.metalness,rough:m.roughness});}}}});return maps;};`;
 }
 res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});const errors=[],conceptRequests=[],assetRequests=[];page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||String(e));errors.push(e.stack||String(e));});page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>{if(r.url().includes('/arsenal/concepts/'))conceptRequests.push(r.url().split('/').at(-1));if(r.url().includes('/arsenal-textures/'))assetRequests.push(r.url().split('/').at(-1));});page.setDefaultTimeout(120000);


 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});console.error('boot');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id),select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArsenal());
 const openReport=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');};
 const closeReport=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 const composite=async()=>{await page.evaluate(()=>window.qaForceComposite=true);await page.waitForFunction(()=>window.qaForceComposite===false);return status();};
 await click('practice');await click('mode-combat');const cold=await composite(),cycles=[],samples=[];
 const items=process.env.IRON_RESIDENCY_FAST==='1'?ARSENAL.filter(x=>['sunken-crown','ashglass-crescent','oathglass-rapier','carillon-maul','glass-choir','sable-codex','thunder-reliquary'].includes(x.id)):ARSENAL;
 for(let cycle=0;cycle<3;cycle++){
  for(const item of items){
   await openReport();await click('debugCombat');await select('equipWeapon',item.id);await closeReport();
   await page.waitForFunction(id=>window.qaArsenal().mounted===id,item.id);await page.waitForFunction(()=>window.qaMaps().every(m=>m.ready));
   const row=await composite();assert.equal(row.equipment,item.id);assert.equal(row.mounted,item.id);assert(row.residency.recent.length<=4);assert.equal(row.residency.active,item.concept?item.family+':'+item.id:item.id);
   samples.push({cycle,id:item.id,resources:row.resources,residency:row.residency});console.error(cycle,item.id,JSON.stringify({gpu:row.resources,recent:row.residency.recent.length,bytes:row.residency.estimatedRecentDecodedMipBytes,disposed:row.residency.disposed.texture}));
  }
  await openReport();await click('debugCombat');await select('equipWeapon','sunken-crown');await closeReport();await page.waitForFunction(()=>window.qaArsenal().mounted==='sunken-crown');const end=await composite();cycles.push({resources:end.resources,residency:end.residency});
 }
 assert.deepEqual(cycles[2].resources,cycles[1].resources,'same post-warm GPU resource counts after all 15');
 assert.equal(cycles[2].residency.recent.length,4);assert(cycles[2].residency.disposed.texture>0);
 assert(cycles[2].residency.estimatedRecentDecodedMipBytes<cycles[2].residency.estimatedCatalogDecodedMipBytes);
 assert.equal(conceptRequests.length,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({engine,cold,cycles,samples,peakTextures:Math.max(...samples.map(s=>s.resources.textures)),peakRecentMipBytes:Math.max(...samples.map(s=>s.residency.estimatedRecentDecodedMipBytes)),textureRequests:assetRequests.length},null,2));
}finally{await browser?.close();server.close();}
