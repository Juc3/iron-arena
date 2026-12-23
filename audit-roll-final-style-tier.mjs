import {makeLatestSelection} from './dist/arsenal-selection.js';
import {makeAllCastArt} from './dist/aoe-cast-art.js';
import {fitArsenalRange} from './dist/arsenal-inspection.js';
import {makeForgePresentationClock} from './dist/forge-presentation-clock.js';
import {makeForgeMotionTrace} from './dist/forge-motion-trace.js';
import {makeRunWindFX} from './dist/run-wind-fx.js';
import {applyForgeSupportBalance} from './dist/forge-support-balance.js';
import {makePlayerHitArt} from './dist/player-hit-art.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Three from './dist/vendor/three.module.min.js';
import {installTouchLayout} from './dist/touch-layout.js';
import {createArmament,ARMAMENT_ART,poseArmamentDetail} from './dist/combat-art.js';
import {ARMORY_RECORDS} from './dist/armory-records.js';
import {makeInputBuffer,clearBuffer,bufferTick,combatInputGates,combatRollCue} from './dist/combat-input.js';
import {makeCombatFX} from './dist/combat-fx.js';
import {RAIL_DRILL,createRailDrill,stepRailDrill,railDrillText} from './dist/rail-drill.js';
import {createAnnexCast,requestAnnexCast,stepAnnexCast,resetAnnexCast,cancelAnnexCast,annexCastStatus,makeAnnexMarker} from './dist/annex-cast.js';
import {makeWeaponSound} from './dist/weapon-sound.js';
import {makeCombatMobs} from './dist/combat-mobs.js';
import {makeCombatPose} from './dist/combat-pose.js';
import * as ForgePhysics from './dist/forge-physics.js';
import {sampleForgeStance} from './dist/forge-stance.js';
import {forgePreviewRange} from './dist/forge-inspection.js';
import {makeForgeFootwork} from './dist/forge-footwork.js';
import {FORGE_MOVES,forgeMoveFor} from './dist/forge-moves.js';
import {describeDodgeTrace,makeDodgeTrace,traceDodge} from './dist/dodge-trace.js';
import {makeHeroLinkages} from './dist/hero-linkages.js';
import {WEAPONS,ENEMY_MOVES,createCombatant,startAttack,advanceCombat,resolveHit,inAttackFootprint,cancelAttack,resetCombatant} from './dist/combat-core.js';
import {FIXED_COMBAT_IDS,MOB_IDS,HP,spawnPoint,normalizedBearing,canWalkClear,chooseMove,steerMachine} from './dist/combat-lab.js';
import {makeArena} from './dist/arena.js';
import {makeComicHero} from './dist/comic-hero.js';
import {makeCharacterInkOutline} from './dist/character-ink-outline.js';
import {makeArenaLights} from './dist/arena-lights.js';
import {createNightFx} from './dist/night-fx.js';
import {makeArenaHorizon} from './dist/arena-horizon.js';
import {loadRoster as importRoster} from './dist/roster-assets.js';
import {makeFoundryHero,makeFoundryMobs} from './dist/roster-runtime.js';
const loadRoster=(fn,reader,detail=false)=>importRoster(fn,async url=>{const b=await fs.promises.readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);},detail);
import {ART_STYLES,makeArtStyles} from './dist/art-styles.js';
import {makeModelDensity as actualDensity} from './dist/model-density.js';
const makeModelDensity=(r,opts={})=>actualDensity(r,{...opts,load:fn=>loadRoster(fn,null,opts.tier==='standard'?'ultra':true)});
import {installIOSGraphics} from './dist/ios-graphics.js';
import {makeWeatherSky} from './dist/weather-sky.js';
import {SCREEN_WEATHER_OPTIONS,makeScreenWeather} from './dist/screen-weather.js';
import {ISO_YAW,ISO_NEAR,ISO_ELEVATION,isoAxes,isoFrame,normalizeIsoZoom,clampIsoElevation,isoOrbitGesture,isoLock,isoSwipe,installIsoCutaway,isoTap,isoScreen} from './dist/isometric.js';
import {viewFov,firstAimPitch,firstFrame} from './dist/view-mode.js';
import {applyArmorMaterials} from './dist/armor-materials.js';
import {makeGait,buildFootIK,applyGroundedArt} from './dist/foot-gait.js';
import {motionCues,isoRollAccent} from './dist/motion-lens.js';
import {makeIdleDirector,applyIdleArt,IDLE_VARIANTS} from './dist/hero-idles.js';
import {MAX_STAMINA,ROLL,DIRECTIONAL_ROLLS,createState,step,rollPose} from './dist/motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './dist/forge-dodge-rig.js';
import {runAudit} from './dist/audit-core.js';
import {spawnPractice,makePractice,stepPractice,practiceLockChange,practiceHud,rollPhaseLabel,swipeDirection} from './dist/practice.js';
import {nearbyLock} from './dist/proximity-lock.js';
import {targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget,pickSwipeTarget} from './dist/lock.js';
const grad={addColorStop(){}};
const ctx={createLinearGradient(){return grad},createRadialGradient(){return grad},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){},fillRect(){},beginPath(){},ellipse(){},stroke(){},moveTo(){},lineTo(){},closePath(){}};
const els=new Map(),events={},queue=[];
const mock=()=>({style:{},dataset:{},classList:{add(){},remove(){}},events:{},captures:new Set(),
 addEventListener(k,f){this.events[k]=f;},setPointerCapture(id){this.captures.add(id);},hasPointerCapture(id){return this.captures.has(id);},releasePointerCapture(id){this.captures.delete(id);},
 getBoundingClientRect(){return {left:20,top:687,width:78,height:78}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},querySelector(){return mock()},append(){},replaceChildren(){},getContext(){return ctx},showModal(){this.open=true},close(){this.open=false}
});
const doc={getElementById(id){if(!els.has(id))els.set(id,mock());if(id==='view')els.get(id).getBoundingClientRect=()=>({left:0,top:0,width:390,height:844});return els.get(id);},createElement:mock,addEventListener(k,f){if(k==='visibilitychange')events.visibilitychange=f;},hidden:false};
let rendered=0,worldEye=null;
class Renderer{constructor(){this.shadowMap={};this.info={render:{calls:135}};}setPixelRatio(){}setSize(){}render(scene,camera){rendered++;if(scene.name!=='weapon-foreground'&&camera!==worldEye)worldEye=camera;assert(scene.name==='weapon-foreground'||scene.children.length>8);assert(Number.isFinite(camera.position.x));scene.updateMatrixWorld();}}
let inspectEnemyHit=null;
const auditedResolveHit=(frame,origin,...rest)=>{
 if(frame?.canHit)inspectEnemyHit?.(frame,origin,...rest);
 return resolveHit(frame,origin,...rest);
};
import {normalizeGameTempo,gameTempoForMode} from './dist/game-tempo.js';
import * as Spell from './dist/combat-spells.js';
import * as ForgeCombo from './dist/forge-combos.js';
import * as ForgeCharge from './dist/forge-charge.js';
import {spellVisuals,spellFocus} from './dist/spell-fx.js';
import {makeForgeCastArt} from './dist/forge-cast-art.js';
import {makePerformanceSelector} from './dist/forge-performance-variants.js';
import {makeArmedIdleArt as realArmedIdleArt} from './dist/armed-idle-art.js';
const reducedMedia={matches:false};
let lastArmedIdle=null;
const makeArmedIdleArt=()=>{const impl=realArmedIdleArt();return {sample(...args){const got=impl.sample(...args);lastArmedIdle=got;return got;}};};
import {makeForgeChargeArt as realForgeChargeArt} from './dist/forge-charge-art.js';
let lastChargeArt=null;
const makeForgeChargeArt=()=>{const impl=realForgeChargeArt();return {...impl,sample(...args){const got=impl.sample(...args);lastChargeArt=got;return got;}};};
import * as ArsenalRegistry from './dist/arsenal-registry.js';
import * as ArsenalProps from './dist/arsenal-props.js';
import * as NewSpells from './dist/aoe-protocols.js';
import {aoeVisuals,areaCueStyle,FOCUS_PERSPECTIVE_CUE} from './dist/aoe-protocol-fx.js';
const globals={makeLatestSelection,makeAllCastArt,fitArsenalRange,...ArsenalRegistry,...ArsenalProps,...NewSpells,aoeVisuals,areaCueStyle,FOCUS_PERSPECTIVE_CUE,makeForgeChargeArt,makeArmedIdleArt,makeForgePresentationClock,makeForgeMotionTrace,makeRunWindFX,applyForgeSupportBalance,makePlayerHitArt,makePerformanceSelector,makeForgeCastArt,spellVisuals,spellFocus,...ForgeCharge,...Spell,...ForgeCombo,normalizeGameTempo,gameTempoForMode,...ForgePhysics,FORGE_MOVES,forgeMoveFor,sampleForgeStance,forgePreviewRange,makeForgeFootwork,describeDodgeTrace,makeDodgeTrace,traceDodge,makeHeroLinkages,createArmament,ARMAMENT_ART,poseArmamentDetail,ARMORY_RECORDS,ENEMY_MOVES,makeInputBuffer,clearBuffer,bufferTick,combatInputGates,combatRollCue,makeCombatFX,makeWeaponSound,RAIL_DRILL,createRailDrill,stepRailDrill,railDrillText,createAnnexCast,requestAnnexCast,stepAnnexCast,resetAnnexCast,cancelAnnexCast,annexCastStatus,makeAnnexMarker,makeCombatMobs,makeCombatPose,WEAPONS,createCombatant,startAttack,advanceCombat,resolveHit:auditedResolveHit,cancelAttack,resetCombatant,FIXED_COMBAT_IDS,MOB_IDS,HP,spawnPoint,normalizedBearing,canWalkClear,chooseMove,steerMachine,T:{...Three,WebGLRenderer:Renderer},installTouchLayout,makeArena,makeComicHero,makeCharacterInkOutline,makeArenaHorizon,makeArenaLights,createNightFx,loadRoster,makeFoundryHero,makeFoundryMobs,installIOSGraphics,makeWeatherSky,SCREEN_WEATHER_OPTIONS,makeScreenWeather,ISO_YAW,ISO_NEAR,ISO_ELEVATION,isoAxes,isoFrame,normalizeIsoZoom,clampIsoElevation,isoOrbitGesture,isoLock,isoSwipe,installIsoCutaway,isoTap,isoScreen,viewFov,firstAimPitch,firstFrame,applyArmorMaterials,makeGait,buildFootIK,applyGroundedArt,motionCues,isoRollAccent,makeIdleDirector,applyIdleArt,IDLE_VARIANTS,MAX_STAMINA,ROLL,DIRECTIONAL_ROLLS,applyForgeDodgeRig,forgeDodgeLift,createState,step,rollPose,runAudit,nearbyLock,targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget,pickSwipeTarget,ART_STYLES,makeArtStyles,makeModelDensity,spawnPractice,makePractice,stepPractice,practiceLockChange,practiceHud,rollPhaseLabel,swipeDirection,
 document:doc,window:{},innerWidth:390,innerHeight:844,devicePixelRatio:3,matchMedia:q=>q.includes('prefers-reduced-motion')?reducedMedia:({matches:q.includes('coarse')}),requestAnimationFrame:f=>queue.push(f),addEventListener:(k,f)=>events[k]=f,HTMLButtonElement:class{}};
const code=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'');
const before=global.document;global.document=doc;
try{
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const state=await new AsyncFunction(...Object.keys(globals),code+'\nreturn ()=>({state,locked,world,camera,isoCamera,opponents,sky,nightFx,gallery,perspective,presentedIso,cameraYaw,cameraElevation,cameraZoom,lockSource,lockRing,actor,gait,modelIndex,armoryIndex,annex,practice,patrolTime,styles,density,lab,combatant,armoryMotion,protocol,forgeCharge,hero,weaponPose,playerHitArt,graphicsPaused,gameplayReady});')(...Object.values(globals));
 let now=performance.now();const paint=ms=>queue.shift()(now+=ms);
 const frame=(n=1)=>{for(let i=0;i<n;i++)paint(1000/60);};
 const down=code=>events.keydown({code,target:null,preventDefault(){},repeat:false});const up=code=>events.keyup({code});
 const canvas=els.get('view'),stick=els.get('stick');
 const pointer=(id,x,y,pointerType='touch')=>({pointerId:id,clientX:x,clientY:y,button:0,pointerType,preventDefault(){}});
 const point=t=>{const p=isoScreen(state().presentedIso,{x:t.x,y:t.height*.58,z:t.z});return [(p.x+1)*195,(1-p.y)*422];};
 const tapTarget=(t,id=11)=>{const e=pointer(id,...point(t));canvas.events.pointerdown(e);canvas.events.pointerup(e);};

 // Independent exact production-entry audit. Actual Three.js + GLBs, same DOM
 // handlers and render loop, but mocked DOM/GPU; no physical iPhone claim.
 const results=[],arms=['rivet','anvil','survey','weavers','aegis'],heavy=new Set(['anvil','survey','aegis']);
 const mounted=()=>{const root=state().hero.group;
  const i=root.children.findIndex(n=>n.children.some(c=>c.userData.armamentId));
  assert(i>=0,'actual equipped mount root');return [root.children[i],root.children[i+1]];
 };
 const rails=()=>[0,1].map(i=>state().hero.group.getObjectByName('phase-dock-latch-'+i));
 const grips=()=>[state().hero.group.getObjectByName('combat-grip-R'),state().hero.group.getObjectByName('combat-grip-L')];
 const assertUnit=m=>assert.deepEqual(m.scale.toArray(),[1,1,1]);
 const signature=()=>[...mounted(),...rails()].flatMap(n=>n.visible?[true,...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray()]:[false]);
 const click=id=>els.get(id).events.click();
 const choose=id=>{click('practice');click('mode-'+id);frame(2);};
 const equip=id=>{els.get('equipWeapon').value=id;els.get('equipWeapon').events.change();};
 const startRoll=()=>{state().state.stamina=100;down('Space');up('Space');frame(2);assert.notEqual(state().state.rollTime,null,'actual roll started');};
 const untilRoll=p=>{let guard=0;while(state().state.rollTime!==null&&state().state.rollTime<ROLL.duration*p&&guard++<80)frame();assert(guard<80&&state().state.rollTime!==null,'actual phase reached');};
 const finishRoll=()=>{let guard=0;while(state().state.rollTime!==null&&guard++<80)frame();assert(guard<80);};
 function inspect(label){
  const live=state(),ms=mounted(),rs=rails(),gs=grips();assert(rs.every(Boolean)&&gs.every(Boolean));
  const rolling=live.state.rollTime!==null,id=live.lab.weapon,combat=['combat','endless','rail'].includes(live.practice.mode),visible=live.actor.visible&&(combat||live.armoryIndex>=0);
  assert(ms.every(n=>n.matrixWorld.elements.every(Number.isFinite))&&rs.every(n=>n.matrixWorld.elements.every(Number.isFinite)),label+' finite transforms');
  const prop=ms[0].children[0];assert(prop?.userData.armamentId,label+' mounted prop identity');
  if(live.armoryIndex<0)assert.equal(prop.userData.armamentId,id,label+' no stale equipped prop');
  if(!visible||!rolling){
   assert(rs.every(r=>!r.visible),label+' stale dock latch');ms.forEach(assertUnit);
   if(!visible){assert(ms.every(m=>!m.visible),label+' hidden field no prop');assert(gs.every(g=>!g.visible),label+' hidden field no grip');}
   else{assert(ms[0].visible,label+' normal equip visible');assert.equal(ms[1].visible,prop.userData.armamentId==='weavers',label+' twin mount normal');}
  }else{
   const u=rollPose(live.state.rollTime,live.state.rollSpec).u,edge=Math.min(u,1-u),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
   const dock=smooth((edge-.09)/.09),width=Math.max(.012,1-smooth((edge-.008)/.082)),held=edge<=.09;
   const show=heavy.has(id)?dock>.015:held?width>.024:dock>.015;
   assert.equal(ms[0].visible,show,label+' correct visible phase '+u);assert.equal(ms[1].visible,id==='weavers'&&show,label+' twin phase');
   if(heavy.has(id)||!held)assert(gs.every(g=>!g.visible),label+' released/compact no occupied sleeves');
   if(dock<=.65)assert(rs.every(r=>!r.visible),label+' latch only extends seated');
  }
  return {label,weapon:id,rolling,visible,mode:live.practice.mode,phase:rolling?live.state.rollTime/ROLL.duration:null,latches:rs.filter(r=>r.visible).length,visibleProps:ms.filter(m=>m.visible).length};
 }
 frame(4);assert(state().gameplayReady);els.get('gameTempo').value='100';els.get('gameTempo').events.change();
 const baseCount=state().density.stats().triangles;
 const cuffMap=()=>new Map(state().hero.rig.legs.flatMap(l=>l.elbow.children.filter(n=>n.isMesh&&n.name.endsWith(' (armed cuff)')).map(n=>[n,n.geometry])));
 const sourceMap=()=>new Map(state().hero.rig.legs.flatMap(l=>l.elbow.children.filter(n=>n.isMesh&&!n.name.endsWith(' (armed cuff)')).map(n=>[n,n.geometry])));
 const pinOriginal=rails().map(r=>({object:r,material:r.material,geometry:r.geometry,key:r.material.customProgramCacheKey()}));
 const materialOwner=()=>state().hero.rig.torso.children.find(n=>n.isMesh&&n.name.includes('torso｜Praetor｜bronze_terminals'));
 function checkRailIdentity(label){
  rails().forEach((r,i)=>{assert.equal(r,pinOriginal[i].object,label+' pin identity');assert.equal(r.geometry,pinOriginal[i].geometry,label+' geometry identity');assert.equal(r.material,pinOriginal[i].material,label+' material identity');assert.equal(r.material,materialOwner().material,label+' latch shares chassis style material');assert.equal(r.material.customProgramCacheKey(),pinOriginal[i].key,label+' shader key stable');});
 }
 async function tier(level){const select=els.get('meshLevel');select.value=level;await select.events.change();assert.equal(state().density.stats().level,level);assert.equal(state().density.stats().triangles,level==='base'?baseCount:baseCount*2);}
 function style(id){const select=els.get('artStyle');select.value=id;select.events.change();assert.equal(state().styles.stats().style,id);assert.equal(state().styles.stats().extraPasses,0);}
 for(const id of arms){
  choose('combat');equip(id);await tier('base');frame(2);checkRailIdentity(id+' normal base');
  const baseCuffs=cuffMap(),baseSources=sourceMap();
  startRoll();
  const u=state().state.rollTime/ROLL.duration;assert(u>0&&u<.09,'actual early roll frame');
  click('audit');frame();const t=state().state.rollTime;
  const stable=signature();
  for(const s of ART_STYLES){style(s.id);paint(0);assert.equal(state().state.rollTime,t);assert.deepEqual(signature(),stable,'art style must not alter current pose');checkRailIdentity(id+' early '+s.id);results.push(inspect(id+' early '+s.id));}
  await tier('detail');paint(0);assert.equal(state().state.rollTime,t);assert.deepEqual(signature(),stable,'geometry tier must not alter current transforms');
  checkRailIdentity(id+' early ultra');results.push(inspect(id+' early ultra'));
  const ultraSources=sourceMap(),ultraCuffs=cuffMap();assert([...baseSources].some(([n,g])=>ultraSources.get(n)!==g),'real source geometries swapped');
  for(const [n,g] of baseCuffs)if(n.visible)assert.notEqual(ultraCuffs.get(n),g,'held early cuff must follow new source geometry');
  await tier('base');paint(0);assert.deepEqual(signature(),stable);results.push(inspect(id+' early returned base'));
  for(const [n,g] of baseSources)assert.equal(sourceMap().get(n),g,'base source geometry identity restored');
  for(const [n,g] of baseCuffs)if(n.visible)assert.equal(cuffMap().get(n),g,'cached base cuff identity restored');
  click('close');frame();untilRoll(.35);click('audit');frame();const mid=signature(),phase=state().state.rollTime;
  assert(rails()[0].visible,'actual dock latch visible at mid-roll');
  for(const s of ART_STYLES){style(s.id);paint(0);assert.equal(state().state.rollTime,phase);assert.deepEqual(signature(),mid);checkRailIdentity(id+' compact '+s.id);results.push(inspect(id+' compact '+s.id));}
  await tier('detail');paint(0);assert.deepEqual(signature(),mid);checkRailIdentity(id+' compact ultra');results.push(inspect(id+' compact ultra'));
  await tier('base');paint(0);assert.deepEqual(signature(),mid);results.push(inspect(id+' compact base'));
  click('close');frame(2);finishRoll();results.push(inspect(id+' resumed base'));
 }
 // Actual failure-free material registry stability across repeated visits:
 const warm=state().styles.stats().materials;
 for(const id of arms){equip(id);frame();checkRailIdentity(id+' final ready');}
 assert.equal(state().styles.stats().materials,warm,'no extra materials on cached equips');
 console.log(JSON.stringify({checks:results.length,rendered,baseCount,finalMaterials:warm,results},null,2));
}finally{global.document=before;}
