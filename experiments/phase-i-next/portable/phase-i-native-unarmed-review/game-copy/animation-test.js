// Isolated animation viewer: exact existing source model, moves, procedural rig,
// locomotion, cosmetic VFX. No combat simulation, audio, new attack choreography,
// modified damage/cost/reach, or release approval. Contact effects use fixture.
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from './roster-assets.js';
import {makeFoundryHero} from './roster-runtime.js';
import {loadMarshal,makeMarshalPresentation} from './marshal-player.js';
import {makeCombatPose} from './combat-pose.js';
import {createArsenalProp,primeArsenalProp,poseArsenalDetail,arsenalRequiresPrepared} from './arsenal-props.js';
import {ARSENAL,arsenalMoves,arsenalMove,arsenalFocusPoint} from './arsenal-registry.js';
import {ALL_SPELLS,makeAllSpellState,requestAllSpell,stepAllSpell,legacyVisualState} from './aoe-protocols.js';
import {makeAllCastArt} from './aoe-cast-art.js';
import {spellVisuals,spellFocus} from './spell-fx.js';
import {aoeVisuals,areaCueStyle,FOCUS_PERSPECTIVE_CUE} from './aoe-protocol-fx.js';
import {makeForgeMotionTrace} from './forge-motion-trace.js';
import {makeCombatFX} from './combat-fx.js';
import {makeRunWindFX} from './run-wind-fx.js';
import {makeForgeCharge,beginForgeCharge,forgeChargeCue,forgeChargedMoveFor} from './forge-charge.js';
import {makeForgeChargeArt} from './forge-charge-art.js';
import {makePlayerHitArt} from './player-hit-art.js';
import {makeIdleDirector,applyIdleArt,IDLE_FAMILIES} from './hero-idles.js';
import {makeArmedIdleArt} from './armed-idle-art.js';
import {makeGait,buildFootIK,applyGroundedArt} from './foot-gait.js';
import {makeForgeFootwork} from './forge-footwork.js';
import {sampleForgeStance} from './forge-stance.js';
import {applyForgeSupportBalance} from './forge-support-balance.js';
import {ROLL,DIRECTIONAL_ROLLS,MAX_STAMINA,TOP_SPEED,SPRINT_SPEED,rollPose,rollTravel} from './motion.js';
import {applyForgeDodgeRig,forgeDodgeLift} from './forge-dodge-rig.js';
import {armamentPhysics,createForgeSpring,stepDampedSpring} from './forge-physics.js';
import {forgeFollowupFor} from './forge-combos.js';
// The same isolated presentation spring input sampled by game.js.
function torqueForSwing(frame){const u=frame?.phaseProgress??0;return frame?.phase==='windup'?-.065*Math.sin(Math.PI*u):frame?.phase==='active'?.092*Math.sin(Math.PI*u):frame?.phase==='recovery'?.028*Math.sin(Math.PI*u):0;}
const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('view'),choice=$('relic'),clipChoice=$('pose'),variantChoice=$('variant');
const set=(id,v)=>{const n=$(id);if(n)n.textContent=v;};
const flag=(id,v)=>{const n=$(id);if(n)n.checked=v;};
const listen=(id,kind,fn)=>$(id)?.addEventListener(kind,fn);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const DT=1/60;
const scene=new T.Scene();scene.background=new T.Color(0x171c20);
scene.add(new T.HemisphereLight(0xe6e6dc,0x555a6b,2.3));
for(const [color,i,x,y,z] of [[0xffdfb3,3.3,4,5,6],[0xa3c7ff,2.4,-5,3,-4],[0xc6d4e5,1.1,-4,3,5]]){const l=new T.DirectionalLight(color,i);l.position.set(x,y,z);scene.add(l);}
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x272d31,roughness:.92,metalness:.04}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;scene.add(floor);
const grid=new T.GridHelper(100,100,0x53606b,0x35414c);grid.position.y=-.017;grid.material.transparent=true;grid.material.opacity=.32;scene.add(grid);
const actor=new T.Group(),body=new T.Group();actor.add(body);scene.add(actor);
const fixture=new T.Group();fixture.position.set(0,0,1.85);
const fixtureRing=new T.Mesh(new T.RingGeometry(.37,.43,48),new T.MeshBasicMaterial({color:0xb99052,side:T.DoubleSide,transparent:true,opacity:.6,depthWrite:false}));fixtureRing.rotation.x=-Math.PI/2;fixtureRing.position.y=.018;fixture.add(fixtureRing);
const fixtureColumn=new T.Mesh(new T.CylinderGeometry(.18,.24,1.25,12,1,true),new T.MeshBasicMaterial({color:0xba985d,wireframe:true,transparent:true,opacity:.22,depthWrite:false}));fixtureColumn.position.y=.625;fixture.add(fixtureColumn);scene.add(fixture);fixture.visible=false;
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=64;shadeCanvas.height=64;const ctx=shadeCanvas.getContext('2d');if(ctx){const g=ctx.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.58)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);}
const shadow=new T.Mesh(new T.PlaneGeometry(1.55,1.55),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.005;scene.add(shadow);
let renderer,camera=new T.PerspectiveCamera(32,1,.02,80),driver,marshal,weaponPose,solveFeet;
const trace=makeForgeMotionTrace(T,scene),impact=makeCombatFX(T,scene),wind=makeRunWindFX(T,scene),drawProtocol=spellVisuals(T,scene),drawAoe=aoeVisuals(T,scene);
let relic=ARSENAL[0],clips=[],clip=null,busy=true,epoch=0,playing=false,dirty=true,simTime=0,displayTime=0,advanceDebt=0,lastTick=performance.now(),lastDraw=0,frameCount=0,glErrors=0,seekPending=null,view='full',yaw=.45,pitch=.27,zoom=1,drag=null,pointers=new Map(),pinch=null,fxEnabled=true;
let gait,footwork,idleDirector,armedIdle,castPerformance,chargePerformance,hitPerformance,chargeState,spring,spell,player,targetFixture,currentFrame,currentRoll,phaseLabel,contactSeen,currentCast;
const stance={x:0,z:0,crouch:0,turn:0},focusPoint=new T.Vector3(),look=new T.Vector3(),oldSize={w:0,h:0};
function option(n,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;n.append(o);}
choice.replaceChildren();for(const a of ARSENAL)option(choice,a.id,a.name);
// Derived offline by evaluating exact source idle director with seeds 1..1149.
// Index = familyIndex*32 + source variation. Each entry [seed, fixed ticks]
// exclusively replays the named authored first beat plus neutral settle.
const IDLE_SEED_TABLE=[[465,365],[247,364],[470,333],[28,331],[267,309],[64,308],[140,287],[171,287],[84,364],[115,364],[191,332],[500,333],[98,309],[682,310],[265,287],[302,287],[686,365],[266,364],[43,331],[269,332],[155,309],[574,310],[29,286],[187,287],[296,364],[652,365],[67,331],[9,331],[158,309],[212,309],[117,287],[190,287],[515,386],[166,385],[7,350],[161,351],[692,327],[144,326],[221,302],[123,302],[104,385],[34,384],[238,351],[201,351],[223,326],[248,326],[951,304],[255,302],[16,384],[55,384],[150,351],[220,351],[167,326],[1,325],[160,302],[234,302],[21,384],[95,385],[254,351],[53,350],[207,326],[133,326],[200,302],[3,301],[81,335],[1013,337],[86,306],[204,306],[139,286],[253,286],[946,269],[198,267],[5,334],[30,334],[62,305],[25,305],[864,288],[149,286],[228,267],[510,268],[428,335],[219,335],[199,306],[93,306],[202,286],[80,286],[754,268],[107,267],[148,335],[350,335],[18,305],[229,306],[31,285],[56,285],[24,266],[339,267],[109,342],[74,341],[343,313],[77,313],[10,291],[124,292],[476,273],[660,273],[312,342],[242,342],[131,313],[245,313],[142,292],[40,291],[485,273],[126,272],[125,342],[11,341],[122,313],[12,312],[75,292],[108,292],[675,273],[58,271],[120,342],[479,343],[46,312],[472,314],[243,292],[85,292],[73,272],[130,272],[129,374],[39,373],[134,341],[497,342],[183,317],[17,316],[176,295],[22,294],[518,375],[624,375],[83,341],[37,340],[15,316],[69,316],[52,294],[274,295],[192,374],[520,375],[427,341],[305,341],[295,317],[464,318],[76,295],[214,295],[68,373],[14,373],[147,341],[100,341],[114,317],[388,317],[420,295],[63,294],[336,309],[27,308],[981,286],[113,284],[311,266],[193,266],[353,249],[326,249],[213,309],[291,309],[1123,286],[72,284],[944,268],[121,266],[309,249],[19,248],[44,308],[138,309],[170,284],[48,283],[38,265],[316,266],[205,249],[315,249],[425,309],[226,309],[127,284],[987,286],[35,265],[774,267],[372,249],[239,249],[60,424],[282,425],[391,385],[1149,387],[91,357],[172,357],[92,330],[279,330],[699,426],[334,425],[111,385],[409,385],[51,356],[20,356],[181,330],[383,330],[252,425],[231,425],[70,384],[97,385],[283,357],[61,356],[33,329],[6,329],[197,425],[179,425],[656,386],[88,385],[589,358],[105,357],[165,330],[367,330],[493,350],[375,349],[59,318],[32,318],[54,296],[381,297],[13,276],[42,276],[132,349],[79,349],[2,318],[152,319],[94,297],[404,297],[8,276],[66,276],[65,348],[90,349],[23,318],[396,319],[26,296],[188,297],[112,277],[342,277],[41,348],[99,349],[557,320],[180,319],[290,297],[4,296],[293,277],[621,278]];
function idleSeed(family,variant){
 const i=IDLE_FAMILIES.indexOf(family)*32+clamp(Math.trunc(variant),0,31),row=IDLE_SEED_TABLE[i];
 return row?{seed:row[0],duration:row[1]*DT}:{seed:0x3a05341+variant,duration:7.1};
}
function variantOptions(){
 if(!variantChoice)return;
 const limit=clip?.family?32:3;variantChoice.replaceChildren();
 for(let i=0;i<limit;i++)option(variantChoice,String(i),limit===32?'Idle variation '+String(i+1).padStart(2,'0'):'Variation '+String.fromCharCode(65+i));
 variantChoice.value='0';variantChoice.disabled=clip?.kind==='cast'||clip?.kind==='hit';
}
function makeClips(a){
 const rows=[{id:'idle',name:'Idle · breathing + directed idle',kind:'idle',duration:5}];
 for(const f of IDLE_FAMILIES)rows.push({id:'idle-'+f,name:'Idle · '+f.replaceAll('-',' '),kind:'idle',family:f,duration:7.1});
 for(const [kind,name,pace] of [['walk','Walk',.30],['jog','Jog',.55],['run','Run',1],['sprint','Sprint + wind',1]])rows.push({id:kind,name,kind,pace,duration:2.35});
 for(const dir of ['forward','back','left','right'])rows.push({id:'roll-'+dir,name:'Dodge roll · '+dir,kind:'roll',dir,duration:ROLL.duration+.25});
 if(!a.spells){
  for(const [i,m] of arsenalMoves(a.id).entries())rows.push({id:'attack-'+i,name:'Attack '+(i+1)+' · '+m.name,kind:'attack',move:m,duration:m.duration+.34});
  const cm=arsenalMove(a.id,forgeChargedMoveFor(a.family));if(cm) {
   const cs=makeForgeCharge();beginForgeCharge(cs,1,a.family,0);let hold=0;while(hold<2&&!forgeChargeCue(cs,hold)?.ready)hold+=DT;
   rows.push({id:'charge',name:'Charged attack · '+cm.name,kind:'charge',move:cm,hold,duration:hold+cm.duration+.34});
  }
  for(const [i,m] of arsenalMoves(a.id).entries()){const r=forgeFollowupFor(m.action);if(!r)continue;const follow=arsenalMove(a.id,r.move),start=m.windup+m.active+m.recovery*r.finish;rows.push({id:'combo-'+i,name:'Chain · '+m.name+' → '+follow.name,kind:'combo',moves:[m,follow],start,duration:start+follow.duration+.34});}
 }
 const slots=a.spells??[a.affinity,'arc','flux','shell'];
 const spells=[...new Set([...slots,...Object.keys(ALL_SPELLS)])];
 for(const id of spells){const s=ALL_SPELLS[id];if(!s)continue;const active=s.duration??({arc:.56,flux:3.8,shell:2.8}[id]??1);rows.push({id:'cast-'+id,name:(a.spells?.includes(id)?'Focus slot · ':id===a.affinity?'Relic ability · ':'Protocol preview · ')+s.name,kind:'cast',spell:id,duration:s.windup+active+.22});}
 for(const [id,name,yaw,guarded] of [['hit-front','Hit reaction · front',0,false],['hit-side','Hit reaction · side',Math.PI/2,false],['hit-back','Hit reaction · back',Math.PI,false],['hit-guard','Hit reaction · guarded',0,true]])rows.push({id,name,kind:'hit',yaw,guarded,duration:.65});
 return rows;
}
function populateClips(){clips=makeClips(relic);clipChoice.replaceChildren();for(const c of clips)option(clipChoice,c.id,c.name);clip=clips[0];clipChoice.value=clip.id;variantOptions();set('coverage',clips.length+' selectable clips · 15 relics');}
function frameFor(move,t,variant,serial=0){
 if(t<0||t>=move.duration)return null;
 const phase=t<move.windup?'windup':t<move.windup+move.active?'active':'recovery',p=clamp(phase==='windup'?t/move.windup:phase==='active'?(t-move.windup)/move.active:(t-move.windup-move.active)/move.recovery);
 const windows=move.hitWindows??[[move.contactFrom??.43,move.contactTo??.79]],index=phase==='active'?windows.findIndex(([a,b])=>p>=a&&p<=b):-1;
 return {move,phase,phaseProgress:p,t,progress:t/move.duration,yaw:0,canHit:index>=0,strikeIndex:Math.max(0,index),presentationVariant:variant,actor:serial,serial};
}
function setPlaying(v){playing=!!v;set('play',playing?'Pause':'Play');$('play')?.setAttribute('aria-pressed',String(playing));}
function resetSim(){
 simTime=displayTime=advanceDebt=0;seekPending=null;currentFrame=null;currentRoll=null;currentCast=null;contactSeen=new Set();phaseLabel='Ready';
 gait=makeGait({extendedRun:true});footwork=makeForgeFootwork();const v=Number(variantChoice?.value)||0;
 const idlePath=clip?.family?idleSeed(clip.family,v):null;if(idlePath)clip.duration=idlePath.duration;idleDirector=makeIdleDirector(idlePath?.seed??(0x3a05341+v));
 armedIdle=makeArmedIdleArt();castPerformance=makeAllCastArt();chargePerformance=makeForgeChargeArt();hitPerformance=makePlayerHitArt();chargeState=makeForgeCharge();spring=createForgeSpring();
 spell=makeAllSpellState();player={x:0,z:0,heading:0,stamina:MAX_STAMINA};targetFixture={actor:{hp:100},target:{x:0,z:1.85,height:1.25,yaw:0},collider:{radius:.45}};
 gait.reset(player);
 for(const s of marshal?.sides??[]){s.hasPreviousBend=false;s.previousBend?.set(0,0,0);}
 actor.position.set(0,0,0);actor.rotation.set(0,0,0);body.position.set(0,1.04,0);body.quaternion.identity();trace.clear();impact.clear();wind.clear();drawProtocol(legacyVisualState(spell),player,false);drawAoe(spell,player,false);
 if(clip.kind==='cast')requestAllSpell(spell,clip.spell,player,targetFixture,targetFixture.target,false,{equipment:relic.id,arenaBound:17.35});
 if(clip.kind==='charge')beginForgeCharge(chargeState,1,relic.family,0);
 if(clip.kind==='hit')hitPerformance.hit({yaw:clip.yaw,heading:0,damage:20,mass:1,guarded:clip.guarded});
}
function poseAt(t,dt){
 const v=Number(variantChoice?.value)||0,kind=clip.kind,fx=fxEnabled;
 let move=0,r=null,frame=null,castArt=null,chargeArt=null,hitArt=null,leanX=0,leanZ=0,stanceY=0,rollActive=false,rollX=0,rollZ=0;
 if(kind==='attack'||kind==='charge'||kind==='combo'){
  if(kind==='charge'){
   frame=frameFor(clip.move,t-clip.hold,v);
   chargeArt=chargePerformance.sample(t<clip.hold?forgeChargeCue(chargeState,t):null,relic.family,{dt,enabled:true,frame});
   phaseLabel=t<clip.hold?'Charge hold':frame?.phase??'Settle';
  }else if(kind==='combo'){
   frame=t<clip.start?frameFor(clip.moves[0],t,v,0):frameFor(clip.moves[1],t-clip.start,v,1);
   phaseLabel=(t<clip.start?'Opener · ':'Follow-up · ')+(frame?.phase??'Settle');
  }else{frame=frameFor(clip.move,t,v);phaseLabel=frame?.phase??'Settle';}
 }else if(kind==='cast'){
  if(dt>0){const event=stepAllSpell(spell,player,targetFixture,dt,targetFixture.target);if(fx&&event?.kind==='hit')impact.emit(0,.92,1.85,0,({sparks:'weavers',waltz:'rivet',halo:'anvil'})[event.id]??'survey','foe',undefined,relic.id);}
  castArt=castPerformance.sample(spell.pending,{dt,enabled:true});
  phaseLabel=spell.pending?'Casting windup':spell.aoe||spell.bolt||spell.mark||spell.shell>0?'Effect active':'Settle';
 }else if(kind==='roll'){
  const plan=DIRECTIONAL_ROLLS[clip.dir][v],elapsed=Math.min(ROLL.duration,t);
  rollActive=t<ROLL.duration;
  rollX=clip.dir==='left'?1:clip.dir==='right'?-1:0;rollZ=clip.dir==='forward'?1:clip.dir==='back'?-1:0;
  const dist=rollTravel(elapsed,plan);player.x=dist*rollX;player.z=dist*rollZ;
  if(rollActive)r=rollPose(elapsed,plan);
  phaseLabel=r?(r.u<.17?'Anticipation':r.u<.82?'Roll / tuck':'Recovery'):'Settle';
 }else if(kind==='walk'||kind==='jog'||kind==='run'||kind==='sprint'){
  const speed=(kind==='sprint'?SPRINT_SPEED:TOP_SPEED)*clip.pace,step=dt*speed;
  player.z+=step;gait.step(player,dt,0,step,false,false,Infinity,kind==='sprint');move=gait.data.move;phaseLabel=clip.name;
 }else if(kind==='hit'){
  hitArt=hitPerformance.sample(dt,{enabled:true});phaseLabel=hitArt?.active?'Recoil':'Settle';
  if(fx&&dt&&t<=DT*1.01)impact.emit(Math.sin(clip.yaw)*.36,.92,Math.cos(clip.yaw)*.36,clip.yaw,'impact','player');
 }else phaseLabel='Idle';
 if(!['walk','jog','run','sprint'].includes(kind))gait.step(player,dt,0,0,rollActive,false,Infinity,false);
 actor.position.set(player.x,r?(r.lift??0)+forgeDodgeLift(r):0,player.z);actor.rotation.y=0;
 body.position.set(0,1.04,0);
 if(r)body.quaternion.setFromAxisAngle(new T.Vector3(rollZ,0,-rollX),r.angle);else body.quaternion.identity();
 driver.rig.hips.position.x=driver.rig.hips.position.z=0;
 driver.pose({phase:gait.data.contactPhase,move,roll:r?.u??null,time:t,grounded:true,strideBalance:!frame});
 stance.x=stance.z=stance.crouch=stance.turn=0;
 const idlePose=idleDirector.update({dt,active:kind==='idle'}),idleArt=armedIdle.sample(idlePose,relic.family,{enabled:kind==='idle',reduced:false,frame,cast:castArt??chargeArt});
 if(r){applyForgeDodgeRig(driver.rig,r);}
 else{
  if(kind==='idle')applyIdleArt(driver.rig,idleArt.view);
  const gaitCrouch=frame?0:applyGroundedArt(driver.rig,gait.data,idleArt.view),hipY=driver.rig.hips.position.y;
  const brace=sampleForgeStance(frame,stance,true);
  if(brace){driver.rig.hips.position.x=stance.x;driver.rig.hips.position.z=stance.z;driver.rig.hips.rotation.y+=stance.turn;driver.rig.head.rotation.y-=stance.turn*.78;}
  const feet=footwork.sample(brace?frame:null,gait.data,0,dt);
  if(brace&&frame.phase!=='active'&&applyForgeSupportBalance(stance,feet,actor.position.x,actor.position.z,0,frame)){driver.rig.hips.position.x=stance.x;driver.rig.hips.position.z=stance.z;}
  stanceY=solveFeet?.(feet,0,stance.crouch+gaitCrouch+(castArt?.active?castArt.channels[6]:0)+(chargeArt?.active?chargeArt.channels[6]:0)+(hitArt?.active?hitArt.channels[5]:0))??0;
  if(brace){const p=frame.phaseProgress,u=p*p*(3-2*p),env=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;stanceY+=(driver.rig.hips.position.y-hipY-stanceY)*env;}
  for(const a of [castArt,chargeArt])if(a?.active){const c=a.channels;leanX+=c[0];leanZ+=c[2];driver.rig.torso.rotation.y+=c[1];driver.rig.head.rotation.x+=c[3];driver.rig.head.rotation.y+=c[4];driver.rig.head.rotation.z+=c[5];}
  if(hitArt?.active){const c=hitArt.channels;leanX+=c[0];leanZ+=c[1];driver.rig.head.rotation.x+=c[2];driver.rig.head.rotation.y+=c[3];driver.rig.head.rotation.z+=c[4];}
  driver.rig.torso.rotation.x+=leanX;driver.rig.torso.rotation.z+=leanZ;
 }
 const load=armamentPhysics(relic.family);stepDampedSpring(spring,torqueForSwing(frame)*load.inertia,dt,load.springHz,load.maxDeflection);
 weaponPose.draw({frame,variant:v,rolling:!!r,rollArt:r,visible:true,time:t,move,reduced:false,staged:false,preview:true,leanX:leanX+(idleArt?.leanX??0),leanZ:leanZ+(idleArt?.leanZ??0),idleLeanY:(idleArt?.leanY??0)+(chargeArt?.active?chargeArt.channels[1]:0),armedIdle:idleArt,chargeArt,hitArt,castArt,stanceX:stance.x,stanceY,stanceZ:stance.z,stanceTurn:stance.turn,authoredMotion:true,carryPhase:gait.data.contactPhase,carrySupport:gait.data.support,carryLoad:gait.data.load,carryLateral:gait.data.lateral,carryForward:gait.data.forward,carryPace:gait.data.carryPace,carrySprint:gait.data.sprintPace??0,carryThreat:gait.data.carryThreat,weight:spring.value*7});
 marshal.update({roll:r,dt:dt||DT});scene.updateWorldMatrix(true,true);
 trace.update(frame,{weapon:relic.family,equipment:relic.id,propAt:weaponPose.traceProp,enabled:fx,moving:move,x:player.x,z:player.z,rolling:!!r});
 if(fx&&frame?.canHit){const key=frame.serial+':'+frame.strikeIndex;if(!contactSeen.has(key)){contactSeen.add(key);impact.emit(0,.92,Math.min(1.85,frame.move.range??1.85),0,relic.family,'foe',frame.move.action,relic.id);}}
 wind.update(dt,{speed:gait.data.lastSpeed,travelX:gait.data.dx,travelZ:gait.data.dz,intentX:0,intentZ:1,maxSpeed:SPRINT_SPEED,sprinting:kind==='sprint',torso:driver.rig.torso,enabled:fx&&kind==='sprint',rolling:!!r});
 impact.draw(dt,{visible:fx,camera,pixelScale:renderer.getPixelRatio()});
 currentFrame=frame;currentRoll=r;currentCast=castArt;
 shadow.position.set(player.x,.005,player.z);
 fixture.position.z=kind==='cast'?1.85:Math.min(1.85,frame?.move?.range??1.85);fixture.visible=fx&&['attack','combo','charge','cast'].includes(kind);
 if(kind==='idle'&&idlePose.action!=='idle')phaseLabel='Idle · '+idlePose.action.replaceAll('-',' ');
}
function updateReadout(){
 if(!clip)return;const v=clamp(displayTime/clip.duration);
 $('progress').value=String(v);set('timeLabel',displayTime.toFixed(2)+' / '+clip.duration.toFixed(2)+' s');set('phaseLabel',phaseLabel);
 set('clipInfo',clip.kind==='attack'||clip.kind==='combo'||clip.kind==='charge'?'Production timing and trace; impact shown on the isolated visual fixture, not a hit test.':clip.kind==='cast'?'Production spell animation and state; target is a visual fixture.':clip.kind==='roll'?'Production directional roll and stowed relic motion.':clip.kind==='sprint'?'Production gait and sprint wind only.':'Production character presentation clip.');
 stage.dataset.clip=clip.id;stage.dataset.variant=variantChoice?.value??'0';stage.dataset.phase=phaseLabel||'';stage.dataset.time=displayTime.toFixed(3);stage.dataset.effects=String(fxEnabled);stage.dataset.trace=String(trace.stats().draws);stage.dataset.wind=String(wind.stats().visible);stage.dataset.spell=clip.kind==='cast'?(spell.pending?'windup':spell.aoe?'aoe':spell.bolt?'bolt':spell.mark?'mark':spell.shell>0?'shell':'none'):'none';
}
function stepTo(t){
 t=clamp(t,0,clip.duration);
 if(t<simTime-1e-7)resetSim();
 // Fixed causal timestep: a seek is an actual replay of production gait,
 // cast state, trace history, recoil and effect clocks, never a screenshot.
 const goal=Math.floor((t+1e-7)/DT);
 while(Math.round(simTime/DT)<goal){simTime+=DT;poseAt(simTime,DT);}
 displayTime=simTime>=Math.floor((clip.duration+1e-7)/DT)*DT-1e-7?clip.duration:Math.min(simTime,clip.duration);
 if(goal===0)poseAt(0,0);
 updateReadout();dirty=true;
}
function restart(play=false){setPlaying(false);resetSim();poseAt(0,0);updateReadout();dirty=true;setPlaying(play);}
function activeHands(){return marshal?.sides?.filter(s=>s.d.elbow.getObjectByName(s.d.s>0?'combat-grip-R':'combat-grip-L')?.visible).sort((a,b)=>relic.family==='aegis'?a.d.s-b.d.s:b.d.s-a.d.s)??[];}
function syncCamera(){
 const hands=activeHands();const support=$('focus')?.querySelector('[data-focus=support]');if(support)support.disabled=hands.length<2;
 if(view==='support'&&hands.length<2)view='full';
 let dist=5.4,cy=1.23;
 if(view==='lead'||view==='support'){
  const hand=hands[view==='support'?1:0];if(hand){hand.d.elbow.getObjectByName(hand.d.s>0?'combat-grip-R':'combat-grip-L').getWorldPosition(look);dist=1.25;}else look.set(player.x,1.3,player.z);
 }else{
  look.set(player.x,cy,player.z);const prop=weaponPose?.traceProp?.(0);if(prop&&(clip.kind==='attack'||clip.kind==='charge'||clip.kind==='combo'))dist=relic.family==='survey'||relic.family==='anvil'?6.8:5.7;
  if(clip.kind==='cast'&&fxEnabled){dist=clip.spell==='halo'||clip.spell==='sparks'?9.2:6.7;look.y=.85;look.z+=(clip.spell==='arc'||clip.spell==='flux')?.55:0;}
 }
 const aspect=camera.aspect||1;if(aspect<.80)dist*=1+(.80-aspect)*.78;
 dist/=zoom;const c=Math.cos(pitch);
 camera.position.set(look.x+Math.sin(yaw)*dist*c,look.y+Math.sin(pitch)*dist,look.z+Math.cos(yaw)*dist*c);
 camera.lookAt(look);
 for(const n of $('focus')?.querySelectorAll('[data-focus]')??[]){const yes=n.dataset.focus===view;n.classList.toggle('active',yes);n.setAttribute('aria-pressed',String(yes));}
 set('viewTag',relic.name+' · '+(view==='full'?'full body':view+' hand'));
}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(w===oldSize.w&&h===oldSize.h)return;oldSize.w=w;oldSize.h=h;renderer.setPixelRatio(Math.min(1.25,devicePixelRatio,Math.sqrt(440000/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function render(){resize();syncCamera();if(clip.kind==='cast'&&fxEnabled){
 const point=arsenalFocusPoint(relic.id),prop=point?weaponPose.traceProp():null;
 let focus=null;if(prop){focusPoint.fromArray(point);prop.localToWorld(focusPoint);focus=focusPoint;}else focus=spellFocus(driver.rig,legacyVisualState(spell).pending?.id,relic.family,focusPoint);
 const cue=areaCueStyle(spell.pending?.id,spell.pending?.palette)??(relic.spells?FOCUS_PERSPECTIVE_CUE:null);
 drawProtocol(legacyVisualState(spell),player,true,false,displayTime,focus,camera,cue,relic.id,false);drawAoe(spell,player,true,false,displayTime,false);
 }else{drawProtocol(legacyVisualState(spell),player,false);drawAoe(spell,player,false);}
 renderer.render(scene,camera);frameCount++;stage.dataset.frames=String(frameCount);const gl=renderer.getContext(),e=gl.getError();if(e){glErrors++;stage.dataset.glLast=String(e);}stage.dataset.glErrors=String(glErrors);dirty=false;
}
async function equip(id){
 const a=ARSENAL.find(x=>x.id===id);if(!a||!weaponPose)return;const token=++epoch;busy=true;stage.dataset.ready='false';setPlaying(false);$('busy').hidden=false;set('busy','Preparing exact '+a.name+' packet…');set('equipStatus','Loading authored asset');
 try{
  const ok=await primeArsenalProp(T,a.id);if(token!==epoch)return;if(!ok&&arsenalRequiresPrepared(a.id))throw Error('Authored packet unavailable; select again to retry.');
  if(!weaponPose.equip(a.family,a.id))throw Error('Relic mount unavailable');
  relic=a;choice.value=a.id;populateClips();busy=false;set('equipStatus',a.role);$('busy').hidden=true;set('status','Exact Marshal rig and relic loaded. Existing wrist / armor defects are under review; this is an inspection lab, not a corrected release.');stage.dataset.relic=a.id;
  restart(false);delete stage.dataset.error;stage.dataset.ready='true';
 }catch(e){if(token!==epoch)return;busy=false;$('busy').hidden=true;choice.value=relic.id;set('equipStatus',e.message);set('status','Relic load failed: '+e.message);stage.dataset.error=e.message;stage.dataset.ready='false';}
}
function selectClip(){
 const selected=clips.find(x=>x.id===clipChoice.value);if(!selected||busy)return;clip=selected;
 variantOptions();
 restart(false);
}
function resetCamera(){yaw=.45;pitch=.27;zoom=1;if($('zoom'))$('zoom').value='1';view='full';dirty=true;}
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,Math.max(0,(now-lastTick)/1000));lastTick=now;if(!renderer||!marshal||!clip||busy)return;
 if(seekPending!==null){const t=seekPending;resetSim();poseAt(0,0);stepTo(t);seekPending=null;}
 if(playing){advanceDebt+=dt*(Number($('speed')?.value)||1);const n=Math.floor((advanceDebt+1e-8)/DT);advanceDebt-=n*DT;if(n>0){const end=Math.floor((clip.duration+1e-7)/DT)*DT;stepTo(Math.min(end,simTime+n*DT));if(simTime>=end-1e-6){if($('loop')?.checked){restart(true);}else setPlaying(false);}}}
 if(dirty&&now-lastDraw>=16){lastDraw=now;render();}
}
choice.onchange=()=>equip(choice.value);clipChoice.onchange=selectClip;
listen('prior','click',()=>equip(ARSENAL[(ARSENAL.indexOf(relic)+ARSENAL.length-1)%ARSENAL.length].id));listen('next','click',()=>equip(ARSENAL[(ARSENAL.indexOf(relic)+1)%ARSENAL.length].id));
listen('variant','change',()=>{if(!busy)restart(false);});
listen('effects','change',()=>{fxEnabled=$('effects').checked;if(!busy){const t=displayTime;setPlaying(false);seekPending=t;dirty=true;}});
listen('progress','input',()=>{if(busy)return;setPlaying(false);seekPending=clamp(Number($('progress').value))*clip.duration;});
listen('play','click',()=>{if(busy)return;if(playing){setPlaying(false);}else if(displayTime>=clip.duration-DT*1.01){restart(true);}else{advanceDebt=0;setPlaying(true);}});
listen('replay','click',()=>{if(!busy)restart(true);});
listen('reset','click',resetCamera);listen('zoom','input',()=>{zoom=Number($('zoom').value)||1;dirty=true;});
listen('focus','click',e=>{if(e.target.dataset.focus){view=e.target.dataset.focus;dirty=true;}});
function zoomTo(z){zoom=clamp(z,.45,3);if($('zoom'))$('zoom').value=String(zoom);dirty=true;}
canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:zoom};drag=null;}else drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];if(pinch.d>2)zoomTo(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d);return;}if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.009;pitch=clamp(pitch+(e.clientY-drag.y)*.006,-.72,1.32);drag.x=e.clientX;drag.y=e.clientY;dirty=true;});
const endPointer=e=>{pointers.delete(e.pointerId);if(drag?.id===e.pointerId)drag=null;pinch=null;if(pointers.size===1){const [id,p]=[...pointers.entries()][0];drag={id,...p};}};for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,endPointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.001));},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);lastTick=performance.now();dirty=true;});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setPlaying(false);set('status','Graphics context lost. Reload the lab to restore.');stage.dataset.error='context-lost';busy=true;});
try{
 let context=null;for(const options of [{antialias:true,powerPreference:'high-performance',alpha:false},{antialias:false,powerPreference:'default',alpha:false},{antialias:false,powerPreference:'low-power',alpha:false}]){
  try{context=canvas.getContext('webgl2',options);}catch{}if(context)break;
 }
 if(!context){stage.dataset.graphics='unavailable';throw Error('WebGL 2 graphics unavailable on this browser. Close other GPU-heavy tabs, then reload the lab. No animation has been rendered.');}
 renderer=new T.WebGLRenderer({canvas,context});stage.dataset.graphics='webgl2';renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 new ResizeObserver(()=>{resize();dirty=true;}).observe(stage);
 const [model,robo]=await Promise.all([loadMarshal((i,n)=>set('busy','Loading exact Marshal '+i+'/'+n)),readRosterAsset(new GLTFLoader(),'praetor',undefined,'standard')]);
 driver=makeFoundryHero(T,robo);driver.group.position.y=-1.04;body.position.y=1.04;body.add(driver.group);const ok=await primeArsenalProp(T,relic.id);if(!ok&&arsenalRequiresPrepared(relic.id))throw Error('Initial relic packet unavailable');
 weaponPose=makeCombatPose(T,driver.rig,createArsenalProp,poseArsenalDetail,relic);
 marshal=makeMarshalPresentation(T,driver,model,{rollStage:body});solveFeet=buildFootIK(T,driver.rig);await equip(relic.id);requestAnimationFrame(tick);
}catch(e){$('busy').hidden=false;set('busy','Could not load animation lab: '+e.message);set('status',e.message);stage.dataset.error=e.message;console.error(e);}
