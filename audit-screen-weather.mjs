import assert from 'node:assert/strict';
import {SCREEN_WEATHER_OPTIONS,makeScreenWeather,screenWeatherBudget,weatherEdgeWeight} from './dist/screen-weather.js';
const canvas=()=>{const state={requests:0,marks:0,clears:0,fills:0};const createGradient=()=>({addColorStop(){}});
 const ctx={setTransform(){},clearRect(){state.clears++;},drawImage(){state.marks++;},createLinearGradient:createGradient,createRadialGradient:createGradient,fillRect(){state.fills++;},beginPath(){},moveTo(){},lineTo(){},stroke(){}}; 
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
 assert(d.width>0&&d.height>0&&d.width*d.height<=400000&&Math.max(d.width,d.height)<=960);
}
assert.equal(weatherEdgeWeight(.5,.49),0);assert(weatherEdgeWeight(.04,.11)>.8);
assert(weatherEdgeWeight(.19,.49)<weatherEdgeWeight(.04,.49));
const missing=makeScreenWeather({hidden:false,getContext(){return null;}});
missing.set('rain');missing.draw(.04);assert(!missing.stats().available);
console.log('PASS four opt-in screen weather presets, no Off frame work, static Reduce Motion, bounded raster/cadence and overlay fade.');
