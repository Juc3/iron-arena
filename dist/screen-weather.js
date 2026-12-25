// Optional screen-space atmosphere. No game-camera dependence, readback, assets,
// world pass, or independent animation loop. Authored in CSS pixels; raster
// budget is deliberately lower than the world, since these strokes are soft.
// Visual priority: Diablo IV VFX developer update (Dec 2021).
// Budget: Epic Niagara scalability practices; fixed batches and opt-out.
export const SCREEN_WEATHER_OPTIONS=Object.freeze([
 Object.freeze({id:'off',label:'Off',description:'Only the selected sky and world weather are shown.'}),
 Object.freeze({id:'rain',label:'Slanting Rain',description:'Fine distant rain and soft, long foreground streaks. The fight stays clear.'}),
 Object.freeze({id:'mist',label:'Veil Mist',description:'Cool bands of mist drift at the screen edges without covering the center.'}),
 Object.freeze({id:'snow',label:'Windblown Snow',description:'Two depths of soft flakes with a light sideways gust.'}),
 Object.freeze({id:'embers',label:'Furnace Updraft',description:'Sparse gold embers rise along the edges, with no ambient flashes.'})
]);
export const SCREEN_WEATHER_INTENSITY=Object.freeze({min:0,max:200,default:100});
const options=new Map(SCREEN_WEATHER_OPTIONS.map(option=>[option.id,option]));
const effectCounts={rain:105,mist:8,snow:61,embers:33};
const scaleFor={steady:.52,auto:.66,detail:1};
const rateFor={steady:24,auto:30,detail:60};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(n,d)=>((n%d)+d)%d;
export function screenWeatherBudget(width,height,quality='auto'){
 const w=Number.isFinite(width)?Math.max(1,width):1,h=Number.isFinite(height)?Math.max(1,height):1;
 const pixels=quality==='detail'?600000:400000,edge=quality==='detail'?1280:960;
 const scale=Math.min(scaleFor[quality]??scaleFor.auto,edge/Math.max(w,h),Math.sqrt(pixels/w/h));
 return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale)),rate:rateFor[quality]??rateFor.auto};
}
// Use a radial 2D margin rather than layering a bright veil across combat.
export function weatherEdgeWeight(x,y){
 const d=Math.hypot((x-.50)*1.8,(y-.49)*1.52);
 const f=clamp((d-.33)/.57,0,1);
 return f*f*(3-2*f);
}
function seedParticle(i){
 function rand(k){const n=Math.sin((i+1)*19.7189+k*83.367)*43758.5453;return n-Math.floor(n);}
 return [rand(1),rand(2),rand(3),rand(4),rand(5)];
}
const seeds=Array.from({length:105},(_,i)=>seedParticle(i));
const palette={
 mist:['231,237,247','150,188,215'],snow:['246,249,254','186,212,236'],
 embers:['255,225,175','240,150,86'],rain:['224,239,253','177,203,232']
};
function makeSprite(canvas,id,near,ink=false){
 const q=canvas.ownerDocument?.createElement?.('canvas');
 if(!q)return null;
 const rain=id==='rain';
 q.width=rain?32:64;q.height=64;
 const ctx=q.getContext('2d',{alpha:true});if(!ctx)return null;
 const color=palette[id][near?0:1];
 if(rain){
  const g=ctx.createLinearGradient(0,0,27,58);
  g.addColorStop(0,`rgba(${color},0)`);g.addColorStop(.36,`rgba(${color},.17)`);
  g.addColorStop(.85,`rgba(${color},.86)`);g.addColorStop(1,`rgba(${color},0)`);
  ctx.strokeStyle=ink?`rgba(${color},.83)`:g;ctx.lineCap=ink?'square':'round';ctx.lineWidth=near?2.4:1.35;
  ctx.beginPath();ctx.moveTo(9,1);ctx.lineTo(25,62);ctx.stroke();
 }else if(ink&&id!=='mist'){
  // Small straight-edged marks read as flakes or embers, not a glow sprite.
  ctx.fillStyle=`rgba(${color},.52)`;ctx.beginPath();ctx.moveTo(32,9);ctx.lineTo(57,32);ctx.lineTo(32,55);ctx.lineTo(7,32);ctx.closePath();ctx.fill();
  ctx.fillStyle=`rgba(${color},1)`;ctx.fillRect(23,23,18,18);
 }else{
  const g=ctx.createRadialGradient(32,32,0,32,32,31);
  g.addColorStop(0,`rgba(${color},1)`);
  g.addColorStop(id==='mist'?.22:.29,`rgba(${color},${id==='mist'?.48:.73})`);
  g.addColorStop(.72,`rgba(${color},${id==='mist'?.12:.14})`);g.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 }
 return q;
}
export function makeScreenWeather(canvas){
 let id='off',ctx, w=1,h=1,quality='',since=0,time=0,reducedBefore=null,dirty=true,draws=0;
 let visibleBefore=false,intensity=SCREEN_WEATHER_INTENSITY.default,strengthDirty=false;
 const sprites=new Map();let ink=false;
 function setCel(enabled){const next=!!enabled;if(next!==ink){ink=next;sprites.clear();dirty=true;}}
 function hide(){if(canvas&&!canvas.hidden)canvas.hidden=true;visibleBefore=false;}
 hide();
 function set(next){
  const chosen=options.get(next)??options.get('off');
  if(chosen.id!==id){id=chosen.id;time=0;since=0;dirty=true;reducedBefore=null;}
  if(id==='off')hide();
  return chosen;
 }
 function setIntensity(percent){
  const value=typeof percent==='string'&&percent.trim()?Number(percent):percent;
  if(!Number.isFinite(value))return intensity;
  const next=Math.round(clamp(value,SCREEN_WEATHER_INTENSITY.min,SCREEN_WEATHER_INTENSITY.max));
  if(next!==intensity){intensity=next;strengthDirty=true;}
  if(!intensity)hide();
  return intensity;
 }
 function resize(width,height){
  const ww=Number.isFinite(width)?Math.max(1,width):1,hh=Number.isFinite(height)?Math.max(1,height):1;
  if(ww===w&&hh===h)return;
  w=ww;h=hh;dirty=true;
 }
 function draw(dt,{reduced=false,visible=true,quality:qualityNext='auto'}={}){
  if(!canvas||id==='off'||!intensity||!visible){hide();return;}
  if(ctx===undefined){try{ctx=canvas.getContext('2d',{alpha:true});}catch{ctx=null;}}
  if(!ctx){hide();return;}
  if(!visibleBefore||reduced!==reducedBefore||quality!==qualityNext){
   dirty=true;canvas.hidden=false;visibleBefore=true;reducedBefore=reduced;quality=qualityNext;
  }
  const elapsed=clamp(Number.isFinite(dt)?dt:0,0,.067);
  if(!reduced){time=mod(time+elapsed,4096);since+=elapsed;}
  const budget=screenWeatherBudget(w,h,quality);
  // A user edit may repaint a paused snapshot; automatic motion still uses
  // the original cadence, and a static impression redraws only on changes.
  if(!dirty&&(reduced?!strengthDirty:since+1e-6<1/budget.rate&&!(strengthDirty&&elapsed===0)))return;
  since=mod(since,1/budget.rate);
  let pair=sprites.get(id);
  if(!pair){pair=[makeSprite(canvas,id,false,ink),makeSprite(canvas,id,true,ink)];sprites.set(id,pair);}
  if(canvas.width!==budget.width)canvas.width=budget.width;
  if(canvas.height!==budget.height)canvas.height=budget.height;
  ctx.setTransform(budget.width/w,0,0,budget.height/h,0,0);
  ctx.globalAlpha=1;ctx.clearRect(0,0,w,h);
  if(reduced){paintStatic();dirty=strengthDirty=false;draws++;return;}
  const area=clamp(w*h/360000,.64,1), tier=quality==='steady'?.71:quality==='detail'?1:.89;
  const n=Math.max(4,Math.round(effectCounts[id]*area*tier));
  const strength=intensity*.01, edgeBoost=Math.max(0,strength-1);
  const opacityGain=strength*(.82+.18*strength); // 100% unchanged, 200% up to 2.36×
  for(let i=0;i<n;i++)paint(i,n,pair,opacityGain,edgeBoost);
  ctx.globalAlpha=1;dirty=strengthDirty=false;draws++;
 }
 function mark(image,x,y,width,height,alpha){
  if(!image||alpha<.006)return;
  ctx.globalAlpha=alpha;
  ctx.drawImage(image,x-width*.5,y-height*.5,width,height);
 }
 function paintStatic(){
  // Static edge falloff is intentionally a motion-free impression, not frozen
  // bright drops stuck in the playfield.
  const color=palette[id][1];
  const g=ctx.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.15,w*.5,h*.48,Math.max(w,h)*.61);
  // Never brighten the Reduce Motion edge beyond the original safe maximum.
  const amount=Math.min(1,intensity*.01);
  g.addColorStop(0,`rgba(${color},0)`);
  g.addColorStop(.63,`rgba(${color},${.007*amount})`);
  g.addColorStop(1,`rgba(${color},${(id==='mist'?.084:.043)*amount})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=1;
 }
 function paint(i,n,pair,opacityGain,edgeBoost){
  const [a,b,c,d,e]=seeds[i];
  const near=i===0||d>.68?1:0;
  let x,y,ww,hh,alpha;
  if(id==='rain'){
   const speed=(near?620:368)*(.77+b*.56), dx=speed*(.21+c*.045);
   x=mod(a*(w+90)+time*dx,w+90)-45;
   y=mod(b*(h+110)+time*speed,h+110)-55;
   hh=(near?74:43)*(.56+e*.73);ww=hh*.55;
   alpha=(near?.235:.168)*(.69+c*.46);
  }else if(id==='snow'){
   const speed=(near?62:34)*(.74+e*.61), curl=Math.sin(time*(.48+d*.85)+b*25);
   x=mod(a*(w+44)+time*speed*.59+curl*(near?19:9),w+44)-22;
   y=mod(b*(h+35)+time*speed,h+35)-17;
   ww=hh=(near?8.8:4.8)*(.62+c*.8);
   alpha=(near?.42:.30)*(.64+e*.36);
  }else if(id==='embers'){
   const speed=(near?57:36)*(.63+e*.60);
   x=mod(a*(w+36)+time*speed*.42+Math.sin(time*.69+i*2)*8,w+36)-18;
   y=mod(b*(h+48)-time*speed,h+48)-24;
   ww=(near?7.8:4.7)*(.68+c*.67);hh=ww*1.44;
   alpha=(near?.51:.33)*(.70+e*.30);
  }else{
   const speed=8+e*14;
   x=mod(a*(w+w*.63)+time*speed*(i%2===0?1:-1),w+w*.63)-w*.315;
   y=(i%2===0?.16:.79)*h+(b-.5)*h*.22+Math.sin(time*.21+i)*h*.022;
   ww=w*(.61+c*.39);hh=h*(.18+d*.19);
   alpha=.125*(.65+e*.38)/Math.max(1,n*.17);
  }
  const edge=weatherEdgeWeight(x/w,y/h);
  // No extra marks or backing pixels. Only the already visible edge strokes
  // grow; the quiet center never gets the extra coverage. Broad mist stays
  // fixed in size and is capped separately to keep warnings legible.
  const spread=id==='mist'?1:1+.22*edgeBoost*edge;
  const fade=id==='mist'?.10+edge*.9:edge;
  const cap=(id==='mist'?.23:.81)*fade;
  mark(pair[near],x,y,ww*spread,hh*spread,Math.min(cap,alpha*opacityGain*fade));
 }
 return {set,setIntensity,resize,draw,setCel,stats:()=>({id,intensity,draws,available:ctx!==null,static:reducedBefore===true})};
}
