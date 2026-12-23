import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base=new URL('./dist/',import.meta.url);
const presetSource=new URL('sky-presets.js',base);
let presetModule;
try { presetModule=await import(presetSource); }
catch (error) {
  console.error('Cannot import dist/sky-presets.js:',error.message);
  process.exit(2);
}
const { SKY_PRESETS }=presetModule;
let shader='';
try { shader=await readFile(new URL('weather-sky.js',base),'utf8'); }
catch (error) { if(error.code!=='ENOENT') throw error; }
const cases=[];
const check=(name,body)=>cases.push({name,body});
const weatherModes=new Set(['none','dust','rain','storm','snow','pollen']);
const finite=(number,name)=>assert.ok(typeof number==='number'&&Number.isFinite(number),`${name} must be finite`);
const bounded=(value,low,high,name)=>{
  finite(value,name);
  assert.ok(value>=low&&value<=high,`${name}: ${value} not within [${low}, ${high}]`);
};
const components=['horizon','zenith','low','high','fogColor','sunColor'];
const absoluteColor=(value,name)=>{
  if(typeof value==='string'&&/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)){
    let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(x=>x+x).join('');
    return absoluteColor(parseInt(hex,16),name);
  }
  if(typeof value==='number'){
    assert.ok(Number.isInteger(value)&&value>=0&&value<=0xffffff,`${name} is not a 24-bit color`);
    return [value>>16&255,value>>8&255,value&255].map(k=>k/255);
  }
  if(Array.isArray(value)&&value.length===3){
    for(const channel of value) bounded(channel,0,1,name);
    return value;
  }
  assert.fail(`${name} is not a valid color (expected RGB hex or normalized RGB triplet)`);
};
const luminance=rgb=>rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
const colorDistance=(p,q)=>Math.sqrt(p.reduce((s,n,i)=>s+(n-q[i])**2,0)/p.length);
const textKind=p=>[p.id,p.name,p.kind,JSON.stringify(p.FX)].join(' ').toLowerCase();

check('11 unique, named weather presets with useful descriptions',()=>{
  assert.ok(Array.isArray(SKY_PRESETS));
  assert.equal(SKY_PRESETS.length,11);
  const unique=(f)=>new Set(SKY_PRESETS.map(p=>String(p[f]).trim().toLowerCase()));
  assert.equal(unique('id').size,11);
  assert.equal(unique('name').size,11);
  for(const p of SKY_PRESETS){
    assert.match(String(p.id),/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i);
    assert.ok(typeof p.name==='string'&&p.name.trim().length>=3,`Missing label: ${p.id}`);
    assert.ok(typeof p.description==='string'&&p.description.trim().length>=8,`Missing description: ${p.id}`);
  }
});

check('finite sun, low/high clouds, haze and weather controls',()=>{
  for(const p of SKY_PRESETS){
    for(const field of components) absoluteColor(p[field],`${p.id}.${field}`);
    for(const field of ['fogDensity','sunIntensity','clouds','altitude','depth','wind']) finite(p[field],`${p.id}.${field}`);
    bounded(p.fogDensity,.006,.052,`${p.id}.fogDensity`);
    bounded(p.sunIntensity,.32,3.8,`${p.id}.sunIntensity`);
    bounded(p.clouds,0,1,`${p.id}.clouds`);
    assert.ok(p.altitude>0&&p.wind>=0,`${p.id}: cloud height/wind out of range`);
    assert.ok(p.depth>0,`${p.id}.depth cannot collapse the volume`);
    assert.ok(Array.isArray(p.sun)&&p.sun.length===3,`${p.id}.sun requires x/y/z`);
    p.sun.forEach((x,i)=>finite(x,`${p.id}.sun[${i}]`));
    assert.ok(Math.hypot(...p.sun)>.05,`${p.id}.sun cannot lie at light target`);
    assert.ok(weatherModes.has(p.kind),`${p.id}: invalid weather kind ${p.kind}`);
    bounded(p.FX,0,1,`${p.id}.FX`);
    assert.ok(p.kind==='none'?p.FX===0:p.FX>0,`${p.id}: particle intensity does not match kind`);
  }
});

check('palette spread: every preset is distinct and collection spans light and dark',()=>{
  const rows=SKY_PRESETS.map(p=>({id:p.id,colors:components.flatMap(f=>absoluteColor(p[f],`${p.id}.${f}`))}));
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const {id:a,colors:p}=rows[i],{id:b,colors:q}=rows[j];
    assert.ok(colorDistance(p,q)>.025,`${a} and ${b} are near duplicate palettes`);
  }
  const horizons=SKY_PRESETS.map(p=>luminance(absoluteColor(p.horizon,p.id)));
  const span=Math.max(...horizons)-Math.min(...horizons);
  assert.ok(span>.08,`Horizon luminance spread is only ${span.toFixed(3)}`);
});

check('multiple weather modes including clear, precipitation and dark/light moods',()=>{
  const labels=SKY_PRESETS.map(textKind);
  const mode=(pattern)=>labels.some(label=>pattern.test(label));
  assert.ok(mode(/clear|sun|dawn|daylight|blue/),'No fair-weather sky');
  assert.ok(mode(/rain|drizz|storm|shower|snow|sleet/),'No visible precipitation or storm mode');
  assert.ok(mode(/night|moon|midnight|noct|star/),'No low-light/night mode');
  assert.ok(mode(/fog|mist|overcast|haze|smoke|cloud/),'No cloud, fog or haze mood');
  const modes=new Set(SKY_PRESETS.map(p=>p.kind));
  for(const kind of ['none','rain','storm','snow','dust']) assert.ok(modes.has(kind),`Missing ${kind} mode`);
});

check('lighting readiness proxy: no completely black preset and meaningful key-light range',()=>{
  const intensities=SKY_PRESETS.map(p=>p.sunIntensity);
  assert.ok(Math.max(...intensities)-Math.min(...intensities)>.1,'Key light does not vary');
  for(const p of SKY_PRESETS){
    const key=luminance(absoluteColor(p.sunColor,p.id))*p.sunIntensity;
    const sky=Math.max(...['horizon','zenith','fogColor'].map(k=>luminance(absoluteColor(p[k],p.id))));
    assert.ok(key>.001||sky>.015,`${p.id} is numerically too dark before scene fill`);
  }
});

check('quality tiers cap offscreen pixels, sampling, and update rates',async()=>{
  assert.ok(shader,'dist/weather-sky.js not present yet');
  const {SKY_QUALITY}=await import(new URL('weather-sky.js',base));
  const target={
    steady:{width:192,height:96,steps:8,interval:.65},
    auto:{width:288,height:144,steps:12,interval:.34},
    detail:{width:576,height:288,steps:24,interval:.35}
  };
  assert.deepEqual(Object.keys(SKY_QUALITY).sort(),Object.keys(target).sort());
  for(const [tier,want] of Object.entries(target)){
    const got=SKY_QUALITY[tier];
    for(const [key,value] of Object.entries(want))
      assert.equal(got[key],value,`${tier}.${key} unexpectedly changed`);
    const upper=got.width*got.height*got.steps/got.interval;
    const limit=tier==='steady'?227000:tier==='auto'?1464000:11376000;
    assert.ok(upper<limit,`${tier} declared cost exceeds sample budget: ${upper}`);
  }
  assert.match(shader,/for\(int i=0;i<24;i\+\+\)/,'Detail shader must execute the declared 24-step bound');
  assert.match(shader,/WebGLRenderTarget|RenderTarget/i,'No declared offscreen render target');
  assert.match(shader,/fallback|haze/i,'Missing named haze/fallback path');
  // Static declared bounds do not prove GPU execution or throughput.
});

check('scheduler issues one capped volume pass on refresh then restores render target',async()=>{
  assert.ok(shader,'dist/weather-sky.js not present yet');
  const T=await import(new URL('vendor/three.module.min.js',base));
  const {makeWeatherSky,SKY_QUALITY,WEATHER_POINTS}=await import(new URL('weather-sky.js',base));
  const world=new T.Scene();
  const camera=new T.PerspectiveCamera();
  const player={x:0,z:7};
  const sun=new T.DirectionalLight(),rim=new T.DirectionalLight(),fill=new T.HemisphereLight();
  world.add(sun,rim,fill);
  world.fog=new T.FogExp2(0x000000,.01);
  const original={id:'previous'}, frames=[];
  let active=original;
  const renderer={
    isWebGLRenderer:true,
    getRenderTarget(){return active},
    setRenderTarget(dest){active=dest},
    render(scene){frames.push({width:active.width,height:active.height,steps:scene.children[0].material.uniforms.steps.value})}
  };
  const sky=makeWeatherSky(T,world,renderer,{sun,rim,touch:true});
  for(const [j,tier] of ['auto','steady','detail'].entries()){
    if(j>0)sky.setMode(tier);
    const before=frames.length,t=j*4,{width,height,steps,interval}=SKY_QUALITY[tier];
    sky.update(t,camera,player);
    assert.equal(active,original,'Previous renderer target was not restored');
    assert.equal(frames.length,before+1,`${tier}: refresh must issue exactly one offscreen render`);
    assert.deepEqual(frames.at(-1),{width,height,steps});
    for(let i=1;i<=9;i++)sky.update(t+interval*i/10,camera,player);
    assert.equal(frames.length,before+1,`${tier}: repainted unnecessarily between refreshes`);
    sky.update(t+interval+.001,camera,player);
    assert.equal(frames.length,before+2,'Scheduled refresh did not run');
  }
  const particles=world.children.find(object=>object.isPoints);
  const dome=world.children.find(object=>object.isMesh);
  const drawsBeforeCel=frames.length;
  sky.setCel(true);assert.equal(dome.material.uniforms.ink.value,1);assert.equal(particles.material.uniforms.ink.value,1);
  sky.setCel(false);assert.equal(dome.material.uniforms.ink.value,0);assert.equal(frames.length,drawsBeforeCel);
  assert.equal(WEATHER_POINTS,192);
  assert.equal(particles.geometry.attributes.position.count,WEATHER_POINTS);
  for(const p of SKY_PRESETS){
    sky.setPreset(p.id);
    assert.equal(particles.visible,p.kind!=='none','Particle switch did not match preset');
    assert.equal(world.fog.density,p.fogDensity);
    if(p.lightBalance){assert.equal(fill.intensity,p.lightBalance.fill);assert.equal(rim.intensity,p.lightBalance.rim);}
    else assert.ok(fill.intensity>=.9&&rim.intensity>=1.2,`${p.id}: baseline fill/rim fell below planned floor`);
    assert.equal(sun.intensity,p.sunIntensity);
  }
});

check('volume failures switch to haze instead of retrying every frame',async()=>{
  assert.ok(shader,'dist/weather-sky.js not present yet');
  const T=await import(new URL('vendor/three.module.min.js',base));
  const {makeWeatherSky}=await import(new URL('weather-sky.js',base));
  const world=new T.Scene(), camera=new T.PerspectiveCamera();
  const previous={previous:true};
  let current=previous, attempts=0;
  const renderer={
    isWebGLRenderer:true,
    getRenderTarget(){return current},
    setRenderTarget(target){current=target},
    render(){attempts++;throw Error('test render failure')}
  };
  const sky=makeWeatherSky(T,world,renderer);
  for(let tick=0;tick<9;tick++)sky.update(tick,camera,{x:0,z:7});
  assert.equal(attempts,1);
  assert.equal(current,previous);
  assert.equal(sky.stats().volumeTarget,false);
  const dome=world.children.find(object=>object.isMesh);
  assert.equal(dome.material.uniforms.available.value,0);
  const unsupported=makeWeatherSky(T,new T.Scene(),{});
  unsupported.update(1,camera,{x:0,z:7});
  assert.equal(unsupported.stats().volumeTarget,false);
});

let failed=0;
for(const {name,body} of cases){
  try { await body(); console.log(`PASS  ${name}`); }
  catch(error){ failed++; console.error(`FAIL  ${name}\n      ${error.message}`); }
}
console.log(`${cases.length-failed}/${cases.length} weather checks passed (not a GPU, contrast or iPhone proof)`);
process.exitCode=failed?1:0;
