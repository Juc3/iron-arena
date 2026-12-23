// Browser interaction + actual rendered checkpoints on phone-width software
// Chromium/WebKit. This fixture is not included in dist or public game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/arsenal-styles');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const raw=new URL(req.url,'http://localhost').pathname,rel=raw==='/'?'/index.html':raw,path=resolve(root,'.'+rel);if(!path.startsWith(root+sep))throw Error('path');let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data=data.replace('if(preview){\n  const rate=', 'if(preview){\n  if(window.qaFreezePreviewAt&&preview.protocol.pending&&1-preview.protocol.pending.left/ALL_SPELLS[preview.protocol.pending.id].windup>=window.qaFreezePreviewAt)return;\n  const rate=');
  data+=`\nwindow.qaArsenal=()=>{const prop=weaponPose.traceProp(),other=weaponPose.traceProp(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,model:armoryIndex,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,previewProgress:armoryMotion.cast?.protocol.pending?1-armoryMotion.cast.protocol.pending.left/ALL_SPELLS[armoryMotion.cast.protocol.pending.id].windup:null,studio:armoryStudioOn,style:styles.stats().style,residency:weaponPose.residencyStats(),mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,hp:combatant.hp,reserve:state.stamina,attack:combatant.attack?.spec?.action??null,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,cooldown:protocol.cooldown,roll:state.rollTime,mode:practice.mode,resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};
window.qaPropBounds=()=>{const a=weaponPose.traceProp(),b=weaponPose.traceProp(1),box=new T.Box3(),other=new T.Box3(),v=new T.Vector3(),cam=armoryIndex>=0?camera:isoCamera;if(!a)return null;box.setFromObject(a);if(b)box.union(other.setFromObject(b));cam.updateMatrixWorld(true);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){v.set(x,y,z).project(cam);const px=(v.x*.5+.5)*innerWidth,py=(.5-v.y*.5)*innerHeight;minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);}return {minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY,panelTop:document.getElementById('modelControls').getBoundingClientRect().top};};
window.qaContext=()=>({hidden:document.hidden,graphicsPaused,contextLost:renderer.getContext().isContextLost(),gameplayReady,frame:window.qaComposite??0,force:window.qaForceComposite??null});window.qaMaps=()=>{const prop=weaponPose.traceProp(),maps=[];prop?.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const slot of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap']){const tx=m[slot];if(tx?.isTexture){const im=tx.image;maps.push({id:tx.uuid,slot,w:im?.naturalWidth??im?.width??0,h:im?.naturalHeight??im?.height??0,ready:!!im&&(im.complete===undefined||im.complete)&&!!(im.naturalWidth??im.width),color:m.color?.getHex(),metal:m.metalness,rough:m.roughness});}}}});return maps;};`;
 }
 res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});const errors=[],conceptRequests=[],assetRequests=[];page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||String(e));errors.push(e.stack||String(e));});page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>{if(r.url().includes('/arsenal/concepts/'))conceptRequests.push(r.url().split('/').at(-1));if(r.url().includes('/arsenal-textures/'))assetRequests.push(r.url().split('/').at(-1));});page.setDefaultTimeout(120000);

 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});console.error('arcana styles: boot');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id),select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArsenal()),maps=()=>page.evaluate(()=>window.qaMaps());
 const openReport=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');};
 const closeReport=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 const waitMount=id=>page.waitForFunction(id=>window.qaArsenal().mounted===id,id);
 const composite=async name=>{console.error('composite before',name,await page.evaluate(()=>window.qaContext()));await page.evaluate(()=>window.qaForceComposite=true);try{await page.waitForFunction(()=>window.qaForceComposite===false,null,{timeout:60000,polling:250});}catch(e){console.error('composite failed context',await page.evaluate(()=>window.qaContext()),errors);throw e;}console.error('composite frame',name);if(name)await page.screenshot({path:resolve(out,engine+'-'+name+'.png'),animations:'disabled',timeout:90000});console.error('composite captured',name);return status();};
 const waitMaps=()=>page.waitForFunction(()=>window.qaMaps().every(m=>m.ready));
 await click('practice');await click('mode-combat');console.error('arcana styles: combat');await openReport();await click('debugSystem');await select('quality','steady');await closeReport();
 const ids=process.env.IRON_STYLE_IDS?.split(',')??['sunken-crown','carillon-maul','glass-choir'],styles=['ink-and-brass','original','cobalt-noir','ivory-monument','ember-graphic'],rows=[];
 for(const id of ids){
  await openReport();await click('debugCombat');console.error('select',id);await select('equipWeapon',id);await closeReport();await waitMount(id);console.error('mounted',id);await waitMaps();console.error('maps loaded',id);const baseline=await maps();
  assert(baseline.length>0);
  for(const preset of styles){
   await openReport();await click('debugVisuals');await select('artStyle',preset);await closeReport();await waitMount(id);
   console.error('render field',id,preset);const field=await composite(id+'-'+preset+'-field');assert.equal(field.style,preset);assert.deepEqual((await maps()).map(({id,slot})=>({id,slot})),baseline.map(({id,slot})=>({id,slot})));
   await openReport();await click('debugCombat');await click('inspectWeapon');console.error('inspect requested',id);await page.waitForFunction(id=>window.qaArsenal().preview===id,id);await waitMount(id);await waitMaps();
   console.error('render armory',id,preset);const armory=await composite(id+'-'+preset+'-armory');assert.equal(armory.style,preset);assert.deepEqual((await maps()).map(({id,slot})=>({id,slot})),baseline.map(({id,slot})=>({id,slot})));
   rows.push({id,preset,field,armory,armoryBounds:await page.evaluate(()=>window.qaPropBounds()),mapCount:baseline.length});console.error(id,preset,'ok');
   if(preset==='ink-and-brass'){
    const r=await page.locator('#armoryStudio').boundingBox();assert(r&&r.height>=44&&r.width>=44);await click('armoryStudio');
    const studio=await composite(id+'-studio');assert(studio.studio&&studio.style==='original');
    await click('armoryStudio');assert.equal((await status()).style,preset);assert.equal((await status()).studio,false);
    await click('armoryStudio');assert.equal((await status()).studio,true);
   }
   if(id==='glass-choir'&&preset==='original'){
    const before=await status();await page.evaluate(()=>window.qaFreezePreviewAt=.6);await click('playSwing');await page.waitForFunction(()=>window.qaArsenal().previewProgress>=.6);await composite(id+'-preview-cast');await page.evaluate(()=>window.qaFreezePreviewAt=null);
    await page.waitForFunction(()=>!window.qaArsenal().previewBusy);assert.equal((await status()).reserve,before.reserve);assert.equal((await status()).cooldown,before.cooldown);
   }
   await click('modelExit');await closeReport();assert.equal((await status()).style,preset);assert.equal((await status()).studio,false);
  }
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,rows,conceptRequests,textureRequests:assetRequests.length},null,2));
}finally{await browser?.close();server.close();}
