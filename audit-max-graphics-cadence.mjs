// Run the actual game render loop with the established mock DOM + real
// Three.js/GLB entry fixture. This is a cadence and authority regression,
// not a GPU benchmark or proof of the phone's actual refresh rate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fixture=readFileSync(new URL('./integration-audit.mjs',import.meta.url),'utf8');
const marker=fixture.indexOf(' frame(4);assert.equal(els.get(\'loading\').hidden,true);');
assert(marker>0,'Entry fixture changed; review independent cadence harness');
let src=fixture.slice(0,marker);
const base=new URL('./',import.meta.url).href;
src=src.replace(/(['"])\.\/dist\//g,(_,q)=>q+base+'dist/');
// Test-only counter in the dynamically loaded game source. Never edits dist.
src=src.replace(".replace(/^import .*;\\s*$/gm,'');",".replace(/^import .*;\\s*$/gm,'').replace('function advance(){','function advance(){qaTicks++;');");
// Counter must be in the function's own lexical scope (not host test).
src=src.replace("code+'\\nreturn ()=>({state,", "'let qaTicks=0;\\n'+code+'\\nreturn ()=>({qaTicks,prev,accum,dtFixed,mode,scale,activeProfile,filmEnabled,filmMotion,graphics,screenWeather,state,");
src=src.replace("const makeModelDensity=(r,opts={})=>actualDensity(r,{...opts,load:fn=>loadRoster(fn,null,opts.tier==='standard'?'ultra':true)});","let forceUltraFailure=false;const makeModelDensity=(r,opts={})=>actualDensity(r,{...opts,load:fn=>forceUltraFailure?Promise.reject(Error('simulated Ultra packet outage')):loadRoster(fn,null,opts.tier==='standard'?'ultra':true)});");
assert(src.includes('qaTicks,prev,accum,dtFixed,mode,scale')&&src.includes('forceUltraFailure'),'Could not instrument cadence fixture');
src+=`
 frame(4);assert.equal(els.get('loading').hidden,true);
 assert.equal(state().dtFixed,1/60,'authoritative simulation frequency');
 const boot={mode:state().mode,scale:state().scale,film:state().filmEnabled,motion:state().filmMotion,
   sky:state().sky.stats().cloudBudget,shadow:state().graphics.stats().shadowSize,density:state().density.stats(),
   prefs:{...savedPrefs}};
 assert.equal(boot.mode,'detail');assert.equal(boot.scale,3);assert(boot.film&&boot.motion);
 assert.deepEqual(boot.density,{level:'detail',triangles:288880,cached:true});
 assert.equal(boot.shadow,4096);assert.equal(boot.sky.width,576);assert.equal(boot.sky.height,288);assert.equal(boot.sky.steps,24);
 assert.equal(boot.prefs.maxGraphicsProfile,1);assert.equal(boot.prefs.screenWeatherIntensity,200);
 const rows=[];
 els.get('practice').events.click();els.get('mode-free').events.click();
 els.get('gameTempo').value='100';els.get('gameTempo').events.change();
 for(const quality of ['steady','auto','detail']){
  els.get('quality').value=quality;els.get('quality').events.change();
  assert.equal(state().mode,quality);
  for(const hz of [30,60,90,120]){
   els.get('reset').events.click();const start=state(),t0=start.qaTicks,t1=start.prev;
   const initialRender=rendered;
   // A tiny positive offset prevents floating-point equality at exactly 1 s
   // from randomly dropping the 60th step.
   down('KeyW');
   for(let k=1;k<=hz;k++)queue.shift()(now=t1+1000*k/hz+(k===hz?.0001:0));
   up('KeyW');
   const after=state();
   assert.equal(rendered-initialRender,hz,'one scene render per provided callback in mock renderer');
   assert.equal(after.qaTicks-t0,60,'authoritative tick count per second at '+hz+'Hz / '+quality);
   rows.push({quality,hz,ticks:after.qaTicks-t0,renders:rendered-initialRender,x:after.state.x,z:after.state.z,stamina:after.state.stamina,scale:after.scale,shadow:after.graphics.stats().shadowSize,cloud:after.sky.stats().cloudBudget});
   assert.equal(after.dtFixed,1/60);
  }
 }
 for(const row of rows){
   assert(Math.abs(row.x-rows[0].x)<1e-8&&Math.abs(row.z-rows[0].z)<1e-8,'quality or callback frequency changed movement');
   assert.equal(row.stamina,rows[0].stamina);
 }
 // Owner's deliberate opt-down survives a full new entry execution.
 els.get('quality').value='steady';els.get('quality').events.change();
 els.get('filmEffects').value='off';els.get('filmEffects').events.change();
 els.get('filmMotion').value='off';els.get('filmMotion').events.change();
 els.get('meshLevel').value='base';await els.get('meshLevel').events.change();
 els.get('screenWeatherIntensity').value='40';els.get('screenWeatherIntensity').events.change();
 els.get('arenaAtmosphere').value='off';els.get('arenaAtmosphere').events.change();
 els.get('traceOpt').events.click();
 const chosen={...savedPrefs};queue.length=0;els.clear();for(const k of Object.keys(events))delete events[k];
 const rebootCode='let qaTicks=0;\\n'+code+'\\nreturn ()=>({qaTicks,prev,mode,scale,filmEnabled,filmMotion,density,graphics,sky,resizeProbe:(w,h,dpr,cap)=>{innerWidth=w;innerHeight=h;devicePixelRatio=dpr;renderer.capabilities={maxTextureSize:cap};size();}});';
 const next=await new AsyncFunction(...Object.keys(globals),rebootCode)(...Object.values(globals));
 queue.shift()(next().prev+1000/60);
 assert.equal(els.get('loading').hidden,true);
 assert.equal(next().mode,'steady');assert.equal(next().scale,.72);assert.equal(next().filmEnabled,false);assert.equal(next().filmMotion,false);
 assert.deepEqual(next().density.stats(),{level:'base',triangles:144440,cached:false});
 assert.equal(savedPrefs.maxGraphicsProfile,1);for(const k of ['quality','meshLevel','screenWeatherIntensity','arenaAtmosphere','filmEffects','filmMotion','trace'])assert.equal(savedPrefs[k],chosen[k],k+' persisted');
 assert.equal(els.get('screenWeatherIntensity').value,'40');assert.equal(els.get('arenaAtmosphere').value,'off');assert.equal(els.get('traceOpt')['aria-pressed'],'false');
 const reloaded={mode:next().mode,scale:next().scale,film:next().filmEnabled,motion:next().filmMotion,density:next().density.stats(),prefs:{...savedPrefs}};
 els.get('quality').value='detail';els.get('quality').events.change();
 const caps=[];
 for(const [w,h,ratio,limit] of [[390,844,3,2048],[844,390,3,2048],[430,932,3,8192],[1024,1366,3,8192],[320,568,2,1024]]){
  next().resizeProbe(w,h,ratio,limit);const q=next();
  assert(q.scale<=ratio+1e-9&&q.scale<=3+1e-9&&w*h*q.scale*q.scale<=3600000+.00001);
  assert(Math.max(w,h)*q.scale<=limit+.00001);assert(q.graphics.stats().shadowSize<=limit);
  caps.push({w,h,ratio,limit,scale:q.scale,pixels:Math.floor(w*q.scale)*Math.floor(h*q.scale),shadow:q.graphics.stats().shadowSize});
 }
 // A failed Ultra packet must leave the built Standard scene playable,
 // with the visible selector agreeing with current geometry.
 savedPrefs.meshLevel='detail';forceUltraFailure=true;queue.length=0;els.clear();for(const k of Object.keys(events))delete events[k];
 const fallback=await new AsyncFunction(...Object.keys(globals),rebootCode)(...Object.values(globals));
 queue.shift()(fallback().prev+1000/60);assert.equal(els.get('loading').hidden,true);
 assert.deepEqual(fallback().density.stats(),{level:'base',triangles:144440,cached:false});
 assert.equal(els.get('meshLevel').value,'base');assert.match(els.get('meshStatus').textContent,/Ultra did not load/);
 console.log(JSON.stringify({boot,rows,reloaded,caps,ultraLoadFailure:{...fallback().density.stats(),message:els.get('meshStatus').textContent}},null,2));
}finally{global.document=before;}
`;
await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
