import {makeNativeCommitReporter} from './native-commit-reporter.mjs';
import {phaseINativeEligibility} from './phase-i-native-eligibility.mjs';
import {snapshotBindWrists} from './native-render-transaction.mjs';
import {createCandidateMovement} from './candidate-movement.mjs';
import {loadMarshal as loadCandidateMarshal,loadMotion as loadCandidateMotion} from './candidate-reference/model-loader.mjs';
import {makeMarshalPresentation as makeCandidateMarshal} from './candidate-marshal-player.js';
import {makeFiniteSource} from './candidate-source.mjs';
import {makePhaseGraph} from './candidate-phase-graph.mjs';
import {makeAnalogSource} from './candidate-analog-source.mjs';
import {makeMeasuredTurnOwner} from './candidate-measured-turn-owner.mjs';
import {hashBytes} from './candidate-reference/model-loader.mjs';
import {loadRelicGripBank,makeRelicGripLayer} from './relic-grip-layer.js';
import {setupMarshalFit} from './marshal-fit-ui.js';
import {loadMarshal,makeMarshalPresentation} from './marshal-player.js';
import {makeMarshalInk} from './marshal-ink.js';
import {makeLatestSelection} from './arsenal-selection.js';
import {fitArsenalRange,arsenalViewWindow,centerArsenalAssembly} from './arsenal-inspection.js';
import {makeForgePresentationClock} from './forge-presentation-clock.js';
import {makePlayerHitArt} from './player-hit-art.js';
import {makeForgeMotionTrace} from './forge-motion-trace.js';
import {makeRunWindFX} from './run-wind-fx.js';
import {makePerformanceSelector} from './forge-performance-variants.js';
import {makeForgeCharge,beginForgeCharge,releaseForgeCharge,clearForgeCharge,forgeChargeCue,forgeChargedMoveFor} from './forge-charge.js';
import {spellMode,redeemFlux,guardedHit} from './combat-spells.js';
import {AOE_SPELLS,ALL_SPELLS,allSpellId,makeAllSpellState,requestAllSpell,stepAllSpell,cancelAoe,visualSpellPending,legacyVisualState} from './aoe-protocols.js';
import {aoeVisuals,areaCueStyle,FOCUS_PERSPECTIVE_CUE} from './aoe-protocol-fx.js';
import {makeAllCastArt} from './aoe-cast-art.js';
import {makeForgeChargeArt} from './forge-charge-art.js';
import {spellVisuals,spellFocus} from './spell-fx.js';
import {forgeLink,forgeLinkWait,forgeFollowupFor} from './forge-combos.js';
import * as T from './vendor/three.module.min.js';
import {normalizeGameTempo,gameTempoForMode} from './game-tempo.js';
import {makeDodgeHold,resolvedSprint,dodgeEventTime} from './sprint-input.js';
import {makeIronrootArena,ironrootRouteHint,IRONROOT_PLAYER_RADIUS} from './ironroot-arena.js';
import {installTouchLayout} from './touch-layout.js';
import {makeComicHero} from './comic-hero.js';
import {makeCharacterInkOutline} from './character-ink-outline.js';
import {ROLL,DIRECTIONAL_ROLLS,MAX_STAMINA,TOP_SPEED,SPRINT_SPEED,step,rollPose} from './motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './forge-dodge-rig.js';
import {describeDodgeTrace,makeDodgeTrace,traceDodge} from './dodge-trace.js';
import {makeHeroLinkages} from './hero-linkages.js';
import {runAudit} from './audit-core.js';
import {targetBearing,easeHeading,clearTargetOverlap,cycleTarget} from './lock.js';
import {nearbyLock} from './proximity-lock.js';
import {loadRoster} from './roster-assets.js';
import {makeFoundryHero,makeFoundryMobs} from './roster-runtime.js';
import {installIOSGraphics} from './ios-graphics.js';
import {makeWeatherSky} from './weather-sky.js';
import {SCREEN_WEATHER_OPTIONS,makeScreenWeather} from './screen-weather.js';
import {viewFov} from './view-mode.js';
import {ISO_YAW,ISO_ELEVATION,ISO_NEAR,isoOrbitGesture,isoAxes,isoFrame,normalizeIsoZoom,isoLock,isoSwipe,isoTap} from './isometric.js';
import {applyArmorMaterials} from './armor-materials.js';
import {makeGait,buildFootIK,applyGroundedArt} from './foot-gait.js';
import {motionCues,isoRollAccent} from './motion-lens.js';
import {makeIdleDirector,applyIdleArt,IDLE_VARIANTS} from './hero-idles.js';
import {makeArmedIdleArt} from './armed-idle-art.js';
import {spawnPractice,makePractice,stepPractice,practiceLockChange,practiceHud,rollPhaseLabel,swipeDirection} from './practice.js';
import {ART_STYLES,makeArtStyles} from './art-styles.js';
import {makeModelDensity} from './model-density.js';
import {ARMAMENT_ART} from './combat-art.js';
import {createArsenalProp,poseArsenalDetail,primeArsenalProp,arsenalRequiresPrepared} from './arsenal-props.js';
import {ARSENAL,DEFAULT_EQUIPMENT,normalizeEquipmentChoice,arsenalEntry,arsenalFamily,arsenalIsNew,arsenalIsFocus,arsenalFocusSlots,arsenalFocusPoint,focusCastCooldownFactor,arsenalMove,arsenalMoveFor,arsenalMoves,arsenalBase} from './arsenal-registry.js';
import {makeCombatPose} from './combat-pose.js';
import {FORGE_MOVES,forgeMoveFor} from './forge-moves.js';
import {sampleForgeStance} from './forge-stance.js';
import {applyForgeSupportBalance} from './forge-support-balance.js';
import {makeForgeFootwork} from './forge-footwork.js';
import {forgePreviewRange} from './forge-inspection.js';
import {FORGE_DT,createForgeBody,resetForgeBody,armamentPhysics,createForgeSpring,stepDampedSpring,createChassisWeight,resetChassisWeight,stepChassisWeight,impulseChassisWeight,separateBodies} from './forge-physics.js';
import {makeCombatMobs} from './combat-mobs.js';
import {makeCombatFX} from './combat-fx.js';
import {makeWeaponSound} from './weapon-sound.js';
import {RAIL_DRILL,createRailDrill,stepRailDrill,railDrillText} from './rail-drill.js';
import {createAnnexCast,requestAnnexCast,stepAnnexCast,resetAnnexCast,cancelAnnexCast,annexCastStatus,makeAnnexMarker} from './annex-cast.js';
import {makeInputBuffer,clearBuffer,bufferTick,combatInputGates,combatRollCue} from './combat-input.js';
import {WEAPONS, ENEMY_MOVES, createCombatant, startAttack, advanceCombat, resolveHit, cancelAttack, resetCombatant} from './combat-core.js';
import {FIXED_COMBAT_IDS,MOB_IDS,HP,normalizedBearing,canWalkClear,chooseMove,steerMachine} from './combat-lab.js';
const by=id=>document.getElementById(id);
// Keep the original isometric elevation and orbit gestures, but avoid
// aligning the new map's two axes with the edges of the screen.
const IRONROOT_CAMERA_YAW=Math.PI/3;
const canvas=by('view'), loading=by('loading'), rollAccent=by('rollAccent');
const firstDodge=makeDodgeTrace();
const loadingLabel=by('loadDetail'),loadingMeter=by('loadProgress'),reload=by('retryLoad');
reload.addEventListener('click',()=>location.reload());
const candidateQuery=new URLSearchParams(location.search);
const candidateSourceEnabled=candidateQuery.get('candidateSource')==='1';
const graphEnabled=candidateQuery.get('candidateGraph')==='1';
const analogEnabled=candidateQuery.get('candidateAnalog')==='1';
const turnEnabled=candidateQuery.get('candidateTurn')==='1';
const releaseEnabled=candidateQuery.get('candidateRelease')==='1';
const restartEnabled=candidateQuery.get('candidateRestart')==='1';
// Phase I isolated private unarmed renderer; never changes H source gates.
// Turn branch is NOT admitted. No equipped native prop or weapon semantics.
const nativeVisualRequested=candidateQuery.get('candidateNativeVisual')==='1';
const nativeReviewRequested=candidateQuery.get('candidateNativeReview')==='1'||nativeVisualRequested;
const NATIVE_CLASS_PROOF_SHA='6d95d668bedc29194cb2185d9e5041cc4a58b4369e2e278c3a9c8a80181fa671';
const nativeOptIn=!!(nativeVisualRequested&&candidateSourceEnabled&&graphEnabled&&analogEnabled&&releaseEnabled&&restartEnabled&&!turnEnabled&&NATIVE_CLASS_PROOF_SHA);
const nativeCommit=makeNativeCommitReporter({badge:document.getElementById('nativeScopeBadge'),canvas,requested:nativeReviewRequested});
let nativeReviewBridge=null,nativeReviewTick=0,nativeReviewFrame=null,nativeRawOriginal=null,nativeBindRoot=null,nativeClassProof=null,nativeProofLoading=false,nativePreparing=false,nativeFailed='',nativeLatch=true,nativeAbort=null,nativeRollSession=null;
const invalidateNativeReview=reason=>{nativeReviewBridge?.invalidate(reason);nativeCommit.invalidate(reason);nativeReviewFrame=null;nativeLatch=true;nativeRollSession=null;if(nativePreparing&&nativeAbort){nativeAbort.abort();nativeFailed='Native preparation interrupted — reload private opt-in';nativeRawOriginal=null;nativeBindRoot=null;}};
function disposeNativeReview(reason){nativeAbort?.abort();nativeAbort=null;const stale=nativeReviewBridge;nativeReviewBridge=null;try{stale?.dispose();}catch(e){console.warn('Native visual cleanup',e);}nativeRawOriginal=null;nativeBindRoot=null;nativeFailed=nativeCommit.fail(reason);invalidateNativeReview(reason);}
async function loadNativeProof(){
 if(nativeProofLoading||nativeClassProof||nativeFailed||!nativeOptIn)return;nativeProofLoading=true;
 try{const r=await fetch(new URL('../phase-i-class-proof.json',import.meta.url),{cache:'no-store'});if(!r.ok)throw Error('Phase I proof HTTP '+r.status);const b=await r.arrayBuffer();if(await hashBytes(b)!==NATIVE_CLASS_PROOF_SHA)throw Error('Phase I proof SHA mismatch');const m=JSON.parse(new TextDecoder().decode(b));if(m.schema!=='phase-i-native-unarmed-class-proof-v1'||m.sourceGameSHA!=='998067c7d8069296794ac2f9b113b7a9639d88d42fee68fee2824595e72f9757'||m.turnEnabled!==false||!m.graphStanding||!m.moduleSHA)throw Error('Phase I class proof identity');for(const [file,expected] of Object.entries(m.moduleSHA)){const q=await fetch(new URL('./'+file,import.meta.url),{cache:'no-store'});if(!q.ok||await hashBytes(await q.arrayBuffer())!==expected)throw Error('Phase I source module digest '+file);}nativeClassProof=m;}
 catch(e){nativeFailed=e.message;nativeRawOriginal=null;}finally{nativeProofLoading=false;}
}
async function startNativeReviewPreparation(){
 if(nativePreparing||nativeReviewBridge||nativeFailed||!nativeOptIn||!nativeRawOriginal||!nativeBindRoot||!nativeClassProof)return;
 nativePreparing=true;nativeAbort=new AbortController();const signal=nativeAbort.signal;
 try{const {prepareNativeUnarmed}=await import('./native-private-loader.mjs');const bridge=await prepareNativeUnarmed({THREE:T,world,sourceRoot:marshalSource,originalBindRoot:nativeBindRoot,originalBytes:nativeRawOriginal,weaponPose,renderer,post,signal,onProgress:(i,n)=>{canvas.dataset.nativeLoad=i+'/'+n;}});if(signal.aborted){bridge.dispose();return;}nativeReviewBridge=bridge;nativeLatch=true;}
 catch(e){nativeFailed=e.message;}finally{nativeRawOriginal=null;nativeBindRoot=null;nativePreparing=false;}
}

let candidateMovement,finiteSource=null,finiteSourceData=null,lowerSourceData=null,turnSourceData=null,releaseSourceData=null,restartSourceData=null,playerFrame=null,cacheState=null,fixedPoseClock=0,fieldWasFixed=false;
try{
 if(restartEnabled&&!releaseEnabled)throw Error('Restart lab requires candidateRelease=1');
 if(releaseEnabled&&(!analogEnabled||!graphEnabled||!candidateSourceEnabled||candidateQuery.get('candidatePhysics')!=='1'))throw Error('Release lab requires candidateAnalog=1, candidateGraph=1, candidateSource=1 and candidatePhysics=1');
 if(turnEnabled&&(!analogEnabled||!graphEnabled||!candidateSourceEnabled||candidateQuery.get('candidatePhysics')!=='1'))throw Error('Turn lab requires candidateAnalog=1, candidateGraph=1, candidateSource=1 and candidatePhysics=1');
 if(analogEnabled&&!graphEnabled)throw Error('Analog lab requires candidateGraph=1');
 if(graphEnabled&&(!candidateSourceEnabled||candidateQuery.get('candidatePhysics')!=='1'))throw Error('Graph requires candidateSource=1 and candidatePhysics=1');
 if(['candidateHand','candidateGrip','candidateCloth'].some(k=>candidateQuery.get(k)==='1')||candidateSourceEnabled&&(candidateQuery.get('candidatePhysics')!=='1'||candidateQuery.get('gripfit')==='1'))throw Error('Unsupported candidate flags; source needs candidatePhysics=1, no gripfit/hand/grip/cloth flags');
 candidateMovement=await createCandidateMovement(candidateQuery.get('candidatePhysics')==='1');if(candidateSourceEnabled){if(graphEnabled){const res=await fetch(new URL('./candidate-contact-graph-v2.json',import.meta.url));if(!res.ok)throw Error('Source graph HTTP '+res.status);const bytes=await res.arrayBuffer();if(await hashBytes(bytes)!=='ebfd2a2bf34fc075a98c9bf6aa43d813863dd46e88028476cec8f1363b21393f')throw Error('Source graph verification failed');finiteSourceData=JSON.parse(new TextDecoder().decode(bytes));if(analogEnabled){const res=await fetch(new URL('./candidate-lower-bank-v2.json',import.meta.url));if(!res.ok)throw Error('Lower source HTTP '+res.status);const bytes=await res.arrayBuffer();if(await hashBytes(bytes)!=='6e5b5234c3d5981b280ff3410368482bb5aab2e88a45cbd689e3d86f97dc29c4')throw Error('Lower source verification failed');lowerSourceData=JSON.parse(new TextDecoder().decode(bytes));}if(releaseEnabled){const res=await fetch(new URL('./candidate-lower-release-bank-v1.json',import.meta.url));if(!res.ok)throw Error('Lower release HTTP '+res.status);const bytes=await res.arrayBuffer();if(await hashBytes(bytes)!=='92a977dc230cca7fba2a67434b7d4ff9133b831287d7feb6473158f4b233b0cb')throw Error('Lower release verification failed');releaseSourceData=JSON.parse(new TextDecoder().decode(bytes));if(restartEnabled){const res=await fetch(new URL('./candidate-lower-restart-bank-v1.json',import.meta.url));if(!res.ok)throw Error('Lower restart HTTP '+res.status);const bytes=await res.arrayBuffer();if(await hashBytes(bytes)!=='f09b26e72ee30b6a60d54a161f0975d053a6ffdb825ee45b9556956853426c33')throw Error('Lower restart verification failed');restartSourceData=JSON.parse(new TextDecoder().decode(bytes));}}if(turnEnabled){const res=await fetch(new URL('./candidate-turn-bank-v2.json',import.meta.url));if(!res.ok)throw Error('Turn source HTTP '+res.status);const bytes=await res.arrayBuffer();if(await hashBytes(bytes)!=='7b6a67100d5e34624467812e0632ecebf94b7058316ed4b50dc6dc177ca2428e')throw Error('Turn source verification failed');turnSourceData=JSON.parse(new TextDecoder().decode(bytes));}}else finiteSourceData=await loadCandidateMotion();}
 canvas.dataset.candidateMotion=restartEnabled&&turnEnabled?'measured-root+turn-release-restart-source-lab':restartEnabled?'measured-root+lower-restart-source-lab':releaseEnabled&&turnEnabled?'measured-root+turn-release-source-lab':releaseEnabled?'measured-root+lower-release-source-lab':turnEnabled?'measured-root+turn-source-lab':analogEnabled?'measured-root+analog-source-lab':graphEnabled?'measured-root+source-graph-lab':candidateSourceEnabled?'measured-root+finite-source-lab':candidateMovement.enabled?'measured-root-only':'baseline';
}catch(e){loadingLabel.textContent='Candidate refused: '+e.message;loadingMeter.hidden=true;reload.hidden=false;throw e;}
let roster;
try{roster=await loadRoster((loaded,total)=>{
 loadingMeter.value=loaded;loadingLabel.textContent='LOADING MACHINE '+loaded+' / '+total;
},undefined,'standard');}
catch(err){loadingLabel.textContent=err.message;loadingMeter.hidden=true;reload.hidden=false;throw err;}

let marshalSource=null,marshalFailure=null;
try{loadingLabel.textContent='PREPARING MARSHAL V12…';const progress=(done,total)=>{loadingMeter.max=total;loadingMeter.value=done;loadingLabel.textContent='MARSHAL V12 · '+done+' / '+total;};if(candidateSourceEnabled){const m=await loadCandidateMarshal(progress,{retainBytes:nativeOptIn});marshalSource=m.scene;if(nativeOptIn){nativeRawOriginal=m.sourceBytes;nativeBindRoot=snapshotBindWrists(T,marshalSource);}marshalSource.userData.marshalAssetSha256=m.sha;marshalSource.userData.marshalAssetVariant='c559 exact source lab';}else marshalSource=await loadMarshal(progress);}
catch(error){if(candidateSourceEnabled){loadingLabel.textContent='Source candidate refused: '+error.message;loadingMeter.hidden=true;reload.hidden=false;throw error;}marshalFailure=error.message;console.warn('Marshal V12 unavailable; original hero retained:',error);}
loadingMeter.max=6;
const density=makeModelDensity(roster,{tier:'standard',load:progress=>loadRoster(progress,undefined,'ultra')});
const prefKey='iron-arena-art-settings';
let preferences={};
try{const saved=JSON.parse(localStorage.getItem(prefKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))preferences=saved;}catch{}
const remember=(key,value)=>{preferences[key]=value;try{localStorage.setItem(prefKey,JSON.stringify(preferences));}catch{}};
// One-time visual preset migration. Keep the chosen sky/weather, art style,
// input layout, gameplay mode, speed and inventory untouched. Lower choices
// made after this migration are respected on subsequent visits.
if(preferences.maxGraphicsProfile!==1){
 Object.assign(preferences,{quality:'detail',meshLevel:'detail',screenWeatherIntensity:200,arenaAtmosphere:'on',filmEffects:true,filmMotion:true,bob:true,blur:true,trace:true,maxGraphicsProfile:1});
 remember('maxGraphicsProfile',1);
}

// Prepare the selected relic before the first frame. The retired starter
// props never mount, not even temporarily during loading. A missing saved
// packet falls back to the current default, with a visible retry on failure.
async function prepareEquipment(id){
 try{return !!(await primeArsenalProp(T,id))||!arsenalRequiresPrepared(id);}
 catch{return !arsenalRequiresPrepared(id);}
}
let bootEquipment=normalizeEquipmentChoice(preferences.equipment??preferences.weapon);
loadingLabel.textContent='PREPARING '+arsenalEntry(bootEquipment).name.toUpperCase()+'…';
if(!await prepareEquipment(bootEquipment)){
 bootEquipment=DEFAULT_EQUIPMENT;
 if(!await prepareEquipment(bootEquipment)){
  loadingLabel.textContent='Could not prepare the starting relic. Reload Ironroot March.';loadingMeter.hidden=true;reload.hidden=false;
  throw Error('Starting relic unavailable');
 }
}

const motionAudit=runAudit();
const touch=matchMedia('(pointer:coarse)').matches;
let renderer,graphicsPaused=false,gameplayReady=false,motionTrace=null,runWind=null,post=null;
let filmEnabled=preferences.filmEffects!==false,filmMotion=preferences.filmMotion!==false,filmBudget=true;
let filmBackend=preferences.filmBackend==='pmndrs'?'pmndrs':'cinematic',filmBackendIssue='',filmBackendSerial=0;
try{renderer=new T.WebGLRenderer({canvas,antialias:!touch,alpha:false,powerPreference:'high-performance'});}
catch{loadingLabel.textContent='This preview needs WebGL 2. Try opening the link in Safari.';loadingMeter.hidden=true;reload.hidden=false;throw Error('WebGL 2 unavailable');}
// This optional module never gates the playable renderer. The mock-renderer
// simulation tests also intentionally retain their direct scene path.
if(renderer.isWebGLRenderer){
 try{const {makeToolkitPost}=await import('./post-toolkit.js');post=makeToolkitPost(T,renderer);}
 catch{try{const {makeCinematicPost}=await import('./cinematic-post.js');post=makeCinematicPost(T,renderer);}catch{}}
 // Load the optional composer only after an explicit saved selection; it
 // never blocks playable startup or replaces the original renderer fallback.
 if(filmBackend==='pmndrs')selectFilmBackend(filmBackend);
}
function selectFilmBackend(value){
 filmBackend=value==='pmndrs'?'pmndrs':'cinematic';filmBackendIssue='';const serial=++filmBackendSerial;
 if(!post?.setBackend){if(filmBackend==='pmndrs')filmBackendIssue='Toolkit backend unavailable';return Promise.resolve(false);}
 try{
  return Promise.resolve(post.setBackend(filmBackend)).then(ok=>{
   if(serial===filmBackendSerial&&!ok&&filmBackend==='pmndrs')filmBackendIssue='Toolkit backend unavailable';
   return ok;
  },()=>{
   if(serial===filmBackendSerial&&filmBackend==='pmndrs')filmBackendIssue='Toolkit backend unavailable';
   return false;
  });
 }catch{if(serial===filmBackendSerial&&filmBackend==='pmndrs')filmBackendIssue='Toolkit backend unavailable';return Promise.resolve(false);}
}
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();disposeNativeReview('context lost');graphicsPaused=true;gameplayReady=false;cancelAoe(protocol);motionTrace?.clear();traceDodge(firstDodge,'lost',performance.now());clearInput();accum=0;
 screenWeather.draw(0,{visible:false});
 if(practiceDialog.open)practiceDialog.close();if(by('report').open)by('report').close();
 loading.hidden=false;loadingMeter.hidden=true;reload.hidden=false;
 loadingLabel.textContent='Graphics paused by this device. Reload to return to the arena.';
 reload.focus?.();
});
canvas.addEventListener('webglcontextrestored',()=>{
 if(!graphicsPaused)return;
 // Three restores its GPU caches before this handler (registered first).
 // Restart the rendering clock, never replay stale touches or apply catch-up.
 graphicsPaused=false;motionTrace?.clear();clearInput();accum=0;prev=performance.now();traceDodge(firstDodge,'restored',prev);viewSnap=true;
 sky.invalidateGPU?.();graphics.invalidateGPU?.();post?.invalidateGPU();
 reload.hidden=true;loadingLabel.textContent='RESTORING THE ARENA…';
});
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.21;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const world=new T.Scene();world.fog=new T.FogExp2('#8a7170',.018);
const camera=new T.PerspectiveCamera(46,1,.1,122);const isoCamera=new T.OrthographicCamera(-7,7,7,-7,ISO_NEAR,122);
const aim=new T.Vector3();world.add(camera,isoCamera);
const sun=new T.DirectionalLight(0xffcb92,3.05);
sun.position.set(-18,19,12);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:62});
sun.shadow.normalBias=.07;sun.shadow.bias=-.00025;sun.shadow.radius=3;
world.add(sun,sun.target,new T.HemisphereLight(0xb1bad6,0x655044,1.72));
const rim=new T.DirectionalLight(0x91bedb,.70);rim.position.set(14,7,-16);world.add(rim);
const graphics=installIOSGraphics(T,world,renderer,{sun,rim,touch,localGateBounce:false,shadowSpan:52});
const sky=makeWeatherSky(T,world,renderer,{sun,rim,touch});
const skySelect=by('sky');
const screenWeather=makeScreenWeather(by('screenWeatherCanvas')),screenWeatherSelect=by('screenWeatherStyle');
const screenWeatherIntensity=by('screenWeatherIntensity'),screenWeatherLevel=by('screenWeatherLevel');
function setScreenIntensity(value,save=false){
 const n=screenWeather.setIntensity(value);
 screenWeatherIntensity.value=String(n);screenWeatherLevel.value=String(n)+'%';screenWeatherLevel.textContent=String(n)+'%';
 screenWeatherIntensity.setAttribute('aria-valuetext',n+' percent');
 if(save)remember('screenWeatherIntensity',n);
}
setScreenIntensity(preferences.screenWeatherIntensity??200);
screenWeatherIntensity.addEventListener('input',()=>setScreenIntensity(Number(screenWeatherIntensity.value)));
screenWeatherIntensity.addEventListener('change',()=>setScreenIntensity(Number(screenWeatherIntensity.value),true));

for(const p of SCREEN_WEATHER_OPTIONS){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;screenWeatherSelect.append(o);}
function setScreenWeather(id){
 const p=screenWeather.set(id);screenWeatherSelect.value=p.id;by('screenWeatherDescription').textContent=p.description;remember('screenWeather',p.id);
}
setScreenWeather(preferences.screenWeather??'off');
screenWeatherSelect.addEventListener('change',()=>setScreenWeather(screenWeatherSelect.value));
let styles=null;
for(const p of sky.presets){const o=document.createElement('option');o.value=p.id;o.textContent=p.name;skySelect.append(o);}
const arena=makeIronrootArena(T,world),hero=makeFoundryHero(T,roster.praetor),actor=new T.Group(),body=new T.Group();
const {horizon,gallery}=arena;
const atmosphereSelect=by('arenaAtmosphere');
let galleryLevel=0,midnightSubject=false,ironrootOvercast=false,atmosphereEnabled=preferences.arenaAtmosphere!=='off';
atmosphereSelect.value=atmosphereEnabled?'on':'off';
atmosphereSelect.addEventListener('change',()=>{
 atmosphereEnabled=atmosphereSelect.value==='on';remember('arenaAtmosphere',atmosphereSelect.value);
});
function changeSky(id){
 const p=sky.setPreset(id);galleryLevel=p.arenaLights??0;midnightSubject=p.id==='foundry-midnight';gallery.setLevel(galleryLevel);
 graphics.setWeather?.(p.id);
 ironrootOvercast=p.id==='pewter-overcast';
 if(ironrootOvercast){
  // Map-local cool woodland grade. Hold readable warm sentinel light,
  // deepen shadow contrast and reduce flat gray fog over the terrain.
  sun.color.set('#e6dfd2');sun.intensity=1.48;rim.intensity=1.10;
  const fill=world.children.find(n=>n.isHemisphereLight);if(fill)fill.intensity=.75;
  world.environmentIntensity=.54;renderer.toneMappingExposure=.96;
  world.fog.color.set('#73817d');world.fog.density=p.fogDensity*.72;
 }
 styles?.apply();post?.resetHistory();skySelect.value=p.id;by('skyDescription').textContent=p.id==='pewter-overcast'?'Cool diffuse light over autumn stone, earth and the ravine; torchlight stays warm.':p.description.replaceAll('coliseum','March').replaceAll('upper galleries','distant ruins').replaceAll('galleries','ruined walls').replaceAll('arena','March');remember('sky',p.id);
}
changeSky(preferences.sky||'pewter-overcast');
skySelect.addEventListener('change',()=>changeSky(skySelect.value));
const cutaway=arena.cutaway;
body.position.y=1.04;hero.group.position.y=-1.04;body.add(hero.group);actor.add(body);world.add(actor);
// One ground-plane draw: broad chassis occlusion plus two articulated sole
// contacts. World-space shoe height controls density/spread through the gait
// and roll, so raised feet never leave a stamped black shadow behind.
const shoeUniforms={feet:{value:[new T.Vector4(),new T.Vector4()]},bodyHeight:{value:0},bodyYaw:{value:0}};
const contact=new T.Mesh(new T.PlaneGeometry(3.1,3.1),new T.ShaderMaterial({
 transparent:true,depthWrite:false,toneMapped:false,uniforms:shoeUniforms,
 vertexShader:'varying vec2 localXZ;varying vec2 worldXZ;void main(){localXZ=position.xy;worldXZ=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 localXZ,worldXZ;uniform vec4 feet[2];uniform float bodyHeight,bodyYaw;
 float sole(vec4 foot){vec2 p=worldXZ-foot.xy;float c=cos(foot.w),s=sin(foot.w);vec2 q=vec2(c*p.x-s*p.y,s*p.x+c*p.y);float h=max(0.,foot.z);
 vec2 spread=vec2(.15,.275)+h*.58;float coverage=exp(-dot(q/spread,q/spread)*1.5);return coverage*.58*exp(-h*10.);}
 void main(){float c=cos(bodyYaw),s=sin(bodyYaw);vec2 p=vec2(c*localXZ.x+s*localXZ.y,-s*localXZ.x+c*localXZ.y);
 float d=dot(p/vec2(.54,.72),p/vec2(.54,.72));float body=.30*exp(-d*1.7)/(1.+4.*max(0.,bodyHeight));
 float a=1.-(1.-body)*(1.-sole(feet[0]))*(1.-sole(feet[1]));a*=1.-smoothstep(1.25,1.50,max(abs(localXZ.x),abs(localXZ.y)));
 gl_FragColor=vec4(vec3(.018,.021,.026),a);
 #include <colorspace_fragment>
 }`
}));contact.rotation.x=-Math.PI/2;contact.position.y=.023;contact.name='Articulated sole contact occlusion';world.add(contact);
const shadowFoot=new T.Vector3(),shadowForward=new T.Vector3();
const opponents=makeFoundryMobs(T,world,roster,{patrolOrigins:arena.patrolOrigins});
const pendingStyledProps=[];
function styledArmament(...args){const prop=createArsenalProp(...args);if(styles)styles.registerProp(prop);else pendingStyledProps.push(prop);return prop;}
const mobPose=makeCombatMobs(T,world,opponents,styledArmament);
const contactFX=makeCombatFX(T,world),soundButton=by('weaponSound');
motionTrace=makeForgeMotionTrace(T,world);
runWind=makeRunWindFX(T,world);
let soundPending=false,soundRequest=0;
const weaponSound=makeWeaponSound(window,state=>{
 soundButton.textContent=state==='on'?'Combat sound on':state==='resume'?'Resume combat sound':'Combat sound off';
 soundButton.setAttribute('aria-pressed',String(state==='on'));
});
soundButton.disabled=!weaponSound.supported;
soundButton.addEventListener('click',async()=>{
 const serial=++soundRequest;
 const next=!soundPending&&weaponSound.state!=='on';soundPending=next;
 await weaponSound.setEnabled(next);
 if(serial===soundRequest)soundPending=false;
});
const combatant=createCombatant('praetor');
const heroDrive=createForgeBody(),heroWeight=createChassisWeight(),gripWeight=createForgeSpring();
const playerHitArt=makePlayerHitArt();
const armoryMotion={frame:null,cast:null,clock:0,variant:0,next:0,lastSlot:-1,wide:false,spring:createForgeSpring()};
const armorySelector=makePerformanceSelector(),armoryFitBox=new T.Box3(),armoryFitOther=new T.Box3(),armoryFitCenter=new T.Vector3();
const playSwing=by('playSwing'),replaySwing=by('replaySwing'),previewOptions=by('armoryPreviewOptions'),previewVariation=by('previewVariation'),previewRate=by('previewRate');
const motionCompareOptions=new URLSearchParams(globalThis.location?.search??'').get('motionLab')==='1';
let COMPARE_MOVE,COMPARE_ANCHOR,COMPARE_STEP,compareFrame,candidateClipTime,comparisonView,compareTargetPoint,replayComparisonSamples,loadCompareAsset;
const compareUI={ root:by('motionCompareControls'), frame:by('motionCompareFrame'), time:by('motionCompareTime'),
 status:by('motionCompareStatus'), original:by('motionCompareOriginal'), candidate:by('motionCompareCandidate'),
 pause:by('motionComparePause'), replay:by('motionCompareReplay'), entry:by('motionCompareOpen')};
by('motionCompareEntry').hidden=!motionCompareOptions;
const motionCompare={open:false,skin:'original',playing:false,time:0,frame:null,asset:null,load:null,marker:null,status:null,feet:null,poseTime:NaN,priorStyle:null,lightTime:0};
function ensureCompareTarget(){
 if(motionCompare.marker)return;
 const anchor=compareTargetPoint(),group=new T.Group();
 group.name='Die Drop comparison mark · no combat';
 const ring=new T.Mesh(new T.RingGeometry(.37,.40,40),new T.MeshBasicMaterial({color:0xff9e73,side:T.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.027;
 const post=new T.Mesh(new T.CylinderGeometry(.067,.105,1.20,12),new T.MeshStandardMaterial({color:0xaa7760,metalness:.32,roughness:.66}));
 post.position.y=.62;
 const ball=new T.Mesh(new T.IcosahedronGeometry(.155,1),new T.MeshStandardMaterial({color:0xe9a76a,roughness:.68}));
 ball.position.y=1.24;group.add(ring,post,ball);
 group.position.set(anchor.x,0,anchor.z);group.visible=false;world.add(group);motionCompare.marker=group;
}
function loadComparisonCandidate(){
 if(motionCompare.asset||motionCompare.load)return;
 compareUI.candidate.disabled=true;
 motionCompare.load=loadCompareAsset().then(({scene,animations})=>{
  if(animations.length!==1||animations[0].name!=='Praetor_Maul_Overhead'||animations[0].duration<1)throw Error('Missing comparison clip');
  const bounds=new T.Box3().setFromObject(scene,true),group=new T.Group();
  scene.position.y=-bounds.min.y;
  group.add(scene);group.position.set(COMPARE_ANCHOR.x,0,COMPARE_ANCHOR.z);group.rotation.y=COMPARE_ANCHOR.heading;
  let i=0;scene.traverse(o=>{if(o.isMesh){o.castShadow=i++<17;o.receiveShadow=true;}});
  const mixer=new T.AnimationMixer(scene),clip=animations[0],action=mixer.clipAction(clip);
  action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
  group.visible=false;world.add(group);motionCompare.asset={group,mixer,clip,action};
  compareUI.candidate.disabled=false;motionCompare.status=null;paintComparison();
 }).catch(()=>{
  motionCompare.status='Candidate unavailable. The current move remains available.';
  paintComparison();
 }).finally(()=>{motionCompare.load=null;});
}
function paintComparison(){
 if(!motionCompare.open)return;
 const c=motionCompare,t=c.time;
 compareUI.frame.value=Math.round(1000*t/COMPARE_MOVE.duration);
 const label=t.toFixed(2)+' / '+COMPARE_MOVE.duration.toFixed(2)+' s · '+c.frame.phase;
 if(compareUI.time.textContent!==label){
  compareUI.time.textContent=label;compareUI.frame.setAttribute('aria-valuetext',label);
 }
 const note=c.status??(c.asset?'Original lighting · fixed target · no damage':'Loading rebuilt chassis…');
 if(compareUI.status.textContent!==note)compareUI.status.textContent=note;
 const text=c.playing?'Pause':'Play';
 if(compareUI.pause.textContent!==text)compareUI.pause.textContent=text;
}
function seekComparison(value){
 const c=motionCompare;c.time=compareFrame(value,c.frame).t;c.poseTime=NaN;
 // Reset stateful visual spring/footwork and advance through the same fixed
 // timeline before drawing either variant. Scrub and replay are equivalent.
 armoryFootwork.reset();armoryMotion.spring.value=armoryMotion.spring.velocity=0;
 const p=armamentPhysics('anvil'),g=armoryGait.data;
 replayComparisonSamples(c.time,COMPARE_STEP,(frame,dt)=>{
  c.feet=armoryFootwork.sample(frame,g,COMPARE_ANCHOR.heading,dt);
  if(dt>0)stepDampedSpring(armoryMotion.spring,torqueForSwing(frame)*p.inertia,dt,p.springHz,p.maxDeflection);
 });
 armoryMotion.frame=c.frame;paintComparison();
}
function closeComparison(){
 if(!motionCompare.open)return;
 const c=motionCompare;c.open=false;c.playing=false;c.marker.visible=false;
 if(c.asset)c.asset.group.visible=false;
 if(c.priorStyle!==null){styles.set(c.priorStyle);comic.set(comicOn);c.priorStyle=null;}
 compareUI.root.hidden=true;by('game').classList.remove('motion-comparing');
}
function selectComparison(skin){
 const c=motionCompare;
 if(!c.open||skin==='candidate'&&!c.asset)return;
 c.skin=skin;c.poseTime=NaN;c.playing=false;
 compareUI.original.setAttribute('aria-pressed',String(skin==='original'));
 compareUI.candidate.setAttribute('aria-pressed',String(skin==='candidate'));
 paintComparison();
}
compareUI.entry.addEventListener('click',async()=>{
 if(!motionCompareOptions||modelIndex>=0||state.rollTime!==null||compareUI.entry.disabled)return;
 compareUI.entry.disabled=true;
 try{
  ({COMPARE_MOVE,COMPARE_ANCHOR,COMPARE_STEP,compareFrame,candidateClipTime,comparisonView,compareTargetPoint,replayComparisonSamples,loadCompareAsset}=await import('./motion-comparison.js'));
 }catch{
  compareUI.entry.textContent='Animation comparison unavailable';
  compareUI.entry.disabled=false;return;
 }
 // This opt-in authoring comparison retains its archived candidate clip,
 // but its playable-rig side uses the current heavy relic, not a retired prop.
 const prepared=await prepareEquipment('carillon-maul');
 compareUI.entry.disabled=false;
 if(!prepared){compareUI.entry.textContent='Heavy relic unavailable · try again';return;}
 if(modelIndex>=0||state.rollTime!==null||!by('report').open)return;
 by('report').close();toggleModels();inspectionLabels(true);applyArmorySelection('carillon-maul');
 if(armoryIndex<0){toggleModels();by('report').showModal();return;}
 const c=motionCompare;c.open=true;c.playing=false;c.frame=compareFrame(0);c.lightTime=elapsed;
 c.priorStyle=styles.stats().style;styles.set('original');comic.set(false);modelYaw=ISO_YAW;modelPitch=.12;viewSnap=true;
 armoryGait.reset(COMPARE_ANCHOR);ensureCompareTarget();c.marker.visible=true;
 by('game').classList.add('motion-comparing');compareUI.root.hidden=false;selectComparison('original');seekComparison(0);
 by('modelExit').textContent='EXIT A/B';by('modelExit').setAttribute('aria-label','Exit animation comparison');
 compareUI.replay.focus?.();loadComparisonCandidate();
});
compareUI.original.addEventListener('click',()=>selectComparison('original'));
compareUI.candidate.addEventListener('click',()=>selectComparison('candidate'));
compareUI.frame.addEventListener('input',()=>{
 if(!motionCompare.open)return;
 motionCompare.playing=false;seekComparison(Number(compareUI.frame.value)*COMPARE_MOVE.duration/1000);
});
compareUI.replay.addEventListener('click',()=>{
 if(!motionCompare.open)return;
 motionCompare.playing=true;seekComparison(0);
});
compareUI.pause.addEventListener('click',()=>{
 if(!motionCompare.open)return;
 motionCompare.playing=!motionCompare.playing;
 if(motionCompare.playing&&motionCompare.time>=COMPARE_MOVE.duration)seekComparison(0);
 paintComparison();
});
function advanceComparison(dt){
 const c=motionCompare;if(!c.playing)return;
 const next=Math.min(COMPARE_MOVE.duration,c.time+dt);
 if(next>=COMPARE_MOVE.duration)c.playing=false;
 // At most 76 tiny arithmetic samples; no scene traversal inside this loop.
 seekComparison(next);
}
function presentComparisonCandidate(){
 const c=motionCompare,a=c.asset;if(!a)return;
 a.group.visible=c.open&&c.skin==='candidate';
 if(!a.group.visible||c.poseTime===c.time)return;
 a.action.reset().play();a.mixer.setTime(candidateClipTime(c.time,a.clip.duration));c.poseTime=c.time;
}

const annex=createAnnexCast(),annexMarker=makeAnnexMarker(T,world),castButton=by('cast'),castNote=by('castNote'),castCount=by('castCount');
const combatInput=makeInputBuffer();
let railPriorWeapon=null,railEntrySerial=0;
const performanceSelector=makePerformanceSelector();
const lab={drill:null,weapon:arsenalFamily(bootEquipment),equipment:bootEquipment,mob:null,heroFrame:null,mobFrame:null,event:'',notice:0,mark:'',checks:0,deferrals:0,hits:0,dodges:0,variant:0};
const chargeControl=by('forgeCharge'),forgeCharge=makeForgeCharge();
chargeControl.checked=preferences.forgeCharge===true;
chargeControl.addEventListener('change',()=>{clearAttackInput();remember('forgeCharge',chargeControl.checked);});
const equip=by('equipWeapon'), enemyType=by('enemyType'), attack=by('attack'), combatCue=by('combatCue');
const attackButtons=[attack,by('attackAlt1'),by('attackAlt2')];
const HUD_PROTOCOL_NAMES=Object.freeze({sparks:'Moths',halo:'Halo',arc:'Lance',flux:'Pin',shell:'Shell',waltz:'Waltz'});
const attackLabels=[by('attackName'),by('attackAltName1'),by('attackAltName2')];
const attackCosts=[by('attackCost'),by('attackAltCost1'),by('attackAltCost2')];
const attackChoices=by('attackChoices');
const motionFamilyNames=Object.freeze({rivet:'One-handed',anvil:'Heavy',survey:'Long two-handed',weavers:'Paired',aegis:'Ward'});
const escapeTips={nod:'Leave the front arc',sweep:'Leave the arc',slam:'Step off the ring',vent:'Leave the marked area',paired:'Leave the arc',thrust:'Step off the line',rail:'Leave the rails',brace:'Leave the marked area',fold:'Leave the marked area'};
const speeds={rook:.97,kilnback:.54,loomstalker:1.23,trunnion:.74,ray:.91};
function addOption(select,id,label){const o=document.createElement('option');o.value=id;o.textContent=label;select.append(o);}
for(const item of ARSENAL)addOption(equip,item.id,item.name+(item.spells?' · focus':''));
for(const id of FIXED_COMBAT_IDS)addOption(enemyType,id,opponents.targets.find(t=>t.id===MOB_IDS[id]).name);
equip.value=bootEquipment;enemyType.value='rook';
function showEnemyProfile(){
 const id=enemyType.value;
 if(ARMAMENT_ART[id])by('enemyProfile').textContent=ARMAMENT_ART[id].name+' · '+ENEMY_MOVES[id].map(m=>m.name).join(' / ');
}
enemyType.addEventListener('change',showEnemyProfile);showEnemyProfile();
const armoryIds=ARSENAL.map(item=>item.id);
const conceptPanel=by('recordConcept'),conceptImage=by('recordConceptImage'),conceptLink=by('recordConceptLink');
conceptPanel.addEventListener('toggle',()=>{
 const art=arsenalEntry(lab.equipment);
 if(conceptPanel.open&&art?.concept){conceptImage.setAttribute('src',art.concept);conceptLink.setAttribute('href',art.concept);}
 else{conceptImage.removeAttribute('src');conceptLink.removeAttribute('href');}
});
const abilityName=id=>ALL_SPELLS[id]?.name??id;
const abilityDescription=(id,focus=false)=>id==='flux'&&focus?'Slow the locked machine. Melee reserve refund is unavailable while a cast-only focus is held.':ALL_SPELLS[id].description;
const equippedEntry=()=>arsenalEntry(lab.equipment);
const focusIds=()=>arsenalFocusSlots(lab.equipment);
const activeMoveFor=slot=>arsenalMoveFor(lab.equipment,slot);
const activeLinkMove=link=>arsenalMove(lab.equipment,link?.move);
function updateArmoryRecord(id){
 const art=arsenalEntry(id),spec=arsenalBase(id),family=art.family;
 by('recordArchive').textContent=art.concept?'Expansion · '+(art.spells?'Arcana focus':'Foundry relic'):art.archive;
 by('recordName').textContent=art.name;by('recordStory').textContent=art.story;
 by('recordStats').textContent=art.spells?art.role+' · 3 shortcuts · shared reserve · assigned damage recharges 20% sooner':art.role+' · '+spec.damage+' integrity · '+spec.cost+' reserve · '+spec.range.toFixed(2)+' m game reach · '+armamentPhysics(family).mass.toFixed(2)+' relative load · 3 moves'+(art.concept?' · '+motionFamilyNames[family]+' motion family':'');
 const records=art.spells?art.spells.map(id=>({name:abilityName(id),cost:ALL_SPELLS[id].cost,description:abilityDescription(id,true)})):arsenalMoves(id);
 by('recordMoves').replaceChildren(...records.map((move,i)=>{
  const row=document.createElement('li'),key=document.createElement('kbd'),name=document.createElement('strong'),data=document.createElement('small');
  key.textContent='JKL'[i];key.setAttribute('aria-hidden','true');name.textContent=move.name;
  data.textContent=art.spells?move.cost+' reserve · '+move.description:(move.hitWindows?'2 × ':'')+move.damage+' damage · '+move.cost+' reserve';
  row.append(key,name,data);return row;
 }));
 by('recordParts').replaceChildren(...art.parts.map(([name,description])=>{
  const row=document.createElement('div'),key=document.createElement('dt'),detail=document.createElement('dd');
  key.textContent=name;detail.textContent=description;row.append(key,detail);return row;
 }));
 conceptPanel.open=false;conceptPanel.hidden=!art.concept;conceptImage.removeAttribute('src');conceptLink.removeAttribute('href');
 conceptImage.setAttribute('alt',art.name+' original concept reference, hero and profile views');
}
const equipmentSelection=makeLatestSelection(),armorySelection=makeLatestSelection();
function equipmentNote(entry){const id=entry.id;return entry.spells?'Cast-only focus · J/K/L shortcuts · assigned damage cooldown −20% · no physical strikes':entry.role+' · '+arsenalBase(id).cost+' reserve'+(entry.affinity?' · Suggested: '+abilityName(entry.affinity):'');}
function cancelEquipmentSelection(){equipmentSelection.cancel();equip.removeAttribute('aria-busy');delete equip.dataset.pending;if(lab.equipment)by('equipNote').textContent=equipmentNote(equippedEntry());}
function setWeapon(id,persist=false,suggest=true){
 equipmentSelection.cancel();equip.removeAttribute('aria-busy');delete equip.dataset.pending;
 const entry=arsenalEntry(id);if(!entry)return false;
 const old=lab.equipment;
 // Stage the new immutable mount first. Failed lazy loads must leave the
 // entire old equipment, record, attack state and rig family intact.
 try{arsenalBase(id);arsenalMoves(id);if(!weaponPose.equip(entry.family,id))throw Error('mount failed');}
 catch{equip.value=old;by('equipNote').textContent='Could not prepare '+entry.name+'. '+equippedEntry().name+' remains equipped. Select again to retry.';return false;}
 invalidateNativeReview('source equipment changed');
 motionTrace.clear();
 clearAttackInput();cancelAttack(combatant);lab.heroFrame=null;attackQueued=false;clearBuffer(combatInput);
 lab.equipment=id;lab.weapon=entry.family;equip.value=id;
 gripWeight.value=gripWeight.velocity=0;updateArmoryRecord(id);
 if(old!==id){protocol.pending=null;cancelAoe(protocol);}
 if(suggest&&entry.affinity)protocolId=allSpellId(entry.affinity);updateProtocolChoice();
 chargeControl.disabled=!!entry.spells;
 by('equipNote').textContent=equipmentNote(entry);
 for(let i=0;i<attackButtons.length;i++){
  const button=attackButtons[i];const move=arsenalMoveFor(id,i);const cast=entry.spells?.[i];
  button.dataset.link='';button.dataset.linkName='';button.dataset.charge='';
  button.setAttribute('aria-label',(cast?abilityName(cast):move.name)+' with '+entry.name);
  attackLabels[i].textContent=cast?(HUD_PROTOCOL_NAMES[cast]??abilityName(cast)):move.short;
 }
 if(persist){remember('equipment',id);remember('protocolId',protocolId);}
 return true;
}
function commitReadyWeapon(){
 const pending=equipmentSelection.pending();if(!pending?.ready)return;
 if(practice.mode==='rail'){cancelEquipmentSelection();return;}
 // During a live action preserve the current equipment until an idle seam.
 // In Debug, selecting equipment intentionally replaces the paused action.
 if(modelIndex>=0||!by('report').open&&(state.rollTime!==null||combatant.attack||rollQueued||attackQueued||protocol.pending))return;
 const next=equipmentSelection.take();if(!next)return;
 if(!next.prepared&&arsenalRequiresPrepared(next.id)){equip.removeAttribute('aria-busy');delete equip.dataset.pending;equip.value=lab.equipment;by('equipNote').textContent='Could not prepare '+arsenalEntry(next.id).name+'. '+equippedEntry().name+' remains equipped. Select again to retry.';return;}
 setWeapon(next.id,true);
}
function requestWeapon(id){
 const entry=arsenalEntry(id);if(!entry){equip.value=lab.equipment;return;}
 const next=equipmentSelection.request(id,key=>primeArsenalProp(T,key));
 if(!next.loading){if(!next.prepared&&arsenalRequiresPrepared(id)){equip.value=lab.equipment;by('equipNote').textContent='Could not prepare '+entry.name+'. Select again to retry.';return;}setWeapon(id,true);return;}
 equip.value=lab.equipment;equip.dataset.pending=id;equip.setAttribute('aria-busy','true');by('equipNote').textContent='Preparing '+entry.name+'… current equipment remains ready.';
 next.promise.then(valid=>{if(valid)commitReadyWeapon();});
}
const armorRoots=[hero.group,...opponents.targets.map(t=>t.group)];
const armor=applyArmorMaterials(T,armorRoots,{touch:touch&&preferences.quality!=='detail',deferUpload:true});

// Texture status for the photo-atlas arena; legacy/no-browser fixtures
// have no requested textures and must retain their direct first frame.
function arenaSurfaceReadiness(){
 const report=arena.textureStats?.();if(!report)return null;
 const states=[...Object.entries(report.architecture?.states??{}),...Object.entries(report.floor?.states??{})];
 if(report.floor?.metal!==undefined)states.push(['floor-metal',report.floor.metal]);
 const requested=states.filter(([,status])=>status!=='placeholder');
 return {expected:requested.length,applied:requested.filter(([,status])=>status==='applied').length,
  pending:requested.filter(([,status])=>status==='decoded').length,loading:requested.filter(([,status])=>status==='pending'||status==='loading').length,failed:requested.filter(([,status])=>status==='failed').map(([name])=>name)};
}
let surfaceUploadAt=0,surfaceLane=0,visualStartupAt=null,prewarmAttempted=false,prewarmFailures=0;
styles=makeArtStyles(T,{arena,exterior:horizon,armor:armorRoots,subject:hero.group,scene:world,renderer,sun,rim,layers:[sky,screenWeather,contactFX,gallery,motionTrace]});
for(const prop of pendingStyledProps)styles.registerProp(prop);
pendingStyledProps.length=0;
const weaponPose=makeCombatPose(T,hero.rig,styledArmament,poseArsenalDetail,arsenalEntry(bootEquipment));
const linkages=makeHeroLinkages(T,hero);
styles.registerProp(hero.group);
let marshal=null;
if(marshalSource){
 try{marshal=(candidateSourceEnabled?makeCandidateMarshal:makeMarshalPresentation)(T,hero,marshalSource,{rollStage:body});styles.registerProp(marshal.group);if(candidateSourceEnabled){finiteSource=analogEnabled?makeAnalogSource(T,marshal,actor,body,finiteSourceData,lowerSourceData,releaseSourceData,restartSourceData):(graphEnabled?makePhaseGraph:makeFiniteSource)(T,marshal,actor,body,finiteSourceData);if(turnEnabled)finiteSource=makeMeasuredTurnOwner(T,marshal,actor,body,finiteSource,candidateMovement,turnSourceData);}}
 catch(error){marshal?.dispose();marshal=null;if(candidateSourceEnabled){loadingLabel.textContent='Source candidate refused: '+error.message;loadingMeter.hidden=true;reload.hidden=false;throw error;}marshalFailure=error.message;console.warn('Marshal rig unavailable:',error);}
}
const marshalStatus=by('marshalStatus');
let gripSizing=null,relicGripLayer=null;const gripFitRequested=new URLSearchParams(location.search).get('gripfit')==='1';
if(gripFitRequested&&marshal)loadRelicGripBank().then(data=>{const hash=marshalSource.userData.marshalAssetSha256;if(hash!==data.fit.model&&hash!==data.fit.optimized)throw Error('Grip fit model identity mismatch');relicGripLayer=makeRelicGripLayer(T,data);canvas.dataset.relicGripFit='ready';marshalStatus.textContent+=' · experimental fitted grips';}).catch(e=>{canvas.dataset.relicGripFit='unavailable';marshalStatus.textContent+=' · grip fit unavailable: '+e.message;});
if(candidateSourceEnabled){by('marshalFitControls').hidden=true;marshalStatus.textContent=turnEnabled?'C559 · SOURCE TURN LAB, only verified entry/exit phases, unsupported contexts use explicit legacy presentation':graphEnabled?'C559 · SOURCE GRAPH LAB, unsupported contexts use explicit legacy presentation':'C559 · finite exact SOURCE LAB, unsupported contexts use explicit legacy presentation';by('playerTitle').textContent=turnEnabled?'MARSHAL · SOURCE TURN LAB':graphEnabled?'MARSHAL · SOURCE GRAPH LAB':'MARSHAL · SOURCE LAB';}else if(marshal){setupMarshalFit(by('marshalFitControls'),marshal,marshalSource,{remember,preferences}).then(sizing=>{gripSizing=sizing;}).catch(e=>{marshalStatus.textContent+=' · Fit sliders unavailable: '+e.message;});marshalStatus.textContent='Marshal V12 · '+marshal.stats.joints+' joints · '+Math.round(marshal.stats.triangles).toLocaleString()+' visible triangles';by('playerTitle').textContent='MARSHAL';}
else{marshalStatus.textContent='Marshal could not load. Original hero retained. '+(marshalFailure??'Unknown error');by('marshalLoadNotice').hidden=false;by('marshalRetry').onclick=()=>location.reload();}
if(candidateMovement.enabled&&!candidateSourceEnabled){by('playerTitle').textContent+=' · PHYSICS LAB';marshalStatus.textContent+=' · measured root only; old presentation, not complete animation';}
const comic=marshal?{groups:[],set(){},stats:()=>({panels:0,extraPasses:0,triangles:0})}:makeComicHero(T,hero);
for(const part of comic.groups)styles.registerProp(part);
const silhouette=marshal?makeMarshalInk(T,marshal.visibleMeshes):makeCharacterInkOutline(T,hero.group,hero.casters);
if(silhouette.mesh)world.add(silhouette.mesh);
let comicOn=false;
let totalDraws=0;
const styleSelect=by('artStyle');
for(const style of ART_STYLES){const o=document.createElement('option');o.value=style.id;o.textContent=style.label;styleSelect.append(o);}
function setArtStyle(id){const style=styles.set(id);comicOn=style.id==='ink-and-brass';comic.set(comicOn);styleSelect.value=style.id;by('styleDescription').textContent=style.description;remember('art',style.id);post?.resetHistory();}
setArtStyle(preferences.art??'original');
styleSelect.addEventListener('change',()=>{if(armoryStudioOn)exitArmoryStudio();setArtStyle(styleSelect.value);});
// Optional inspection-only light: preserve the selected world style and
// preferences. Lights are allocated once and attached only during review.
const conceptReview=by('armoryConceptDialog'),conceptReviewButton=by('armoryConcept'),conceptReviewImage=by('armoryConceptImage');
const studioButton=by('armoryStudio'),studioKey=new T.DirectionalLight(0xeaf2ff,2.0),studioFill=new T.HemisphereLight(0xf6f8ff,0xc1aa91,1.32);
let armoryStudioOn=false,studioPrior=null,armoryRelicOn=false,relicPrior=null;
 const relicButton=by('armoryRelic'),relicDisplay=new T.Group(),relicAssembly=new T.Group(),relicBox=new T.Box3(),relicCenter=new T.Vector3();
 // A separate neutral inspection scene renders only the actual shared
 // selected meshes, no coliseum, cloud, shadow-map or ink-mask work.
 const relicScene=new T.Scene(),relicKey=new T.DirectionalLight(0xfff6e7,2.1),relicRim=new T.DirectionalLight(0xcbe5ff,.65),relicFill=new T.HemisphereLight(0xeaf1fb,0xb0a392,1.08);
 relicScene.background=new T.Color(0x303942);
 relicDisplay.name='Armory artifact-only display';relicDisplay.add(relicAssembly);relicDisplay.visible=false;relicScene.add(relicDisplay,relicKey,relicKey.target,relicRim,relicRim.target,relicFill);
 let armoryPanelTop=0;
 // Authoring reference fronts differ from the mounted robot's +Z axis.
 // These are inspection camera choices only, never game grip transforms.
 const SOURCE_ROLL_RELICS=new Set(['sunken-crown','ashglass-crescent','oathglass-rapier','eclipse-talon','rift-talons']);
 const SOURCE_FRONT_YAW_RELICS=new Set(['sunken-crown','ashglass-crescent','oathglass-rapier','eclipse-talon']);
 const relicYawFor=id=>id==='carillon-maul'||id==='caldera-axe'?-Math.PI/2:SOURCE_FRONT_YAW_RELICS.has(id)?Math.PI:0;
 function updateArmoryPanelFit(){const r=by('modelControls').getBoundingClientRect();if(r?.height>0&&innerHeight>0)armoryPanelTop=r.top;}
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(updateArmoryPanelFit);observer.observe(by('modelControls'));}
 function rebuildRelicDisplay(){
  relicAssembly.clear();relicAssembly.position.set(0,0,0);relicDisplay.position.set(0,0,0);relicDisplay.rotation.set(0,0,0);
  const clones=[weaponPose.assetRoot(0),weaponPose.assetRoot(1)].filter(Boolean).map(prop=>prop.clone(true));if(!clones.length)return false;
  for(const prop of clones){
   if(prop.userData.arsenalId==='rift-talons'){const mountProxy=prop.getObjectByName('base/grip');if(mountProxy)mountProxy.visible=false;}
   if(SOURCE_ROLL_RELICS.has(prop.userData.arsenalId))prop.rotation.z+=Math.PI;
   relicBox.setFromObject(prop);relicBox.getCenter(relicCenter);prop.position.x-=relicCenter.x;prop.position.y-=relicCenter.y;prop.position.z-=relicCenter.z;}
  if(clones.length>1){
   relicBox.setFromObject(clones[0]);const a=relicBox.max.x-relicBox.min.x;relicBox.setFromObject(clones[1]);const b=relicBox.max.x-relicBox.min.x;
   // Eclipse's locked artwork puts the crescent tips inward. The mounted
   // pair identities remain unchanged; only standalone display placement
   // is reversed after the source-facing half-turn.
   const arrangement=clones[0].userData.arsenalId==='eclipse-talon'?-1:1;
   clones[0].position.x-=arrangement*(b*.5+.085);clones[1].position.x+=arrangement*(a*.5+.085);
  }
  centerArsenalAssembly(relicDisplay,relicAssembly,clones,relicBox,relicCenter);
  relicDisplay.visible=true;return true;
 }
 function syncRelicControls(){
  const entry=arsenalEntry(armoryIds[armoryIndex]);relicButton.hidden=!entry?.concept;relicButton.setAttribute('aria-pressed',String(armoryRelicOn));relicButton.textContent=armoryRelicOn?'Mounted view':'Relic view';
  playSwing.hidden=armoryRelicOn;previewOptions.hidden=armoryRelicOn;
  if(armoryRelicOn)by('modelHint').textContent=entry?.id==='rift-talons'?'Drag to orbit the actual artifact · display excludes palm mount proxy':'Drag to orbit the actual original model · no character blocking it';
  studioButton.textContent=armoryRelicOn?(armoryStudioOn?'Styled finish':'Studio finish'):(armoryStudioOn?'World light':'Studio light');
  updateArmoryPanelFit();
 }
 function setArmoryRelic(on){
  if(!!on===armoryRelicOn)return;
  if(on){
   if(armoryIndex<0||!arsenalIsNew(armoryIds[armoryIndex])||armorySelection.pending())return;
   if(!rebuildRelicDisplay())return;
   post?.invalidateGPU();
   relicPrior={yaw:modelYaw,pitch:modelPitch,studio:armoryStudioOn};resetArmoryMotion();armoryRelicOn=true;relicScene.environment=world.environment??null;relicScene.environmentIntensity=.78;modelYaw=relicYawFor(armoryIds[armoryIndex]);modelPitch=.045;
   if(!armoryStudioOn)setArmoryStudio(true);
  }else{
   armoryRelicOn=false;relicDisplay.visible=false;relicAssembly.clear();
   if(relicPrior){const prior=relicPrior;modelYaw=prior.yaw;modelPitch=prior.pitch;relicPrior=null;if(armoryStudioOn!==prior.studio)setArmoryStudio(prior.studio);}
   const entry=arsenalEntry(armoryIds[armoryIndex]);if(entry)by('modelHint').textContent=entry.spells?'Drag to orbit · three protocol previews':'Drag to orbit · three move previews';
  }
  syncRelicControls();viewSnap=true;size();
 }
 relicButton.addEventListener('click',()=>setArmoryRelic(!armoryRelicOn));
function setArmoryStudio(on){
 const next=!!on;if(next===armoryStudioOn)return;
 if(next){
  if(armoryIndex<0||motionCompare.open)return;
  studioPrior={style:styleSelect.value,comic:comicOn};armoryStudioOn=true;
  styles.set('original');comicOn=false;comic.set(false);
  world.add(studioKey,studioKey.target,studioFill);
 }else{
  armoryStudioOn=false;world.remove(studioKey,studioKey.target,studioFill);
  if(studioPrior){styles.set(studioPrior.style);comicOn=studioPrior.comic;comic.set(comicOn);studioPrior=null;}
 }
 studioButton.setAttribute('aria-pressed',String(armoryStudioOn));studioButton.textContent=armoryRelicOn?(armoryStudioOn?'Styled finish':'Studio finish'):(armoryStudioOn?'World light':'Studio light');size();
}
function exitArmoryStudio(){setArmoryStudio(false);}
studioButton.addEventListener('click',()=>setArmoryStudio(!armoryStudioOn));
conceptReviewButton.addEventListener('click',()=>{
 const entry=arsenalEntry(armoryIds[armoryIndex]);if(!entry?.concept)return;
 by('armoryConceptTitle').textContent=entry.name;conceptReviewImage.setAttribute('alt',entry.name+' original front and profile concept artwork');conceptReviewImage.setAttribute('src',entry.concept);
 conceptReview.showModal();clearInput();
});
by('armoryConceptClose').addEventListener('click',()=>conceptReview.close());
conceptReview.addEventListener('close',()=>{conceptReviewImage.removeAttribute('src');conceptReviewButton.focus?.();});
const meshSelect=by('meshLevel'),meshStatus=by('meshStatus');
const formatCount=n=>n.toLocaleString('en-US');
function densityDescription(){
 const {level,triangles}=density.stats();
 meshStatus.textContent=marshal?formatCount(triangles-hero.casters.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0))+' enemy triangles · '+(level==='detail'?'Ultra enemies. ':'Standard enemies. ')+formatCount(marshal.stats.triangles)+' Marshal triangles (fixed).':formatCount(triangles)+' total roster triangles · '+(level==='detail'?'Ultra detail, twice Standard.':'Standard (former High). Ultra loads on demand.');
}
let meshChange=0;
meshSelect.value=density.stats().level;densityDescription();
meshSelect.addEventListener('change',async()=>{
 const serial=++meshChange,choice=meshSelect.value;
 if(choice==='detail'&&!density.stats().cached)meshStatus.textContent='Preparing the Ultra roster…';
 try{
  const level=await density.set(choice,(n,total)=>{if(serial===meshChange)meshStatus.textContent='Loading Ultra models '+n+' / '+total+'…';});
  if(serial!==meshChange)return;
  meshSelect.value=level;remember('meshLevel',level);shadowAt=0;densityDescription();
 }catch{
  if(serial!==meshChange)return;
  meshSelect.value=density.stats().level;
  meshStatus.textContent='Couldn’t load Ultra. Standard is still active. Select Ultra to retry.';
 }
});
const gait=makeGait({extendedRun:true}),armoryGait=makeGait(),solveFeet=buildFootIK(T,hero.rig);
const stance={x:0,z:0,crouch:0,turn:0},fieldFootwork=makeForgeFootwork(),armoryFootwork=makeForgeFootwork();
const presentationClock=makeForgePresentationClock();
const armedIdleArt=makeArmedIdleArt(),chargePerformance=makeForgeChargeArt();
const idleDirector=makeIdleDirector((Math.random()*0xffffffff)>>>0);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const toggles={bob:preferences.bob!==false,blur:preferences.blur!==false,trace:preferences.trace!==false};
const lockRingPaint=new T.ShaderMaterial({
 transparent:true,depthWrite:false,toneMapped:false,
 uniforms:{pulse:{value:.42}},
 vertexShader:'varying vec2 ringXY;void main(){ringXY=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 ringXY;uniform float pulse;
 void main(){
  float r=length(ringXY);
  float edge=smoothstep(.935,.952,r)*(1.-smoothstep(1.015,1.043,r));
  float band=smoothstep(.946,1.023,r);
  vec3 rgb=mix(vec3(.47,.014,.036),vec3(1.,.23,.26),band);
  rgb=mix(rgb,vec3(1.,.48,.42),pulse*.26);
  // The stored ramp is display-authored; convert to scene-linear for HDR
  // targets and back at direct output. Signal remains unmistakably red.
  vec3 linearRGB=mix(rgb/12.92,pow((rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),rgb));
  gl_FragColor=vec4(linearRGB,edge*(.78+.17*pulse));
  #include <colorspace_fragment>
 }`
});
const lockRing=new T.Mesh(new T.RingGeometry(.932,1.043,64),lockRingPaint);
lockRing.name='Grounded target lock ring';
const lockEdge=new T.Mesh(new T.RingGeometry(.9,1.074,64),new T.MeshBasicMaterial({color:0x0c1517,transparent:true,opacity:.94,depthWrite:false,toneMapped:false}));
lockEdge.position.z=-.002;lockEdge.renderOrder=3;lockRing.add(lockEdge);
lockRing.rotation.x=-Math.PI/2;
lockRing.visible=false;lockRing.renderOrder=4;world.add(lockRing);
let locked=null,lockStartedAt=0,lockSource='none',autoLockSuppressed=false;
const lockBtn=by('lock'), switchBtn=by('cycle');
function setLock(value,source=value?'manual':'reset'){
 if(!value&&source==='manual')autoLockSuppressed=true;
 if(source==='reset')autoLockSuppressed=false;
 lockSource=value?source:'none';
 if(locked!==(value||null)){practiceLockChange(practice);lockStartedAt=elapsed;}
 locked=value||null;lockRing.visible=!!locked;if(locked)lockHintUntil=0;
 lockBtn.setAttribute('aria-pressed',String(!!locked));lockBtn.textContent=locked?'UNLOCK':'LOCK';
 lockBtn.setAttribute('aria-label',locked?'Unlock '+locked.name:'Lock onto a target');
 lockBtn.hidden=touch&&!locked;
 switchBtn.hidden=!locked||combatMode();
}
const isoTarget=()=>locked??(combatMode()&&lab.mob?.actor.hp&&arena.canSee(state,lab.mob.target)?lab.mob.target:null);
let cameraZoom=normalizeIsoZoom(preferences.cameraZoom??(innerWidth>innerHeight?80:90));
const cameraZoomInput=by('cameraZoom'),cameraZoomValue=by('cameraZoomValue');
function setCameraZoom(value){
 cameraZoom=normalizeIsoZoom(value);cameraZoomInput.value=String(cameraZoom);
 const label=cameraZoom+'%';cameraZoomValue.textContent=label;cameraZoomInput.setAttribute('aria-valuetext',label);
}
setCameraZoom(cameraZoom);
cameraZoomInput.addEventListener('input',()=>setCameraZoom(cameraZoomInput.value));
cameraZoomInput.addEventListener('change',()=>remember('cameraZoom',cameraZoom));
const isoView=()=>isoFrame({x:orbitTurning?state.x:viewX,z:orbitTurning?state.z:viewZ,aspect:camera.aspect,target:isoTarget(),yaw:cameraYaw,elevation:cameraElevation,holdCenter:cameraManual,zoom:cameraZoom});

function toggleLock(){if(isPaused()||state.rollTime!==null||combatMode()&&!combatant.hp)return;if(locked){setLock(null,'manual');return;}const targets=lockableFieldTargets();
 const choice=isoLock(targets,state,isoView(),{soleFallback:combatMode()});
 if(choice){setLock(choice);turned=true;}else{lockHint='Move a nearby machine into view, then tap it.';lockHintUntil=elapsed+2.25;}}
function changeTarget(direction=1){if(!locked)return;setLock(cycleTarget(lockableFieldTargets(),locked,state,direction));}
let lockHintUntil=0,lockHint='',presentedIso=null;
let practice=makePractice(graphEnabled?'free':'combat'),lastMilestone='';
const combatMode=()=>practice.mode==='combat'||practice.mode==='rail'||practice.mode==='endless';
const fieldTargets=()=>practice.mode==='annex'?EMPTY:combatMode()?(lab.mob&&lab.mob.actor.hp>0?lab.mob.targets:EMPTY):opponents.targets;
const EMPTY=Object.freeze([]);
const lockableFieldTargets=()=>fieldTargets().filter(t=>arena.canSee(state,t));
const fixedBounds=()=>arena.radius-IRONROOT_PLAYER_RADIUS;
const mobRadius=target=>Math.max(target.radius,target.id==='bellrook'?1.38:0);
// The clearance value is a conservative distance to the nearest union or
// obstacle edge, already reduced by player radius. By the triangle
// inequality any shorter displacement is certified unobstructed. Exact
// repeated edge proposals reuse the full sweep result; no approximate
// coordinate keys, tolerance expansion or changes to actual actor motion.
function makeIronrootProbeResolver(){
 const memo=new WeakMap();
 return (p,x,z)=>{
  const record=memo.get(p),d=Math.hypot(p.x-x,p.z-z);
  let bound=record&&record.x===x&&record.z===z?record.bound:0;
  if(d>=bound-.00001)bound=arena.clearance(x,z);
  if(d<bound-.00001){memo.set(p,{x:p.x,z:p.z,bound:bound-d});return;}
  if(record?.blocked&&record.oldX===x&&record.oldZ===z&&record.newX===p.x&&record.newZ===p.z&&record.vx===p.vx&&record.vz===p.vz){Object.assign(p,record.result);return;}
  const proposal={oldX:x,oldZ:z,newX:p.x,newZ:p.z,vx:p.vx,vz:p.vz};
  arena.resolve(p,x,z,IRONROOT_PLAYER_RADIUS,true);
  memo.set(p,{x:p.x,z:p.z,bound:0,blocked:true,...proposal,result:{x:p.x,z:p.z,vx:p.vx,vz:p.vz}});
 };
}
function mappedPlayerStep(oldX,oldZ,slide=true){
 const hit=arena.resolve(state,oldX,oldZ,IRONROOT_PLAYER_RADIUS,slide);
 if(hit.blocked&&state.rollTime===null)state.move=Math.min(1,Math.hypot(state.vx,state.vz)/TOP_SPEED);
 return hit;
}
// Let the previously authoritative overlap correction run first. If a new
// static wall constrains it, retain a valid nearby position rather than
// teleporting player or crossing through a visible prop.
function settlePlayerOverlap(target,oldX,oldZ,slide=true){
 const preX=state.x,preZ=state.z,r=target.radius;clearTargetOverlap(state,oldX,oldZ,target);
 if(state.x===preX&&state.z===preZ)return true;
 mappedPlayerStep(preX,preZ,slide);
 const outside=(x,z)=>Math.hypot(x-target.x,z-target.z)>=r-1e-5;
 if(outside(state.x,state.z))return true;
 if(arena.walkable(oldX,oldZ)&&outside(oldX,oldZ)){state.x=oldX;state.z=oldZ;state.vx=state.vz=0;return true;}
 // Legacy patrols are kinematic but placed well clear of static edges.
 // Only on an already overlapping, constrained position choose a nearby
 // valid radial release; every proposal is swept through the same map.
 const heading=Math.atan2(preX-target.x,preZ-target.z);
 for(const offset of [0,.22,-.22,.44,-.44,.7,-.7,1.05,-1.05,Math.PI/2,-Math.PI/2,Math.PI]){
  const a=heading+offset,x=target.x+(r+.002)*Math.sin(a),z=target.z+(r+.002)*Math.cos(a);
  if(!arena.walkable(x,z))continue;
  const candidate={x,z,vx:0,vz:0};arena.resolve(candidate,preX,preZ,IRONROOT_PLAYER_RADIUS,false);
  if(outside(candidate.x,candidate.z)&&Math.hypot(candidate.x-preX,candidate.z-preZ)<r+.09){state.x=candidate.x;state.z=candidate.z;state.vx=state.vz=0;return true;}
 }return false;
}
const drillIndex=by('drillIndex'),drillDots=by('drillState'),objective=by('objective'),practiceLive=by('practiceLive');
const practiceDialog=by('practiceDialog'),rollReadiness=by('rollReadiness'),reserveMeter=by('stamina'),reserveValue=by('reserveValue');
const isPaused=()=>!gameplayReady||graphicsPaused||by('report').open||by('touchLayoutEditor').open||practiceDialog.open||modelIndex>=0;
const track=by('stamina').querySelector('b'), status=by('status'), goal=by('goal');
const keys=new Set(),stick=by('stick'),knob=by('knob'),rollButton=by('roll'),orbitButton=by('orbit');
const cameraElevation=ISO_ELEVATION;
let cameraYaw=IRONROOT_CAMERA_YAW,orbitID=null,orbitStartX=0,orbitStartY=0,orbitBaseYaw=IRONROOT_CAMERA_YAW,orbitBaseZoom=100,orbitTurning=false,orbitZooming=false,cameraManual=false;
let state=spawnPractice(), stickX=0,stickZ=0,stickID=null,lookID=null,lastLookX=0,lastLookY=0,rolled=false,moved=false,turned=false,rollQueued=false;
if(graphEnabled&&practice.mode==='free')state.heading=cameraYaw;
let attackQueued=false,attackID=null,attackOwner=null,attackSlot=0,attackCharged=false;
let patrolTime=0,accum=0,prev=performance.now(),elapsed=0,viewX=state.x,viewZ=state.z;
const perspective='iso';
let viewSnap=true,bob=0;
const rollAxis=new T.Vector3();
let modelIndex=-1,armoryIndex=-1,armoryRequestedIndex=-1,modelYaw=.52,modelPitch=.12,shadowAt=0;
let mode=['auto','steady','detail'].includes(preferences.quality)?preferences.quality:'detail',scale=1,lastAudit=0,lastW=0,lastH=0,lastScale=0;
const activeProfile={scale:touch?.87:.96,tuned:0,frames:[],hitches:0};
const dtFixed=FORGE_DT, tmp=new T.Vector3();
const gameTempoInput=by('gameTempo');
let gameTempo=normalizeGameTempo(preferences.gameTempo);
gameTempoInput.value=String(gameTempo);
gameTempoInput.addEventListener('change',()=>{
 gameTempo=normalizeGameTempo(gameTempoInput.value);gameTempoInput.value=String(gameTempo);
 remember('gameTempo',gameTempo);accum=0;
});
let stickOriginX=0,stickOriginY=0,stickRange=30,stickOwner=null,lookStarted=false;
const dodgeHold=makeDodgeHold();
const dodgePointerTime=e=>{
 const now=performance.now();
 return dodgeEventTime(e.timeStamp,now,performance.timeOrigin??Date.now()-now);
};
let lookStartX=0,lookStartY=0,lookLock=null,tapHit=null,tapAt=0,floatingTap=false;
const TAP_SLOP=10,TAP_TIMEOUT=450;
const pointerTime=e=>Number.isFinite(e.timeStamp)?e.timeStamp:performance.now();
function size(){const w=innerWidth,h=innerHeight;if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)return;screenWeather.resize(w,h);const dpr=Number.isFinite(devicePixelRatio)?Math.max(.5,devicePixelRatio):1;
 // Unthrottled Detail uses up to native 3× resolution on supported phones.
 // Bound the world + HDR targets by real pixel and texture dimensions.
 const hardware=renderer.capabilities?.maxTextureSize??8192;
 const cap=Math.min(Math.sqrt(3600000/Math.max(1,w*h)),hardware/Math.max(w,h,1));
 let target=mode==='detail'?Math.min(dpr,3,cap):mode==='steady'?.72:Math.min(dpr,1.32)*activeProfile.scale;
 if(armoryStudioOn||armoryRelicOn)target=Math.max(target,Math.min(devicePixelRatio,1.30));
 scale=Math.min(cap,Math.max(.63,target));if(w!==lastW||h!==lastH||scale!==lastScale){renderer.setPixelRatio(scale);renderer.setSize(w,h,false);lastW=w;lastH=h;lastScale=scale;}
 if(camera.aspect!==w/h)presentedIso=null;
 camera.aspect=w/h;camera.fov=viewFov('third',camera.aspect);camera.updateProjectionMatrix();
 sky.setMode(mode);graphics.setQuality?.(mode);post?.resetHistory();shadowAt=0;if(armoryIndex>=0)updateArmoryPanelFit();
}
addEventListener('resize',size,{passive:true});window.visualViewport?.addEventListener('resize',size,{passive:true});size();
// A radial dead zone removes resting-thumb drift without losing analog pacing.
function stickAxis(dx,dy,range){
 const distance=Math.hypot(dx,dy)/range,dead=.13;
 if(distance<=dead)return {x:0,z:0};
 const gain=Math.min(1,(distance-dead)/(1-dead))/distance;
 return {x:dx/range*gain,z:-dy/range*gain};
}
function dragStick(e){
 const {x,z}=stickAxis(e.clientX-stickOriginX,e.clientY-stickOriginY,stickRange);
 stickX=x;stickZ=z;knob.style.transform='translate('+(x*stickRange*.79)+'px,'+(-z*stickRange*.79)+'px)';
}
function releaseCapture(target,id){if(id!==null&&target?.hasPointerCapture?.(id))target.releasePointerCapture(id);}
function touchSafeRect(){
 const r=typeof document!=='undefined'?document.getElementById('touchLayoutSafe')?.getBoundingClientRect():null;
 return r?.width>0&&r?.height>0?r:{left:0,top:0,width:innerWidth,height:innerHeight};
}
function leftMovementSide(r=stick.getBoundingClientRect()){
 const safe=touchSafeRect();return r.left+r.width*.5<=safe.left+safe.width*.5;
}
function floatingMovementPoint(e){
 const r=touchSafeRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 return stick.dataset?.movement!=='fixed'&&x>=0&&x<=r.width&&y>r.height*.43&&y<=r.height&&
  (leftMovementSide()?x<r.width*.45:x>r.width*.55);
}
function startStick(e,owner,origin=e){
 if(stickID!==null||e.button>0||isPaused())return;
 const r=stick.getBoundingClientRect();
 if(!r.width)return;
 const cx=r.left+r.width*.5,cy=r.top+r.height*.5;
 stickID=e.pointerId;stickOwner=owner;stickRange=r.width*.37;
 const floating=e.pointerType==='touch'&&stick.dataset?.movement!=='fixed';
 stickOriginX=floating?origin.clientX:cx;
 stickOriginY=floating?origin.clientY:cy;
 // Clamp artwork to the safe viewport on both sides. The logical analog
 // zero remains under the resting thumb, even when the art hits an edge.
 const safe=touchSafeRect(),minX=safe.left+r.width*.5,maxX=safe.left+safe.width-r.width*.5;
 const minY=safe.top+r.height*.5,maxY=safe.top+safe.height-r.height*.5;
 if(floating)stick.style.translate=(Math.max(minX,Math.min(maxX,stickOriginX))-cx)+'px '+(Math.max(minY,Math.min(maxY,stickOriginY))-cy)+'px';
 stick.classList.add('held');try{owner.setPointerCapture(e.pointerId);}catch{clearStick();return;}dragStick(e);e.preventDefault();
}
function clearStick(){
 const id=stickID,owner=stickOwner;stickID=null;stickOwner=null;
 stickX=stickZ=0;state.sprinting=false;gait.data.sprinting=false;runWind?.clear();knob.style.transform='';stick.style.translate='';stick.classList.remove('held');releaseCapture(owner,id);
}
function clearLook(release=true){const id=lookID;lookID=null;lookStarted=false;lookLock=null;tapHit=null;floatingTap=false;if(release)releaseCapture(canvas,id);}
function clearRoll(){const id=dodgeHold.reset();state.sprinting=false;gait.data.sprinting=false;runWind?.clear();rollButton.classList.remove('held');releaseCapture(rollButton,id);}
function clearOrbit(){
 const id=orbitID;if(id!==null&&cameraZoom!==orbitBaseZoom)remember('cameraZoom',cameraZoom);
 orbitID=null;orbitTurning=false;orbitZooming=false;orbitButton.classList.remove('held');releaseCapture(orbitButton,id);
}
function turnCamera(yaw){
 cameraYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));cameraManual=true;clearLook();
}
orbitButton.addEventListener('pointerdown',e=>{
 if(e.button>0||orbitID!==null||isPaused())return;
 orbitID=e.pointerId;orbitStartX=e.clientX;orbitStartY=e.clientY;orbitBaseYaw=cameraYaw;orbitBaseZoom=cameraZoom;
 orbitButton.classList.add('held');
 try{orbitButton.setPointerCapture(e.pointerId);}catch{clearOrbit();return;}
 e.preventDefault();
});
orbitButton.addEventListener('pointermove',e=>{
 if(e.pointerId!==orbitID||isPaused())return;
 const dx=e.clientX-orbitStartX,dy=e.clientY-orbitStartY;
 const next=isoOrbitGesture(orbitBaseYaw,orbitBaseZoom,dx,dy,innerWidth);
 if(orbitTurning||Math.abs(dx)>6){orbitTurning=true;turnCamera(next.yaw);}
 if(orbitZooming||Math.abs(dy)>6){orbitZooming=true;if(next.zoom!==cameraZoom)setCameraZoom(next.zoom); }
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])orbitButton.addEventListener(type,e=>{if(e.pointerId===orbitID)clearOrbit();});
orbitButton.addEventListener('keydown',e=>{
 if(isPaused()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
 e.preventDefault();e.stopPropagation();
 const yawStep=e.code==='ArrowLeft'?.22:e.code==='ArrowRight'?-.22:0;
 if(yawStep)turnCamera(cameraYaw+yawStep);
 else{setCameraZoom(cameraZoom+(e.code==='ArrowUp'?5:-5));remember('cameraZoom',cameraZoom);}
});
stick.addEventListener('pointerdown',e=>startStick(e,stick));
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickID)dragStick(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(e.pointerId===stickID)clearStick();});
function queueRoll(){if(!isPaused()){if(forgeCharge.hold)clearAttackInput();rollQueued=true;traceDodge(firstDodge,'input',performance.now());}}
// Pointer taps commit on release so a hold cannot start with an accidental
// roll. Keyboard/accessibility click and the existing Space binding still roll.
rollButton.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)queueRoll();});
rollButton.addEventListener('pointerdown',e=>{
 if(e.button>0||isPaused()||!dodgeHold.press(e.pointerId,dodgePointerTime(e)))return;
 rollButton.classList.add('held');
 try{rollButton.setPointerCapture(e.pointerId);}catch{clearRoll();return;}
 e.preventDefault();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])rollButton.addEventListener(type,e=>{
 if(e.pointerId!==dodgeHold.pointerId)return;
 const gesture=dodgeHold.release(e.pointerId,dodgePointerTime(e),{cancelled:type!=='pointerup'||isPaused()||document.hidden});
 // release() drops ownership before browser dispatches lostpointercapture;
 // that follow-up event never doubles or cancels the completed tap.
 state.sprinting=false;gait.data.sprinting=false;runWind?.clear();
 rollButton.classList.remove('held');releaseCapture(rollButton,e.pointerId);
 if(gesture==='tap')queueRoll();
});
function pickTap(e){
 if(!presentedIso||isPaused()||(orbitTurning||orbitZooming)||state.rollTime!==null||(combatMode()&&!combatant.hp))return null;
 return isoTap(lockableFieldTargets(),state,presentedIso,canvas.getBoundingClientRect(),e.clientX,e.clientY);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button>0||e.pointerId===stickID||e.pointerId===lookID)return;
 if(modelIndex<0&&isPaused())return;
 const floating=modelIndex<0&&e.pointerType==='touch'&&floatingMovementPoint(e)&&stickID===null;
 const hit=modelIndex<0?pickTap(e):null;
 if(floating&&!hit){startStick(e,canvas);return;}
 if(lookID!==null)return;
 lookID=e.pointerId;lookStarted=false;lookStartX=lastLookX=e.clientX;lookStartY=lastLookY=e.clientY;
 tapHit=hit;floatingTap=floating;tapAt=pointerTime(e);
 lookLock=e.pointerType==='touch'&&modelIndex<0?locked:null;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerId===stickID){dragStick(e);return;}
 if(e.pointerId!==lookID)return;
 const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;
 const travel=Math.hypot(e.clientX-lookStartX,e.clientY-lookStartY);
 if(modelIndex>=0){
  if(!lookStarted&&e.pointerType==='touch'&&travel<4)return;
  lookStarted=true;
  const sensitivity=e.pointerType==='touch'?Math.max(.82,Math.min(1.28,420/innerWidth)):1;
  modelYaw-=dx*.008*sensitivity;modelPitch=Math.max(-.20,Math.min(.45,modelPitch+dy*.005));
  lastLookX=e.clientX;lastLookY=e.clientY;return;
 }
 if(travel>TAP_SLOP){
  lookStarted=true;tapHit=null;
  if(floatingTap&&stickID===null){
   const origin={clientX:lookStartX,clientY:lookStartY};clearLook(false);startStick(e,canvas,origin);
  }
 }
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
 if(e.pointerId===stickID)clearStick();
 if(e.pointerId!==lookID)return;
 if(type==='pointerup'&&modelIndex<0&&!isPaused()&&state.rollTime===null){
  const dx=e.clientX-lookStartX,dy=e.clientY-lookStartY;
  if(!lookStarted&&tapHit&&Math.hypot(dx,dy)<=TAP_SLOP&&pointerTime(e)>=tapAt&&pointerTime(e)-tapAt<=TAP_TIMEOUT){
   const hit=pickTap(e);
   if(hit?.target===tapHit.target){
    if(hit.inRange){
     setLock(hit.target);turned=true;
    }else{lockHint='Move closer to '+hit.target.name+', then tap it.';lockHintUntil=elapsed+2.25;}
   }
  }else if(lookLock&&lookLock===locked){
   const direction=swipeDirection(dx,dy);
   const choice=isoSwipe(lockableFieldTargets(),state,presentedIso??isoView(),locked,direction);
   if(choice!==locked)setLock(choice);
  }
 }
 clearLook();
});
const attackKeys=Object.freeze({KeyJ:0,KeyK:1,KeyL:2});
const recognized=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR','KeyQ','KeyE','KeyF','KeyJ','KeyK','KeyL','KeyC']);
addEventListener('keydown',e=>{if(motionCompare.open){if(e.code==='Escape'){e.preventDefault();toggleModels();}return;}if(!gameplayReady||graphicsPaused||by('report').open||by('touchLayoutEditor').open||practiceDialog.open||e.target?.tagName==='SELECT'||!recognized.has(e.code)||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)queueRoll();if(!e.repeat){const slot=attackKeys[e.code];if(slot!==undefined)requestAttack(slot);}if(e.code==='KeyC'&&!e.repeat)castAction();if(e.code==='KeyR'&&!e.repeat)restart();if(e.code==='KeyF'&&!e.repeat)toggleLock();if(locked&&!e.repeat&&(e.code==='KeyQ'||e.code==='KeyE'))changeTarget(e.code==='KeyE'?1:-1);});
addEventListener('keyup',e=>keys.delete(e.code));
function clearAttackInput(){
 const id=attackID,owner=attackOwner;attackID=null;attackOwner=null;owner?.classList?.remove('held');clearForgeCharge(forgeCharge);releaseCapture(owner,id);
}
function clearInput(){candidateMovement.reset(state);if(candidateSourceEnabled)finiteSource?.reset('legacy-unqualified: input reset',false);runWind?.clear();chargePerformance.reset();if(rollQueued||combatInput.action==='roll')traceDodge(firstDodge,'cancel',performance.now());keys.clear();clearStick();clearLook();clearRoll();clearOrbit();clearAttackInput();clearBuffer(combatInput);rollQueued=false;attackQueued=false;attackSlot=0;attackCharged=false;cancelAnnexCast(annex);protocol.pending=null;}
function requestAttack(slot,charged=false){
 if(isPaused()||!combatMode()||lab.drill&&slot!==0)return false;
 if(focusIds())return castWith(focusIds()[slot]);
 attackSlot=slot;attackCharged=charged;attackQueued=true;return true;
}
attackButtons.forEach((button,slot)=>{
 button.addEventListener('click',e=>{if(e.detail===0)requestAttack(slot);});
 button.addEventListener('pointerdown',e=>{
  if(attackID!==null||e.button>0||isPaused()||!combatMode())return;
  const focus=!!focusIds(),willHold=!focus&&chargeControl.checked&&slot===2&&spellMode(practice.mode);
  // Focus shortcuts fire on release; a canceled touch never spends reserve.
  if(!focus&&(willHold?!beginForgeCharge(forgeCharge,e.pointerId,lab.weapon,performance.now()/1000):!requestAttack(slot)))return;
  attackID=e.pointerId;attackOwner=button;button.classList.add('held');
  try{button.setPointerCapture(e.pointerId);}catch{clearAttackInput();}
  e.preventDefault();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
  if(e.pointerId!==attackID||attackOwner!==button)return;
  if(type==='pointerup'&&focusIds()){const r=button.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)requestAttack(slot);}
  else if(type==='pointerup'&&forgeCharge.hold){
   const intent=releaseForgeCharge(forgeCharge,e.pointerId,lab.weapon,performance.now()/1000);
   if(intent)requestAttack(slot,intent.charged);
  }
  if(type==='pointercancel'){
   attackQueued=false;
   if(combatInput.action==='attack'&&combatInput.slot===slot)clearBuffer(combatInput);
  }
  clearAttackInput();
 });
});
addEventListener('blur',()=>{motionTrace.clear();clearInput();});addEventListener('orientationchange',()=>{motionTrace.clear();clearInput();});
document.addEventListener('visibilitychange',()=>{invalidateNativeReview('document visibility changed');motionTrace.clear();clearInput();playerHitArt.reset();prev=performance.now();if(document.hidden){cancelAoe(protocol);traceDodge(firstDodge,'hidden',prev);}accum=0;});
addEventListener('pagehide',()=>{if(nativeOptIn)disposeNativeReview('private view closed');});
addEventListener('pageshow',e=>{if(e.persisted){cancelAoe(protocol);motionTrace.clear();clearInput();accum=0;prev=performance.now();viewSnap=true;}});
const key=(a,b)=>keys.has(a)||keys.has(b);
const protocolSelect=by('protocolSelect'),protocolCast=by('protocolCast'),protocolNote=by('protocolNote'),protocolName=by('protocolName');
let protocolId=allSpellId(preferences.protocolId),protocol=makeAllSpellState(),hudCooldownPeak=0;
function paintHudCooldown(button,remaining,peak){
 const step=remaining>0&&peak>0?Math.min(24,Math.ceil(24*remaining/peak)):0;
 if(button.dataset.cooldownStep!==String(step)){
  button.dataset.cooldownStep=String(step);button.style.setProperty?.('--cooldown-angle',String(step*15)+'deg');
 }
}
function hudCost(el,label){if(el&&el.textContent!==label)el.textContent=label;}

for(const [id,spec] of Object.entries(AOE_SPELLS))addOption(protocolSelect,id,spec.name);
const castPerformance=makeAllCastArt(),armoryCastPerformance=makeAllCastArt(),castFocusPoint=new T.Vector3();
const drawProtocol=spellVisuals(T,world),drawAoe=aoeVisuals(T,world);
function updateProtocolChoice(){
 protocolSelect.value=protocolId;const spec=ALL_SPELLS[protocolId];
 const cooldown=spec.cooldown*focusCastCooldownFactor(lab.equipment,protocolId);protocolNote.textContent=abilityDescription(protocolId,arsenalIsFocus(lab.equipment))+' '+spec.cost+' reserve · '+Number(cooldown.toFixed(2))+'s recharge'+(cooldown<spec.cooldown?' (focus).':'.');
}
updateProtocolChoice();
protocolSelect.addEventListener('change',()=>{protocolId=allSpellId(protocolSelect.value);remember('protocolId',protocolId);protocol.pending=null;updateProtocolChoice();});
protocolCast.addEventListener('click',castAction);
function castWith(id){
 if(!id||!spellMode(practice.mode)||isPaused()||!combatant.hp)return false;
 const reason=requestAllSpell(protocol,id,state,lab.mob,locked,combatant.attack||state.rollTime!==null||rollQueued||attackQueued||forgeCharge.hold,{equipment:lab.equipment,arenaBound:fixedBounds()});
 announceCombat(reason??ALL_SPELLS[id].name+' · Channeling');return !reason;
}
function castAction(){
 if(spellMode(practice.mode)){castWith(protocolId);return;}
 if(practice.mode==='annex'&&!isPaused()&&state.rollTime===null)requestAnnexCast(annex);
}
castButton.addEventListener('click',castAction);
function clearCombat(){
 protocol=makeAllSpellState();castPerformance.reset();chargePerformance.reset();
 contactFX.clear();mobPose.setTarget(null);opponents.presentCombat(null,0,0,0,0,null,0,0);
 lab.drill=null;lab.mob=null;lab.heroFrame=null;lab.mobFrame=null;lab.event='';lab.notice=0;lab.mark='';lab.checks=lab.deferrals=lab.hits=lab.dodges=0;
 fieldFootwork.reset();resetCombatant(combatant);resetForgeBody(heroDrive);resetChassisWeight(heroWeight);playerHitArt.reset();gripWeight.value=gripWeight.velocity=0;
 lab.variant=0;performanceSelector.reset();
}
function announceCombat(text){
 lab.event=text;lab.notice=1.25;
}
function paintCombat(){
 const inLab=combatMode(),mob=lab.mob,m=mob?.actor;
 attack.hidden=!inLab;attackChoices.hidden=!inLab||!!lab.drill;by('combatHud').hidden=!inLab;by('enemyVital').hidden=!m;
 by('clearEnemy').disabled=!mob&&inLab;
 const phase=lab.heroFrame?.phase??'idle',enemyPhase=lab.mobFrame?.phase??'idle';
 const dataset=canvas.dataset;
 for(const [key,value] of [['mode',practice.mode],['weapon',lab.weapon],['equipment',lab.equipment],['enemy',mob?.id??''],['phase',phase],['attackMove',lab.heroFrame?.move?.action??''],['enemyPhase',enemyPhase],['perspective',perspective],['rollDirection',state.rollTime===null?'':state.rollDirection??'drill']]){
  if(dataset[key]!==value)dataset[key]=value;
 }
 if(!inLab)return;
 const a=by('playerHp'),b=by('enemyHp');
 if(a.value!==combatant.hp){a.value=combatant.hp;by('playerHpText').textContent=String(combatant.hp);}
 if(m){
  if(b.max!==m.maxHp)b.max=m.maxHp;
  if(b.value!==m.hp||by('enemyHpText').textContent!==String(m.hp)){b.value=m.hp;by('enemyHpText').textContent=String(m.hp);}
  if(by('enemyName').textContent!==mob.target.name)by('enemyName').textContent=mob.target.name;
 }
 const able=lab.drill?.phase!=='done'&&combatant.hp>0&&state.rollTime===null&&!protocol.pending;
 const canAttack=able&&!combatant.attack&&combatant.cooldown<.001;
 for(let i=0;i<attackButtons.length;i++){
  const button=attackButtons[i],focus=focusIds();
  if(focus){
   const spec=ALL_SPELLS[focus[i]],targetReady=!spec.reach||!!(m?.hp&&locked===mob.target&&Math.hypot(mob.target.x-state.x,mob.target.z-state.z)<=spec.reach),ready=String(able&&targetReady&&!combatant.attack&&protocol.cooldown<=0&&!protocol.aoe&&state.stamina>=spec.cost);
   if(button.dataset.ready!==ready)button.dataset.ready=ready;
   hudCost(attackCosts[i],protocol.cooldown>0?Math.ceil(protocol.cooldown)+'s':spec.cost+' R');paintHudCooldown(button,protocol.cooldown,hudCooldownPeak);
   continue;
  }
  const charge=i===2?forgeChargeCue(forgeCharge,performance.now()/1000):null;
  if(i===2){
   const chargeLabel=charge?(charge.ready?'release':'holding'):'';
   if(button.dataset.charge!==chargeLabel){button.dataset.charge=chargeLabel;attackLabels[i].textContent=chargeLabel==='release'?'Release':chargeLabel==='holding'?'Charging':activeMoveFor(i).short;}
  }
  const chargedMove=charge?.ready?arsenalMove(lab.equipment,forgeChargedMoveFor(lab.weapon,i)??forgeMoveFor(lab.weapon,i)):null;
  const baseMove=lab.drill?WEAPONS[lab.weapon]:activeMoveFor(i);
  const link=able&&!lab.drill&&!chargedMove?forgeLink(combatant,lab.weapon,i):null;
  const wait=link?forgeLinkWait(combatant,lab.weapon,i):Infinity;
  const affordLink=!!link&&state.stamina>=activeLinkMove(link).cost;
  const cue=String(affordLink&&wait<=.12);
  const costMove=chargedMove??(affordLink&&wait<=.12?activeLinkMove(link):baseMove);
  const ready=String(canAttack&&state.stamina>=(chargedMove??baseMove).cost||affordLink&&wait<=0);
  if(button.dataset.ready!==ready)button.dataset.ready=ready;
  hudCost(attackCosts[i],costMove.cost+' R');paintHudCooldown(button,0,0);
  if(button.dataset.link!==cue||cue==='true'&&button.dataset.linkName!==link.move.name){
   button.dataset.link=cue;
   button.dataset.linkName=cue==='true'?link.move.name:'';
   button.title=cue==='true'?'Follow-up: '+link.move.name:'';
   button.setAttribute('aria-label',cue==='true'?'Follow-up: '+link.move.name:activeMoveFor(i).name+' with '+equippedEntry().name);
  }
 }
 const f=lab.mobFrame;
 let cue=lab.notice>0?lab.event:mob?(locked?'Watch the machine’s windup':'Move within 5 m to lock, or tap the machine'):'Explore Ironroot March · Debug spawns a machine';
 if(f?.phase==='windup')cue=f.move.name+' · '+escapeTips[f.move.pose];
 else if(f?.phase==='active')cue=f.move.name+' · Active';
 else if(f?.phase==='recovery')cue=lab.notice>0?lab.event:mob.target.name+' · Recovering';
 else if(!mob&&lab.heroFrame?.move?.action)cue=lab.heroFrame.move.name+' · '+(phase==='active'?'Strike':phase==='recovery'?'Recovering':'Windup');
 else if(elapsed<lockHintUntil&&lockHint)cue=lockHint;
 if(lab.drill)cue=railDrillText(lab.drill);
 if(practice.mode==='endless'&&!mob&&combatant.hp)cue='Next machine incoming';
 if(m?.hp===0)cue=mob.target.name+' down · Open Debug to respawn';
 if(combatCue.textContent!==cue)combatCue.textContent=cue;
 if(combatCue.dataset.phase!==enemyPhase)combatCue.dataset.phase=enemyPhase;
 if(cue!==lab.mark){lab.mark=cue;practiceLive.textContent=cue;}
}
function deployMachine(id,target,pt,snap=true){
 target.x=pt.x;target.z=pt.z;
 lab.mob={id,target,targets:[target],collider:{x:pt.x,z:pt.z,radius:id==='rook'?Math.max(1.38,target.radius):target.radius},actor:createCombatant(id,HP[id]),serial:id==='kilnback'?1:0,speed:speeds[id],travel:0,
  body:createForgeBody(id),weight:createChassisWeight(),
  heading:normalizedBearing(pt.x,pt.z,state.x,state.z),check:0,seek:0,grace:1.1,age:0};
 mobPose.setTarget(target);shadowAt=0;if(snap)viewSnap=true;
}
function spawnEndless(){
 const run=practice.endless;
 if(!run||lab.mob||!combatant.hp)return;
 const previous=FIXED_COMBAT_IDS.indexOf(run.last);
 const count=FIXED_COMBAT_IDS.length-(previous>=0?1:0);
 const slot=Math.floor(Math.random()*count);
 const id=FIXED_COMBAT_IDS[slot+(previous>=0&&slot>=previous?1:0)];
 const target=opponents.targets.find(t=>t.id===MOB_IDS[id]);
 if(!target)return;
 let pt=arena.spawn(state,cameraYaw,mobRadius(target),{fallback:false});
 if(!pt){
  // Endless retries in a safe lane without teleporting or refilling anyone.
  pt=arena.spawn(state,Math.atan2(-state.x,-state.z),mobRadius(target),{fallback:false});
 }
 if(!pt){run.wait=.42;announceCombat('Return toward the clear court to deploy the next machine.');return;}
 deployMachine(id,target,pt,false);
 run.round++;run.last=id;
 announceCombat(target.name+' · Round '+run.round);
}
function advanceEndless(){
 const run=practice.endless;
 if(!run||lab.mob||!combatant.hp)return;
 run.wait=Math.max(0,run.wait-dtFixed);
 if(run.wait<=1e-8)spawnEndless();
}
function startDuel(id,rehearsal=false){
 const target=opponents.targets.find(t=>t.id===MOB_IDS[id]);
 if(!target)return;
 if(!rehearsal&&practice.mode!=='combat')restart('combat');
 clearCombat();setLock(null);clearInput();lockHintUntil=0;
 if(rehearsal){
  // Stage the timed Rail & Pike in the broad original court, rather than
  // on a narrow shrine lane or cliff-side lookout. Its exact gap/timing remain.
  state.x=0;state.z=0;viewX=state.x;viewZ=state.z;lab.drill=createRailDrill();
 }
 const radius=mobRadius(target);
 let pt=rehearsal?arena.spawn(state,cameraYaw,radius,{distances:[RAIL_DRILL.gap],turns:[0],fallback:false}):arena.spawn(state,ISO_YAW,radius);
 if(!pt&&rehearsal)pt=arena.spawn(state,ISO_YAW,radius,{distances:[RAIL_DRILL.gap],turns:[0],fallback:false});
 if(!pt){announceCombat('No clear practice lane. Return to the court.');return;}
 if(pt.reposition){
  state=spawnPractice();viewX=state.x;viewZ=state.z;
 }
 // Respawning is possible after either defeat. Keep camera preferences, not momentum.
 candidateMovement.reset(state);
 state.vx=state.vz=0;state.move=0;state.heading=targetBearing(state.x,state.z,pt);state.rollTime=null;state.iFrames=false;state.stamina=MAX_STAMINA;gait.reset(state);
 deployMachine(id,target,pt);
 announceCombat(target.name+(pt.reposition?' · Staged near the shrine':' · Deployed'));
 by('report').close();paintCombat();
}
function beginPlayerAttack(heading){
 const slot=combatInput.consumedSlot,charged=combatInput.consumedCharged,link=!charged&&!lab.drill&&forgeLinkWait(combatant,lab.weapon,slot)<=0?forgeLink(combatant,lab.weapon,slot):null;
 const spec=lab.drill?WEAPONS[lab.weapon]:arsenalMove(lab.equipment,(charged?forgeChargedMoveFor(lab.weapon,slot):link?.move)??forgeMoveFor(lab.weapon,slot));
 if(focusIds()||lab.drill?.phase==='done'||!attackQueued||state.rollTime!==null||rollQueued||!combatant.hp||protocol.pending||(combatant.attack&&!link))return;
 if(state.stamina<spec.cost){announceCombat('Low reserve · Step back and recover');return;}
 if(startAttack(combatant,spec,heading,{replace:link?combatant.attack:null})){
  state.heading=heading;state.stamina-=spec.cost;if(link||charged)announceCombat(spec.name);
  lab.variant=performanceSelector.take(spec.action);
 }
}
function finishMachine(m){
 lab.mobFrame=null;setLock(null);
 if(practice.mode==='endless'){
  m.target.group.visible=false;lab.mob=null;mobPose.setTarget(null);
  opponents.presentCombat(null,0,0,0,0,null,0,0);practice.endless.wait=.42;
 }
}
function stepDuel(oldX,oldZ,wasRolling){
 lab.notice=Math.max(0,lab.notice-dtFixed);
 const m=lab.mob,drill=lab.drill;
 lab.heroFrame=advanceCombat(combatant,dtFixed);
 if(lab.heroFrame?.move?.action)lab.heroFrame.presentationVariant=lab.variant;
 if(spellMode(practice.mode)){
  const effect=stepAllSpell(protocol,state,m,dtFixed,locked);
  if(effect?.kind==='lost')announceCombat('Channel interrupted · No reserve spent');
  if(effect?.kind==='cast'){protocol.cooldown*=focusCastCooldownFactor(lab.equipment,effect.id);announceCombat(ALL_SPELLS[effect.id].name+' · Cast');if(Object.hasOwn(AOE_SPELLS,effect.id))weaponSound.hit(effect.id+'-cast');}
  if(effect?.kind==='hit'){
   if(!m?.actor.hp)return;
   const damage=Math.min(effect.damage,m.actor.hp);m.actor.hp-=damage;
   if(damage>0&&Object.hasOwn(AOE_SPELLS,effect.id))weaponSound.hit(effect.id+'-hit');
   contactFX.emit(m.target.x,Math.max(.55,m.target.height*.7),m.target.z,state.heading,({sparks:'weavers',waltz:'rivet',halo:'anvil'})[effect.id]??'survey','foe',undefined,lab.equipment);
   announceCombat((ALL_SPELLS[effect.id??'arc']?.name??'Protocol')+' · '+damage+' integrity');
   if(!m.actor.hp){cancelAttack(m.actor);finishMachine(m);return;}
  }
 }
 if(!m||!m.actor.hp||!combatant.hp){lab.mobFrame=null;return;}
 m.age+=dtFixed;
 const oldMX=m.target.x,oldMZ=m.target.z,oldTravel=m.travel,mobClearance=m.collider.radius+.12;
 if(!m.actor.attack&&!drill){
  m.heading=easeHeading(m.heading,normalizedBearing(m.target.x,m.target.z,state.x,state.z),dtFixed*.69);
  steerMachine(m,state,dtFixed*(protocol.mark?.target===m?0.72:1),fixedBounds()-m.collider.radius-.12);
  arena.resolve(m.target,oldMX,oldMZ,mobClearance,true,m.body);m.travel=oldTravel+Math.hypot(m.target.x-oldMX,m.target.z-oldMZ);
 }
 const limit=fixedBounds(), machineLimit=limit-m.collider.radius-.12;
 // Active attacks, scripted benchmarks, and dodge paths retain the solid
 // collider. Mass can share incidental contact only before either attack commits.
 if(!drill&&!m.actor.attack&&!combatant.attack&&!lab.heroFrame?.canHit&&!wasRolling&&state.rollTime===null&&!state.iFrames){
  const beforePX=state.x,beforePZ=state.z,beforeMX=m.target.x,beforeMZ=m.target.z;
  m.body.x=m.target.x;m.body.z=m.target.z;
  const push=separateBodies(state,m.body,m.collider.radius,{
   massA:heroDrive.profile.mass+armamentPhysics(lab.weapon).mass,massB:m.body.profile.mass,
   boundaryA:limit,boundaryB:machineLimit,maxCorrection:.085,
   fallbackX:Math.sin(state.heading+Math.PI),fallbackZ:Math.cos(state.heading+Math.PI)
  });
  if(push>0){mappedPlayerStep(beforePX,beforePZ);arena.resolve(m.body,beforeMX,beforeMZ,mobClearance,true);m.travel+=Math.hypot(beforeMX-m.body.x,beforeMZ-m.body.z);m.target.x=m.body.x;m.target.z=m.body.z;}
 }
 m.collider.x=m.target.x;m.collider.z=m.target.z;
 if(!settlePlayerOverlap(m.collider,oldX,oldZ,!wasRolling&&state.rollTime===null)){
  // If a wall constrains both members of a contact, roll the pair back to
  // its previous certified positions rather than pushing either into scenery.
  const d=Math.hypot(oldX-oldMX,oldZ-oldMZ);
  if(d>=m.collider.radius-1e-5&&arena.walkable(oldX,oldZ)&&arena.walkable(oldMX,oldMZ,mobClearance)){
   state.x=oldX;state.z=oldZ;state.vx=state.vz=0;m.target.x=oldMX;m.target.z=oldMZ;m.body.x=oldMX;m.body.z=oldMZ;resetForgeBody(m.body);m.travel=oldTravel;
   m.collider.x=oldMX;m.collider.z=oldMZ;
  }
 }
 if(locked&&!arena.canSee(state,locked))setLock(null);
 if(drill?.attack)startAttack(m.actor,RAIL_DRILL.move,m.heading);
 if(!m.actor.attack&&!drill){
  m.check-=dtFixed;
  if(m.actor.cooldown<=dtFixed)m.seek+=dtFixed;
  const d=Math.hypot(state.x-m.target.x,state.z-m.target.z);
  if(m.age>m.grace&&m.check<=0&&m.actor.cooldown<.001&&!state.iFrames){
   const facing=normalizedBearing(m.target.x,m.target.z,state.x,state.z);
   m.check=.24;
   // An open-space probe never reaches the nearest edge within the longest
   // existing windup+active period. Constrained lanes use the same sweep.
   const probeResolve=arena.clearance(state.x,state.z)>5?null:makeIronrootProbeResolver();
   for(const candidate of chooseMove(m.id,d,m.serial,m.seek>4)){
    lab.checks++;if(!arena.canSee(state,m.target)||!canWalkClear(candidate,facing,m.collider,state,fixedBounds(),probeResolve)){lab.deferrals++;continue;}
    if(startAttack(m.actor,candidate,facing)){resetForgeBody(m.body);m.heading=facing;m.serial++;m.seek=0;break;}
   }
  }
 }
 lab.mobFrame=advanceCombat(m.actor,dtFixed);
 const hit=drill?.phase==='done'?null:resolveHit(lab.heroFrame,state,m.actor,m.target,{invulnerable:!!drill});
 if(hit){
  lab.hits++;const t=m.target,yaw=lab.heroFrame.yaw,d=Math.max(.34,Math.min(.82,m.collider.radius*.57));
  contactFX.emit(t.x-Math.sin(yaw)*d,Math.max(.55,t.height*.72),t.z-Math.cos(yaw)*d,yaw,lab.weapon,'foe',lab.heroFrame?.move?.action,lab.equipment);
  weaponSound.hit(lab.weapon);
  if(!drill){
   const load=armamentPhysics(lab.weapon);
   impulseChassisWeight(m.weight,m.id,.32+load.mass*.72);
   gripWeight.velocity=Math.max(-1.2,gripWeight.velocity-(.22+load.inertia*.72));
  }
  const refund=!drill&&hit.damage>0?redeemFlux(protocol,m,state,lab.heroFrame.move.cost):0;
  const follow=!drill&&!hit.defeated&&hit.damage>0?forgeFollowupFor(lab.heroFrame.move.action):null;
  if(!drill)announceCombat(lab.heroFrame.move.name+' · '+hit.damage+' integrity'+(refund?' · +'+refund+' reserve':'')+(follow?' · Link: '+follow.move.short:''));
  if(hit.defeated){finishMachine(m);return;}
 }
 const result=resolveHit(guardedHit(protocol,lab.mobFrame),m.target,combatant,state,{invulnerable:!!drill||state.iFrames});
 if(drill){
  const offset=(state.x-m.target.x)*Math.cos(m.heading)-(state.z-m.target.z)*Math.sin(m.heading);
  stepRailDrill(drill,{dt:dtFixed,offset,active:!!lab.mobFrame?.canHit,threat:result?(state.iFrames?'dodged':'would-hit'):null,hit:!!hit,recovering:lab.mobFrame?.phase==='recovery'&&lab.mobFrame.t<RAIL_DRILL.move.duration-1e-8});
  return;
 }
 if(result){
  const protectedHit=protocol.shell>0&&result.damage>0;if(protectedHit)protocol.shell=0;
  if(result.damage>0){protocol.pending=null;if(forgeCharge.hold)clearAttackInput();}
  if(result.dodged)lab.dodges++;const yaw=lab.mobFrame.yaw;
  contactFX.emit(state.x+Math.sin(yaw)*.36,.92,state.z+Math.cos(yaw)*.36,yaw,result.dodged?'dodged':(lab.mobFrame?.move?.id??'impact'),'player');
  if(!result.dodged){
   weaponSound.hit('impact');impulseChassisWeight(heroWeight,'praetor',Math.min(1,.30+m.body.profile.mass*.22));
   if(result.damage>0&&!result.defeated){
    const heading=lab.heroFrame?.yaw??(locked?targetBearing(state.x,state.z,locked):state.heading);
    playerHitArt.hit({yaw,heading,damage:result.damage,mass:m.body.profile.mass,guarded:protectedHit});
   }
  }
  announceCombat(result.dodged?'Dodged · Reposition before the next windup':lab.mobFrame.move.name+' · −'+result.damage+' integrity'+(protectedHit?' · Shell absorbed part':''));
  if(result.defeated){returnToSpawnAfterDefeat();return true;}
 }
}
function sourceEligible(){return candidateSourceEnabled&&!!finiteSource&&!!marshal&&modelIndex<0&&armoryIndex<0&&!armoryRelicOn&&!motionCompare.open&&(!graphEnabled?!combatMode():practice.mode==='free')&&!locked&&!reduce.matches&&state.rollTime===null&&!protocol.pending&&!forgeCharge.hold&&Math.abs(marshal.bodyScale()-1)<1e-8;}
function advance(){
 if(isPaused())return;
 if(combatMode()&&!combatant.hp){returnToSpawnAfterDefeat();return;}
 if(practice.mode==='endless')advanceEndless();
 if(combatMode()&&combatant.hp&&state.rollTime===null&&!combatant.attack){
  const next=nearbyLock(lockableFieldTargets(),state,locked,lockSource,autoLockSuppressed);
  autoLockSuppressed=next.suppressed;
  if(next.target!==locked)setLock(next.target,'auto');
 }
 let sx=stickX+(key('KeyD','ArrowRight')?1:0)-(key('KeyA','ArrowLeft')?1:0);
 let sz=stickZ+(key('KeyW','ArrowUp')?1:0)-(key('KeyS','ArrowDown')?1:0);

 if(locked&&(Math.hypot(state.x-locked.x,state.z-locked.z)>(locked.range??13)+1.6||!arena.canSee(state,locked)))setLock(null);
 const axes=isoAxes(sx,sz,presentedIso?.yaw??cameraYaw);
 const isoAim=Math.hypot(axes.x,axes.z)>.13?Math.atan2(axes.x,axes.z):state.heading;
 const bearing=locked?targetBearing(state.x,state.z,locked):isoAim;
 const inLab=combatMode();
 if(inLab){
  const gates=combatInputGates(combatant,!!lab.drill);
  const decision=bufferTick(combatInput,{attack:attackQueued,slot:attackSlot,charged:attackCharged,roll:rollQueued,swing:gates.attack,rollSwing:gates.roll,
   attackSwingForSlot:(slot,charged)=>lab.drill||charged?gates.attack:Math.min(gates.attack,forgeLinkWait(combatant,lab.weapon,slot)),
   rolling:state.rollTime===null?0:ROLL.duration-state.rollTime,dt:dtFixed});
  attackQueued=decision==='attack';rollQueued=decision==='roll';
  if(rollQueued)protocol.pending=null;
  beginPlayerAttack(bearing);
 }
 const swing=inLab?combatant.attack:null,canMove=!inLab||combatant.hp>0;
 // Full ordinary walk clearance and roll timing stay identical. Only the
 // already-committed attack movement allowance changes modestly with load.
 const commitment=swing&&!lab.drill?1-armamentPhysics(lab.weapon).mass*.21:1;
 const freedom=canMove?(swing?(lab.heroFrame?.phase==='recovery'?.38:.12)*commitment:(protocol.pending ? .36 : 1)):0;
 const previous=state.rolls,oldX=state.x,oldZ=state.z,wasRolling=state.rollTime!==null;
 // The touch sprint is an extra locomotion tier; attack/channel/dodge
 // commitment and existing keyboard binds are unaffected.
 const commitmentActive=!!(swing||protocol.pending||forgeCharge.hold);
 const sprintCommand=canMove&&!wasRolling&&!rollQueued&&!commitmentActive&&!document.hidden&&Math.hypot(stickX,stickZ)>.13&&dodgeHold.held(performance.now());
 const reserve=state.stamina;
 const directionalRoll=practice.mode!=='rail'&&practice.mode!=='timing';
 const motionInput={x:axes.x*freedom,z:axes.z*freedom,roll:rollQueued&&!swing&&canMove,sprint:sprintCommand,commitRegular:commitmentActive,
  directionalRoll,rollReferenceYaw:locked?bearing:(presentedIso?.yaw??cameraYaw),faceYaw:locked?bearing:swing?.yaw};
 if(candidateSourceEnabled)finiteSource.beforeStep(state,motionInput,sourceEligible());
 const motionProposal=turnEnabled?finiteSource.step(state,motionInput,dtFixed,fixedBounds()):candidateMovement.step(state,motionInput,dtFixed,fixedBounds());
 const movementRolling=wasRolling||state.rollTime!==null||state.rolls>previous;
 mappedPlayerStep(oldX,oldZ,!movementRolling);
 if(swing)state.stamina=reserve;
 if(practice.mode==='annex')stepAnnexCast(annex,{x:state.x,z:state.z,rolling:state.rollTime!==null});
 if(inLab){if(stepDuel(oldX,oldZ,wasRolling))return;}
 else for(const t of fieldTargets())settlePlayerOverlap(t,oldX,oldZ,!movementRolling);
 candidateMovement.afterResolve(state,motionProposal);
 if(locked)state.heading=targetBearing(state.x,state.z,locked);
 if(locked&&!arena.canSee(state,locked))setLock(null);
 attackQueued=false;attackCharged=false;
 if(inLab){
  const load=armamentPhysics(lab.weapon), grounded=state.rollTime===null&&!wasRolling;
  heroDrive.ax=grounded?(state.vx-heroDrive.vx)/dtFixed:0;heroDrive.az=grounded?(state.vz-heroDrive.vz)/dtFixed:0;
  heroDrive.vx=state.vx;heroDrive.vz=state.vz;
  stepChassisWeight(heroWeight,heroDrive,state.heading,dtFixed,grounded&&canMove);
  if(lab.mob)stepChassisWeight(lab.mob.weight,lab.mob.body,lab.mob.heading,dtFixed,!lab.mobFrame);
  const lean=(heroWeight.forward.value*.65+heroWeight.side.value*.35);
  const heldTorque=torqueForSwing(lab.heroFrame);
  stepDampedSpring(gripWeight,(lean*.30+heldTorque)*load.inertia,dtFixed,load.springHz,load.maxDeflection);
 }
 state.sprinting=resolvedSprint(sprintCommand&&state.rollTime===null,state.x-oldX,state.z-oldZ,dtFixed,axes.x,axes.z);
 gait.step(state,dtFixed,state.x-oldX,state.z-oldZ,state.rollTime!==null,!!locked,arena.gaitBound(state,state.x-oldX,state.z-oldZ),state.sprinting);
 rollQueued=false;const started=state.rolls>previous;if(started){rolled=true;traceDodge(firstDodge,'commit',performance.now());}
 if(wasRolling&&state.rollTime===null)traceDodge(firstDodge,'finish',performance.now());if(state.move>.32)moved=true;
 if(!inLab)stepPractice(practice,{x:state.x,z:state.z,lock:locked?.id??null,started,finished:wasRolling&&state.rollTime===null});
}
function returnToSpawnAfterDefeat(){
 // Death ends the encounter (including Endless) rather than starting a
 // rematch. Discard old contacts and input through the usual dock reset.
 const weapon=lab.equipment;
 restart('combat');
 if(lab.equipment!==weapon)setWeapon(weapon);
}
function restart(mode=practice.mode){
 if(equipmentSelection.pending())cancelEquipmentSelection();motionTrace.clear();
 if(mode==='rail'&&!railPriorWeapon)railPriorWeapon=lab.equipment;
 const restore=mode==='rail'?null:railPriorWeapon;
 if(restore)railPriorWeapon=null;
 state=spawnPractice();practice=makePractice(mode);if(graphEnabled&&practice.mode==='free')state.heading=cameraYaw;clearCombat();resetAnnexCast(annex);annexMarker.clear();
 by('game').dataset.training=mode;patrolTime=0;opponents.update(0);accum=0;
 idleDirector.reset();chargePerformance.reset();gait.reset(state);bob=0;presentedIso=null;
 viewSnap=true;viewX=state.x;viewZ=state.z;rolled=moved=turned=false;lockHintUntil=0;setLock(null);clearInput();if(candidateSourceEnabled){finiteSource.reset('controlled spawn',!combatMode());playerFrame=null;cacheState=null;}
 practiceLive.textContent='Returned to the Ironroot shrine approach.';
 equip.disabled=mode==='rail';
 if(mode==='rail'){setWeapon(RAIL_DRILL.equipment,false,false);startDuel(RAIL_DRILL.enemy,true);}
 else if(restore)setWeapon(restore,false,false);
 if(mode==='endless'){practice.endless={round:0,last:null,wait:0};spawnEndless();}
}
function auditLine(name,value,ok=true){
 const line=document.createElement('div');line.className='result';const label=document.createElement('span'),data=document.createElement('b');
 label.textContent=name;data.textContent=value;if(!ok)data.className='warn';line.append(label,data);return line;
}
function frameStats(){
 const frames=activeProfile.frames;if(!frames.length)return null;const a=frames.slice().sort((a,b)=>a-b);
 return {median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)]};
}
function paintAudit(){
 let f=frameStats();
 const g=graphics.stats(),weatherStats=sky.stats(),mat=armor.stats(),poly=density.stats(),fx=post?.stats();
 const items=[auditLine('First dodge (this session)',describeDodgeTrace(firstDodge)),auditLine('Camera view','Isometric top-down'),auditLine('Art preset',styleSelect.options?.[styleSelect.selectedIndex]?.textContent??styles.stats().style),auditLine('Roster triangles',marshal?formatCount(poly.triangles-hero.casters.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)+marshal.stats.triangles)+' visible':formatCount(poly.triangles)),auditLine('Hero idle variants',String(IDLE_VARIANTS)),auditLine('Foot contact',solveFeet?'World-planted gait and attack steps':'FK fallback'),auditLine('Planted steps',String(gait.data.landings)),auditLine('Textured batches',String(mat.mapped)),auditLine('Armor texture uploads',(mat.uploadsApplied??0)+' ready / '+(mat.pendingUploads??0)+' queued / '+(mat.textureLoadFailures??0)+' failed'),auditLine('Startup texture prewarm',prewarmFailures+' GPU initialization errors'),auditLine('Arena texture readiness',(()=>{const q=arenaSurfaceReadiness();return q?q.applied+'/'+q.expected+' ready; '+q.pending+' queued; '+(q.failed.length?q.failed.join(', ')+' failed':'no failed maps'):'legacy';})()),auditLine('Floor texture',arena.audit.texture?.floor??'procedural'),auditLine('Moving chassis hardware',marshal?'Legacy driver hidden; Marshal skin active':linkages.audit.instances+' pieces'),auditLine('Roll rendering','Single geometry pass'),auditLine('Live field targets',String(fieldTargets().length)),auditLine('Equipped',equippedEntry().name),auditLine('Procedural swings',Object.values(FORGE_MOVES).reduce((n,a)=>n+a.length,0)+' distinct moves, grip-constrained'),auditLine('Weight physics','60 Hz · relative mass'),auditLine('Combat phases',(lab.heroFrame?.phase??'idle')+' / '+(lab.mobFrame?.phase??'idle')),auditLine('Weather presets',String(sky.presets.length)),auditLine('Cloud detail',weatherStats.volumeTarget?weatherStats.cloudBudget.steps+' volume steps':'sky fallback'),auditLine('Surface reflections',g.ibl),auditLine('HDR load',g.hdrStatus??'fallback'),auditLine('Arena PBR detail',arena.audit.texture?.detail??'legacy'),auditLine('Cinematic post',fx?.active?fx.passes+' extra draws · '+fx.aa:mode==='auto'&&!filmBudget?'Auto budget fallback':fx?.reason??'direct'),auditLine('Post memory',fx?.active?fx.memoryMiB+' MiB est.':'none'),auditLine('Camera velocity blur',fx?.cameraBlur?'active':'off / no motion'),auditLine('Shadow map',String(g.shadowSize??sun.shadow.mapSize.x)+' px'),auditLine(candidateMovement.enabled?'Baseline movement contract':'Movement contract',motionAudit.passed+'/'+motionAudit.total+' pass',motionAudit.pass),auditLine('Directional dodge',DIRECTIONAL_ROLLS.forward[1].distance.toFixed(2)+' m forward · '+DIRECTIONAL_ROLLS.left[1].distance.toFixed(2)+' m lateral · '+DIRECTIONAL_ROLLS.back[1].distance.toFixed(2)+' m back'),
 auditLine('Sprint locomotion',SPRINT_SPEED.toFixed(2)+' m/s sim · hold Dodge'),auditLine('Roll commitment',ROLL.duration.toFixed(2)+' s · drill '+ROLL.distance.toFixed(2)+' m'),auditLine('Roll i-frames',Math.round(ROLL.iframeStart*1000)+'–'+Math.round(ROLL.iframeEnd*1000)+' ms'),auditLine('Starter map','Ironroot March · 4 linked walkable zones'),auditLine('Static map collision',arena.obstacles.length+' explicit visual prop volumes'),auditLine('Woodland scenery',horizon.audit.batches+' batches · statue protected'),auditLine('Presentation target','Uncapped · 120 Hz if available'),auditLine('Observed render callbacks · median',f?Math.round(1000/f.median)+' FPS':'sampling',!!f&&f.median<36),auditLine('Frame time · 95th percentile',f?f.p95.toFixed(1)+' ms':'sampling',!!f&&f.p95<45),auditLine('Foreground frames over 100 ms',String(activeProfile.hitches)),auditLine('Resolution scale',scale.toFixed(2)+'×'),auditLine('Draw calls · combined passes',String(totalDraws)),auditLine('Training rolls · this session',String(state.rolls))];
 const loadedMarshalVariant=marshalSource?.userData?.marshalAssetVariant;
 items.push(auditLine('Marshal asset',!marshal?'Legacy Praetor fallback':loadedMarshalVariant==='optimized'?'Optimized Meshopt · 34 MB':loadedMarshalVariant==='original'?'Original fallback · 51 MB':'Original Marshal · 51 MB'));
 items.push(auditLine('Toolkit post profile',filmBackend==='pmndrs'?'Toolkit HDR requested':'Classic requested'),auditLine('Toolkit current path',filmBackendStatusText(fx)));
 paintFilmBackendStatus(fx);
 if(practice.mode==='combat')items.push(auditLine('Route checks / deferrals',lab.checks+' / '+lab.deferrals),auditLine('Attack contacts / protected rolls',lab.hits+' / '+lab.dodges));
 for(const c of motionAudit.checks.filter(x=>!x.pass))items.push(auditLine(c.name,c.detail,false));
 by('results').replaceChildren(...items);
}
function chooseModel(n){
 modelIndex=(n+6)%6;modelYaw=.52;modelPitch=.12;
 by('modelName').textContent=modelIndex===0?(marshal?'The Marshal · Hero':'Praetor Vane · Hero'):opponents.targets[modelIndex-1].name;
 by('modelJob').textContent=modelIndex===0?(marshal?'Ancient ghoul war-general and historian; articulated armor, continuous body and 53-joint skeleton.':'Articulated hydraulic frame with split armor and rear cooling.'):opponents.targets[modelIndex-1].job;
 viewSnap=true;
}
function torqueForSwing(frame){
 const u=frame?.phaseProgress??0;
 return frame?.phase==='windup'?-.065*Math.sin(Math.PI*u):
  frame?.phase==='active'?.092*Math.sin(Math.PI*u):frame?.phase==='recovery'?.028*Math.sin(Math.PI*u):0;
}
function resetArmoryMotion(){
 armoryMotion.frame=null;armoryMotion.cast=null;armoryCastPerformance.reset();armoryMotion.clock=0;armoryMotion.variant=0;armoryMotion.next=0;armoryMotion.lastSlot=-1;armoryMotion.wide=false;armorySelector.reset();
 armoryMotion.spring.value=armoryMotion.spring.velocity=0;armoryFootwork.reset();
 playSwing.disabled=false;playSwing.textContent='Play move';replaySwing.disabled=true;
}
function advanceArmoryMotion(dt){
 const f=armoryMotion.frame,id=armoryIds[armoryIndex],p=armamentPhysics(arsenalFamily(id));
 const preview=armoryMotion.cast;
 if(preview){
  const rate=[.5,1,1.25].includes(Number(previewRate.value))?Number(previewRate.value):1;
  const span=Math.min(.05,Math.max(0,dt*rate));preview.clock+=span;
  stepAllSpell(preview.protocol,preview.player,preview.target,span,preview.target.target);
  if(preview.clock>=preview.duration){armoryMotion.cast=null;armoryCastPerformance.reset();playSwing.disabled=false;playSwing.textContent='Next protocol';replaySwing.disabled=false;}
  return;
 }
 if(!f){stepDampedSpring(armoryMotion.spring,0,dt,p.springHz,p.maxDeflection);return;}
 const rate=[.5,1,1.25].includes(Number(previewRate.value))?Number(previewRate.value):1;
 const playDt=dt*rate;armoryMotion.clock+=playDt;
 // Isolated preview only: never enters combat state, debug inputs or damage.
 const t=Math.min(f.move.duration,armoryMotion.clock);
 const {windup,active,recovery}=f.move;
 f.t=t;
 if(t<windup){f.phase='windup';f.phaseProgress=t/windup;}
 else if(t<windup+active){f.phase='active';f.phaseProgress=(t-windup)/active;}
 else{f.phase='recovery';f.phaseProgress=(t-windup-active)/recovery;}
 stepDampedSpring(armoryMotion.spring,torqueForSwing(f)*p.inertia,playDt,p.springHz,p.maxDeflection);
 if(t>=f.move.duration){
  armoryMotion.frame=null;playSwing.disabled=false;playSwing.textContent='Next move';replaySwing.disabled=false;
 }
}
function playArmoryMove(replay=false){
 if(armoryRelicOn||armoryIndex<0||armoryMotion.frame||armoryMotion.cast||replay&&armoryMotion.lastSlot<0)return;
 const id=armoryIds[armoryIndex];
 if(arsenalIsFocus(id)){
  const slots=arsenalFocusSlots(id),slot=replay?armoryMotion.lastSlot:armoryMotion.next++%slots.length,spell=slots[slot],spec=ALL_SPELLS[spell],heading=lab.heroFrame?.yaw??(locked?targetBearing(state.x,state.z,locked):state.heading);
  // Private visual fixture: never writes live state, live target, reserves or cooldown.
  const player={x:state.x,z:state.z,heading,stamina:MAX_STAMINA};
  const target={actor:{hp:100},target:{x:player.x+1.85*Math.sin(heading),z:player.z+1.85*Math.cos(heading),height:1.25,yaw:heading},collider:{radius:.45}};
  const sample=makeAllSpellState();requestAllSpell(sample,spell,player,target,target.target,false,{equipment:id,arenaBound:fixedBounds()});
  armoryMotion.lastSlot=slot;armoryMotion.cast={protocol:sample,player,target,clock:0,duration:spec.windup+(spec.duration??(spell==='shell'?1.65:1.12))+.12};
  armoryCastPerformance.reset();if(!armoryMotion.wide){armoryMotion.wide=true;viewSnap=true;}
  playSwing.disabled=true;replaySwing.disabled=true;playSwing.textContent='Previewing';
  by('modelHint').textContent=spec.name+' · visual preview · '+(slot+1)+' / '+slots.length;
  practiceLive.textContent=spec.name+' preview (no reserve spent).';
  return;
 }
 const moves=arsenalMoves(id),slot=replay?armoryMotion.lastSlot:armoryMotion.next++%moves.length;
 const spec=moves[slot],chosen=previewVariation.value;
 const variation=chosen==='0'||chosen==='1'||chosen==='2'?Number(chosen):armorySelector.take(spec.action);
 armoryMotion.variant=slot;armoryMotion.lastSlot=slot;armoryMotion.clock=0;
 if(!armoryMotion.wide){armoryMotion.wide=true;viewSnap=true;}
 armoryGait.reset({x:state.x,z:state.z,heading:lab.heroFrame?.yaw??(locked?targetBearing(state.x,state.z,locked):state.heading)});
 armoryMotion.frame={move:spec,phase:'windup',phaseProgress:0,t:0,presentationVariant:variation};
 const label=spec.name,variationLabel='ABC'[variation];
 playSwing.disabled=true;replaySwing.disabled=true;playSwing.textContent='Playing';
 by('modelHint').textContent=label+' · variation '+variationLabel+' · '+(slot+1)+' / '+moves.length;
 practiceLive.textContent=label+' variation '+variationLabel+' preview.';
}
playSwing.addEventListener('click',()=>playArmoryMove());
replaySwing.addEventListener('click',()=>playArmoryMove(true));
function chooseArmory(index){
 armoryRequestedIndex=(index+armoryIds.length)%armoryIds.length;
 const id=armoryIds[armoryRequestedIndex],next=armorySelection.request(id,key=>primeArsenalProp(T,key));
 if(!next.loading){if(!next.prepared&&arsenalRequiresPrepared(id)){by('modelHint').textContent='Could not prepare '+arsenalEntry(id).name+'. Try again.';return;}applyArmorySelection(id);return;}
 playSwing.disabled=true;replaySwing.disabled=true;by('modelHint').textContent='Preparing '+arsenalEntry(id).name+'…';
 next.promise.then(valid=>{if(!valid||modelIndex<0)return;const ready=armorySelection.take();if(!ready)return;if(!ready.prepared&&arsenalRequiresPrepared(ready.id)){by('modelHint').textContent='Could not prepare '+arsenalEntry(ready.id).name+'. Use arrows to return or try another.';playSwing.disabled=armoryIndex<0;return;}applyArmorySelection(ready.id);});
}
function applyArmorySelection(id){
 const entry=arsenalEntry(id);if(!entry)return;
 const prior=armoryIndex;
 try{if(!weaponPose.equip(entry.family,id))throw Error('mount failed');}catch{armoryIndex=prior;armoryRequestedIndex=armoryIds.indexOf(id);by('modelHint').textContent='Could not prepare '+entry.name+'. Use arrows to try another or return.';playSwing.disabled=prior<0;return;}
 resetArmoryMotion();
 armoryIndex=armoryIds.indexOf(id);armoryRequestedIndex=armoryIndex;
 armoryGait.reset({x:state.x,z:state.z,heading:lab.heroFrame?.yaw??(locked?targetBearing(state.x,state.z,locked):state.heading)});
 by('modelName').textContent=entry.name;
 by('modelJob').textContent=entry.role;
 playSwing.hidden=false;previewOptions.hidden=false;previewVariation.hidden=!!entry.spells;conceptReviewButton.hidden=!entry.concept;playSwing.textContent=entry.spells?'Play protocol':'Play move';
 by('modelHint').textContent=entry.spells?'Drag to orbit · three protocol previews':'Drag to orbit · three move previews';
 if(armoryRelicOn){if(!entry.concept)setArmoryRelic(false);else{rebuildRelicDisplay();modelYaw=relicYawFor(id);modelPitch=.045;viewSnap=true;}}
 syncRelicControls();
}
function toggleModels(){
 if(modelIndex>=0){
  const wasComparison=motionCompare.open;if(conceptReview.open)conceptReview.close();setArmoryRelic(false);exitArmoryStudio();closeComparison();const wasArmory=armoryIndex>=0||armoryRequestedIndex>=0;armorySelection.cancel();modelIndex=-1;armoryIndex=-1;armoryRequestedIndex=-1;viewSnap=true;playSwing.hidden=true;previewOptions.hidden=true;resetArmoryMotion();
  if(wasArmory)weaponPose.equip(lab.weapon,lab.equipment);if(camera.view?.enabled)camera.clearViewOffset();
  by('game').classList.remove('inspecting');by('modelControls').hidden=true;by('modelExit').hidden=true;
  if(wasArmory&&!by('report').open){by('report').showModal();(wasComparison?compareUI.entry:by('inspectWeapon')).focus?.();}
 }else if(state.rollTime===null){
  chooseModel(0);by('game').classList.add('inspecting');by('modelControls').hidden=false;by('modelExit').hidden=false;
 }
 clearInput();presentedIso=null;bob=0;
}
function inspectionLabels(isArmory){
 playSwing.hidden=!isArmory;previewOptions.hidden=!isArmory;studioButton.hidden=!isArmory;conceptReviewButton.hidden=true;relicButton.hidden=true;if(!isArmory)exitArmoryStudio();
 by('modelHint').textContent=isArmory?'Drag to orbit · arrows preview other weapons':'Drag to inspect the armor';
 by('modelExit').textContent=isArmory?'EXIT ARMORY':'EXIT MODEL';
 by('modelExit').setAttribute('aria-label',isArmory?'Exit weapon inspector':'Exit model viewer');
 by('modelPrev').setAttribute('aria-label',isArmory?'Previous weapon':'Previous model');
 by('modelNext').setAttribute('aria-label',isArmory?'Next weapon':'Next model');
}
by('models').addEventListener('click',()=>{by('report').close();if(modelIndex<0){inspectionLabels(false);toggleModels();}});
by('inspectWeapon').addEventListener('click',()=>{
 if(modelIndex>=0||state.rollTime!==null)return;
 by('report').close();toggleModels();inspectionLabels(true);chooseArmory(armoryIds.indexOf(lab.equipment));
});
by('modelExit').addEventListener('click',()=>{if(modelIndex>=0)toggleModels();});
for(const [id,delta] of [['modelPrev',-1],['modelNext',1]])by(id).addEventListener('click',()=>{
 if(armoryRequestedIndex>=0)chooseArmory(armoryRequestedIndex+delta);
 else if(modelIndex>=0)chooseModel(modelIndex+delta);
});
for(const [k,label] of [['bob','Camera bob '],['blur','Roll accent '],['trace','Weapon traces ']]){
 const opt=by(k+'Opt'), sync=()=>{opt.textContent=label+(toggles[k]?'on':'off');opt.setAttribute('aria-pressed',String(toggles[k]));};
 sync();opt.addEventListener('click',()=>{toggles[k]=!toggles[k];remember(k,toggles[k]);if(k==='trace'&&!toggles[k])motionTrace.clear();sync();});
}
lockBtn.addEventListener('click',toggleLock);
switchBtn.addEventListener('click',()=>changeTarget());
const filmSelect=by('filmEffects'),filmMotionSelect=by('filmMotion'),filmBackendSelect=by('filmBackend'),filmBackendReadout=by('filmBackendStatus');
filmSelect.value=filmEnabled?'on':'off';filmMotionSelect.value=filmMotion?'on':'off';filmBackendSelect.value=filmBackend;
function filmBackendStatusText(fx=post?.stats?.()){
 const picked=filmBackend==='pmndrs'?'Toolkit HDR':'Classic';
 if(!post)return 'Direct · optional post renderer unavailable';
 if(!filmEnabled)return 'Direct · effects off ('+picked+' selected)';
 if(mode==='steady')return 'Direct · Steady ('+picked+' selected)';
 if(comicOn)return 'Direct · cel shading ('+picked+' selected)';
 if(mode==='auto'&&!filmBudget)return 'Direct · Auto budget fallback';
 if(armoryStudioOn||armoryRelicOn||motionCompare.open)return 'Direct · reference view';
 if(fx?.loading)return 'Loading Toolkit HDR locally · Classic retained';
 if(fx?.backend==='pmndrs'&&fx.active)return 'Toolkit HDR active · crisp FXAA';
 const directFailure=!fx?.active&&['GPU fallback','HDR unavailable','framebuffer budget','surface unavailable','offscreen caller'].includes(fx?.reason);
 if(filmBackend==='pmndrs'&&(fx?.fallbackReason||filmBackendIssue))return (directFailure?'Direct fallback · ':'Classic fallback · ')+(fx?.fallbackReason||filmBackendIssue)+(directFailure?' · '+fx.reason:'');
 if(directFailure)return 'Direct fallback · '+fx.reason;
 if(filmBackend==='pmndrs')return 'Toolkit HDR selected · ready on next eligible frame';
 return fx?.active?'Classic active · spatial edge smoothing':'Classic selected · ready on next eligible frame';
}
function paintFilmBackendStatus(fx=post?.stats?.()){
 const label=filmBackendStatusText(fx);
 if(filmBackendReadout.textContent!==label)filmBackendReadout.textContent=label;
}
filmSelect.addEventListener('change',()=>{filmEnabled=filmSelect.value==='on';filmBudget=true;remember('filmEffects',filmEnabled);post?.resetHistory();paintFilmBackendStatus();});
filmMotionSelect.addEventListener('change',()=>{filmMotion=filmMotionSelect.value==='on';remember('filmMotion',filmMotion);post?.resetHistory();paintFilmBackendStatus();});
filmBackendSelect.addEventListener('change',()=>{
 filmBackend=filmBackendSelect.value==='pmndrs'?'pmndrs':'cinematic';filmBackendSelect.value=filmBackend;
 filmBudget=true;remember('filmBackend',filmBackend);post?.resetHistory();
 const ready=selectFilmBackend(filmBackend);paintFilmBackendStatus();void ready.then(()=>paintFilmBackendStatus());
});
paintFilmBackendStatus();
const qualitySelect=by('quality');qualitySelect.value=mode;
qualitySelect.addEventListener('change',()=>{
 const value=qualitySelect.value;
 if(!['auto','steady','detail'].includes(value))return;
 mode=value;filmBudget=true;remember('quality',mode);
 activeProfile.frames.length=0;activeProfile.hitches=0;activeProfile.tuned=elapsed;size();paintFilmBackendStatus();
});
const debugSections=['Combat','Visuals','System'];
function chooseDebugSection(active){
 for(const name of debugSections){
  by('debug'+name).setAttribute('aria-pressed',String(name===active));
  by('debugPane'+name).hidden=name!==active;
 }
 by('report').scrollTop=0;
 if(active==='System'){paintFilmBackendStatus();if(by('diagnostics').open)paintAudit();}
}
for(const name of debugSections)by('debug'+name).addEventListener('click',()=>chooseDebugSection(name));
chooseDebugSection('Combat');
const touchLayout=installTouchLayout(document,{pause:()=>{clearInput();accum=0;},onViewport:()=>{if(innerWidth!==lastW||innerHeight!==lastH)size();}});
by('audit').addEventListener('click',()=>{clearInput();paintAudit();by('report').showModal();});
by('close').addEventListener('click',()=>by('report').close());
by('diagnostics').addEventListener('toggle',()=>{if(by('diagnostics').open)paintAudit();});
// BVH is an explicit static visual query lab, not a replacement for contact,
// tap-to-lock, motion or combat. No tree or library is imported until asked.
const toolkitBVHOpen=by('toolkitBVHOpen'),toolkitBVHPanel=by('toolkitBVHPanel'),toolkitBVHStatus=by('toolkitBVHStatus'),toolkitBVHDialog=by('report');
let toolkitBVHHandle=null,toolkitBVHEpoch=0;
toolkitBVHDialog.addEventListener('close',()=>{
 toolkitBVHEpoch++;if(!toolkitBVHHandle){toolkitBVHOpen.disabled=false;toolkitBVHStatus.textContent='No BVH allocated until you run an audit.';}
});
toolkitBVHOpen.addEventListener('click',async()=>{
 if(toolkitBVHOpen.disabled||toolkitBVHHandle||!toolkitBVHDialog.open)return;
 const serial=++toolkitBVHEpoch;toolkitBVHOpen.disabled=true;toolkitBVHStatus.textContent='Loading local BVH toolkit…';
 try{
  const {installToolkitBVHDiagnostics}=await import('./toolkit-bvh-ui.js');
  if(serial!==toolkitBVHEpoch||!toolkitBVHDialog.open)return;
  toolkitBVHPanel.hidden=false;toolkitBVHHandle=installToolkitBVHDiagnostics(T,{arena,horizon,host:toolkitBVHPanel,dialog:toolkitBVHDialog});
  toolkitBVHOpen.hidden=true;toolkitBVHOpen.setAttribute('aria-expanded','true');toolkitBVHStatus.hidden=true;
  await toolkitBVHHandle.run();
 }catch(error){
  if(serial!==toolkitBVHEpoch)return;
  toolkitBVHHandle?.dispose?.();toolkitBVHHandle=null;toolkitBVHPanel.replaceChildren();toolkitBVHPanel.hidden=true;
  toolkitBVHOpen.hidden=false;toolkitBVHOpen.disabled=false;toolkitBVHOpen.setAttribute('aria-expanded','false');toolkitBVHStatus.hidden=false;
  toolkitBVHStatus.textContent='BVH audit unavailable · retry when ready. Gameplay unchanged.';
 }
});
by('practice').addEventListener('click',()=>{clearInput();practiceDialog.showModal();});
function cancelRailEntry(){railEntrySerial++;by('mode-rail').disabled=false;by('railPrepare').textContent='Step off Guide Rail and answer with Lantern Glaive.';}
by('practiceClose').addEventListener('click',()=>{cancelRailEntry();practiceDialog.close();});
practiceDialog.addEventListener('cancel',cancelRailEntry);
for(const mode of ['combat','circuit','timing','free','annex','endless'])by('mode-'+mode).addEventListener('click',()=>{cancelRailEntry();restart(mode);practiceDialog.close();});
by('mode-rail').addEventListener('click',async()=>{
 const token=++railEntrySerial;by('mode-rail').disabled=true;by('railPrepare').textContent='Preparing Lantern Glaive…';
 const ready=await prepareEquipment(RAIL_DRILL.equipment);
 if(token!==railEntrySerial||!practiceDialog.open)return;
 by('mode-rail').disabled=false;
 if(!ready){by('railPrepare').textContent='Could not load Lantern Glaive. Tap to retry.';return;}
 // Commit before clearing the paused encounter; a failed mount keeps it.
 const prior=lab.equipment;
 if(!setWeapon(RAIL_DRILL.equipment,false,false)){by('railPrepare').textContent='Could not equip Lantern Glaive. Tap to retry.';return;}
 if(practice.mode!=='rail')railPriorWeapon=prior;
 cancelRailEntry();restart('rail');practiceDialog.close();
});
by('retryRail').addEventListener('click',()=>{if(practice.mode==='rail')restart('rail');});
by('dock').addEventListener('click',()=>{cancelRailEntry();restart();practiceDialog.close();});
by('reset').addEventListener('click',()=>{restart();by('report').close();});
equip.addEventListener('change',()=>{if(practice.mode!=='rail')requestWeapon(equip.value);});
by('spawnEnemy').addEventListener('click',()=>startDuel(enemyType.value));
by('clearEnemy').addEventListener('click',()=>{
 if(practice.mode!=='combat')restart('combat');
 clearCombat();setLock(null);clearInput();by('report').close();paintCombat();
});
setWeapon(bootEquipment,true,false);paintCombat();setLock(null);if(graphEnabled)by('game').dataset.training=practice.mode;if(candidateSourceEnabled)finiteSource.reset('controlled spawn',!combatMode());
function presentPlayer(dt,ms,simAdvanced,comparing,inLab,clock,fixed,allowSeed=false){
 const r=state.rollTime===null?null:rollPose(state.rollTime,state.rollSpec);
 actor.position.set(comparing?COMPARE_ANCHOR.x:state.x,(r?.lift??0)+forgeDodgeLift(r),comparing?COMPARE_ANCHOR.z:state.z);
 actor.visible=(modelIndex<0||modelIndex===0)&&(!comparing||motionCompare.skin==='original')&&!armoryRelicOn;
 const actualHeading=comparing?COMPARE_ANCHOR.heading:lab.heroFrame?.yaw??(locked?targetBearing(state.x,state.z,locked):state.heading);
 actor.rotation.y=actualHeading;
 if(armoryRelicOn){relicDisplay.position.set(state.x,1.45,state.z);relicDisplay.rotation.y=actualHeading;for(const prop of relicAssembly.children)poseArsenalDetail(prop,'idle',0,reduce.matches,elapsed);}
 body.position.y=1.04; // Reset the presentation pivot before each pose.
 if(r){const deltaYaw=Math.atan2(state.rollX,state.rollZ)-actualHeading;rollAxis.set(Math.cos(deltaYaw),0,-Math.sin(deltaYaw));body.quaternion.setFromAxisAngle(rollAxis,r.angle);}
 else body.quaternion.identity();
 if(!fixed&&equipmentSelection.pending()?.ready)commitReadyWeapon();
 const inArmory=armoryIndex>=0,authoritativeMotionFrame=inArmory?armoryMotion.frame:lab.heroFrame;
 // Only fill duplicate fast render frames, never change actual simulation or contact.
 const motionFrame=presentationClock(authoritativeMotionFrame,accum,dtFixed,!fixed&&!inArmory&&!comparing&&!r&&!reduce.matches&&!isPaused()&&!simAdvanced&&ms>0&&ms<12);
 const carryGait=inArmory?armoryGait.data:gait.data;
 const castPreview=inArmory?armoryMotion.cast:null;
 const castArt=castPreview?armoryCastPerformance.sample(castPreview.protocol.pending,{dt,enabled:true,reduced:reduce.matches,paused:by('report').open||conceptReview.open}):castPerformance.sample(protocol.pending,{dt,enabled:actor.visible&&modelIndex<0&&!comparing&&inLab&&combatant.hp>0&&!r&&!motionFrame,reduced:reduce.matches,paused:isPaused()});
 const hitArt=playerHitArt.sample(dt,{enabled:actor.visible&&modelIndex<0&&!comparing&&inLab&&combatant.hp>0&&!document.hidden&&!graphicsPaused,reduced:reduce.matches,paused:isPaused(),suppressed:!!r||!!motionFrame||castArt.active});
 const holdCue=forgeCharge.hold?.weapon===lab.weapon?forgeChargeCue(forgeCharge,performance.now()/1000):null;
 const chargeArt=chargePerformance.sample(holdCue,lab.weapon,{dt,enabled:actor.visible&&modelIndex<0&&!comparing&&inLab&&combatant.hp>0&&!r&&!castArt.active&&!hitArt.active&&!protocol.pending&&!document.hidden&&!graphicsPaused&&!isPaused(),reduced:reduce.matches,frame:motionFrame});
 const idlePose=idleDirector.update({dt,active:actor.visible&&modelIndex<0&&!by('report').open&&!r&&!locked&&!lab.heroFrame&&!castArt.active&&!hitArt.active&&!chargeArt.active&&!forgeCharge.hold&&!reduce.matches&&gait.data.move<.045&&!gait.data.active});
 const armedIdle=armedIdleArt.sample(idlePose,lab.weapon,{enabled:inLab&&!comparing&&modelIndex<0&&!r,reduced:reduce.matches,frame:motionFrame,suppressed:hitArt.active,cast:castArt.active?castArt:chargeArt});
 const idleView=inLab?armedIdle.view:idlePose;
 let leanX=0,leanZ=0,stanceY=0,stanceTurn=0;stance.x=stance.z=stance.crouch=stance.turn=0;
 if(actor.visible){
  const staged=modelIndex>=0,move=staged||r?0:(solveFeet?gait.data.move:state.move);
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;
  hero.pose({phase:solveFeet?carryGait.contactPhase:state.phase,move,roll:r?.u??null,time:clock,grounded:true,strideBalance:!motionFrame});
  if(r)applyForgeDodgeRig(hero.rig,r);
  if(!r&&(!staged||inArmory&&(motionFrame||castPreview))){
   if(!staged&&!reduce.matches)applyIdleArt(hero.rig,idleView);
   const gaitCrouch=!staged&&!motionFrame&&solveFeet&&!reduce.matches?applyGroundedArt(hero.rig,gait.data,idleView):0;
   const authoredHipY=hero.rig.hips.position.y;
   const brace=solveFeet&&sampleForgeStance(motionFrame,stance,!comparing&&!reduce.matches);
   if(brace){
    hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
    stanceTurn=stance.turn*(1-.5*move);
    hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;
   }
   const grounded=staged?armoryGait.data:gait.data;
   const leadFoot=comparing?motionCompare.feet:(staged?armoryFootwork:fieldFootwork).sample(brace?authoritativeMotionFrame:null,grounded,actualHeading,dt);
   if(brace&&(!comparing&&!reduce.matches)&&motionFrame.phase!=='active'&&applyForgeSupportBalance(stance,leadFoot,actor.position.x,actor.position.z,actualHeading,motionFrame)){
    hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
   }
   const castCrouch=castArt.active?castArt.channels[6]:0,chargeCrouch=chargeArt.active?chargeArt.channels[6]:0,hitCrouch=hitArt.active?hitArt.channels[5]:0;
   stanceY=solveFeet?.(leadFoot,actualHeading,stance.crouch+gaitCrouch+castCrouch+chargeCrouch+hitCrouch)??0;
   if(brace){
    const p=motionFrame.phaseProgress,u=p*p*(3-2*p);
    const envelope=motionFrame.phase==='windup'?u:motionFrame.phase==='active'?1:1-u;
    stanceY+=(hero.rig.hips.position.y-authoredHipY-stanceY)*envelope;
   }
   if((!staged&&inLab&&combatant.hp||castPreview)&&!reduce.matches){
    // The grip assembly and both hands receive the same pivot correction
    // as the torso so chassis recoil does not sweep armor across a handle.
    const attackLoad=castPreview?0:torqueForSwing(lab.heroFrame);
    leanX=castPreview?0:Math.max(-.052,Math.min(.052,heroWeight.forward.value*.54-heroWeight.impact.value*.65+attackLoad*.54));
    leanZ=castPreview?0:Math.max(-.055,Math.min(.055,heroWeight.side.value*.57+attackLoad*(lab.weapon==='aegis'?-.36:.22)));
    if(castArt.active){
     const c=castArt.channels;
     leanX+=c[0];leanZ+=c[2];hero.rig.torso.rotation.y+=c[1];
     hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
    }
    if(chargeArt.active){
     const c=chargeArt.channels;
     leanX+=c[0];leanZ+=c[2];hero.rig.torso.rotation.y+=c[1];
     hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
    }
    if(hitArt.active){
     const c=hitArt.channels;leanX+=c[0];leanZ+=c[1];
     hero.rig.head.rotation.x+=c[2];hero.rig.head.rotation.y+=c[3];hero.rig.head.rotation.z+=c[4];
    }
    hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
   }
  }
 }
 weaponPose.draw({frame:motionFrame,variant:inArmory?armoryMotion.variant:lab.variant,first:false,
  rolling:!!r,rollArt:r,visible:actor.visible&&(inLab||inArmory),time:comparing?motionCompare.time:clock,move:comparing||inArmory?0:carryGait.move,reduced:reduce.matches,staged:modelIndex>=0,preview:inArmory,
  leanX:leanX+armedIdle.leanX,leanZ:leanZ+armedIdle.leanZ,idleLeanY:armedIdle.leanY+(chargeArt.active?chargeArt.channels[1]:0),armedIdle,chargeArt,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn,authoredMotion:!comparing,castArt,hitArt,carryPhase:carryGait.contactPhase,carrySupport:carryGait.support,carryLoad:carryGait.load,carryLateral:carryGait.lateral,carryForward:carryGait.forward,carryPace:carryGait.carryPace,carrySprint:carryGait.sprintPace??0,carryThreat:carryGait.carryThreat,weight:(inArmory?armoryMotion.spring.value:gripWeight.value)*7,reaction:inArmory?0:heroWeight.impact.value*18});
 let sourceActive=false;
 if(marshal&&actor.visible){if(candidateSourceEnabled){marshal.update({roll:r,dt,deferClothFloor:!r,unarmedForwardCorrection:graphEnabled&&practice.mode==='free'&&!inLab&&!inArmory&&!comparing&&modelIndex<0&&!armoryRelicOn});if(fixed)sourceActive=finiteSource.afterStep(state,sourceEligible(),allowSeed);if(!r&&(!sourceActive||graphEnabled))marshal.applyFinalClothFloor(dt);canvas.dataset.candidateSource=finiteSource.status;marshalStatus.textContent='C559 · '+finiteSource.status;}else marshal.update({roll:r,dt});if(relicGripLayer){const enableGrip=!!gripSizing?.stats().allDefault&&!r&&!comparing&&(inLab||inArmory)&&!armoryRelicOn;const fitResult=relicGripLayer.apply(marshal,{id:inArmory?armoryIds[armoryIndex]:lab.equipment,time:clock,enabled:enableGrip,reduced:reduce.matches});const fitState=enableGrip?(fitResult.applied.length?'active':'withheld'):'original',fitStations=String(fitResult.applied.length);if(canvas.dataset.relicGripFit!==fitState)canvas.dataset.relicGripFit=fitState;if(canvas.dataset.relicGripStations!==fitStations)canvas.dataset.relicGripStations=fitStations;}}

 // Private visual owner reads only actual accepted H source authority after
 // original weapon draw, original Marshal update, final source/cloth pose.
 if(nativeReviewRequested&&fixed){
  const authority=finiteSource?.visualAuthority??null;
  const context={requested:true,sourceEnabled:candidateSourceEnabled,graphEnabled,analogEnabled,releaseEnabled,restartEnabled,turnEnabled,authority,equipment:lab.equipment,fixed,sourceActive,sourceEligible:sourceEligible(),actorVisible:actor.visible,sourcePropVisible:!!weaponPose.traceProp(0),rolling:!!r,attack:!!motionFrame||!!combatant.attack,cast:!!protocol.pending||castArt.active,charge:!!forgeCharge.hold||chargeArt.active,hit:hitArt.active,locked:!!locked,preview:!!inArmory,staged:comparing||modelIndex>=0||armoryRelicOn,reduced:reduce.matches,comic:comicOn,mode:practice.mode,artStyle:styleSelect.value,graphicsPaused,documentHidden:document.hidden};
  if(nativeOptIn&&!nativeClassProof&&!nativeFailed&&context.sourceActive&&context.sourceEligible&&!context.sourcePropVisible)loadNativeProof();
  // Separate qualified legacy forward-roll visual class. Exact source
  // sourceEligible remains false during rolls; never relabel sourceActive.
  const neutralNow=Math.hypot(stickX+(key('KeyD','ArrowRight')?1:0)-(key('KeyA','ArrowLeft')?1:0),stickZ+(key('KeyW','ArrowUp')?1:0)-(key('KeyS','ArrowDown')?1:0))<=.09;
  const priorKind=nativeReviewFrame?.eligible?.rollEntryKind??nativeReviewFrame?.eligible?.kind;
  if(r){if(!nativeRollSession&&nativeReviewBridge&&!nativeLatch&&nativeReviewFrame?.eligible.ok&&r.direction==='forward'&&nativeClassProof?.forwardRoll?.entryVariants?.[priorKind]?.includes(r.variant))nativeRollSession={entryClass:priorKind,variant:r.variant,recoveryTicks:0};if(nativeRollSession&&r.variant!==nativeRollSession.variant)nativeRollSession=null;}
  else if(nativeRollSession){if(context.sourceActive&&context.sourceEligible)nativeRollSession=null;else if(neutralNow&&!rollQueued&&!attackQueued&&nativeRollSession.recoveryTicks<(nativeClassProof?.forwardRoll?.neutralRecoveryTicks??0)){nativeRollSession.recoveryTicks++;context.rollRecovery=true;}else nativeRollSession=null;}
  context.rollSession=nativeRollSession?{...nativeRollSession}:null;context.rollDirection=r?.direction;context.rollVariant=r?.variant;context.recoveryNeutral=neutralNow&&!rollQueued&&!attackQueued;context.unarmedRollCorrection=graphEnabled&&practice.mode==='free'&&!inLab&&!inArmory&&!comparing&&modelIndex<0&&!armoryRelicOn;
  const admitted=phaseINativeEligibility(context,nativeClassProof);
  // Only a controlled standing or admitted source terminal may restart
  // native presentation; never toggle skins inside a continuous lower phase.
  const safeSeam=admitted.ok&&Math.hypot(state.vx,state.vz)<1e-6&&(authority?.mode==='standing'||authority?.mode==='terminal');
  if(safeSeam&&!nativeFailed&&!nativeCommit.failed){nativeLatch=false;if(!nativeReviewBridge)startNativeReviewPreparation();}
  if(!admitted.ok){nativeLatch=true;nativeRollSession=null;}
  const eligible={...admitted,ok:!!(admitted.ok&&nativeReviewBridge&&!nativeLatch)};nativeReviewTick++;
  nativeReviewFrame={eligible,context,tick:nativeReviewTick};
  canvas.dataset.nativeReviewArmed=String(context.sourcePropVisible);
  if(nativeReviewBridge){const started=performance.now();let result;try{result=nativeReviewBridge.syncAfterFixed({tick:nativeReviewTick,eligible,rollArt:r});}catch(e){disposeNativeReview(e.message);}const cost=performance.now()-started;if(nativeReviewBridge){const sync=nativeCommit.inspectSync({eligible,result,tick:nativeReviewTick});if(eligible.ok&&(!sync.ok||cost>16))disposeNativeReview(!sync.ok?sync.reason:'Native fixed-tick CPU budget exceeded — original retained; reload private opt-in');}}
  if(nativeVisualRequested){const why=nativeFailed?'Native withheld: '+nativeFailed:!nativeOptIn?'Native class proof incomplete or turn enabled — original retained':nativePreparing?'Preparing private native visuals — original retained':('Last committed visual: '+nativeCommit.status.kind+' · '+nativeCommit.status.reason);marshalStatus.textContent+=' · '+why;}
 }
 return {r,actualHeading:actor.rotation.y,inArmory,motionFrame,castPreview,castArt,hitArt,chargeArt,sourceActive};
}
function render(now){
 requestAnimationFrame(render);if(document.hidden||graphicsPaused)return;
 touchLayout?.checkViewport?.(now);
 if(!gameplayReady&&visualStartupAt===null)visualStartupAt=now;
 const ms=now-prev;traceDodge(firstDodge,'gap',now,prev);prev=now;
 const frames=activeProfile.frames;
 // Drop excess wall time after a slow foreground frame, not its input.
 // Timing scores only cues actually painted, so it can keep running at low FPS.
 const dt=Math.min(.062,Math.max(0,ms/1000));elapsed+=dt;
 const reviewQuality=armoryStudioOn||armoryRelicOn;
 if(ms>100&&!reviewQuality)activeProfile.hitches++;
 if(ms>3&&ms<240&&!reviewQuality){frames.push(ms);if(frames.length>160)frames.shift();}
 if(mode==='auto'&&!reviewQuality&&state.rollTime===null&&!rollQueued&&!combatant.attack&&!attackQueued&&elapsed-activeProfile.tuned>4&&frames.length>60){
  activeProfile.tuned=elapsed;let old=activeProfile.scale,f=frameStats();if(f.p95>32)activeProfile.scale=Math.max(.65,old-.08);else if(f.p95<20)activeProfile.scale=Math.min(touch?.92:1.02,old+.04);
  if(old!==activeProfile.scale)size();
  // Auto can shed post entirely after reaching its lower render-scale bound.
  // It remains off for the session until the owner retries the setting.
  if(activeProfile.scale<=.67&&f.p95>39&&filmBudget){filmBudget=false;post?.resetHistory();}
 }
 const playDt=dt*gameTempoForMode(practice.mode,gameTempo);
 if(!isPaused()){patrolTime+=playDt;if(!combatMode()&&practice.mode!=='annex')opponents.update(patrolTime);}
 const selected=modelIndex>0?opponents.targets[modelIndex-1]:null;
 let simAdvanced=false;
 const fieldFixed=candidateSourceEnabled&&modelIndex<0&&!motionCompare.open&&armoryIndex<0&&!armoryRelicOn;
 if(!fieldFixed&&fieldWasFixed){invalidateNativeReview('left fixed field');finiteSource.reset('legacy-unqualified: staged view',false);playerFrame=null;cacheState=null;}
 if(fieldFixed&&(!playerFrame||cacheState!==state)){playerFrame=presentPlayer(0,0,false,false,combatMode(),fixedPoseClock,true,true);cacheState=state;}
 fieldWasFixed=fieldFixed;
 if(!isPaused()){accum+=playDt;while(accum>=dtFixed&&!isPaused()){accum-=dtFixed;const priorState=state;advance();simAdvanced=true;if(fieldFixed){fixedPoseClock+=dtFixed;const replaced=state!==priorState;if(replaced)finiteSource.reset('controlled spawn',!combatMode());playerFrame=presentPlayer(dtFixed,ms,true,false,combatMode(),fixedPoseClock,true,replaced);cacheState=state;}}}

 const inLab=combatMode();
 for(const t of opponents.targets)t.group.visible=modelIndex>=0?t===selected:practice.mode!=='annex'&&(!inLab||t===lab.mob?.target);
 const comparing=motionCompare.open;
 if(comparing&&!by('report').open)advanceComparison(dt);
 else if(armoryIndex>=0&&!by('report').open&&!conceptReview.open)advanceArmoryMotion(dt);
 if(inLab){
  const m=lab.mob;
  const y=m?.id==='ray'?.11*Math.sin(m.age*2.1):0;
  opponents.presentCombat(m?.target,m?.heading??0,m?.travel??0,y,(selected&&selected===m?.target?m.actor.maxHp:m?.actor.hp)??0,selected,m?.age??0,isPaused()?0:dt);
 }
 if(elapsed>=shadowAt){shadowAt=elapsed+.55;const t=modelIndex>0?opponents.targets[modelIndex-1]:state;opponents.shadowBudget(t.x,t.z,mode);
 const max=mode==='detail'?44:mode==='steady'?10:22;for(let j=0;j<hero.casters.length;j++)hero.casters[j].castShadow=!marshal&&j<max;}
 const {r,actualHeading,inArmory,motionFrame,castPreview,castArt,hitArt,chargeArt,sourceActive}=fieldFixed?playerFrame:presentPlayer(dt,ms,simAdvanced,comparing,inLab,elapsed,false);
 if(fieldFixed&&equipmentSelection.pending()?.ready)commitReadyWeapon();
 // Use rendered mount transforms, never abstract reach or target positions.
 motionTrace.update(lab.heroFrame,{weapon:lab.weapon,equipment:lab.equipment,propAt:weaponPose.traceProp,reduced:reduce.matches,
  enabled:toggles.trace&&actor.visible&&inLab&&modelIndex<0&&!comparing&&!graphicsPaused&&!isPaused()&&!document.hidden&&combatant.hp>0&&!viewSnap&&!hitArt.active,
  moving:gait.data.move,x:state.x,z:state.z,rolling:!!r});
 // Current input plus post-collision travel, never just a pressed joystick.
 const windIntent=isoAxes(stickX+(key('KeyD','ArrowRight')?1:0)-(key('KeyA','ArrowLeft')?1:0),stickZ+(key('KeyW','ArrowUp')?1:0)-(key('KeyS','ArrowDown')?1:0),presentedIso?.yaw??cameraYaw);
 runWind.update(dt,{speed:gait.data.lastSpeed,travelX:gait.data.dx,travelZ:gait.data.dz,intentX:windIntent.x,intentZ:windIntent.z,maxSpeed:SPRINT_SPEED,sprinting:state.sprinting,torso:hero.rig.torso,
  enabled:state.sprinting&&Math.hypot(stickX,stickZ)>.13&&dodgeHold.held(performance.now())&&actor.visible&&modelIndex<0&&!comparing&&!graphicsPaused&&!isPaused()&&!document.hidden&&!viewSnap&&!rollQueued&&!motionFrame&&!hitArt.active&&!castArt.active&&!chargeArt.active&&!protocol.pending&&combatant.hp>0,
  rolling:!!r,reduced:reduce.matches,ink:comicOn});
 presentComparisonCandidate();
 linkages.update({visible:actor.visible&&!marshal});
 contact.visible=actor.visible&&!sourceActive;contact.position.x=comparing?COMPARE_ANCHOR.x:state.x;contact.position.z=comparing?COMPARE_ANCHOR.z:state.z;
 if(contact.visible){
  shoeUniforms.bodyYaw.value=actualHeading;shoeUniforms.bodyHeight.value=actor.position.y;
  for(let i=0;i<hero.rig.legs.length;i++){
   const ankle=hero.rig.legs[i].ankle;
   ankle.localToWorld(shadowFoot.set(0,-.163,.05));ankle.localToWorld(shadowForward.set(0,-.163,.35));
   shoeUniforms.feet.value[i].set(shadowFoot.x,shadowFoot.z,Math.max(0,shadowFoot.y),Math.atan2(shadowForward.x-shadowFoot.x,shadowForward.z-shadowFoot.z));
  }
 }
 const follow=viewSnap?1:1-Math.exp(-dt*(r?8:11));viewX+=(state.x-viewX)*follow;viewZ+=(state.z-viewZ)*follow;
 const isometric=modelIndex<0,eye=isometric||comparing?isoCamera:camera;
 const hardCut=viewSnap||isPaused()||document.hidden;
 const cue=motionCues({speed:gait.data.move,impulse:gait.data.impulse,perspective,rolling:!!r,rollPhase:r?.u,yaw:ISO_YAW,previousYaw:ISO_YAW,dt,mode,reduced:reduce.matches,bobEnabled:toggles.bob,blurEnabled:false,healthy:false,hardCut});
 bob=hardCut||reduce.matches||!toggles.bob?0:bob+(cue.bob-bob)*(1-Math.exp(-dt*18));
 if(comparing){
  const iso=comparisonView(camera.aspect,modelYaw,modelPitch);
  cutaway(null);presentedIso=null;
  eye.position.fromArray(iso.camera);aim.fromArray(iso.aim);eye.lookAt(aim);
  Object.assign(eye,{left:-iso.halfWidth,right:iso.halfWidth,top:iso.halfHeight,bottom:-iso.halfHeight,far:122});
  eye.updateProjectionMatrix();
 }else if(isometric){
  const iso=isoView();cutaway(iso,state,isoTarget());
  iso.camera[1]+=bob;iso.aim[1]+=bob;
  eye.position.fromArray(iso.camera);aim.fromArray(iso.aim);eye.lookAt(aim);
  if(eye.top!==iso.halfHeight||eye.right!==iso.halfWidth||eye.far!==iso.far){
   Object.assign(eye,{left:-iso.halfWidth,right:iso.halfWidth,top:iso.halfHeight,bottom:-iso.halfHeight,far:iso.far});
   eye.updateProjectionMatrix();
  }
  presentedIso=iso;
 }else{
  cutaway(null);presentedIso=null;
  const t=modelIndex?opponents.targets[modelIndex-1]:null,x=t?.x??state.x,z=t?.z??state.z,center=armoryRelicOn?1.45:t?Math.max(.72,t.height*.77):armoryIndex>=0?1.53:1.14;
  let range=inArmory?(armoryMotion.wide?forgePreviewRange(arsenalFamily(armoryIds[armoryIndex]),camera.aspect,camera.fov):camera.aspect<.89?3.50:3.25):t?.id==='lanternray'?6.4:innerWidth/innerHeight<.89?3.95:3.37;
  const ang=modelYaw+(t?.group?.rotation?.y??actualHeading);let fit=false;
  if(armoryRelicOn)range=1.85;
  aim.set(x,center,z);
  const fittedArsenal=inArmory&&arsenalIsNew(armoryIds[armoryIndex]);
  // A lens shift centers new relics in visible space, including short
  // landscape layouts. Original model/field framing has no such shift.
  const viewWindow=fittedArsenal?arsenalViewWindow(armoryPanelTop||innerHeight*.70,innerHeight):null;
  if(viewWindow){const shiftY=viewWindow.center*innerHeight*.5;const v=camera.view;if(!v?.enabled||Math.abs(v.offsetY-shiftY)>.25||v.fullWidth!==innerWidth||v.fullHeight!==innerHeight)camera.setViewOffset(innerWidth,innerHeight,0,shiftY,innerWidth,innerHeight);}
  else if(camera.view?.enabled)camera.clearViewOffset();
  if(fittedArsenal){
   const prop=armoryRelicOn?relicDisplay:weaponPose.traceProp(),other=armoryRelicOn?null:weaponPose.traceProp(1);
   if(prop){
    armoryFitBox.setFromObject(prop);if(other)armoryFitBox.union(armoryFitOther.setFromObject(other));
    armoryFitBox.getCenter(armoryFitCenter);
    // Tiny camera-target bias keeps original hero central while making the
    // larger artifact readable against the actual posed chassis.
    aim.x+=Math.max(-.16,Math.min(.16,(armoryFitCenter.x-x)*.16));aim.z+=Math.max(-.16,Math.min(.16,(armoryFitCenter.z-z)*.16));
    const required=fitArsenalRange(armoryFitBox,aim,ang,modelPitch,range,camera.fov,camera.aspect,{side:.82,top:viewWindow.half,bottom:viewWindow.half});
    fit=required>range+.001;range=required;
   }
  }
  tmp.set(aim.x+Math.sin(ang)*range,aim.y+.28+modelPitch*range,aim.z+Math.cos(ang)*range);
  // Never ease inward through a newly required safe range during an
  // inspection move. No changes to ordinary field camera or old props.
  const outward=fit&&Math.hypot(eye.position.x-aim.x,eye.position.z-aim.z)<range-.02;
  if(viewSnap||outward)eye.position.copy(tmp);else eye.position.lerp(tmp,1-Math.exp(-dt*13));
  eye.lookAt(aim);
 }
 if(armoryStudioOn){studioKey.target.position.set(state.x,1.3,state.z);studioKey.position.set(eye.position.x+1.6,eye.position.y+2,eye.position.z-.7);}
 if(armoryRelicOn){
  relicKey.target.position.set(state.x,1.45,state.z);relicRim.target.position.copy(relicKey.target.position);
  relicKey.position.set(eye.position.x+1.35,eye.position.y+1.65,eye.position.z-.48);
  relicRim.position.set(2*state.x-eye.position.x-.9,eye.position.y+1.2,2*state.z-eye.position.z+.6);
  relicKey.intensity=armoryStudioOn?1.8:1.78;relicFill.intensity=.82;relicRim.intensity=.54;
 }
 viewSnap=false;
 if(inLab){
  const m=lab.mob,visibleTarget=modelIndex>=0?selected:m?.target;
  mobPose.draw({target:visibleTarget??null,frame:modelIndex<0?lab.mobFrame:null,time:elapsed,active:!!visibleTarget,camera:eye,reduced:reduce.matches,weight:modelIndex<0&&m?.actor.hp?m.weight:null,bodyId:m?.id});
 }
 opponents.updateContacts?.();
 lockRing.visible=!!locked&&modelIndex<0;
 if(locked&&modelIndex<0){
  lockRing.position.set(locked.x,.034,locked.z);
  lockRingPaint.uniforms.pulse.value=reduce.matches?.42:.5+.5*Math.cos((elapsed-lockStartedAt)*Math.PI);
  lockRing.scale.setScalar(locked.radius*(locked.id==='lanternray'?1.08:1.16));
 }
 const rollBase=rollPhaseLabel(state),readiness=inLab?combatRollCue(rollBase,combatant,!!lab.drill,combatInput):rollBase,aPhase=lab.heroFrame?.phase;
 const label=!combatant.hp&&inLab?'CHASSIS DOWN':r?readiness.toUpperCase():aPhase==='windup'?'WINDUP':aPhase==='active'?'STRIKE':aPhase==='recovery'?'RECOVERING':state.sprinting?'SPRINTING':state.move>.17?'IN MOTION':'AT REST';
 const activityLabel=by('activityLabel'),activity=practice.mode==='endless'?'ENDLESS '+practice.endless.round:practice.mode==='rail'?'RAIL & PIKE':inLab&&lab.mob?'COMBAT LAB':practice.mode==='combat'||practice.mode==='free'?'IRONROOT MARCH':'TRAINING';
 if(activityLabel.textContent!==activity)activityLabel.textContent=activity;
 const route=ironrootRouteHint(state),routeMode=practice.mode==='free'||practice.mode==='combat'&&!lab.mob;
 const [tag,task,dots,go]=routeMode?[route[0],route[1],practice.mode==='combat'?equippedEntry().name:'',false]:inLab?['COMBAT LAB',lab.mob?(locked?'Stay mobile. Read the machine’s windup.':'Move within 5 m to lock, or tap the machine.'):'Return toward the court for the next machine.',equippedEntry().name,false]:practice.mode==='annex'?['CALIBRATION ANNEX',annexCastStatus(annex),annex.charges+' / 2 charges',false]:practiceHud(practice);
 arena.practiceMarkers(modelIndex<0?practice.mode:'none',practice.stage);
 const annexActive=practice.mode==='annex';
 by('retryRail').hidden=practice.mode!=='rail';
 castButton.hidden=!annexActive;
 if(annexActive){
  const count=annex.charges+'/2';if(castCount.textContent!==count)castCount.textContent=count;
  const note=annexCastStatus(annex);if(castNote.textContent!==note)castNote.textContent=note;
  if(castButton.dataset.phase!==annex.phase)castButton.dataset.phase=annex.phase;
 }
 hudCooldownPeak=protocol.cooldown>0?Math.max(hudCooldownPeak,protocol.cooldown):0;
 const protocolActive=spellMode(practice.mode)&&modelIndex<0;
 protocolCast.hidden=!protocolActive;
 if(protocolActive){
  const spec=ALL_SPELLS[protocolId],cost=protocol.pending?'Hold':protocol.cooldown>0?Math.ceil(protocol.cooldown)+'s':spec.cost+' R';
  const label='Cast '+spec.name+' · '+cost;
  if(protocolCast.dataset.readout!==label){protocolCast.dataset.readout=label;protocolCast.setAttribute('aria-label',label);}
  if(by('protocolReadout').textContent!==cost)by('protocolReadout').textContent=cost;
  hudCost(protocolName,HUD_PROTOCOL_NAMES[protocolId]??'CAST');
  const targetReady=!spec.reach||!!(lab.mob?.actor.hp&&locked===lab.mob.target&&Math.hypot(lab.mob.target.x-state.x,lab.mob.target.z-state.z)<=spec.reach);
  const ready=String(!!combatant.hp&&!protocol.pending&&protocol.cooldown<=0&&!protocol.aoe&&!combatant.attack&&state.rollTime===null&&!rollQueued&&!attackQueued&&!forgeCharge.hold&&state.stamina>=spec.cost&&targetReady);
  if(protocolCast.dataset.ready!==ready)protocolCast.dataset.ready=ready;
  paintHudCooldown(protocolCast,protocol.cooldown,hudCooldownPeak);
 }
 let castFocus=null;
 const shownProtocol=castPreview?.protocol??protocol,shownPlayer=castPreview?.player??state,shownId=castPreview?armoryIds[armoryIndex]:lab.equipment,shownFamily=arsenalFamily(shownId),showProtocol=protocolActive||!!castPreview;
 if(shownProtocol.pending&&showProtocol&&actor.visible&&!r&&!reduce.matches){
  const point=arsenalFocusPoint(shownId),prop=point?weaponPose.traceProp():null;
  castFocus=prop?prop.localToWorld(castFocusPoint.fromArray(point)):spellFocus(hero.rig,visualSpellPending(shownProtocol.pending).id,shownFamily,castFocusPoint);
 }
 const cueStyle=areaCueStyle(shownProtocol.pending?.id,shownProtocol.pending?.palette)??(arsenalIsFocus(shownId)?FOCUS_PERSPECTIVE_CUE:null);
 drawProtocol(legacyVisualState(shownProtocol),shownPlayer,showProtocol,reduce.matches,elapsed,castFocus,eye,cueStyle,shownId,comicOn);
 drawAoe(shownProtocol,shownPlayer,showProtocol,reduce.matches,elapsed,comicOn);
 annexMarker.draw(annex,{visible:annexActive&&modelIndex<0,reduced:reduce.matches});
 paintCombat();
 // Live duels already show the current instruction in the top combat cue.
 // Keep Practice/entry goals intact and leave the danger floor unobscured.
 objective.hidden=inLab&&!!lab.mob?.actor.hp&&combatant.hp>0;
 if(go&&!isPaused())practice.shown=practice.beat;
 const hint=elapsed<lockHintUntil&&!go?lockHint:task;
 const milestone=tag+'|'+dots+'|'+go;
 if(!inLab&&milestone!==lastMilestone){lastMilestone=milestone;practiceLive.textContent=tag+'. '+task+(practice.stage===2&&practice.mode==='circuit'?' '+dots:'');}
 const shownLabel=candidateSourceEnabled?(sourceActive?(analogEnabled?'ANALOG SOURCE LAB · ':graphEnabled?'SOURCE GRAPH LAB · ':'SOURCE LAB · ')+label:'UNQUALIFIED LEGACY · '+label):label;if(status.textContent!==shownLabel)status.textContent=shownLabel;
 if(goal.textContent!==hint)goal.textContent=hint;
 if(drillIndex.textContent!==tag)drillIndex.textContent=tag;
 const detail=locked&&!go?(dots?dots+' · ':'')+locked.name:dots;
 if(drillDots.textContent!==detail)drillDots.textContent=detail;
 const pulse=String(go);
 if(objective.dataset.go!==pulse)objective.dataset.go=pulse;
 if(rollButton.dataset.go!==pulse)rollButton.dataset.go=pulse;
 const sprintHeld=dodgeHold.held(performance.now())&&!isPaused()&&!document.hidden;
 const actionName=sprintHeld?'SPRINT':'ROLL',rollName=by('rollActionName');
 if(rollName.textContent!==actionName)rollName.textContent=actionName;
 const dodgeReadout=sprintHeld?(state.sprinting?'Release':r||combatant.attack||protocol.pending||forgeCharge.hold?readiness:'Move'):readiness==='Ready'?'Hold: sprint':readiness;
 if(rollReadiness.textContent!==dodgeReadout)rollReadiness.textContent=dodgeReadout;
 const reserve=String(Math.max(0,Math.min(MAX_STAMINA,Math.round(state.stamina)))),bar='scaleX('+(Number(reserve)/MAX_STAMINA)+')';
 if(track.style.transform!==bar){track.style.transform=bar;reserveMeter.setAttribute('aria-valuenow',reserve);reserveMeter.setAttribute('aria-valuetext',reserve+' of '+MAX_STAMINA+' reserve ('+Math.round(Number(reserve)*100/MAX_STAMINA)+' percent)');hudCost(reserveValue,reserve);}
 const ready=String(readiness==='Ready');if(rollButton.dataset.ready!==ready)rollButton.dataset.ready=ready;
 const visualTime=comparing?motionCompare.lightTime:elapsed;
 arena.update?.(visualTime);
 styles.setSubjectRim(midnightSubject&&modelIndex<0);
 gallery.update(reduce.matches?0:visualTime,{detail:mode!=='steady',reduced:reduce.matches,visible:!armoryRelicOn,enabled:atmosphereEnabled&&modelIndex<0});
 renderer.info.reset?.();if(renderer.isWebGLRenderer)renderer.info.autoReset=false;
 // Keep heavy HDR downloads/uploads out of active movement and combat, but
 // allow a single decoded surface update during ordinary safe running after
 // a bounded startup deadline. Alternate lanes so armor cannot starve arena.
 const surfaceUncommitted=!r&&!rollQueued&&!attackQueued&&!armoryMotion.frame&&!armoryMotion.cast&&!combatant.attack&&!lab.mobFrame&&!protocol.pending&&!protocol.aoe;
 const surfaceIdle=surfaceUncommitted&&(by('report').open||(state.move<.08&&elapsed>1.8));
 const surfaceSafe=surfaceUncommitted&&(surfaceIdle||(!armoryStudioOn&&!armoryRelicOn));
 if(!gameplayReady||surfaceSafe&&elapsed>=surfaceUploadAt){
  const uploadArena=()=>Number(arena.applyBakedFloor?.()??false),uploadArmor=()=>armor.applyPending(1);
  const uploaded=surfaceLane++%2===0?(uploadArena()||uploadArmor()):(uploadArmor()||uploadArena());
  const hdrUploaded=!uploaded&&gameplayReady&&surfaceIdle&&!armoryStudioOn&&!armoryRelicOn?Number(graphics.update?.()??false):0;
  if(uploaded||hdrUploaded)surfaceUploadAt=elapsed+(surfaceIdle?.075:ms<48?.20:.50);
 }
 if(!armoryRelicOn)sky.update(visualTime,eye,state,{deferRefresh:!!r,fogDepthScale:Math.pow(Math.min(1,18/(presentedIso?.distance??18)),.72)*(ironrootOvercast?.72:1)});
 contactFX.draw(isPaused()?0:dt,{reduced:reduce.matches,visible:inLab&&modelIndex<0,camera:eye,pixelScale:renderer.getPixelRatio?.()??1});
 silhouette.update(comicOn&&hero.group.visible&&!comparing&&!armoryRelicOn,innerWidth,innerHeight,1.05,mode==='detail');
 silhouette.renderMask(renderer,eye);
 const postEnabled=filmEnabled&&(mode!=='auto'||filmBudget)&&!armoryStudioOn&&!armoryRelicOn&&!comparing;
 // Existing single direct/composer world draw, all original effects intact.
 const drawOriginalWorld=()=>{
 if(armoryRelicOn)renderer.render(relicScene,eye);
 else if(post&&postEnabled&&mode!=='steady'&&!comicOn){post.render(world,eye,{mode,style:'foundry',enabled:true,reduced:reduce.matches,hardCut,motionBlur:filmMotion});}
 else {post?.bypass(comicOn?'cel':mode==='steady'?'steady':!filmBudget&&mode==='auto'?'Auto budget fallback':'off');renderer.render(world,eye);}
 };
 const nativeAttempt=!!(nativeReviewBridge&&nativeReviewFrame?.eligible.ok&&fieldFixed&&((sourceActive&&sourceEligible()&&!r)||(nativeReviewFrame.eligible.kind==='forward-roll'&&!!r&&r.direction==='forward')||(nativeReviewFrame.eligible.kind==='forward-roll-recovery'&&!r))&&actor.visible&&!motionFrame&&!armoryRelicOn&&!comparing&&!inArmory&&!graphicsPaused&&!document.hidden&&!comicOn&&!locked&&!protocol.pending&&!forgeCharge.hold&&!combatant.attack&&!reduce.matches&&styleSelect.value==='original'&&nativeReviewFrame.context.equipment===lab.equipment&&!weaponPose.traceProp(0)&&!turnEnabled);
 if(nativeReviewRequested)nativeCommit.draw({attempt:nativeAttempt,eligible:nativeReviewFrame?.eligible,tick:nativeReviewFrame?.tick,nativeDraw:()=>nativeReviewBridge.draw({camera:eye,renderer,eligible:nativeReviewFrame.eligible,drawWorld:drawOriginalWorld}),originalDraw:drawOriginalWorld,onFailure:disposeNativeReview,fallbackReason:nativeFailed||(!nativeOptIn?'Native proof or required flags absent':nativePreparing?'Preparing native visuals':nativeReviewFrame?.eligible.reason||'Original context')});
 else drawOriginalWorld();
 const filmActive=String(!!post?.isActive?.()&&postEnabled&&mode!=='steady'&&!comicOn);
 if(canvas.dataset.cinematic!==filmActive)canvas.dataset.cinematic=filmActive;
 if(r)traceDodge(firstDodge,'submitted',performance.now());
 const accent=isoRollAccent({rolling:!!r,rollPhase:r?.u??0,enabled:toggles.blur,reduced:reduce.matches,steady:mode==='steady',hardCut});
 const opacity=String(Math.round(14*accent)/100);
 if(rollAccent.style.opacity!==opacity)rollAccent.style.opacity=opacity;
 screenWeather.draw(isPaused()?0:dt,{reduced:reduce.matches,visible:!graphicsPaused&&modelIndex<0,quality:mode});
 totalDraws=renderer.info.render.calls;
 if(!gameplayReady){
  const a=armor.stats(),f=arenaSurfaceReadiness(),expected=a.maps+(f?.expected??0),arrived=a.uploadsApplied+(f?.applied??0),failed=a.textureLoadFailures+(f?.failed?.length??0);
  const wait=mode==='detail'&&!prewarmAttempted&&f&&arrived+failed<expected&&now-visualStartupAt<1800;
  if(wait)loadingLabel.textContent='PREPARING SURFACES '+arrived+' / '+expected;
  else {gameplayReady=true;visualStartupAt=null;accum=0;loading.hidden=true;}
 }
 if(by('report').open&&now-lastAudit>850){
  lastAudit=now;if(by('diagnostics').open)paintAudit();else if(!by('debugPaneSystem').hidden)paintFilmBackendStatus();
 }
}
// All runtime controls/context-loss handlers and the base armor UVs are
// ready. Prepare the selected Ultra tier before the first visible frame.
if(preferences.meshLevel!=='base'){
 try{
  if(!graphicsPaused)loadingLabel.textContent='PREPARING ULTRA CHARACTER DETAIL…';
  const level=await density.set('detail',(loaded,total)=>{if(!graphicsPaused)loadingLabel.textContent='LOADING ULTRA MACHINE '+loaded+' / '+total;});
  meshSelect.value=level;shadowAt=0;densityDescription();
 }catch{meshStatus.textContent='Ultra did not load. Standard is active; select Ultra to retry.';meshSelect.value=density.stats().level;}
}
// First full scene may compile many shaders, especially on low-tier devices.
// Prewarm decoded textures separately so even a slow first full scene does
// not consume the bounded loading window before material maps can hydrate.
if(mode==='detail'&&renderer.isWebGLRenderer&&arena.textureStats){
 prewarmAttempted=true;
 const started=performance.now(),warm=t=>{if(t&&renderer.initTexture)try{renderer.initTexture(t);}catch{prewarmFailures++;}};
 while(!graphicsPaused&&performance.now()-started<1800){
   const a=armor.stats(),f=arenaSurfaceReadiness(),ready=a.uploadsApplied+f.applied,expected=a.maps+f.expected;
   loadingLabel.textContent='PREPARING SURFACES '+ready+' / '+expected;
   if(ready+a.textureLoadFailures+f.failed.length>=expected)break;
   if(surfaceLane++%2===0)arena.applyBakedFloor(warm)||armor.applyPending(1,warm);
   else armor.applyPending(1,warm)||arena.applyBakedFloor(warm);
   await new Promise(resolve=>{let id;const done=()=>{clearTimeout(id);resolve();};id=setTimeout(done,50);requestAnimationFrame(done);});
 }
 // A second short task window is only for already decoded textures.
 // It never waits on the network and still warms one texture at a time.
 const decodedDeadline=performance.now()+500;
 while(!graphicsPaused&&performance.now()<decodedDeadline){
   const a=armor.stats(),f=arenaSurfaceReadiness(),ready=a.uploadsApplied+f.applied;
   if(a.pendingUploads+f.pending===0)break;
   loadingLabel.textContent='PREPARING SURFACES '+ready+' / '+(a.maps+f.expected);
   if(surfaceLane++%2===0)arena.applyBakedFloor(warm)||armor.applyPending(1,warm);
   else armor.applyPending(1,warm)||arena.applyBakedFloor(warm);
   await new Promise(resolve=>setTimeout(resolve,0));
 }
}
camera.position.set(.3,3.1,-12);prev=performance.now();requestAnimationFrame(render);
