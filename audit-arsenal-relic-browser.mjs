// Browser interaction + actual rendered checkpoints on phone-width software
// Chromium/WebKit. This fixture is not included in dist or public game.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ARSENAL} from './dist/arsenal-registry.js';
const require=createRequire(import.meta.url),{chromium,webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright'),out=resolve(process.argv[2]||'/tmp/arsenal-relic-browser');await mkdir(out,{recursive:true});
const root=resolve('dist'),mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{const raw=new URL(req.url,'http://localhost').pathname,rel=raw==='/'?'/index.html':raw,path=resolve(root,'.'+rel);if(!path.startsWith(root+sep))throw Error('path');let data=await readFile(path);
 if(path.endsWith('/game.js')){
  data=data.toString().replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);','{if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);if(window.qaCapture)window.qaLastCapture=renderer.domElement.toDataURL("image/png");window.qaCapture=false;window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}}').replace('renderer.render(relicScene,eye);','{if(!loading.hidden||window.qaForceComposite){renderer.render(relicScene,eye);if(window.qaCapture)window.qaLastCapture=renderer.domElement.toDataURL("image/png");window.qaCapture=false;window.qaForceComposite=false;window.qaComposite=(window.qaComposite??0)+1;}}').replace(/sky\.update\(visualTime,eye,state,\{[^;]+\);/,m=>'if(!loading.hidden||window.qaForceComposite)'+m).replace('silhouette.renderMask(renderer,eye);','if(!loading.hidden||window.qaForceComposite)silhouette.renderMask(renderer,eye);');
  data=data.replace('const effect=stepAllSpell(protocol,state,m,dtFixed,locked);','const effect=stepAllSpell(protocol,state,m,dtFixed,locked);if(effect){(window.qaAreaEvents??=[]).push({...effect,reserve:state.stamina,enemyHP:m?.actor.hp??null,clock:elapsed});}');
  data=data.replace('if(preview){\n  const rate=', 'if(preview){\n  if(window.qaFreezePreviewAt&&preview.protocol.pending&&1-preview.protocol.pending.left/ALL_SPELLS[preview.protocol.pending.id].windup>=window.qaFreezePreviewAt)return;\n  const rate=');
  data+=`\nwindow.qaArsenal=()=>{const prop=weaponPose.assetRoot(),other=weaponPose.assetRoot(1),view=renderer.info;return {equipment:lab.equipment,family:lab.weapon,model:armoryIndex,preview:armoryIndex>=0?armoryIds[armoryIndex]:null,previewCast:armoryMotion.cast?.protocol.pending?.id??armoryMotion.cast?.protocol.aoe?.id??null,previewBusy:!!armoryMotion.cast,previewProgress:armoryMotion.cast?.protocol.pending?1-armoryMotion.cast.protocol.pending.left/ALL_SPELLS[armoryMotion.cast.protocol.pending.id].windup:null,relic:armoryRelicOn,relicChildren:relicAssembly.children.length,heroVisible:actor.visible,viewYaw:modelYaw,scale,studio:armoryStudioOn,style:styles.stats().style,residency:weaponPose.residencyStats(),mounted:prop?.userData.armamentId??null,offhand:other?.userData.armamentId??null,hp:combatant.hp,reserve:state.stamina,attack:combatant.attack?.spec?.action??null,spell:protocolId,pending:protocol.pending?.id??null,aoe:protocol.aoe?.id??null,cooldown:protocol.cooldown,roll:state.rollTime,mode:practice.mode,resources:{geometry:view.memory.geometries,textures:view.memory.textures,materials:styles.stats().materials,programs:view.programs?.length??0},draws:view.render.calls,triangles:view.render.triangles}};
window.qaPlaceMachine=(distance)=>{const m=lab.mob;if(!m)throw Error('No live machine');const heading=state.heading,x=state.x+Math.sin(heading)*distance,z=state.z+Math.cos(heading)*distance;m.target.x=x;m.target.z=z;m.collider.x=x;m.collider.z=z;m.body.x=x;m.body.z=z;window.qaAreaEvents=[];return {enemyHP:m.actor.hp,x,z};};
window.qaArea=()=>({id:lab.mob?.id??null,enemyHP:lab.mob?.actor.hp??null,events:window.qaAreaEvents??[],aoe:protocol.aoe?.id??null,age:protocol.aoe?.age??null,pending:protocol.pending?.id??null,cooldown:protocol.cooldown,reserve:state.stamina,roll:state.rollTime});
window.qaRelicResources=()=>{const resources=root=>{const arr=[];root?.traverse(o=>{if(o.isMesh)arr.push([o.geometry.uuid,...(Array.isArray(o.material)?o.material:[o.material]).map(m=>m.uuid)]);});return arr;};return {source:[weaponPose.assetRoot(),weaponPose.assetRoot(1)].filter(Boolean).map(resources),display:relicAssembly.children.map(resources)};};
window.qaActualBounds=()=>{const roots=armoryRelicOn?relicAssembly.children:[weaponPose.assetRoot(),weaponPose.assetRoot(1)].filter(Boolean),v=new T.Vector3();let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,n=0;camera.updateMatrixWorld(true);for(const root of roots){root.updateWorldMatrix(true,true);root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(camera);const px=innerWidth*(v.x*.5+.5),py=innerHeight*(.5-.5*v.y);minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);n++;}});}return {minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY,n,panelTop:document.getElementById('modelControls').getBoundingClientRect().top};};
window.qaPropBounds=()=>{const a=weaponPose.traceProp(),b=weaponPose.traceProp(1),box=new T.Box3(),other=new T.Box3(),v=new T.Vector3(),cam=armoryIndex>=0?camera:isoCamera;if(!a)return null;box.setFromObject(a);if(b)box.union(other.setFromObject(b));cam.updateMatrixWorld(true);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){v.set(x,y,z).project(cam);const px=(v.x*.5+.5)*innerWidth,py=(.5-v.y*.5)*innerHeight;minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);}return {minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY,panelTop:document.getElementById('modelControls').getBoundingClientRect().top};};
window.qaMaps=()=>{const prop=weaponPose.traceProp(),maps=[];prop?.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const slot of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap']){const tx=m[slot];if(tx?.isTexture){const im=tx.image;maps.push({id:tx.uuid,slot,w:im?.naturalWidth??im?.width??0,h:im?.naturalHeight??im?.height??0,ready:!!im&&(im.complete===undefined||im.complete)&&!!(im.naturalWidth??im.width),color:m.color?.getHex(),metal:m.metalness,rough:m.roughness});}}}});return maps;};`;
 }
 res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(data);
}catch(e){res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const engine=process.env.BROWSER_ENGINE||'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),...(engine==='chromium'?{args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});const errors=[],conceptRequests=[],assetRequests=[];page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||String(e));errors.push(e.stack||String(e));});page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});page.on('request',r=>{if(r.url().includes('/arsenal/concepts/'))conceptRequests.push(r.url().split('/').at(-1));if(r.url().includes('/arsenal-textures/'))assetRequests.push(r.url().split('/').at(-1));});page.setDefaultTimeout(120000);


 await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#loading').waitFor({state:'hidden'});console.error('boot');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id),select=(id,val)=>page.locator('#'+id).selectOption(val),status=()=>page.evaluate(()=>window.qaArsenal()),bounds=()=>page.evaluate(()=>window.qaActualBounds());
 const openReport=async()=>{if(!await page.locator('#report').evaluate(e=>e.open))await click('audit');};
 const closeReport=async()=>{if(await page.locator('#report').evaluate(e=>e.open))await click('close');};
 const composite=async name=>{await page.evaluate(capture=>{window.qaLastCapture=null;window.qaCapture=capture;window.qaForceComposite=true;},!!name);await page.waitForFunction(()=>window.qaForceComposite===false);if(name){const uri=await page.evaluate(()=>window.qaLastCapture);assert(uri?.startsWith('data:image/png;base64,'));await writeFile(resolve(out,engine+'-'+name+'.png'),Buffer.from(uri.split(',')[1],'base64'));}return status();};
 await openReport();await click('debugSystem');await select('quality','steady');await closeReport();await click('practice');await click('mode-combat');
 const ids=process.env.IRON_RELIC_IDS?.split(',')??['sunken-crown','carillon-maul','glass-choir','thunder-reliquary'],rows=[];
 const check=async(name)=>{const s=await composite(name),b=await bounds();console.error(name,JSON.stringify(b));assert(b.n>0&&b.minX>=-2&&b.maxX<=392&&b.minY>=-2&&b.maxY<=b.panelTop+2,JSON.stringify({name,b}));return {s,b};};
 for(const id of ids){
  await openReport();await click('debugCombat');await select('equipWeapon',id);await page.waitForFunction(id=>window.qaArsenal().equipment===id,id);await click('inspectWeapon');await page.waitForFunction(id=>window.qaArsenal().preview===id,id);
  await page.waitForFunction(()=>window.qaMaps().every(m=>m.ready));const mounted=await check(id+'-mounted');
  assert(!mounted.s.relic&&mounted.s.heroVisible);const control=await page.locator('#armoryRelic').boundingBox();assert(control&&control.width>=44&&control.height>=44);
  await click('armoryRelic');const front=await check(id+'-relic-front');assert(front.s.relic&&!front.s.heroVisible);assert.equal(front.s.relicChildren,id==='thunder-reliquary'||id==='eclipse-talon'||id==='rift-talons'?2:1);
  assert.deepEqual(await page.evaluate(()=>window.qaRelicResources().source),await page.evaluate(()=>window.qaRelicResources().display));
  assert(await page.locator('#playSwing').evaluate(e=>e.hidden));const yaw=front.s.viewYaw;
  await page.mouse.move(110,270);await page.mouse.down();await page.mouse.move(310,270,{steps:10});await page.mouse.up();await page.waitForFunction(y=>Math.abs(window.qaArsenal().viewYaw-y)>.7,yaw);
  const side=await check(id+'-relic-side');assert(side.s.relic);
  await click('armoryStudio');const studio=await check(id+'-relic-studio');assert(studio.s.studio&&studio.s.style==='original'&&studio.s.scale>=1);
  await click('armoryRelic');const restored=await check(id+'-mounted-restored');assert(!restored.s.relic&&restored.s.heroVisible&&restored.s.studio);assert.equal(restored.s.equipment,id);
  await click('modelExit');await closeReport();const end=await status();assert(!end.relic&&!end.studio&&end.style==='ink-and-brass'&&end.equipment===id&&end.relicChildren===0);
  rows.push({id,mounted,front,side,studio,restored,end});console.error(id,'relic ok');
 }
 let liveArea=null;if(process.env.IRON_RELIC_LIVE_AOE==='1'){
 const areaRows=[],area=()=>page.evaluate(()=>window.qaArea());
 for(const [spell,d,cap,delta] of [['sparks',2.6,2,12],['waltz',2.4,3,9],['halo',3.4,1,18]]){
  await openReport();await click('debugCombat');await select('equipWeapon','sunken-crown');await page.waitForFunction(()=>window.qaArsenal().equipment==='sunken-crown');await select('protocolSelect',spell);await select('enemyType','rook');await click('spawnEnemy');
  const before=await page.evaluate(d=>window.qaPlaceMachine(d),d);await page.locator('#protocolCast').tap();
  await page.waitForFunction(id=>window.qaArea().aoe===id&&window.qaArea().age>=.35,spell);const active=await composite('live-'+spell);
  await page.waitForFunction(()=>window.qaArea().pending===null&&window.qaArea().aoe===null&&window.qaArea().events.some(e=>e.kind==='cast'));
  const end=await area(),events=end.events.filter(e=>e.id===spell),hits=events.filter(e=>e.kind==='hit'),casts=events.filter(e=>e.kind==='cast');
  assert.equal(casts.length,1,JSON.stringify(end));assert(hits.length>=1&&hits.length<=cap,JSON.stringify(end));assert(hits.every(h=>h.damage===delta));assert.equal(before.enemyHP-end.enemyHP,hits.length*delta);
  areaRows.push({spell,before,active,end});console.error(spell,'live damage',before.enemyHP-end.enemyHP);
 }
 // Cancellation uses the real touch interaction while area protocol is pending.
 await openReport();await click('debugCombat');await select('protocolSelect','sparks');await select('enemyType','rook');await click('spawnEnemy');await page.evaluate(()=>window.qaPlaceMachine(2.6));
 await page.locator('#protocolCast').tap();await page.waitForFunction(()=>window.qaArea().pending==='sparks');await page.locator('#roll').tap();
 await page.waitForFunction(()=>window.qaArea().pending===null&&window.qaArea().roll!==null);const cancel=await area();assert.equal(cancel.aoe,null);assert.equal(cancel.cooldown,0);assert(!cancel.events.some(e=>e.kind==='cast'));await page.waitForFunction(()=>window.qaArea().roll===null);
 liveArea={areaRows,cancel};
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,rows,liveArea},null,2));
}finally{await browser?.close();server.close();}
