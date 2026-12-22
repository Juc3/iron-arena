/* Optional isolated browser compatibility smoke. Uses a separately installed
 * Playwright WebKit (Linux WPE), iPhone viewport, actual game code + real UI
 * events. Test route exposes a manual 60Hz render clock, omits intermediate
 * GPU composites, never edits the production checkout. This is NOT iOS Safari
 * or physical device performance. Tap is a real WebKit touchscreen event;
 * drag uses browser pointer mouse because Playwright has no touch-drag API.
 * Usage: PLAYWRIGHT_ROOT=playwright node audit-webkit-game-smoke.mjs <repo> <result.json>
 */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const require=createRequire(import.meta.url),{webkit,devices}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const repo=resolve(process.argv[2]),result=resolve(process.argv[3]);
const root=resolve(repo,'dist');
function instrument(s){
 const hook='requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;';
 assert(s.includes(hook),'render entry changed');
 s=s.replace(hook,'if(!window.qaManual)requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;');
 assert(s.includes('renderer.render(world,eye);'));
 s=s.replace('renderer.render(world,eye);','if(!window.qaManual||window.qaComposite)renderer.render(world,eye);');
 s=s.replace(/sky\.update\((?:elapsed|visualTime),eye,state,\{[^;]+\);/,m=>'if(!window.qaManual||window.qaComposite)'+m);
 s=s.replace('silhouette.renderMask(renderer,eye);','if(!window.qaManual||window.qaComposite)silhouette.renderMask(renderer,eye);');
 s+=`
window.qaStartManual=()=>{window.qaManual=true;window.qaComposite=false;};
window.qaStatus=()=>{
 const view=canvas.getBoundingClientRect(),m=lab.mob?.target,r=state.rollTime===null?null:rollPose(state.rollTime,state.rollSpec),visibleProp=weaponPose.traceProp?.(0);
 let enemyScreen=null,steerTo=null;
 if(m){
  const p=new T.Vector3(m.x,m.height*.58,m.z).project(isoCamera);
  enemyScreen={x:view.left+(1+p.x)*view.width/2,y:view.top+(1-p.y)*view.height/2};
  const dx=m.x-state.x,dz=m.z-state.z,len=Math.hypot(dx,dz);
  if(len>.001){
   const a=isoAxes(1,0,presentedIso?.yaw??cameraYaw),b=isoAxes(0,1,presentedIso?.yaw??cameraYaw);
   steerTo={x:(dx*a.x+dz*a.z)/len,y:-(dx*b.x+dz*b.z)/len,distance:len};
  }
 }
 return {weapon:lab.weapon,x:state.x,z:state.z,rollTime:state.rollTime,rolls:state.rolls,heading:state.heading,hp:combatant.hp,stamina:state.stamina,phase:lab.heroFrame?.phase??'idle',action:lab.heroFrame?.move?.action??null,confirmedHit:combatant.attack?.confirmedHit??false,enemy:lab.mob?.id??null,enemyHP:lab.mob?.actor?.hp??null,enemyScreen,steerTo,locked:locked?.id??null,cameraYaw,cameraZoom,cameraElevation,stickX,stickZ,stickHeld:stick.classList.contains('held'),castPending:!!protocol.pending,castEffect:protocol.mark?.target?.id??null,hitCount:lab.hits,rollVisual:{u:r?.u??null,propVisible:!!visibleProp,propParentScale:visibleProp?.parent?.scale?.toArray()??null,grips:hero.rig.legs.map(a=>!!a.elbow.getObjectByName('combat-grip-'+(a.s>0?'R':'L'))?.visible)},renderer:{programs:renderer.info.programs?.length??null,geometries:renderer.info.memory?.geometries??null,textures:renderer.info.memory?.textures??null,calls:renderer.info.render?.calls??null}};
};
window.qaTick=({n,composite=false})=>{
 if(!window.qaManual||!gameplayReady)throw Error('game not ready');
 for(let i=0;i<n;i++){window.qaComposite=composite&&i===n-1;render(prev+1000/60);}
 return window.qaStatus();
};
`;return s;
}
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+sep))throw Error('outside checkout');
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
  const content=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(file.endsWith('/game.js')?instrument(content.toString('utf8')):content);
 }catch(e){res.writeHead(404).end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const outcome={engine:'Playwright Linux WPE WebKit',physicalIOS:false,checks:{},errors:[]};
let browser;
try{
 browser=await webkit.launch({headless:true,timeout:30000});
 const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
 page.on('pageerror',e=>outcome.errors.push(String(e)));page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))outcome.errors.push(r.status()+' '+r.url())});
 outcome.version=browser.version();
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('#loading').waitFor({state:'hidden',timeout:120000});
 outcome.checks.boot=await page.evaluate(()=>({ua:navigator.userAgent,viewport:[innerWidth,innerHeight],webgl:document.querySelector('#view').width>0,gameplayReady:typeof window.qaStatus==='function'}));
 assert(outcome.checks.boot.gameplayReady&&outcome.checks.boot.viewport[0]===390,'actual viewport startup failed');
 const tap=async id=>{const b=await page.locator('#'+id).boundingBox();assert(b&&b.width&&b.height,id+' unavailable');await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);};
 // Browser is live during setup, then deterministic test-only render time.
 await tap('audit');await tap('debugSystem');await page.locator('#quality').selectOption('steady');await tap('close');
 await page.evaluate(()=>window.qaStartManual());await page.waitForTimeout(100);
 const tick=(n,composite=false)=>page.evaluate(({n,composite})=>window.qaTick({n,composite}),{n,composite}),status=()=>page.evaluate(()=>window.qaStatus());
 const drag=async(id,dx,dy,simulation=1)=>{const b=await page.locator('#'+id).boundingBox();assert(b&&b.width&&b.height,id+' hidden');const x=b.x+b.width/2,y=b.y+b.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy);const mid=await tick(simulation);await page.mouse.up();return mid;};
 const before=await status(),moved=await drag('stick',0,-45,20);
 outcome.checks.joystick={pointer:'mouse drag through actual PointerEvent/capture handlers',held:moved.stickHeld,distance:Math.hypot(moved.x-before.x,moved.z-before.z),analog:[moved.stickX,moved.stickZ],released:!(await status()).stickHeld};
 assert(outcome.checks.joystick.held&&outcome.checks.joystick.distance>.05&&outcome.checks.joystick.released,'joystick did not move/release');
 await tick(20);
 const preRoll=await tick(1,true);await tap('roll');const rolling=await tick(2,true),releasedRoll=await tick(3,true),midRoll=await tick(11,true);
 if(process.env.IRON_WEBKIT_ROLL_SCREENSHOT)await page.screenshot({path:process.env.IRON_WEBKIT_ROLL_SCREENSHOT,timeout:120000});
 const afterRoll=await tick(56,true);
 outcome.checks.roll={touch:true,started:rolling.rolls===preRoll.rolls+1&&rolling.rollTime!==null,ended:afterRoll.rollTime===null,distance:Math.hypot(afterRoll.x-preRoll.x,afterRoll.z-preRoll.z),realComposites:['before','first','release','mid','after'],rendererResources:{before:preRoll.renderer,first:rolling.renderer,release:releasedRoll.renderer,mid:midRoll.renderer,after:afterRoll.renderer},rollVisual:{before:preRoll.rollVisual,first:rolling.rollVisual,release:releasedRoll.rollVisual,mid:midRoll.rollVisual,after:afterRoll.rollVisual}};
 assert(outcome.checks.roll.started&&outcome.checks.roll.ended,'roll failed');
 const preZoom=await status(),zoom=await drag('orbit',0,-66,2);
 outcome.checks.camera={pointer:'mouse drag through actual PointerEvent handler',before:preZoom.cameraZoom,after:zoom.cameraZoom,yawUnchanged:Math.abs(zoom.cameraYaw-preZoom.cameraYaw)<1e-9,elevationUnchanged:zoom.cameraElevation===preZoom.cameraElevation};
 assert(zoom.cameraZoom>preZoom.cameraZoom&&outcome.checks.camera.yawUnchanged&&outcome.checks.camera.elevationUnchanged,'vertical camera move was not zoom');
 // Reset zoom by actual control and spawn enemy via Debug.
 await tap('audit');await tap('debugVisuals');await page.locator('#cameraZoom').evaluate(el=>{el.value='100';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});await tap('debugCombat');await page.locator('#enemyType').selectOption('rook');await tap('spawnEnemy');if(await page.locator('#report').isVisible())await tap('close');
 let x=await tick(1,true);
 assert(x.enemy&&x.enemyScreen,'enemy spawn failed');
 if(x.locked){await tap('lock');x=await tick(1,true);}
 if(!x.locked){
  await page.touchscreen.tap(x.enemyScreen.x,x.enemyScreen.y);x=await tick(2);
 }
 outcome.checks.lock={touch:true,target:x.enemy,selected:x.locked,ringOrButton:await page.locator('#lock').getAttribute('aria-pressed')};
 assert(x.locked,'tap lock failed');
 // Attack genuine touch. If target still far, test input phase rather than claim a hit.
 for(let step=0;step<6&&x.steerTo?.distance>2.55;step++){
  const v=x.steerTo;x=await drag('stick',v.x*40,v.y*40,10);x=await tick(1);
 }
 outcome.checks.approach={distanceToEnemy:x.steerTo?.distance};
 const beforeAttack=x;await tap('attack');const phases=new Set();let confirmed=false,linkAttempted=false,linkObserved=false,linkMoves=[];
 for(let i=0;i<130;i++){
  x=await tick(1,i%16===0);phases.add(x.phase);confirmed ||= x.confirmedHit;
  if(x.action&&!linkMoves.includes(x.action))linkMoves.push(x.action);
  if(!linkAttempted&&confirmed&&x.phase==='recovery'){
   for(const id of ['attackAlt1','attackAlt2','attack']){
    if(await page.locator('#'+id).isVisible()&&await page.locator('#'+id).getAttribute('data-link')==='true'){
     await tap(id);linkAttempted=true;break;
    }
   }
  }
  linkObserved ||= linkMoves.length>1;
  if(x.phase==='idle'&&i>15&&(linkAttempted||confirmed))break;
 }
 outcome.checks.attack={touch:true,phases:[...phases],last:x.action,confirmedDuringAction:confirmed,hitDelta:x.hitCount-beforeAttack.hitCount,enemyHPBefore:beforeAttack.enemyHP,enemyHPAfter:x.enemyHP,linkAttempted,linkObserved,linkMoves};
 assert(phases.has('windup')&&phases.has('active'),'attack phase failed');
 // Optional cast: user-visible button, no artificial reserve/state edits.
 if(await page.locator('#protocolCast').isVisible()&&x.locked){
  await tick(35);const beforeCast=await status();await tap('protocolCast');let pending=false;for(let i=0;i<14;i++){x=await tick(4);pending ||= x.castPending;}
  outcome.checks.cast={touch:true,pendingSeen:pending,enemyHPBefore:beforeCast.enemyHP,enemyHPAfter:x.enemyHP,reserveBefore:beforeCast.stamina,reserveAfter:x.stamina};
 }
 await tick(1,true);
 outcome.checks.final=await status();
 // Representative compact-only stow paths, actual Debug equip/clear.
 const extras=process.env.IRON_WEBKIT_ROLL_WEAPONS?.split(',').filter(Boolean)??(process.env.IRON_WEBKIT_HEAVY==='1'?['anvil']:[]);
 for(const id of extras){
  await tap('audit');await tap('debugCombat');await page.locator('#equipWeapon').selectOption(id);
  if(await page.locator('#clearEnemy').isEnabled())await tap('clearEnemy');
  if(await page.locator('#report').isVisible())await tap('close');
  let ready=await tick(8);for(let i=0;i<10&&ready.stamina<80;i++)ready=await tick(18);
  const pre=await tick(1,true);assert(pre.weapon===id,'Debug equip failed '+id);
  await tap('roll');const early=await tick(2,true),release=await tick(3,true),mid=await tick(11,true);
  const shot=process.env.IRON_WEBKIT_ROLL_EXTRA_PREFIX?process.env.IRON_WEBKIT_ROLL_EXTRA_PREFIX+'-'+id+'.png':id==='anvil'?process.env.IRON_WEBKIT_HEAVY_SCREENSHOT:null;
  if(shot)await page.screenshot({path:shot,timeout:120000});
  const post=await tick(56,true);
  outcome.checks[id+'Roll']={equipped:id,touch:true,started:early.rolls===pre.rolls+1&&early.rollTime!==null,ended:post.rollTime===null,distance:Math.hypot(post.x-pre.x,post.z-pre.z),rendererResources:{before:pre.renderer,first:early.renderer,release:release.renderer,mid:mid.renderer,after:post.renderer},rollVisual:{before:pre.rollVisual,first:early.rollVisual,release:release.rollVisual,mid:mid.rollVisual,after:post.rollVisual}};
  assert(outcome.checks[id+'Roll'].started&&outcome.checks[id+'Roll'].ended,id+' roll failed');
 }
 // Optional inspection screenshot path; no need to produce one in default smoke.
 if(process.env.IRON_WEBKIT_SCREENSHOT)await page.screenshot({path:process.env.IRON_WEBKIT_SCREENSHOT,timeout:120000});
 assert(outcome.errors.length===0,outcome.errors.join('\n'));
 outcome.passed=true;
}catch(e){outcome.passed=false;outcome.failure=String(e);process.exitCode=1;}finally{
 await writeFile(result,JSON.stringify(outcome,null,2));console.log(JSON.stringify(outcome,null,2));await browser?.close();server.close();
}
