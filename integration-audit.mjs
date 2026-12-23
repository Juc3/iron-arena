import {makeLatestSelection} from './dist/arsenal-selection.js';
import {makeAllCastArt} from './dist/aoe-cast-art.js';
import {fitArsenalRange,arsenalViewWindow,centerArsenalAssembly} from './dist/arsenal-inspection.js';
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
import {ROLL,DIRECTIONAL_ROLLS,MAX_STAMINA,createState,step,rollPose} from './dist/motion.js';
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
 getBoundingClientRect(){return {left:20,top:687,width:78,height:78}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},querySelector(){return mock()},append(...children){(this.children??=[]).push(...children);},replaceChildren(...children){this.children=children;},getContext(){return ctx},showModal(){this.open=true},close(){this.open=false}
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
const testT={...Three,WebGLRenderer:Renderer};
const packets=new Map();for(const item of ArsenalRegistry.ARSENAL)packets.set(item.id,await ArsenalProps.primeArsenalProp(testT,item.id));
assert(ArsenalRegistry.ARSENAL.every(x=>packets.get(x.id)||!ArsenalProps.arsenalRequiresPrepared(x.id)));
let savedPrefs={equipment:'rivet',protocolId:'arc',quality:'steady',meshLevel:'base',screenWeatherIntensity:5,arenaAtmosphere:'off',filmEffects:false,filmMotion:false,bob:false,blur:false,trace:false,sky:'moonlit-night',art:'original',screenWeather:'off',gameTempo:115},railPacket=null;
const localStorage={getItem:()=>JSON.stringify(savedPrefs),setItem:(k,v)=>{savedPrefs=JSON.parse(v);}};
const primePrepared=(T,id)=>id==='lantern-glaive'&&railPacket?railPacket():packets.get(id)??false;
const globals={makeLatestSelection,makeAllCastArt,fitArsenalRange,arsenalViewWindow,centerArsenalAssembly,...ArsenalRegistry,...ArsenalProps,...NewSpells,aoeVisuals,areaCueStyle,FOCUS_PERSPECTIVE_CUE,makeForgeChargeArt,makeArmedIdleArt,makeForgePresentationClock,makeForgeMotionTrace,makeRunWindFX,applyForgeSupportBalance,makePlayerHitArt,makePerformanceSelector,makeForgeCastArt,spellVisuals,spellFocus,...ForgeCharge,...Spell,...ForgeCombo,normalizeGameTempo,gameTempoForMode,...ForgePhysics,FORGE_MOVES,forgeMoveFor,sampleForgeStance,forgePreviewRange,makeForgeFootwork,describeDodgeTrace,makeDodgeTrace,traceDodge,makeHeroLinkages,createArmament,ARMAMENT_ART,poseArmamentDetail,ARMORY_RECORDS,ENEMY_MOVES,makeInputBuffer,clearBuffer,bufferTick,combatInputGates,combatRollCue,makeCombatFX,makeWeaponSound,RAIL_DRILL,createRailDrill,stepRailDrill,railDrillText,createAnnexCast,requestAnnexCast,stepAnnexCast,resetAnnexCast,cancelAnnexCast,annexCastStatus,makeAnnexMarker,makeCombatMobs,makeCombatPose,WEAPONS,createCombatant,startAttack,advanceCombat,resolveHit:auditedResolveHit,cancelAttack,resetCombatant,FIXED_COMBAT_IDS,MOB_IDS,HP,spawnPoint,normalizedBearing,canWalkClear,chooseMove,steerMachine,T:testT,installTouchLayout,makeArena,makeComicHero,makeCharacterInkOutline,makeArenaHorizon,makeArenaLights,createNightFx,loadRoster,makeFoundryHero,makeFoundryMobs,installIOSGraphics,makeWeatherSky,SCREEN_WEATHER_OPTIONS,makeScreenWeather,ISO_YAW,ISO_NEAR,ISO_ELEVATION,isoAxes,isoFrame,normalizeIsoZoom,clampIsoElevation,isoOrbitGesture,isoLock,isoSwipe,installIsoCutaway,isoTap,isoScreen,viewFov,firstAimPitch,firstFrame,applyArmorMaterials,makeGait,buildFootIK,applyGroundedArt,motionCues,isoRollAccent,makeIdleDirector,applyIdleArt,IDLE_VARIANTS,ROLL,DIRECTIONAL_ROLLS,MAX_STAMINA,applyForgeDodgeRig,forgeDodgeLift,createState,step,rollPose,runAudit,nearbyLock,targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget,pickSwipeTarget,ART_STYLES,makeArtStyles,makeModelDensity,spawnPractice,makePractice,stepPractice,practiceLockChange,practiceHud,rollPhaseLabel,swipeDirection,
 primeArsenalProp:primePrepared,localStorage,document:doc,window:{},innerWidth:390,innerHeight:844,devicePixelRatio:3,matchMedia:q=>q.includes('prefers-reduced-motion')?reducedMedia:({matches:q.includes('coarse')}),requestAnimationFrame:f=>queue.push(f),addEventListener:(k,f)=>events[k]=f,HTMLButtonElement:class{}};
const code=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'');
const before=global.document;global.document=doc;
try{
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const state=await new AsyncFunction(...Object.keys(globals),code+'\nreturn ()=>({state,locked,world,camera,isoCamera,opponents,sky,nightFx,gallery,perspective,presentedIso,cameraYaw,cameraElevation,cameraZoom,lockSource,lockRing,actor,gait,modelIndex,armoryIndex,annex,practice,patrolTime,styles,density,lab,combatant,armoryMotion,protocol,forgeCharge,hero,weaponPose,playerHitArt,track,armoryIds,mode,scale,filmEnabled,filmMotion,graphics,dtFixed});')(...Object.values(globals));
 let now=performance.now();const paint=ms=>queue.shift()(now+=ms);
 const frame=(n=1)=>{for(let i=0;i<n;i++)paint(1000/60);};
 const down=code=>events.keydown({code,target:null,preventDefault(){},repeat:false});const up=code=>events.keyup({code});
 const canvas=els.get('view'),stick=els.get('stick');
 const pointer=(id,x,y,pointerType='touch')=>({pointerId:id,clientX:x,clientY:y,button:0,pointerType,preventDefault(){}});
 const point=t=>{const p=isoScreen(state().presentedIso,{x:t.x,y:t.height*.58,z:t.z});return [(p.x+1)*195,(1-p.y)*422];};
 const tapTarget=(t,id=11)=>{const e=pointer(id,...point(t));canvas.events.pointerdown(e);canvas.events.pointerup(e);};
 
 frame(4);assert.equal(els.get('loading').hidden,true);
 assert.equal(state().mode,'detail');assert.equal(state().scale,3);assert.equal(state().dtFixed,1/60);
 assert.deepEqual(state().density.stats(),{level:'detail',triangles:288880,cached:true});
 assert.equal(state().graphics.stats().shadowSize,4096);assert.equal(state().sky.stats().cloudBudget.steps,24);
 assert(state().filmEnabled&&state().filmMotion);assert.equal(els.get('quality').value,'detail');assert.equal(els.get('meshLevel').value,'detail');
 assert.equal(els.get('screenWeatherIntensity').value,'200');assert.equal(savedPrefs.maxGraphicsProfile,1);
 for(const [k,v] of Object.entries({quality:'detail',meshLevel:'detail',screenWeatherIntensity:200,arenaAtmosphere:'on',filmEffects:true,filmMotion:true,bob:true,blur:true,trace:true,sky:'moonlit-night',art:'original',screenWeather:'off',gameTempo:115}))assert.equal(savedPrefs[k],v,k);
 console.log('PASS Maximum startup: legacy low settings migrate once, full Ultra loaded before first frame, 3× at 390×844 DPR3, 4K shadows, 24-step clouds, effects on; selected weather, style and gameplay speed retained.');
 const choices=ArsenalRegistry.ARSENAL.map(a=>a.id);
 assert.deepEqual(els.get('equipWeapon').children.map(o=>o.value),choices);
 assert.deepEqual(state().armoryIds,choices);
 assert.equal(state().state.stamina,200);
 assert.equal(state().track.style.transform,'scaleX(1)');
 assert.equal(els.get('reserveValue').textContent,'200');
 assert.equal(els.get('stamina')['aria-valuenow'],'200');
 assert.equal(els.get('stamina')['aria-valuetext'],'200 of 200 reserve (100 percent)');
 state().state.stamina=100;paint(0);
 assert.equal(state().track.style.transform,'scaleX(0.5)');assert.equal(els.get('reserveValue').textContent,'100');
 assert.equal(els.get('stamina')['aria-valuetext'],'100 of 200 reserve (50 percent)');
 state().state.stamina=MAX_STAMINA;paint(0);
 assert.equal(state().lab.equipment,'sunken-crown');
 assert.equal(state().weaponPose.assetRoot().userData.arsenalId,'sunken-crown');
 assert.equal(savedPrefs.equipment,'sunken-crown');assert.equal(els.get('protocolSelect').value,'arc');
 els.get('equipWeapon').value='anvil';els.get('equipWeapon').events.change();
 assert.equal(state().lab.equipment,'sunken-crown');assert.equal(els.get('equipWeapon').value,'sunken-crown');
 console.log('PASS retired starter equipment rejected, old preference migrated, actual replacement mounted and both pickers enumerate exactly 15 relics.');
 assert.equal(els.get('debugPaneCombat').hidden,false);
 assert.equal(els.get('debugPaneVisuals').hidden,true);
 els.get('debugVisuals').events.click();
 assert.equal(els.get('debugPaneCombat').hidden,true);
 assert.equal(els.get('debugPaneVisuals').hidden,false);
 assert.equal(els.get('debugVisuals')['aria-pressed'],'true');
 els.get('artStyle').value='ink-and-brass';els.get('artStyle').events.change();
 assert.match(els.get('styleDescription').textContent,/ink|comic/i);
 els.get('sky').value='foundry-midnight';els.get('sky').events.change();frame();
 assert.equal(state().sky.stats().preset,'foundry-midnight');
 assert.equal(state().nightFx.root.visible,true);assert.equal(state().gallery.stats().fixtures,8);
 els.get('arenaAtmosphere').value='off';els.get('arenaAtmosphere').events.change();frame();
 assert.equal(state().nightFx.root.visible,false);
 els.get('arenaAtmosphere').value='on';els.get('arenaAtmosphere').events.change();frame();
 assert.equal(state().nightFx.root.visible,true);
 els.get('sky').value='golden-dawn';els.get('sky').events.change();frame();
 assert.equal(state().nightFx.root.visible,false);
 els.get('artStyle').value='original';els.get('artStyle').events.change();
 els.get('screenWeatherIntensity').value='175';els.get('screenWeatherIntensity').events.input();
 assert.equal(els.get('screenWeatherLevel').textContent,'175%');
 assert.equal(els.get('screenWeatherIntensity')['aria-valuetext'],'175 percent');
 els.get('screenWeatherIntensity').events.change();
 els.get('debugSystem').events.click();assert.equal(els.get('debugPaneSystem').hidden,false);assert.equal(els.get('debugPaneVisuals').hidden,true);
 els.get('debugCombat').events.click();assert.equal(els.get('debugPaneCombat').hidden,false);assert.equal(els.get('debugPaneSystem').hidden,true);
 // Fresh character: each screen direction is reachable without a lock and
 // actual scene controls consume one deterministic profile.
 for(const [key,dir] of [['KeyW','forward'],['KeyD','right'],['KeyS','back'],['KeyA','left']]){
  els.get('reset').events.click();frame(2);
  const x=state().state.x,z=state().state.z;
  events.keydown({code:key,target:null,preventDefault(){},repeat:false});
  events.keydown({code:'Space',target:null,preventDefault(){},repeat:false});
  frame(3);
  assert.equal(state().state.rollDirection,dir);
  assert.equal(els.get('view').dataset.rollDirection,dir);
  events.keyup({code:key});events.keyup({code:'Space'});
  frame(44);
  assert(Math.abs(Math.hypot(state().state.x-x,state().state.z-z)-DIRECTIONAL_ROLLS[dir][0].distance)<.005);
 }
 els.get('reset').events.click();frame(2);assert.equal(els.get('objective').hidden,false);els.get('sky').value='distant-thunder';els.get('sky').events.change();frame(3);assert.equal(state().sky.stats().preset,'distant-thunder');assert.equal(state().locked,null);
 assert.equal(state().state.z,-7);assert.equal(state().practice.mode,'combat');
 assert(state().opponents.targets.every(t=>!t.group.visible));
 assert.equal(state().perspective,'iso');assert(worldEye.isOrthographicCamera);assert(state().actor.visible);
 const attackControls=['attack','attackAlt1','attackAlt2'];
 for(const [id,moves] of Object.entries(FORGE_MOVES))for(let slot=0;slot<3;slot++){
  els.get('reset').events.click();els.get('equipWeapon').value=ArsenalRegistry.normalizeEquipmentChoice(id);els.get('equipWeapon').events.change();frame(2);
  assert.equal(els.get('attackChoices').hidden,false);
  const btn=els.get(attackControls[slot]), touch=pointer(70+slot,205+slot*45,690);
  btn.events.pointerdown(touch);btn.events.pointerup(touch);frame(3);
  assert.equal(state().lab.heroFrame?.move?.action,moves[slot].action);
  assert.equal(canvas.dataset.attackMove,moves[slot].action);
  assert.equal(state().state.stamina,MAX_STAMINA-ArsenalRegistry.arsenalMoveFor(state().lab.equipment,slot).cost);
 }
 els.get('reset').events.click();els.get('equipWeapon').value='sunken-crown';els.get('equipWeapon').events.change();frame(3);
 const variations=[];
 for(let i=0;i<4;i++){
  state().state.stamina=MAX_STAMINA;
  down('KeyJ');up('KeyJ');frame(2);
  assert.equal(state().lab.heroFrame?.move?.action,'rivet-sweep');
  variations.push(state().lab.heroFrame.presentationVariant);
  // A second same attack during committed windup cannot advance the visual bag.
  down('KeyJ');up('KeyJ');frame(1);
  assert.equal(state().lab.heroFrame.presentationVariant,i%3);
  let guard=0;while((state().combatant.attack||state().combatant.cooldown>1e-8)&&guard++<150)frame(1);
  assert(guard<150);
 }
 assert.deepEqual(variations,[0,1,2,0]);
 els.get('reset').events.click();frame(2);
 down('KeyJ');up('KeyJ');frame(2);assert.equal(state().lab.heroFrame.presentationVariant,0);
 els.get('reset').events.click();els.get('equipWeapon').value='sunken-crown';els.get('equipWeapon').events.change();frame(3);
 down('KeyL');up('KeyL');frame(2);assert.equal(canvas.dataset.attackMove,'rivet-return');
 const alternate=els.get('attackAlt1'),altTouch=pointer(90,250,690);
 while(state().combatant.attack.spec.duration-state().combatant.attack.elapsed+state().combatant.attack.spec.cooldown>.10)frame(1);
 alternate.events.pointerdown(altTouch);frame(1);alternate.events.pointercancel(altTouch);
 for(let tick=0;tick<24;tick++){frame(1);assert.notEqual(canvas.dataset.attackMove,'rivet-cleave');}
 els.get('reset').events.click();frame(2);
 // The actual Roll button reports the same states accepted by the buffer.
 for(const cancelled of [false,true]){
  els.get('reset').events.click();els.get('equipWeapon').value='eclipse-talon';els.get('equipWeapon').events.change();frame(2);
  down('KeyL');up('KeyL');frame(2);
  assert.equal(els.get('rollReadiness').textContent,'Committed');
  while(state().combatant.attack&&state().combatant.attack.spec.duration-state().combatant.attack.elapsed>.10)frame(1);
  assert.equal(els.get('rollReadiness').textContent,'Can queue');
  const roll=els.get('roll'),touch=pointer(cancelled?108:107,350,780);
  roll.events.pointerdown(touch);frame();assert.equal(els.get('rollReadiness').textContent,'Queued');
  roll.events[cancelled?'pointercancel':'pointerup'](touch);
  for(let i=0;i<12&&!state().state.rolls;i++)frame();
  assert.equal(state().state.rolls,cancelled?0:1);
  if(!cancelled)assert(state().combatant.cooldown>0,'dodge starts while attack cooldown remains');
 }
 els.get('reset').events.click();els.get('equipWeapon').value='sunken-crown';els.get('equipWeapon').events.change();frame(2);
 const firstYaw=state().cameraYaw,firstEye=worldEye.quaternion.clone();
 const orbit=els.get('orbit');
 orbit.events.pointerdown(pointer(25,32,560));orbit.events.pointermove(pointer(25,82,563));frame(3);
 assert.equal(state().cameraZoom,100);assert(state().cameraYaw<firstYaw);assert(firstEye.angleTo(worldEye.quaternion)>.1);
 const picked=state().cameraYaw;orbit.events.pointerup(pointer(25,82,563));frame(3);
 assert.equal(state().cameraYaw,picked);assert(!orbit.captures.has(25));
 orbit.events.pointerdown(pointer(26,82,563));orbit.events.pointermove(pointer(26,32,560));orbit.events.pointerup(pointer(26,32,560));frame(3);
 assert(Math.abs(state().cameraYaw-firstYaw)<1e-12);
 const pitch=state().cameraElevation,beforeZoomYaw=state().cameraYaw;
 const oldHeight=state().presentedIso.halfHeight;
 const zoomControl=els.get('cameraZoom');
 orbit.events.pointerdown(pointer(114,32,560));
 orbit.events.pointermove(pointer(99,32,485));frame(2);
 assert.equal(state().cameraZoom,100,'another finger cannot move the camera');
 orbit.events.pointermove(pointer(114,32,556));frame(2);
 assert.equal(state().cameraZoom,100,'resting thumb dead zone');
 orbit.events.pointermove(pointer(114,32,485));frame(3);
 assert.equal(state().cameraZoom,134);assert.equal(zoomControl.value,'134');
 assert.equal(state().cameraYaw,beforeZoomYaw);assert.equal(state().cameraElevation,pitch);
 assert(state().presentedIso.halfHeight<oldHeight,'upward drag makes the scene larger');
 orbit.events.pointerup(pointer(114,32,485));frame(2);
 assert.equal(state().cameraZoom,134);assert.equal(state().presentedIso.elevation,pitch);
 zoomControl.value='120';zoomControl.events.input();frame(3);
 assert.equal(state().cameraZoom,120);
 orbit.events.pointerdown(pointer(115,32,485));orbit.events.pointermove(pointer(115,32,560));
 orbit.events.pointercancel(pointer(115,32,560));frame(3);
 assert.equal(state().cameraZoom,86);assert.equal(zoomControl.value,'86');
 assert(state().presentedIso.halfHeight>oldHeight,'downward drag zooms out from the slider setting');
 assert.equal(state().cameraElevation,pitch);
 zoomControl.value='100';zoomControl.events.input();frame(2);
 const angle=worldEye.quaternion.clone();
 els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();
 frame(2);assert.equal(state().lab.mob.id,'rook');assert.equal(state().lockSource,'auto');assert(els.get('objective').hidden);
 els.get('lock').events.click();frame(4);assert(els.get('lock').hidden);assert.equal(state().locked,null,'explicit unlock stays clear');
 orbit.events.pointerdown(pointer(116,32,560));orbit.events.pointermove(pointer(116,32,485));orbit.events.pointerup(pointer(116,32,485));frame(3);
 assert.equal(state().cameraZoom,134);
 const enemy=state().lab.mob.target, ee=pointer(18,...point(enemy));
 canvas.events.pointerdown(ee);canvas.events.pointercancel(ee);assert.equal(state().locked,null);
 canvas.events.pointerdown(ee);canvas.events.pointermove({...ee,clientX:ee.clientX+18});canvas.events.pointerup(ee);assert.equal(state().locked,null);
 const moveTouch=pointer(23,59,726);
 stick.events.pointerdown(moveTouch);
 tapTarget(enemy);frame(2);assert.equal(state().locked.id,'bellrook');assert(stick.captures.has(23));assert(state().lockRing.visible);assert.equal(state().lockRing.rotation.x,-Math.PI/2);
 assert.equal(state().lockRing.position.y,.034);assert.equal(state().lockRing.position.x,enemy.x);assert.equal(state().lockRing.position.z,enemy.z);
 assert.equal(state().lab.heroFrame,null,'tap-to-lock did not queue an attack');
 tapTarget(enemy);assert.equal(state().locked,enemy,'repeated tap is idempotent');
 const beforeLockedZoom=state().presentedIso.halfHeight;
 orbit.events.pointerdown(pointer(117,32,485));orbit.events.pointermove(pointer(117,32,560));orbit.events.pointerup(pointer(117,32,560));frame(3);
 assert.equal(state().cameraZoom,100);assert(state().presentedIso.halfHeight>beforeLockedZoom);
 assert.equal(state().locked,enemy,'zoom does not drop a locked target');
 const empty=pointer(24,350,110);canvas.events.pointerdown(empty);canvas.events.pointerup(empty);assert.equal(state().locked,enemy,'empty tap preserves lock');
 stick.events.pointercancel(moveTouch);assert(!stick.captures.has(23));
 
 els.get('audit').events.click();assert.equal(els.get('recordName').textContent,'Sunken Crown');
 const previousCarry={pace:state().gait.data.carryPace,threat:state().gait.data.carryThreat};
 state().gait.data.carryPace=.91;state().gait.data.carryThreat=.87;
 const originalDraw=state().weaponPose.draw;let previewDraw=null;
 state().weaponPose.draw=p=>{if(p.preview)previewDraw=p;return originalDraw(p);};
 els.get('inspectWeapon').events.click();frame(2);assert.equal(state().armoryIndex,0);assert(worldEye.isPerspectiveCamera);
 assert(previewDraw&&previewDraw.move===0&&previewDraw.carryPace===0&&previewDraw.carryThreat===0,'Armory must not inherit live travel posture');
 assert.equal(state().gait.data.carryPace,.91);assert.equal(state().gait.data.carryThreat,.87);
 state().weaponPose.draw=originalDraw;state().gait.data.carryPace=previousCarry.pace;state().gait.data.carryThreat=previousCarry.threat;
 const labBefore=state().combatant.hp;
 const previewMoves=[];
 for(let i=0;i<3;i++){
  assert.equal(els.get('playSwing').disabled,false);
  els.get('playSwing').events.click();frame(6);
  assert.equal(state().armoryMotion.frame?.move.id,'rivet');
  assert.equal(state().armoryMotion.variant,i);
  assert(els.get('playSwing').disabled);
  assert.equal(state().lab.heroFrame,null);
  previewMoves.push(els.get('modelHint').textContent);
  frame(78);assert.equal(state().armoryMotion.frame,null);
 }
 assert.equal(state().combatant.hp,labBefore);assert.equal(new Set(previewMoves).size,3);
 assert.equal(els.get('armoryPreviewOptions').hidden,false);
 const armoryHp=state().combatant.hp,armoryRoot=[state().state.x,state().state.z];
 els.get('previewVariation').value='2';els.get('previewRate').value='0.5';
 els.get('replaySwing').events.click();frame(6);assert.equal(state().armoryMotion.frame.move.action,'rivet-return');assert.equal(state().armoryMotion.frame.presentationVariant,2);
 assert(state().armoryMotion.clock>0&&state().armoryMotion.clock<.1);frame(200);assert.equal(state().armoryMotion.frame,null);
 assert.equal(state().combatant.hp,armoryHp);assert.deepEqual([state().state.x,state().state.z],armoryRoot);
 els.get('previewVariation').value='auto';els.get('previewRate').value='1';
 els.get('modelNext').events.click();frame(2);assert.equal(els.get('modelName').textContent,'Ashglass Crescent');assert.equal(state().lab.weapon,'rivet');assert.equal(state().lab.equipment,'sunken-crown');
 els.get('playSwing').events.click();frame(12);
 assert.equal(state().armoryMotion.frame?.move.id,'rivet');
 els.get('modelExit').events.click();assert(els.get('report').open);assert.equal(state().armoryIndex,-1);assert.equal(state().armoryMotion.frame,null);assert(els.get('playSwing').hidden);
 els.get('close').events.click();frame(2);assert(worldEye.isOrthographicCamera);assert.equal(state().locked,enemy);
 const atLock={...state().state};down('KeyD');frame(13);up('KeyD');frame(2);
 const right=isoAxes(1,0),dx=state().state.x-atLock.x,dz=state().state.z-atLock.z;
 assert(dx*right.x+dz*right.z>.1,'right input should strafe toward screen-right while locked');
 assert(angle.angleTo(worldEye.quaternion)<1e-6,'lock and strafe should not rotate isometric view');
 down('KeyJ');up('KeyJ');frame(2);assert.equal(state().lab.heroFrame.phase,'windup');
 els.get('audit').events.click();els.get('clearEnemy').events.click();
 frame(1);assert(!state().lockRing.visible);els.get('models').events.click();frame(2);assert(worldEye.isPerspectiveCamera,'model viewer keeps its orbit camera');
 els.get('modelExit').events.click();frame(2);assert(worldEye.isOrthographicCamera,'model exit restores isometric');
 down('KeyR');up('KeyR');frame(2);
 
 down('KeyJ');up('KeyJ');frame(2);assert.equal(state().lab.heroFrame.phase,'windup');frame(60);
 els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();frame(2);
 assert.equal(state().lab.mob.id,'rook');assert.equal(state().opponents.targets.filter(t=>t.group.visible).length,1);
 assert.equal(state().locked.id,'bellrook');
 down('KeyW');frame(46);up('KeyW');frame(10);
 down('KeyJ');up('KeyJ');frame(38);
 assert(state().lab.mob.actor.hp<state().lab.mob.actor.maxHp,'locked attack should register actual integrity loss');
 let wait=0;
 while(!state().lab.mob.actor.attack&&wait++<250)frame(1);
 assert(state().lab.mob.actor.attack,'machine attack should commit on the field');
 const beforePause=state().lab.mob.actor.attack.elapsed;
 els.get('audit').events.click();frame(40);
 assert.equal(state().lab.mob.actor.attack.elapsed,beforePause,'Debug pauses the combat timeline');
 els.get('close').events.click();
 let hitWait=0;while(state().combatant.hp===100&&hitWait++<170)frame(1);
 assert(state().combatant.hp<100,'machine can hit the stationary player');
 assert(state().playerHitArt.peek().active,'confirmed actual hit triggers directional body presentation');
 const beforeHitMove={x:state().state.x,z:state().state.z};
 down('KeyD');frame(7);up('KeyD');
 assert(Math.hypot(state().state.x-beforeHitMove.x,state().state.z-beforeHitMove.z)>.01,'visual recoil does not disable movement');
 frame(25);assert(!state().playerHitArt.peek().active,'hit presentation settles without lingering state');
 els.get('audit').events.click();els.get('clearEnemy').events.click();frame(1);assert.equal(state().locked,null);
 assert.equal(state().combatant.hp,100);assert.equal(state().lab.mob,null);assert.equal(els.get('objective').hidden,false);
 const variety={rook:['rook-nod','rook-sweep'],kilnback:['kilnback-vent','kilnback-stamp'],
   loomstalker:['loomstalker-snip','loomstalker-thread'],trunnion:['trunnion-rail','trunnion-spade'],ray:['ray-sweep','ray-fold']};
 for(const [id,expected] of Object.entries(variety)){
  els.get('practice').events.click();els.get('mode-combat').events.click();
  els.get('audit').events.click();els.get('enemyType').value=id;els.get('spawnEnemy').events.click();
  const seen=[];
  for(let i=0;i<1300&&seen.length<2;i++){
   frame(1);
   const attack=state().lab.mob.actor.attack;
   if(attack&&!seen.includes(attack.spec.id))seen.push(attack.spec.id);
  }
  assert.deepEqual(seen,expected,id+' should naturally show both patterns without player movement at the dock');
 }
 // Seed exact attacks for representative shapes, leaving real rendering, world
 // transforms, movement and hit detection wired through the game loop.
 const frozenCases=[['rook','rook-nod'],['trunnion','trunnion-rail'],['ray','ray-sweep']];
 for(const [id,spec] of frozenCases)for(const hz of [30,60,120]){
  els.get('audit').events.click();els.get('enemyType').value=id;els.get('spawnEnemy').events.click();
  const {lab,world,cameraYaw:initialYaw,state:player}=state(),m=lab.mob;
  const move=ENEMY_MOVES[id].find(v=>v.id===spec),yaw=m.heading,x=m.target.x,z=m.target.z;
  assert(startAttack(m.actor,move,yaw));
  const line=world.getObjectByName('Combat cue: authored footprint');
  const ix=x+Math.sin(yaw)*(move.minRange+move.range)/2,iz=z+Math.cos(yaw)*(move.minRange+move.range)/2;
  let hitSamples=0,visibleSamples=0;
  inspectEnemyHit=(f,origin)=>{
   if(f.move!==move)return;
   assert.deepEqual([origin.x,origin.z,f.yaw],[x,z,yaw],spec+' committed hit transform');
   assert.equal(inAttackFootprint(move,f.yaw,origin,{x:ix,z:iz}),true);
   assert.equal(inAttackFootprint(move,f.yaw,origin,{x:x+move.range+1,z}),false);
   if(move.minRange>0)assert.equal(inAttackFootprint(move,f.yaw,origin,{x,z}),false);
   hitSamples++;
  };
  const startX=player.x,startZ=player.z;
  const orbit=els.get('orbit'),finger=pointer(88,60,560);
  orbit.events.pointerdown(finger);orbit.events.pointermove(pointer(88,135,560));
  down('KeyD');
  for(let i=0;i<3*hz&&m.actor.attack;i++){
   paint(i===8?160:1000/hz);
   if(i===Math.round(.18*hz)){up('KeyD');down('KeyW');}
   if(line.visible){
    assert.deepEqual([line.position.x,line.position.z,line.rotation.y],[x,z,yaw],spec+' warning stays with committed hit');
    visibleSamples++;
   }
  }
  up('KeyD');up('KeyW');orbit.events.pointerup(pointer(88,135,560));
  inspectEnemyHit=null;
  assert(hitSamples>0&&visibleSamples>0,spec+' exercised warning and live collision samples');
  assert.notEqual(state().cameraYaw,initialYaw);
  assert.ok(Math.hypot(player.x-startX,player.z-startZ)>.1,spec+' player moved');
  assert.equal(line.visible,false,spec+' no footprint left in recovery');
  orbit.events.pointerdown(pointer(89,135,560));orbit.events.pointermove(pointer(89,60,560));orbit.events.pointerup(pointer(89,60,560));frame();
 }
 els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();
 assert.equal(state().lab.mob.actor.hp,85);assert.equal(state().combatant.hp,100);
 frame(1);assert.equal(state().opponents.targets.filter(t=>t.group.visible).length,1);
 els.get('practice').events.click();els.get('mode-circuit').events.click();
 down('KeyW');down('KeyD');frame(230);up('KeyW');up('KeyD');frame(30);assert.equal(state().practice.stage,2);
 els.get('lock').events.click();frame(27);assert.ok(state().locked);assert.equal(els.get('lock')['aria-pressed'],'true');assert.equal(state().opponents.targets.length,5);const initial=state().locked;els.get('cycle').events.click();frame(26);assert.notEqual(state().locked.id,initial.id);els.get('cycle').events.click();frame(26);assert.equal(state().practice.stage,3);
 const lockAfterCycle=state().locked;
 events.keydown({code:'Space',target:null,preventDefault(){},repeat:false});frame(2);assert.equal(state().state.rolls,1);assert.notEqual(state().state.rollTime,null);
 assert.equal(state().practice.stage,3);frame(45);assert.equal(state().practice.stage,4);
 assert.equal(state().state.rollTime,null);assert.equal(state().perspective,'iso');assert.equal(state().actor.visible,true);assert.equal(state().locked.id,lockAfterCycle.id);
 els.get('models').events.click();frame(1);assert.equal(state().modelIndex,0);els.get('modelNext').events.click();frame(1);assert.equal(state().modelIndex,1);els.get('modelExit').events.click();assert.equal(state().modelIndex,-1);
 els.get('audit').events.click();assert(els.get('report').open);
 const oldPos=state().state.x,oldRolls=state().state.rolls;
 assert.equal(state().density.stats().triangles,288880);assert.equal(state().density.stats().cached,true);
 els.get('meshLevel').value='base';await els.get('meshLevel').events.change();const baseCount=state().density.stats().triangles;
 assert.equal(baseCount,144440);assert.equal(state().density.stats().cached,true);assert.equal(savedPrefs.meshLevel,'base');
 const swapped=[];
 for(const id of ['cobalt-noir','ivory-monument','ember-graphic','ink-and-brass','original']){
  els.get('artStyle').value=id;els.get('artStyle').events.change();assert.equal(state().styles.stats().style,id);swapped.push(els.get('styleDescription').textContent);
 }
 assert.equal(new Set(swapped).size,5);
 els.get('meshLevel').value='detail';await els.get('meshLevel').events.change();assert.equal(state().density.stats().triangles,baseCount*2);assert.equal(savedPrefs.meshLevel,'detail');
 assert.equal(state().state.x,oldPos);assert.equal(state().state.rolls,oldRolls);assert.equal(state().locked.id,lockAfterCycle.id);
 els.get('meshLevel').value='base';await els.get('meshLevel').events.change();assert.equal(state().density.stats().triangles,baseCount);
 els.get('quality').value='steady';els.get('quality').events.change();assert.equal(state().sky.stats().mode,'steady');assert.equal(savedPrefs.quality,'steady');assert.equal(savedPrefs.maxGraphicsProfile,1);
 assert.equal(state().sky.stats().preset,'distant-thunder');
 els.get('reset').events.click();assert.equal(state().state.rolls,0);assert.equal(state().locked,null);assert.equal(state().patrolTime,0);assert.equal(state().state.z,-7);
 els.get('practice').events.click();assert(els.get('practiceDialog').open);
 els.get('mode-timing').events.click();assert.equal(state().practice.mode,'timing');
 while(state().practice.shown!==0){frame(1);assert(state().practice.ticks<120);}
 down('Space');up('Space');frame(2);assert.equal(state().practice.hits,0);assert.equal(state().practice.pending,true);
 frame(45);assert.equal(state().practice.hits,1);
 els.get('practice').events.click();frame(12);const tick=state().practice.ticks;frame(12);assert.equal(state().practice.ticks,tick);

 els.get('practiceClose').events.click();
 els.get('practice').events.click();
 railPacket=()=>false;await els.get('mode-rail').events.click();
 assert.equal(state().practice.mode,'timing');assert.equal(state().lab.equipment,'sunken-crown');assert(els.get('practiceDialog').open);assert.match(els.get('railPrepare').textContent,/retry/);
 let releaseRail;railPacket=()=>new Promise(resolve=>{releaseRail=resolve;});
 const pendingRail=els.get('mode-rail').events.click();els.get('practiceClose').events.click();releaseRail(true);await pendingRail;
 assert.equal(state().practice.mode,'timing');assert.equal(state().lab.equipment,'sunken-crown');assert(!els.get('practiceDialog').open);
 railPacket=null;els.get('practice').events.click();await els.get('mode-rail').events.click();frame(4);
 assert.equal(state().practice.mode,'rail');assert.equal(state().lab.weapon,'survey');assert.equal(state().lab.equipment,'lantern-glaive');assert.equal(state().state.stamina,MAX_STAMINA);assert.equal(savedPrefs.equipment,'sunken-crown');assert.equal(state().weaponPose.assetRoot().userData.arsenalId,'lantern-glaive');assert.equal(els.get('attackChoices').hidden,true);
 assert(Math.abs(Math.hypot(state().lab.mob.target.x-state().state.x,state().lab.mob.target.z-state().state.z)-3)<1e-6);
 frame(170);
 assert.equal(state().lab.drill.result,'would-hit');assert.equal(state().combatant.hp,100);
 els.get('retryRail').events.click();frame(3);assert.equal(state().lab.drill.phase,'ready');
 els.get('practice').events.click();els.get('mode-annex').events.click();frame(3);
 assert.equal(state().practice.mode,'annex');assert.equal(state().lab.weapon,'rivet');assert.equal(state().lab.equipment,'sunken-crown');assert.equal(savedPrefs.equipment,'sunken-crown');assert.equal(state().annex.charges,2);assert.equal(state().state.stamina,MAX_STAMINA);
 assert(state().opponents.targets.every(t=>!t.group.visible));
 els.get('cast').events.click();frame(23);assert.equal(state().annex.charges,1);assert.equal(state().annex.phase,'marked');
 assert.equal(state().combatant.hp,100);assert.equal(state().lab.mob,null);

 // Endless is selected through the actual Practice menu. Let a real player
 // attack resolve against a 1 HP fixture, then exercise the fixed-step queue.
 const visibleMachines=()=>state().opponents.targets.filter(t=>t.group.visible);
 els.get('practice').events.click();els.get('mode-endless').events.click();frame(2);
 assert.equal(state().practice.mode,'endless');
 assert.equal(state().practice.endless.round,1);assert.equal(visibleMachines().length,1);
 const firstMachine=state().lab.mob;
 const player=state().state;
 firstMachine.actor.hp=1;firstMachine.grace=100;
 player.x=firstMachine.target.x;player.z=firstMachine.target.z-1.55;
 state().combatant.hp=67;
 down('KeyJ');up('KeyJ');
 for(let i=0;i<70&&state().lab.mob;i++)frame(1);
 assert.equal(firstMachine.actor.hp,0,'real player attack defeats the one-HP machine');
 assert.equal(state().lab.mob,null);assert.equal(state().locked,null);assert.equal(visibleMachines().length,0);
 assert.equal(state().practice.endless.round,1);
 player.stamina=42;
 const respawnWait=state().practice.endless.wait;
 els.get('practice').events.click();frame(60);
 assert.equal(state().practice.endless.wait,respawnWait,'paused time cannot respawn');
 assert.equal(visibleMachines().length,0);
 els.get('practiceClose').events.click();frame(28);
 assert.equal(state().practice.endless.round,2);assert.equal(visibleMachines().length,1);
 assert.notEqual(state().lab.mob.id,firstMachine.id);
 assert.equal(state().combatant.hp,67);assert(player.stamina<60,'new machine never refills reserve');
 assert.equal(state().state,player,'spawning a new round keeps the same player state');

 // A lethal machine hit returns both game modes to the empty main spawn
 // on the same paint; a long frame can't run stale encounter work.
 function assertDockAfterDeath(){
  const live=state();
  assert.equal(live.practice.mode,'combat');assert.equal(live.practice.endless,undefined);
  assert.deepEqual([live.state.x,live.state.z],[0,-7]);assert.equal(live.lab.mob,null);
  assert.equal(live.locked,null);assert.equal(live.lockRing.visible,false);
  assert.equal(live.combatant.hp,100);assert.equal(live.state.stamina,MAX_STAMINA);
  assert.equal(live.combatant.attack,null);assert.equal(live.state.rollTime,null);
  assert.equal(visibleMachines().length,0);assert.equal(live.lab.weapon,'anvil');
  assert.equal(live.sky.stats().preset,'distant-thunder');
 }
 for(const mode of ['endless','combat']){
  if(mode==='combat'){
   els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();frame(1);
  }
  els.get('equipWeapon').value='carillon-maul';els.get('equipWeapon').events.change();
  const e=state().lab.mob,p=state().state,playerCombat=state().combatant,move=ENEMY_MOVES[e.id][0];
  assert.equal(state().practice.mode,mode);
  e.target.x=0;e.target.z=-1;e.heading=0;
  const reach=(Math.max(move.minRange,e.collider.radius)+move.range)/2;
  p.x=0;p.z=e.target.z+reach;p.stamina=23;
  playerCombat.hp=1;assert(startAttack(e.actor,move,0));
  e.actor.attack.elapsed=move.windup+move.active*move.contactFrom-.001;
  paint(61);assertDockAfterDeath();frame(90);assertDockAfterDeath();
 }
 // Also invalidate an already-pending wave if zero integrity is observed.
 els.get('practice').events.click();els.get('mode-endless').events.click();frame(2);
 state().lab.mob=null;state().practice.endless.wait=.2;state().combatant.hp=0;
 frame(1);assertDockAfterDeath();frame(90);assertDockAfterDeath();
 console.log('PASS Endless: real defeat, pause-safe next enemy, preserved reserves; lethal hits in both modes automatically clear the arena and return to dock.');

 // Test the actual Debug selector and game loop with one second of input at
 // each pace. Guided drills retain the same number of scored ticks.
 assert.equal(els.get('gameTempo').value,'115');
 const measureTempo=(mode,value)=>{
  const control=els.get('gameTempo');control.value=String(value);control.events.change();
  els.get('practice').events.click();els.get('mode-'+mode).events.click();
  const {x,z}=state().state;down('KeyW');frame(60);
  if(mode==='combat')assert(state().world.getObjectByName('Full-pace body wind').visible,'full pace actual keyboard input activates wind');
  up('KeyW');const data=state();return {distance:Math.hypot(data.state.x-x,data.state.z-z),ticks:data.practice.ticks};
 };
 const original=measureTempo('combat',100),faster=measureTempo('combat',115),fastest=measureTempo('combat',125);
 assert(faster.distance>original.distance*1.10&&faster.distance<original.distance*1.25);
 assert(fastest.distance>faster.distance);
 assert.equal(measureTempo('timing',100).ticks,measureTempo('timing',125).ticks);
 console.log('PASS game tempo: movement in one second (original/faster/fastest)',[original,faster,fastest].map(r=>r.distance.toFixed(2)).join('/'),'meters; guided drill ticks unchanged.');
 // Actual floating/fixed joystick entry, reduced-motion and roll behavior.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame(2);
 const runWindMesh=state().world.getObjectByName('Full-pace body wind'),runRect=stick.getBoundingClientRect(),rx=runRect.left+runRect.width*.5,ry=runRect.top+runRect.height*.5;
 const runTouch=pointer(232,rx,ry),fullTouch=pointer(232,rx,ry-runRect.width);
 stick.events.pointerdown(runTouch);stick.events.pointermove(fullTouch);frame(43);assert(runWindMesh.visible,'full joystick activates real movement wind');
 reducedMedia.matches=true;frame(2);assert(!runWindMesh.visible);reducedMedia.matches=false;frame(22);assert(runWindMesh.visible);
 down('Space');up('Space');frame(2);assert(state().state.rollTime!==null&&!runWindMesh.visible);
 stick.events.pointercancel(fullTouch);frame(45);assert(!runWindMesh.visible);
 els.get('reset').events.click();frame(2);assert(!runWindMesh.visible);
 console.log('PASS Run wind through actual keyboard/joystick, Reduced Motion, roll and reset entry.');
 // Verify the hit-confirmed route's actual button cue and input.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 els.get('equipWeapon').value='sunken-crown';els.get('equipWeapon').events.change();
 const opener=ArsenalRegistry.arsenalMoveFor('sunken-crown',0),next=ForgeCombo.forgeFollowupFor(opener.action);
 assert(startAttack(state().combatant,opener,state().state.heading));
 const opening=state().combatant.attack;opening.confirmedHit=true;
 opening.elapsed=opener.windup+opener.active+opener.recovery*next.finish-.02;
 const linkButton=els.get(attackControls[next.slot]);
 state().state.stamina=0;frame(1);assert.equal(linkButton.dataset.link,'false');
 opening.elapsed=opener.windup+opener.active+opener.recovery*next.finish+.001;
 state().state.stamina=MAX_STAMINA;paint(0);assert.equal(linkButton.dataset.link,'true');assert.equal(linkButton.dataset.ready,'true');
 const follow=pointer(91,250,690);linkButton.events.pointerdown(follow);linkButton.events.pointerup(follow);frame(1);
 assert.equal(state().combatant.attack.spec.name,next.move.name);
 assert.equal(state().combatant.attack.spec.combo,true);assert.equal(linkButton.dataset.link,'false');
 // The optional charge must use the real Attack 3 touch capture/release.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 const chargeToggle=els.get('forgeCharge'),third=els.get('attackAlt2');
 chargeToggle.checked=true;chargeToggle.events.change();const press=pointer(92,255,690);
 third.events.pointerdown(press);frame(3);assert.equal(state().combatant.attack,null);
 assert.equal(third.dataset.charge,'holding');third.events.pointercancel(press);frame(2);
 assert.equal(state().combatant.attack,null);assert.equal(state().forgeCharge.hold,null);
 const chargePose=()=>{const h=state().hero,m=h.group.children.find(g=>g.children.some(o=>o.userData.armamentId===state().lab.equipment));assert(m);return [...m.position.toArray(),...m.quaternion.toArray(),...h.rig.torso.rotation.toArray().slice(0,3)];};
 const steady=chargePose(),reserve=state().state.stamina;
 third.events.pointerdown(press);state().forgeCharge.hold.started-=1;frame(8);
 assert.equal(third.dataset.charge,'release');assert.equal(state().combatant.attack,null);assert(state().state.stamina>=reserve);
 assert(lastChargeArt.active&&Math.hypot(...lastChargeArt.channels)>.08);
 assert(Math.hypot(...chargePose().map((v,k)=>v-steady[k]))>.035,'hold must animate the actual held prop/body before release');
 third.events.pointerup(press);frame(2);
 assert.equal(state().combatant.attack.spec.charged,true);assert.equal(state().combatant.attack.spec.name,ForgeCharge.forgeChargedMoveFor(state().lab.weapon).name);
 frame(60);assert(!lastChargeArt.active);
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 state().state.stamina=0;
 third.events.pointerdown(press);state().forgeCharge.hold.started-=1;frame(6);third.events.pointerup(press);frame(12);
 assert.equal(state().combatant.attack,null);assert(!lastChargeArt.active,'denied release should return to guard');
 state().state.stamina=MAX_STAMINA;
 // A held visual is not allowed to survive a browser/app lifecycle cut.
 // Ordinary pointerup/cancel still use the smooth presentation release.
 for(const eventName of ['blur','orientationchange','visibilitychange']){
  third.events.pointerdown(press);state().forgeCharge.hold.started-=1;frame(6);
  assert(lastChargeArt.active&&state().forgeCharge.hold);
  if(eventName==='visibilitychange')doc.hidden=true;
  events[eventName]();
  assert.equal(state().forgeCharge.hold,null);assert(!lastChargeArt.active,'lifecycle must immediately reset held visual');assert.equal(state().combatant.attack,null);
  if(eventName==='visibilitychange'){doc.hidden=false;events.visibilitychange();}
  frame(1);assert(!lastChargeArt.active);
 }
 chargeToggle.checked=false;chargeToggle.events.change();
 console.log('PASS alternate attack touch charge: opt-in, capture, ready cue, cancellation and charged release.');
 // Exercise Combat Cast through the same DOM handlers as a phone tap.
 const castPoseSignature=()=>{
  const h=state().hero,m=h.group.children.at(-2);
  return [...h.rig.torso.rotation.toArray().slice(0,3),...h.rig.head.rotation.toArray().slice(0,3),h.rig.hips.position.y,...m.position.toArray(),...m.quaternion.toArray()];
 };
 const poseDelta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const castEntry=(trigger)=>{
  const rest=castPoseSignature();trigger();frame(9);
  assert(state().protocol.pending,'entry must still be in the real spell windup');
  const staged=castPoseSignature();
  assert(staged.every(Number.isFinite)&&poseDelta(rest,staged)>.035,'cast entry did not animate actual game rig and held prop');
  const cue=state().world.getObjectByName('Cast windup'),mark=cue.children[2];
  assert(cue.visible&&cue.children[0].visible&&mark.visible&&mark.position.y>.75,'game cast origin cue must follow posed hero while floor cue stays visible');
  return staged;
 };
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 assert.equal(els.get('protocolCast').hidden,false);
 els.get('protocolSelect').value='arc';els.get('protocolSelect').events.change();
 els.get('protocolCast').events.click();frame(5);
 assert.match(els.get('combatCue').textContent,/Lock a live machine first/);
 els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();frame();
 const foe=state().lab.mob;foe.target.x=0;foe.target.z=-3;foe.grace=20;
 state().state.x=0;state().state.z=-7;frame(2);
 assert.equal(state().locked,foe.target);
 const arcPose=castEntry(()=>els.get('protocolCast').events.click());frame(36);
 assert.equal(foe.actor.hp,foe.actor.maxHp-15);
 assert.match(els.get('protocolReadout').textContent,/s$/);
 // A second protocol through the same touch entry has its own visible pose.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 els.get('protocolSelect').value='flux';els.get('protocolSelect').events.change();
 els.get('audit').events.click();els.get('enemyType').value='rook';els.get('spawnEnemy').events.click();frame();
 const marked=state().lab.mob;marked.target.x=0;marked.target.z=-3;marked.grace=20;
 state().state.x=0;state().state.z=-7;frame(2);assert.equal(state().locked,marked.target);
 const fluxPose=castEntry(()=>els.get('protocolCast').events.click());frame(21);
 assert.equal(state().protocol.mark.target,marked);assert(poseDelta(arcPose,fluxPose)>.035);
 // Cancel a paid-looking windup via dodge without charging the spell.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 els.get('protocolSelect').value='shell';els.get('protocolSelect').events.change();
 down('KeyC');up('KeyC');assert(state().protocol.pending);
 down('Space');up('Space');frame(2);
 assert.equal(state().protocol.pending,null);assert.equal(state().protocol.cooldown,0);
 frame(60);
 const shellPose=castEntry(()=>{down('KeyC');up('KeyC');});frame(15);
 assert(state().protocol.shell>0);
 assert(poseDelta(shellPose,arcPose)>.035&&poseDelta(shellPose,fluxPose)>.035);
 els.get('practice').events.click();els.get('mode-endless').events.click();frame(2);
 assert.equal(state().protocol.shell,0);
 els.get('protocolSelect').value='arc';els.get('protocolSelect').events.change();
 const wave=state().lab.mob;
 wave.target.x=0;wave.target.z=-3;wave.grace=20;wave.actor.hp=12;
 state().state.x=0;state().state.z=-7;frame(2);
 els.get('protocolCast').events.click();frame(39);
 assert.equal(wave.actor.hp,0);assert.equal(wave.target.group.visible,false);
 frame(38);assert.notEqual(state().lab.mob,wave);assert(state().lab.mob);
 els.get('practice').events.click();await els.get('mode-rail').events.click();frame();
 assert.equal(els.get('protocolCast').hidden,true);
 console.log('PASS Combat Cast touch/keyboard entry: all three real body/held-prop windups differ; Arc hits once, Flux marks, Shell guards; cancel/cooldown and drill hiding unchanged.');
 // Actual entry: selected armed idle reaches held assembly and respects
 // reduced motion and dodge, not merely its pure pose table.
 els.get('practice').events.click();els.get('mode-combat').events.click();frame();
 let idleFrames=0;
 while(idleFrames++<540&&!(lastArmedIdle?.active&&lastArmedIdle.view.variant!==null&&Math.hypot(...lastArmedIdle.grip)>.014))frame();
 assert(idleFrames<540,'actual unlocked armed idle did not reach prop layer');
 assert(state().locked===null&&state().lab.heroFrame===null);
 reducedMedia.matches=true;frame(3);assert(!lastArmedIdle.active);
 reducedMedia.matches=false;frame(3);
 down('Space');up('Space');frame(2);assert(!lastArmedIdle.active&&state().state.rollTime!==null);
 console.log('PASS armed idle actual entry: selected seeded gesture reaches equipped prop; Reduced Motion and roll suppress it.');
 let prevented=false;els.get('view').events.webglcontextlost({preventDefault(){prevented=true}});
 const lastFrame=rendered,x=state().state.x;frame(70);
 assert(prevented);assert.equal(rendered,lastFrame);assert.equal(state().state.x,x);
 assert.equal(els.get('loading').hidden,false);assert.equal(els.get('retryLoad').hidden,false);
 console.log('PASS: scene loads all six Blender GLBs through the real Three.js loader, frame loop advances, lock and committed dodge work, both attacks per mob occur in ordinary dock play, Audit and reset respond (renderer and DOM mocked).');
}finally{global.document=before;}
