const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {ISO_ELEVATION,normalizeIsoZoom,isoOrbitGesture}=require('./dist/isometric.js');
const {makeForgeCharge,clearForgeCharge,beginForgeCharge}=require('./dist/forge-charge.js');
const forgeCharge=makeForgeCharge(),attackOwnerMock=mockAttackCapture();
function mockAttackCapture(){return {captures:new Set([43]),hasPointerCapture(id){return this.captures.has(id);},releasePointerCapture(id){this.captures.delete(id);}};}
const file=fs.readFileSync('dist/game.js','utf8');
const mock=()=>({style:{},classList:{add(){},remove(){}},events:{}, captures:new Set(), addEventListener(k,f){this.events[k]=f;}, setPointerCapture(id){this.captures.add(id)},hasPointerCapture(id){return this.captures.has(id)},releasePointerCapture(id){this.captures.delete(id)}, getBoundingClientRect(){return {left:20,top:687,width:78,height:78}}});
const stick=mock(),knob=mock(),rollButton=mock(),canvas=mock(),orbitButton=mock();
const ctx={forgeCharge,clearForgeCharge,attackOwnerMock,ISO_ELEVATION,normalizeIsoZoom,isoOrbitGesture,firstDodge:[],traceDodge:(t,event)=>t.push(event),stick,knob,rollButton,canvas,orbitButton,innerWidth:390,innerHeight:844,performance:{now:()=>1},isPaused:()=>false,combatMode:()=>false,presentedIso:{},state:{rollTime:null},practice:{mode:'free'},fieldTargets:()=>[],isoTap:()=>null};
vm.createContext(ctx);vm.runInContext('const TAP_SLOP=10,TAP_TIMEOUT=450;const pointerTime=e=>1,remember=()=>{},setCameraZoom=v=>{cameraZoom=normalizeIsoZoom(v);};let cameraYaw=.785,cameraElevation=ISO_ELEVATION,orbitStartX=0,orbitStartY=0,orbitBaseYaw=.785,orbitBaseZoom=100,cameraZoom=100,orbitID=null,orbitTurning=false,orbitZooming=false,cameraManual=false,shadowAt=0;let attackID=43,attackOwner=attackOwnerMock;let tapHit=null,tapAt=0,floatingTap=false,lookStartX=0,lookStartY=0,lookLock=null,stickID=null,lookID=null,lastLookX=0,lastLookY=0,rollQueued=false,stickOriginX=0,stickOriginY=0,stickRange=30,stickOwner=null,rollID=null,lookStarted=false,stickX=0,stickZ=0,yaw=0,pitch=0,turned=false,locked=false,modelIndex=-1,modelYaw=0,modelPitch=0;' + file.slice(file.indexOf('function stickAxis'),file.indexOf('const recognized=')) + file.slice(file.indexOf('function clearAttackInput'),file.indexOf('function clearInput')) + ';get=()=>({stickID,lookID,rollID,rollQueued,stickX,stickZ,yaw,pitch,turned,cameraYaw,cameraElevation,cameraZoom,orbitID});',ctx);
const e=(pointerId,clientX,clientY,pointerType='touch')=>({pointerId,clientX,clientY,pointerType,button:0,preventDefault(){},stopPropagation(){}});
canvas.events.pointerdown(e(11,120,630));assert.equal(ctx.get().stickID,11);assert.equal(ctx.get().stickX,0);assert.ok(stick.style.translate.includes('61px'));
canvas.events.pointermove(e(11,121,629));assert.equal(ctx.get().stickX,0);assert.equal(ctx.get().stickZ,0);
canvas.events.pointermove(e(11,150,600));assert.ok(Math.abs(Math.hypot(ctx.get().stickX,ctx.get().stickZ)-1)<1e-9);
canvas.events.pointerdown(e(12,260,500));canvas.events.pointermove(e(12,262,500));assert.equal(ctx.get().yaw,0);
assert(beginForgeCharge(forgeCharge,43,'rivet',0));
rollButton.events.pointerdown(e(13,330,725));assert.equal(forgeCharge.hold,null);assert(!attackOwnerMock.captures.has(43));assert.equal(ctx.get().rollQueued,true);assert.ok(rollButton.captures.has(13));assert.deepEqual(ctx.firstDodge,['input']);
canvas.events.pointermove(e(12,280,520));assert.equal(ctx.get().yaw,0);assert.ok(ctx.get().stickX>0);assert.equal(ctx.get().rollID,13);
canvas.events.pointercancel(e(11,150,600));assert.equal(ctx.get().stickX,0);assert.equal(ctx.get().lookID,12);assert.ok(!canvas.captures.has(11));
canvas.events.lostpointercapture(e(12,280,520));rollButton.events.pointerup(e(13,330,725));assert.equal(ctx.get().lookID,null);assert.equal(ctx.get().rollID,null);
canvas.events.pointerdown(e(14,120,630,'mouse'));canvas.events.pointermove(e(14,121,630,'mouse'));assert.equal(ctx.get().lookID,14);assert.equal(ctx.get().stickID,null);assert.equal(ctx.get().yaw,0);
console.log('PASS floating start, dead zone, analog clamp, fixed camera, move+look+roll, cancellation isolation.');

const firstOrbit=ctx.get().cameraYaw;
stick.events.pointerdown(e(19,58,724));orbitButton.events.pointerdown(e(20,34,540));
orbitButton.events.pointermove(e(20,34,544));assert.equal(ctx.get().cameraYaw,firstOrbit);assert.equal(ctx.get().cameraElevation,ISO_ELEVATION);assert.equal(ctx.get().cameraZoom,100);
orbitButton.events.pointermove(e(23,34,505));assert.equal(ctx.get().cameraElevation,ISO_ELEVATION);assert.equal(ctx.get().cameraZoom,100);
orbitButton.events.pointermove(e(20,34,505));assert.equal(ctx.get().cameraYaw,firstOrbit);assert.equal(ctx.get().cameraElevation,ISO_ELEVATION);assert(ctx.get().cameraZoom>100);
orbitButton.events.pointermove(e(20,75,560));assert(ctx.get().cameraYaw<firstOrbit);assert.equal(ctx.get().stickID,19);
const chosen=ctx.get().cameraYaw;orbitButton.events.pointerup(e(20,75,560));assert(Math.abs(ctx.get().cameraYaw-chosen)<1e-12);
assert.equal(ctx.get().orbitID,null);assert.equal(ctx.get().stickID,19);
stick.events.pointercancel(e(19,58,724));assert.equal(ctx.get().stickID,null);
console.log('PASS camera button hold-drag, independent stick capture, release keeps view.');

const retainedZoom=ctx.get().cameraZoom;
orbitButton.events.keydown({...e(21,0,0),code:'ArrowUp'});
assert(ctx.get().cameraZoom>retainedZoom);assert(Math.abs(ctx.get().cameraYaw-chosen)<1e-12);
orbitButton.events.pointerdown(e(22,34,540));orbitButton.events.pointermove(e(22,34,700));
assert.equal(ctx.get().cameraElevation,ISO_ELEVATION);assert.equal(ctx.get().cameraZoom,80);
orbitButton.events.pointercancel(e(22,34,700));
assert.equal(ctx.get().orbitID,null);assert(!orbitButton.captures.has(22));
console.log('PASS vertical touch zoom, dead zone, pointer ownership, keyboard zoom and cancellation.');

// A mirrored visual thumb side carries the broad logical gesture zone too.
let right=true;stick.getBoundingClientRect=()=>({left:right?302:20,top:687,width:78,height:78});
canvas.events.pointerdown(e(30,300,625));assert.equal(ctx.get().stickID,30);assert.equal(ctx.get().stickX,0);assert.ok(stick.style.translate);
canvas.events.pointermove(e(30,270,595));assert(ctx.get().stickX<0&&ctx.get().stickZ>0);
canvas.events.pointerup(e(30,270,595));assert.equal(stick.style.translate,'');assert.equal(ctx.get().stickID,null);
canvas.events.pointerdown(e(31,100,625));assert.equal(ctx.get().stickID,null);assert.equal(ctx.get().lookID,31);canvas.events.pointercancel(e(31,100,625));
stick.dataset={movement:'fixed'};canvas.events.pointerdown(e(32,300,625));assert.equal(ctx.get().stickID,null);canvas.events.pointercancel(e(32,300,625));
stick.events.pointerdown(e(33,340,726));assert.equal(ctx.get().stickID,33);assert.equal(stick.style.translate,'');stick.events.pointerup(e(33,340,726));
console.log('PASS mirrored floating ownership, visual translation, opposite-side selection and fixed-mode direct stick.');

// Exercise actual orientationchange handler while 3 independent owners are held.
let windClears=0;const interrupts={};ctx.addEventListener=(name,handler)=>{interrupts[name]=handler};Object.assign(ctx,{motionTrace:{clear(){}},runWind:{clear(){windClears++;}},chargePerformance:{reset(){}},combatInput:{action:'idle'},keys:new Set(),clearBuffer(){},cancelAnnexCast(){},annex:{},protocol:{pending:null}});
vm.runInContext(file.slice(file.indexOf('function clearInput'),file.indexOf('function requestAttack'))+';let attackQueued=false,attackSlot=0,attackCharged=false;'+file.split('\n').find(x=>x.includes("addEventListener('orientationchange'")),ctx);
stick.dataset={movement:'floating'};stick.events.pointerdown(e(80,340,726));orbitButton.events.pointerdown(e(81,34,540));rollButton.events.pointerdown(e(82,330,725));
assert.equal(ctx.get().stickID,80);assert.equal(ctx.get().orbitID,81);assert.equal(ctx.get().rollID,82);interrupts.orientationchange();assert.equal(windClears,1);
assert.equal(ctx.get().stickID,null);assert.equal(ctx.get().orbitID,null);assert.equal(ctx.get().rollID,null);assert.equal(ctx.get().stickX,0);assert.equal(ctx.get().stickZ,0);assert.equal(stick.style.translate,'');assert.equal(stick.captures.size,0);assert.equal(orbitButton.captures.size,0);assert.equal(rollButton.captures.size,0);
console.log('PASS actual orientationchange clears all held pointer owners and analog art.');
