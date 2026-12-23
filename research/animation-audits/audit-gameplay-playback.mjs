/* Test-only native-duration playback from actual game controller, combat state,
 * rig, and renderer. Intercepts local JS to expose one manual render clock
 * and skip intermediate GPU composites, never changes production files.
 * This is deterministic simulated gameplay, not device FPS.
 * Usage: PLAYWRIGHT_ROOT=playwright BROWSER_BINARY=... node audit-gameplay-playback.mjs <repo> <output> [weapon] [slot]
 */
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const repo=resolve(process.argv[2]),out=resolve(process.argv[3]),weapon=process.argv[4]||'weavers',slot=Number(process.argv[5]||2),tempo=process.env.IRON_REVIEW_TEMPO||'115';
const actionButtons=['attack','attackAlt1','attackAlt2'];
const STEPS=Number(process.env.IRON_REVIEW_FRAMES||38), fps=24, fixed=60;
function instrument(s){
 const scheduling='requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;';
 assert(s.includes(scheduling),'game rendering entry changed');
 s=s.replace(scheduling,'if(!window.qaManual)requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;');
 const draws='renderer.render(world,eye);';
 assert(s.includes(draws),'game renderer call changed');
 s=s.replace(draws,'if(!window.qaManual||window.qaComposite)renderer.render(world,eye);');
 // Only a capture frame needs the surface-dependent offscreen buffers.
 s=s.replace(/sky\.update\((?:elapsed|visualTime),eye,state,\{[^;]+\);/,m=>'if(!window.qaManual||window.qaComposite)'+m);
 s=s.replace('silhouette.renderMask(renderer,eye);','if(!window.qaManual||window.qaComposite)silhouette.renderMask(renderer,eye);');
 s=s.replace("powerPreference:'high-performance'","preserveDrawingBuffer:true,powerPreference:'high-performance'");
 s+=`
window.qaStartManual=()=>{window.qaManual=true;window.qaComposite=false;};
window.qaTick=({n,composite})=>{
 if(!window.qaManual||!gameplayReady)throw Error('game not started');
 for(let i=0;i<n;i++){window.qaComposite=composite&&i===n-1;render(prev+1000/60);}
 return {phase:lab.heroFrame?.phase??'idle',move:lab.heroFrame?.move?.action??null,variant:lab.heroFrame?.presentationVariant??null,actor:{x:state.x,z:state.z,heading:state.heading,roll:state.rollTime,hp:combatant.hp,stamina:state.stamina,enemy:lab.mob?.id??null,enemyHp:lab.mob?.actor.hp??null},viewport:[camera.aspect,renderer.domElement.width,renderer.domElement.height],gameTempo};
};
`;
 return s;
}
const root=resolve(repo,'dist');
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),rel=u.pathname==='/'?'/index.html':u.pathname;
  const file=resolve(root,'.'+rel);
  if(!file.startsWith(root+sep))throw Error('outside checkout');
  const content=await readFile(file),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(file.endsWith('/game.js')?instrument(content.toString('utf8')):content);
 }catch(e){res.writeHead(404).end(String(e))}
});
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('#loading').waitFor({state:'hidden',timeout:120000});
 await page.waitForFunction(()=>typeof window.qaStartManual==='function');
 // Set through actual handlers, before manual time, from the game's Debug UI.
 await page.locator('#audit').tap();
 await page.locator('#debugSystem').tap();
 await page.locator('#quality').selectOption(process.env.IRON_REVIEW_QUALITY||'steady');
 await page.locator('#gameTempo').selectOption(tempo);
 await page.locator('#debugCombat').tap();
 await page.locator('#equipWeapon').selectOption(weapon);
 if(process.env.IRON_REVIEW_ENEMY){
  await page.locator('#enemyType').selectOption(process.env.IRON_REVIEW_ENEMY);
  await page.locator('#spawnEnemy').tap();
 }
 if(await page.locator('#report').isVisible())await page.locator('#close').tap();
 // Manual fixed render clock uses unmodified simulation advance() and
 // real user-interface events. Capture every 2 or 3 fixed frames at 24fps.
 await page.evaluate(()=>window.qaStartManual());
 await page.waitForTimeout(100);
 const tap=async id=>{
  // Real touch dispatch rather than synthetic click/assignment.
  const b=await page.locator('#'+id).boundingBox();
  assert(b&&b.width&&b.height,id+' unavailable');
  await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 };
 const rows=[];
 let elapsed=0;
 const commands=process.env.IRON_REVIEW_SEQUENCE==='roll'?{2:'roll'}:
   process.env.IRON_REVIEW_SEQUENCE==='enemy'?{2:actionButtons[slot],22:'roll'}:{2:actionButtons[slot]};
 for(let f=0;f<STEPS;f++){
  if(commands[f])await tap(commands[f]);
  const end=Math.round((f+1)*fixed/fps);
  const sample=await page.evaluate(({n})=>window.qaTick({n,composite:true}),{n:end-elapsed});
  elapsed=end;
  rows.push({frame:f,t:elapsed/fixed,...sample});
  await page.screenshot({path:resolve(out,String(f).padStart(4,'0')+'.png'),animations:'disabled',timeout:120000});
  if(f%8===0)console.log(f,sample.phase,sample.move,sample.actor);
 }
 assert(errors.length===0,errors.join('\n'));
 await writeFile(resolve(out,'timeline.json'),JSON.stringify({fps,simulationHz:fixed,settings:{weapon,slot,tempo,sequence:process.env.IRON_REVIEW_SEQUENCE||'attack'},rows},null,2));
 console.log('Captured',rows.length,'real game frames, phases',new Set(rows.map(r=>r.phase)));
 await page.close();
}finally{await browser?.close();server.close();}
