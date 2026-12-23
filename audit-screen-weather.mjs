import assert from 'node:assert/strict';
import {SCREEN_WEATHER_OPTIONS,SCREEN_WEATHER_INTENSITY,makeScreenWeather,screenWeatherBudget,weatherEdgeWeight} from './dist/screen-weather.js';
const canvas=()=>{const state={requests:0,marks:0,clears:0,fills:0,frame:[],stops:[]};
 const createGradient=()=>({addColorStop(offset,color){state.stops.push([offset,color]);}});
 const ctx={setTransform(){},clearRect(){state.clears++;state.frame=[];state.stops=[];},drawImage(_sprite,x,y,w,h){state.marks++;state.frame.push({x,y,w,h,alpha:this.globalAlpha});},createLinearGradient:createGradient,createRadialGradient:createGradient,fillRect(){state.fills++;},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){}};
 return {hidden:false,width:300,height:150,state,getContext(){state.requests++;return ctx;},ownerDocument:{createElement:()=>canvas()}};
};
const c=canvas(),fx=makeScreenWeather(c);
assert.deepEqual(SCREEN_WEATHER_OPTIONS.map(s=>s.id),['off','rain','mist','snow','embers']);
fx.resize(390,844);
for(let i=0;i<100;i++)fx.draw(1/60);
assert(c.hidden);assert.equal(c.state.requests,0);
for(const option of SCREEN_WEATHER_OPTIONS.slice(1)){
 assert.equal(fx.set(option.id),option);fx.draw(1/60);assert(!c.hidden);
 const {marks,draws}= {marks:c.state.marks,draws:fx.stats().draws};
 for(let i=0;i<60;i++)fx.draw(1/60);
 assert(c.state.marks>marks);assert(fx.stats().draws-draws<=31);
 const oldMarks=c.state.marks;fx.draw(1/60,{reduced:true});
 const staticDraws=fx.stats().draws;assert(fx.stats().static);
 for(let i=0;i<60;i++)fx.draw(1/60,{reduced:true});
 assert.equal(fx.stats().draws,staticDraws);assert.equal(c.state.marks,oldMarks);
 fx.draw(0,{visible:false});assert(c.hidden);
 fx.draw(0);assert(!c.hidden);
}
assert.equal(c.state.requests,1);
assert.equal(fx.set('invalid').id,'off');assert(c.hidden);const clears=c.state.clears;fx.draw(.06);assert.equal(c.state.clears,clears);
for(const quality of ['auto','steady','detail','typo'])for(const [w,h] of [[320,568],[844,390],[1280,720],[3840,2160],[4320,7680],[Infinity,NaN]]){
 const d=screenWeatherBudget(w,h,quality);
 assert(d.width>0&&d.height>0&&d.width*d.height<=(quality==='detail'?600000:400000)&&Math.max(d.width,d.height)<=(quality==='detail'?1280:960));
}
const high=canvas(),maxFX=makeScreenWeather(high);
maxFX.resize(390,844);maxFX.set('snow');maxFX.setIntensity(200);
maxFX.draw(0,{quality:'detail'});
const highFrames=maxFX.stats().draws;
for(let i=0;i<120;i++)maxFX.draw(1/120,{quality:'detail'});
assert.equal(maxFX.stats().draws-highFrames,60);
assert.equal(high.width,390);assert.equal(high.height,844);
assert.equal(weatherEdgeWeight(.5,.49),0);assert(weatherEdgeWeight(.04,.11)>.8);
assert(weatherEdgeWeight(.19,.49)<weatherEdgeWeight(.04,.49));
assert.deepEqual(SCREEN_WEATHER_INTENSITY,{min:0,max:200,default:100});
const limits={rain:105,mist:8,snow:61,embers:33};
const energy=c=>c.state.frame.reduce((n,a)=>n+a.alpha,0);
const edgeStop=c=>Number(c.state.stops.at(-1)[1].match(/,([0-9.]+)\)$/)[1]);
for(const option of SCREEN_WEATHER_OPTIONS.slice(1)){
 const intensityCanvas=canvas(), e=makeScreenWeather(intensityCanvas);
 assert.equal(e.stats().intensity,100);e.resize(390,844);e.set(option.id);
 assert.equal(e.setIntensity(-40),0);
 for(let i=0;i<60;i++)e.draw(1/60);
 assert(intensityCanvas.hidden);assert.equal(intensityCanvas.state.requests,0);
 e.setIntensity(100);e.draw(0);
 const baseline=energy(intensityCanvas),{width,height}=intensityCanvas;
 assert(baseline>0);
 assert.equal(e.setIntensity('200.51'),200);
 e.draw(0);
 const strong=energy(intensityCanvas);
 assert(strong>1.65*baseline,`${option.id}: stronger artwork should noticeably change contrast`);
 assert.equal(intensityCanvas.width,width);assert.equal(intensityCanvas.height,height);
 assert(intensityCanvas.state.frame.length<=limits[option.id]);
 assert(intensityCanvas.state.frame.every(a=>a.alpha>=0&&a.alpha<=.81));
 const peakCenter=intensityCanvas.state.frame.filter(a=>a.x<195&&a.x+a.w>195&&a.y<413&&a.y+a.h>413);
 if(option.id!=='mist')assert.equal(peakCenter.length,0,`${option.id}: edge accents must not cover aim center`);
 assert.equal(e.setIntensity(NaN),200);assert.equal(e.setIntensity(''),200);assert.equal(e.setIntensity(null),200);
 assert.equal(e.setIntensity(19.6),20);e.draw(0);assert(energy(intensityCanvas)<baseline*.4);
 // Active slider movement during animation does not create above-budget frames.
 const frames=e.stats().draws;
 for(let i=0;i<120;i++){e.setIntensity(50+i);e.draw(1/120);}
 assert(e.stats().draws-frames<=30);
 e.setIntensity(200);e.draw(0,{reduced:true});const staticFrames=e.stats().draws;
 const capped=edgeStop(intensityCanvas);
 for(let i=0;i<120;i++)e.draw(1/120,{reduced:true});
 assert.equal(e.stats().draws,staticFrames);assert.equal(intensityCanvas.state.frame.length,0);
 e.setIntensity(100);e.draw(0,{reduced:true});assert.equal(edgeStop(intensityCanvas),capped);
 e.setIntensity(20);e.draw(0,{reduced:true});assert(edgeStop(intensityCanvas)<capped*.3);
 const before=e.stats().draws;
 e.setIntensity(0);assert(intensityCanvas.hidden);e.draw(.067);assert.equal(e.stats().draws,before);
 e.set('off');e.setIntensity(200);e.draw(.067);assert(intensityCanvas.hidden);assert.equal(e.stats().draws,before);
}
// Style swaps recolor sprites only; their density and center falloff stay put.
const celCanvas=canvas(),celWeather=makeScreenWeather(celCanvas);
celWeather.resize(390,844);celWeather.set('snow');celWeather.draw(0);
const originalMarks=celCanvas.state.frame.length,originalSize=celCanvas.width*celCanvas.height;
celWeather.setCel(true);celWeather.draw(0);
assert.equal(celCanvas.state.frame.length,originalMarks);
assert.equal(celCanvas.width*celCanvas.height,originalSize);
celWeather.setCel(false);celWeather.draw(0);assert.equal(celCanvas.state.frame.length,originalMarks);
const missing=makeScreenWeather({hidden:false,getContext(){return null;}});
missing.set('rain');missing.draw(.04);assert(!missing.stats().available);
console.log('PASS four opt-in screen weather presets, no Off frame work, static Reduce Motion, 0–200% edge intensity, bounded raster/cadence and readable center.');
