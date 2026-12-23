import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, sep, extname } from 'node:path';
import { stat, createReadStream, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import {ARSENAL,normalizeEquipmentChoice} from './dist/arsenal-registry.js';
import {ISO_YAW,isoFrame,isoScreen} from './dist/isometric.js';

const require = createRequire(import.meta.url);
const pw = process.env.PLAYWRIGHT_ROOT || 'playwright';
const { chromium, webkit, devices } = require(pw);
const engine = process.env.BROWSER_ENGINE || 'chromium';
const checked = [];
const server = createServer((req, res) => {
  const root = resolve('dist');
  const raw = new URL(req.url, 'http://localhost').pathname;
  const path = resolve(root, '.' + (raw === '/' ? '/index.html' : raw));
  if (!path.startsWith(root + sep)) return res.writeHead(403).end();
  stat(path, (err, entry) => {
    if (err || !entry.isFile()) return res.writeHead(404).end();
    const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
      '.glb':'model/gltf-binary', '.webp':'image/webp', '.png':'image/png' };
    res.writeHead(200, { 'content-type': mime[extname(path)] || 'application/octet-stream' });
    createReadStream(path).pipe(res);
  });
});
const rootURL = process.argv[2] || await new Promise((ok, err) => {
  server.once('error', err);
  server.listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + server.address().port));
});

let browser;
try {
  browser = await (engine === 'webkit' ? webkit : chromium).launch({
    ...(process.env.BROWSER_BINARY ? { executablePath:process.env.BROWSER_BINARY } : {}),
    ...(engine === 'chromium' ? { args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] } : {}),
  });
  const phone = devices['iPhone 13'];
  const page = await browser.newPage({
    ...phone, viewport: { width:390, height:844 }, screen: { width:390, height:844 },
    deviceScaleFactor:1, reducedMotion:'reduce',
  });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('favicon.ico')) errors.push(msg.text()); });
  page.on('response', res => {if (!res.ok() && !res.url().endsWith('/favicon.ico')) errors.push(res.status() + ' ' + res.url());});
  if (process.env.UI_ONLY_QA === '1') {
    if (process.argv[2]) throw new Error('UI_ONLY_QA only applies to the local test server');
    // Software rendering can stall the VM for seconds per frame. Preserve the
    // first real WebGL composition and all scene updates, but skip subsequent
    // compositing so interaction/phase checks are not called visual validation.
    const src=readFileSync('dist/game.js','utf8');
    let source=src
      .replace(/sky\.update\(elapsed,eye,state,\{[^;]+\);/, m => 'if(!loading.hidden)'+m)
      .replace('preferences.filmEffects!==false','false').replace("preferences.art??'original'","preferences.art??'ink-and-brass'").replace('renderer.render(world,eye);', 'if(!loading.hidden||window.qaForceComposite){renderer.render(world,eye);window.qaForceComposite=false;}');
    assert.notEqual(source,src);
    if(process.env.CAPTURE_QA)source=source.replace("powerPreference:'high-performance'", "preserveDrawingBuffer:true,powerPreference:'high-performance'");
    await page.route('**/game.js', r => r.fulfill({contentType:'text/javascript',body:source}));
  }
  await page.goto(rootURL, { waitUntil:'domcontentloaded' });
  try { await page.locator('#loading').waitFor({ state:'hidden', timeout:60000 }); }
  catch (error) { throw new Error('Boot: ' + await page.locator('#loadDetail').textContent() + ' | ' + errors.join(' | '), { cause:error }); }
  console.log(engine,'booted');
  assert(await page.locator('#view').evaluate(canvas => canvas.width > 0 && canvas.height > 0));
  const tap = id => page.locator('#' + id).tap();
  const select = (id, value) => page.locator('#' + id).selectOption(value);
  const capture = async name =>{
    if(!process.env.CAPTURE_QA)return;
    if(process.env.UI_ONLY_QA==='1') {
      await page.evaluate(() => window.qaForceComposite=true);
      await page.waitForFunction(()=>window.qaForceComposite===false);
    }
    await page.screenshot({path:resolve(process.env.CAPTURE_QA,engine+'-'+name+'.png'),animations:'disabled'});
  };
  await capture('entry-isometric');
  const data = async key => page.locator('#view').evaluate((e, k) => e.dataset[k], key);
  const waitData = (key,value) => page.waitForFunction(([k,v]) => document.querySelector('#view').dataset[k] === v, [key,value]);

  await page.evaluate(() => {
    const canvas = document.querySelector('#view');
    const cue = document.querySelector('#combatCue');
    window.qaPhases = [];
    window.qaCues = [];
    new MutationObserver(() => {
      if(cue.dataset.phase==='windup') window.qaCues.push(cue.textContent.split(' · ')[0]);
      if(window.qaCues.length>500)window.qaCues.shift();
    }).observe(cue,{ childList:true,attributes:true,attributeFilter:['data-phase'] });
    new MutationObserver(mutations => {
      for (const mutation of mutations) if (['data-phase','data-enemy-phase'].includes(mutation.attributeName)) {
        const val = canvas.getAttribute(mutation.attributeName);
        window.qaPhases.push([mutation.attributeName, val, performance.now()]);
        if (window.qaPhases.length > 500) window.qaPhases.shift();
      }
    }).observe(canvas, { attributes:true, attributeFilter:['data-phase','data-enemy-phase'] });
  });

  await waitData('enemy', '');
  assert.equal(await page.locator('#lock').getAttribute('aria-pressed'),'false','empty floor cannot lock');
  await tap('audit');
  assert(await page.locator('#report').isVisible());
  await tap('debugSystem');
  await select('quality','steady');
  await tap('debugVisuals');
  await select('screenWeatherStyle','rain');
  const intensity=page.locator('#screenWeatherIntensity');
  await intensity.focus();await intensity.press('End');
  assert.equal(await page.locator('#screenWeatherLevel').textContent(),'200%');
  assert.equal(await intensity.getAttribute('aria-valuetext'),'200 percent');
  await select('screenWeatherStyle','off');
  await tap('debugCombat');
  const weapons = ['rivet','anvil','survey','weavers','aegis'];
  const mobs = ['rook','kilnback','loomstalker','trunnion','ray'];
  const mobHeights={rook:1.91,kilnback:1.34,loomstalker:1.52,trunnion:.92,ray:1.46};
  async function tapSpawned(id){
    const rect=await page.locator('#view').boundingBox();
    const x=0,z=-7,target={x:4.7*Math.sin(ISO_YAW),z:z+4.7*Math.cos(ISO_YAW)};
    const frame=isoFrame({x,z,aspect:rect.width/rect.height,target});
    const p=isoScreen(frame,{...target,y:mobHeights[id]*.58});
    await page.touchscreen.tap(rect.x+(1+p.x)*rect.width/2,rect.y+(1-p.y)*rect.height/2);
  }

  const movesByMob={rook:['Bell Clapper','Bell Skirt'],kilnback:['Slag Stamp','Kiln Fan'],
    loomstalker:['Shuttle Shear','Spindle Line'],trunnion:['Guide Rail','Track Spade'],ray:['Prism Sweep','Lens Fold']};
  for (const id of ['equipWeapon','enemyType','spawnEnemy','clearEnemy']) {
    assert(await page.locator('#' + id).evaluate(e => !!e.closest('#report')), id + ' belongs in Debug');
  }
  assert(!(await page.locator('#attack').evaluate(e => !!e.closest('#report'))),'Attack stays on field');
  const optionValues = id => page.locator('#' + id + ' option').evaluateAll(opts => opts.map(o => o.value));
  assert.deepEqual(await optionValues('equipWeapon'),ARSENAL.map(x=>x.id));
  for (const id of mobs) assert((await optionValues('enemyType')).includes(id), 'mob ' + id);
  await tap('close');

  if(process.env.LAYOUT_ONLY!=='1'){
  if(engine==='chromium' && process.env.CHECK_MULTITOUCH==='1'){
    const cdp=await page.context().newCDPSession(page);
    const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    const point=async(id,n)=>{
      const {x,y,width,height}=await page.locator('#'+id).boundingBox();
      return {id:n,x:Math.round(x+width/2),y:Math.round(y+height/2)};
    };
    const stick=await point('stick',1), button=await point('attack',2), moved={...stick,y:stick.y-39};
    await dispatch('touchStart',[stick]);
    await dispatch('touchMove',[moved]);
    await page.waitForFunction(()=>document.querySelector('#status').textContent==='IN MOTION');
    await dispatch('touchStart',[moved,button]);
    await page.waitForFunction(()=>document.querySelector('#view').dataset.phase!=='idle');
    assert(await page.locator('#stick').evaluate(el=>el.classList.contains('held')));
    await dispatch('touchCancel',[]);
    await page.waitForFunction(()=>!document.querySelector('#stick').classList.contains('held'));
    await waitData('phase','idle');
    await cdp.detach();
    checked.push('simultaneous Chromium movement + Attack and touch cancellation');
  }
  for (const perspective of ['iso']) {
    for (const id of weapons) {
      await tap('audit');
      await select('equipWeapon',normalizeEquipmentChoice(id));
      await page.waitForFunction(id=>document.getElementById('equipWeapon').value===id,normalizeEquipmentChoice(id));
      await tap('close');
      await waitData('weapon',id);
      await waitData('phase','idle');
      await page.waitForFunction(() => Number(document.querySelector('#stamina').getAttribute('aria-valuenow')) >= 65);
      await page.evaluate(() => window.qaPhases.length = 0);
      await tap('attack');
      await page.waitForFunction(() => window.qaPhases.some(([attr,value]) => attr === 'data-phase' && value !== 'idle'));
      await waitData('phase','idle');
      await waitData('perspective',perspective);
      if(id==='survey'||id==='aegis')await capture('idle-'+perspective+'-'+id);
      const phases = await page.evaluate(() => window.qaPhases.filter(row => row[0] === 'data-phase').map(row => row[1]));
      assert(phases.includes('active'), id + ' reached active: ' + phases.join(', '));
      assert(phases.includes('recovery') || phases.includes('recover'), id + ' reached recovery: ' + phases.join(', '));
      checked.push(perspective + ' attack ' + id);
      const moveKeys={
        rivet:['rivet-cleave','rivet-return'],anvil:['anvil-ram','anvil-upper'],survey:['survey-rake','survey-jab'],
        weavers:['weavers-shear','weavers-double'],aegis:['aegis-swipe','aegis-drop'],
      };
      for(let slot=1;slot<3;slot++){
        await page.waitForFunction(() => Number(document.querySelector('#stamina').getAttribute('aria-valuenow')) >= 60);
        await page.waitForFunction(n=>document.querySelector('#attackAlt'+n).dataset.ready==='true',slot);
        await tap('attackAlt'+slot);
        await waitData('attackMove',moveKeys[id][slot-1]);
        await waitData('phase','idle');
        checked.push(id+' distinct move '+slot);
      }
      if (process.env.VERBOSE_QA) console.log(checked.at(-1));
    }
  }

  for (const id of mobs) {
    await tap('audit');
    await select('enemyType',id);
    await page.evaluate(() => window.qaCues.length=0);
    await tap('spawnEnemy');
    if (await page.locator('#report').isVisible()) await tap('close');
    await waitData('enemy',id);
    if (await page.locator('#lock').getAttribute('aria-pressed')==='true') await tap('lock');
    await tapSpawned(id);
    await page.waitForFunction(() => document.querySelector('#lock').getAttribute('aria-pressed') === 'true');
    assert((await page.locator('#combatCue').textContent()).trim().length > 0);
    await page.waitForFunction(() => document.querySelector('#view').dataset.enemyPhase !== 'idle');
    if(process.env.CHECK_BOTH_MOVES==='1'){
      await page.waitForFunction(names=>names.every(name=>window.qaCues.includes(name)),movesByMob[id],{timeout:35000});
      checked.push(id+' both signature moves reached');
    }
    await tap('roll');
    await tap('audit');
    await tap('clearEnemy');
    if (await page.locator('#report').isVisible()) await tap('close');
    await waitData('enemy','');
    assert.equal(await page.locator('#lock').getAttribute('aria-pressed'),'false');
    checked.push('spawn, lock, enemy phase, roll and clear ' + id);
    if (process.env.VERBOSE_QA) console.log(checked.at(-1));
  }

  // A stationary player should take a real in-game hit; a menu does not
  // advance an attack clock, and Practice/Combat Lab reset clears encounters.
  await tap('audit');
  await select('enemyType','rook');
  await tap('spawnEnemy');
  if (await page.locator('#report').isVisible()) await tap('close');
  await waitData('enemy','rook');
  const hp = () => page.locator('#playerHp').evaluate(e => e.value);
  assert.equal(await hp(),100);
  await page.waitForFunction(() => document.querySelector('#playerHp').value < 100,{},{timeout:45000});
  const playerAfterHit=await hp();
  assert(playerAfterHit>0 && playerAfterHit<100,'visible integrity lost from enemy hit');
  await page.waitForFunction(() => document.querySelector('#view').dataset.enemyPhase === 'windup');
  await tap('audit');
  const paused = { phase:await data('enemyPhase'), hp:await hp() };
  await page.waitForTimeout(1500);
  assert.equal(await data('enemyPhase'),paused.phase,'Debug must pause enemy timeline');
  assert.equal(await hp(),paused.hp,'Debug must pause damage');
  await tap('close');
  await tap('practice');
  await tap('mode-circuit');
  await waitData('mode','circuit');
  assert(!(await page.locator('#attack').isVisible()),'Practice Circuits remain non-combat');
  await tap('practice');
  await tap('mode-combat');
  await waitData('mode','combat');
  await waitData('enemy','');
  assert.equal(await hp(),100,'new Combat Lab restores integrity');
  assert.equal(await page.locator('#lock').getAttribute('aria-pressed'),'false');
  checked.push('stationary player hit, Debug pause, legacy Practice and clean Combat Lab restart');
  }

  await tap('audit');
  await select('enemyType','ray');
  await tap('spawnEnemy');
  if (await page.locator('#report').isVisible()) await tap('close');
  await waitData('enemy','ray');
  await waitData('perspective','iso');
  if (await page.locator('#lock').getAttribute('aria-pressed')==='true') await tap('lock');
  await tapSpawned('ray');
  assert.equal(await page.locator('#lock').getAttribute('aria-pressed'),'true');
  await capture('locked-lantern-ray');
  for (const [width,height,cutout] of [[320,568],[390,844],[430,932],[568,320],[844,390],[390,844,true],[844,390,true]]) {
    await page.setViewportSize({ width,height });
    const layout=width+'x'+height+(cutout?' mock cutout':'');
    let override;
    if(cutout) {
      const insets = width>height ? {top:0,bottom:21,left:47,right:47} : {top:47,bottom:34,left:0,right:0};
      const css=await page.evaluate(async () => (await fetch('./arena.css')).text());
      override=await page.addStyleTag({content:css.replace(/env\(safe-area-inset-(top|bottom|left|right)\)/g,(_,side)=>insets[side]+'px')});
    }
    const dimensions = await page.evaluate(() => {
      const hit = id => {
        const e=document.getElementById(id), b=e.getBoundingClientRect();
        return {
          x:b.x,y:b.y,w:b.width,h:b.height,
          target:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
        };
      };
      return Object.fromEntries(['lock','attack','attackAlt1','attackAlt2','roll','stamina','objective','combatHud','stick','orbit'].map(id => [id,hit(id)]));
    });
    const intersects = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
    for (const id of ['lock','attack','attackAlt1','attackAlt2','roll']) {
      const r=dimensions[id];
      assert(r.w>=44 && r.h>=44 && r.target, layout+' '+id+' '+JSON.stringify(r));
    }
    for(const alternate of ['attackAlt1','attackAlt2'])for(const other of ['roll','attack','stick','orbit'])
      assert(!intersects(dimensions[alternate],dimensions[other]), alternate+' overlaps '+other+' at '+layout);
    assert(!intersects(dimensions.attackAlt1,dimensions.attackAlt2));
    assert(!intersects(dimensions.attack,dimensions.roll),'Attack and Roll overlap: ' + layout);
    for (const a of ['attack','roll']) for (const b of ['stamina','objective']) {
      assert(!intersects(dimensions[a],dimensions[b]), a + ' overlaps ' + b + ' at ' + layout);
    }
    assert(!intersects(dimensions.stamina,dimensions.objective), 'stamina overlaps objective at ' + layout);
    await tap('audit');
    for(const tab of ['debugCombat','debugVisuals','debugSystem']){
      await tap(tab);
      assert(await page.locator('#report').evaluate(e => e.scrollWidth <= e.clientWidth+2),'debug '+tab+' does not scroll horizontally');
    }
    await tap('debugCombat');
    await tap('close');
    checked.push(layout+' Attack / Roll / Lock targets and Debug bounds');
    if(override)await override.evaluate(e=>e.remove());
  }
  const equipped=await data('weapon');
  await tap('audit');
  await page.locator('#armoryRecord summary').tap();
  await tap('inspectWeapon');
  assert(await page.locator('#modelExit').isVisible(),'Armory inspection is available');
  await tap('modelNext');
  assert.equal(await data('weapon'),equipped,'Previewing does not change equipped weapon');
  await tap('modelExit');
  await tap('close');
  checked.push('Weapon dossier and paused preview retain current equipment');
  await tap('audit');
  await tap('debugVisuals');
  await tap('models');
  assert(await page.locator('#modelExit').isVisible(),'Model inspection remains available');
  await tap('modelExit');
  await waitData('perspective','iso');
  assert(await page.locator('#combatCue').isVisible(),'Isometric cue remains visible after inspection');
  checked.push('Isometric gameplay remains active after model inspection');
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,process.env.UI_ONLY_QA==='1'?'first WebGL frame + UI/simulation':'unmodified continuous WebGL',checked.join('; '));
} catch(error) {
  console.error('FAIL after: ' + checked.join('; '),error);
  process.exitCode=1;
} finally {
  if (browser) await browser.close();
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
}
