import * as T from './vendor/three.module.min.js';
import {makeArena} from './arena.js';
import {makeRobot} from './robot.js';
import {ROLL,createState,step,rollPose} from './motion.js';
import {runAudit} from './audit-core.js';
import {targetBearing,easeHeading,lockFrame,clearTargetOverlap,acquireTarget,cycleTarget} from './lock.js';
import {makeEnemies} from './enemies.js';
import {installIOSGraphics} from './ios-graphics.js';
const by=id=>document.getElementById(id);
const canvas=by('view'), loading=by('loading');
const motionAudit=runAudit();
const touch=matchMedia('(pointer:coarse)').matches;
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:!touch,alpha:false,powerPreference:'high-performance'});}
catch{loading.querySelector('small').textContent='This preview needs WebGL 2. Try opening the link in Safari.';throw Error('WebGL 2 unavailable');}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loading.hidden=false;loading.querySelector('small').textContent='Graphics paused by this device. Reload to return to the arena.';});
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.21;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const world=new T.Scene();world.fog=new T.FogExp2('#8a7170',.018);
const camera=new T.PerspectiveCamera(46,1,.1,122);const aim=new T.Vector3();
const backdrop=new T.Mesh(new T.SphereGeometry(81,32,14),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false, uniforms:{},
 vertexShader:'varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vP;
 void main(){
 vec3 d=normalize(vP);float h=smoothstep(-.14,.84,d.y);
 vec3 c=mix(vec3(.37,.215,.19),vec3(.039,.052,.093),h);
 float a=max(0.,dot(d,normalize(vec3(-.57,.25,.68))));
 c+=vec3(.37,.205,.102)*pow(a,9.);
 c+=vec3(.72,.43,.235)*pow(a,158.);
 float clouds=sin(d.x*24.+sin(d.z*25.)*2.1 +d.y*35.)*sin(d.z*17.+d.y*20.);
 c+=vec3(.042,.037,.059)*smoothstep(.15,.86,clouds)*smoothstep(.0,.35,d.y)*(1.-smoothstep(.24,.82,d.y));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));backdrop.frustumCulled=false;world.add(backdrop);
const sun=new T.DirectionalLight(0xffcb92,3.05);
sun.position.set(-18,19,12);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:62});
sun.shadow.normalBias=.07;sun.shadow.bias=-.00025;sun.shadow.radius=3;
world.add(sun,sun.target,new T.HemisphereLight(0xb1bad6,0x655044,1.72));
const rim=new T.DirectionalLight(0x91bedb,.70);rim.position.set(14,7,-16);world.add(rim);
const graphics=installIOSGraphics(T,world,renderer,{sun,rim,touch});
const arena=makeArena(T,world),hero=makeRobot(T),actor=new T.Group(),body=new T.Group();
body.position.y=1.04;hero.group.position.y=-1.04;body.add(hero.group);actor.add(body);world.add(actor);
const contact=new T.Mesh(new T.PlaneGeometry(2.4,2.4),new T.ShaderMaterial({
 transparent:true,depthWrite:false, uniforms:{},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){vec2 p=(v-.5)*vec2(1.8,2.3);float f=max(0.,1.-dot(p,p)*3.7);gl_FragColor=vec4(.09,.063,.061, .50*f*f);}'
}));contact.rotation.x=-Math.PI/2;contact.position.y=.023;world.add(contact);
// Soft columns integrate a procedural density field over several sample rows.
// This is an art-directed translucent approximation, not a full-scene volume.
const haze=new T.Group();world.add(haze);
const mistMaterial=new T.ShaderMaterial({
 side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{time:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float time;
 void main(){float sum=0.;for(int i=0;i<5;i++){
 float k=float(i)*.16, u=v.x-.5+sin(v.y*5.+k*6.+time*.15)*.036;
 float b=exp(-pow(u*4.1,2.));sum+=b*(.72+.28*sin(v.y*47.+u*18.+k*19.+time*.50));
 }
 float end=smoothstep(0.,.20,v.y)*(1.-smoothstep(.56,1.,v.y));
 float edge=smoothstep(0.,.19,v.x)*(1.-smoothstep(.81,1.,v.x));
 gl_FragColor=vec4(.60,.36,.19,sum*.014*end*edge);
 }`
});
const beamGeo=new T.PlaneGeometry(4.6,11);
for(const [x,z,yaw] of [[-13,14,.16],[-17,7,.58],[-6,18,-.16]]){
 const beam=new T.Mesh(beamGeo,mistMaterial);
 beam.position.set(x,6,z);beam.rotation.set(-.19,yaw,-.28);haze.add(beam);
}
const opponents=makeEnemies(T,world);
const lockRing=new T.Mesh(new T.RingGeometry(.40,.435,4,1,Math.PI/4),new T.MeshBasicMaterial({color:0xd3f9ef,transparent:true,opacity:.94,depthTest:false,toneMapped:false}));
lockRing.visible=false;lockRing.renderOrder=20;world.add(lockRing);
let locked=null;
const lockBtn=by('lock'), switchBtn=by('cycle');
function setLock(value){
 locked=value||null;lockRing.visible=!!locked;
 lockBtn.setAttribute('aria-pressed',String(!!locked));lockBtn.textContent=locked?'LOCKED':'LOCK';
 lockBtn.setAttribute('aria-label',locked?'Unlock '+locked.name:'Lock camera onto a target');
 switchBtn.hidden=!locked;
}
function toggleLock(){if(locked){setLock(null);return;}const choice=acquireTarget(opponents.targets,state,yaw,innerWidth/innerHeight<.89);
 if(choice){setLock(choice);turned=true;}else{lockHintUntil=elapsed+2.25;}}
function changeTarget(direction=1){if(!locked)return;setLock(cycleTarget(opponents.targets,locked,state,direction));}
let lockHintUntil=0;
const track=by('stamina').querySelector('b'), status=by('status'), goal=by('goal');
const keys=new Set(),stick=by('stick'),knob=by('knob'),rollButton=by('roll');
let state=createState(), yaw=0,pitch=.136,stickX=0,stickZ=0,stickID=null,lookID=null,lastLookX=0,lastLookY=0,rolled=false,moved=false,turned=false,rollQueued=false;
let patrolTime=0,accum=0,prev=performance.now(),elapsed=0,viewX=state.x,viewZ=state.z;
let mode='auto',scale=1,autoScale=touch?.78:.92,qualityAt=0,frames=[],lastAudit=0;
const dtFixed=1/60, tmp=new T.Vector3();
let stickOriginX=0,stickOriginY=0,stickRange=30,stickOwner=null,rollID=null,lookStarted=false;
function size(){const w=innerWidth,h=innerHeight;const target=mode==='detail'?Math.min(devicePixelRatio,1.55):mode==='steady'?.72:Math.min(devicePixelRatio,1.32)*autoScale;
 scale=Math.max(.63,target);renderer.setPixelRatio(scale);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.fov=w/h<.9?54:46;camera.updateProjectionMatrix(); haze.visible=mode!=='steady';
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
function startStick(e,owner){
 if(stickID!==null||e.button>0)return;
 const r=stick.getBoundingClientRect();
 if(!r.width)return;
 const cx=r.left+r.width*.5,cy=r.top+r.height*.5;
 stickID=e.pointerId;stickOwner=owner;stickRange=r.width*.37;
 stickOriginX=e.pointerType==='touch'?e.clientX:cx;
 stickOriginY=e.pointerType==='touch'?e.clientY:cy;
 // Clamp the artwork only; analog zero always remains under the resting thumb.
 const minX=cx-(r.left-Math.max(8,r.left-7));
 const minY=r.height*.5+8,maxY=innerHeight-r.height*.5-12;
 if(e.pointerType==='touch')stick.style.transform='translate('+(Math.max(minX,stickOriginX)-cx)+'px,'+(Math.max(minY,Math.min(maxY,stickOriginY))-cy)+'px)';
 stick.classList.add('held');owner.setPointerCapture(e.pointerId);dragStick(e);e.preventDefault();
}
function clearStick(){
 const id=stickID,owner=stickOwner;stickID=null;stickOwner=null;
 stickX=stickZ=0;knob.style.transform='';stick.style.transform='';stick.classList.remove('held');releaseCapture(owner,id);
}
function clearLook(){const id=lookID;lookID=null;lookStarted=false;releaseCapture(canvas,id);}
function clearRoll(){const id=rollID;rollID=null;rollButton.classList.remove('held');releaseCapture(rollButton,id);}
stick.addEventListener('pointerdown',e=>startStick(e,stick));
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickID)dragStick(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(e.pointerId===stickID)clearStick();});
rollButton.addEventListener('click',e=>{if(e.detail===0)rollQueued=true;});
rollButton.addEventListener('pointerdown',e=>{
 if(rollID!==null||e.button>0)return;
 rollID=e.pointerId;rollButton.setPointerCapture(e.pointerId);rollButton.classList.add('held');rollQueued=true;e.preventDefault();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])rollButton.addEventListener(type,e=>{if(e.pointerId===rollID)clearRoll();});
canvas.addEventListener('pointerdown',e=>{
 if(e.button>0)return;
 if(e.pointerType==='touch'&&e.clientX<innerWidth*.45&&e.clientY>innerHeight*.43){startStick(e,canvas);return;}
 if(lookID!==null)return;
 lookID=e.pointerId;lookStarted=e.pointerType!=='touch';lastLookX=e.clientX;lastLookY=e.clientY;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerId===stickID){dragStick(e);return;}
 if(e.pointerId!==lookID)return;
 const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;
 if(!lookStarted&&Math.hypot(dx,dy)<4)return;
 lookStarted=true;const sensitivity=e.pointerType==='touch'?Math.max(.82,Math.min(1.28,420/innerWidth)):1;
 if(!locked)yaw-=dx*.006*sensitivity;pitch=Math.max(-.10,Math.min(.46,pitch+dy*.004*sensitivity));
 if(Math.abs(dx)+Math.abs(dy)>2)turned=true;
 lastLookX=e.clientX;lastLookY=e.clientY;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
 if(e.pointerId===stickID)clearStick();
 if(e.pointerId===lookID)clearLook();
});
const recognized=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR','KeyQ','KeyE','KeyF']);
addEventListener('keydown',e=>{if(by('report').open||!recognized.has(e.code)||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)rollQueued=true;if(e.code==='KeyR'&&!e.repeat)restart();if(e.code==='KeyF'&&!e.repeat)toggleLock();if(locked&&!e.repeat&&(e.code==='KeyQ'||e.code==='KeyE'))changeTarget(e.code==='KeyE'?1:-1);});
addEventListener('keyup',e=>keys.delete(e.code));
function clearInput(){keys.clear();clearStick();clearLook();clearRoll();rollQueued=false;}
addEventListener('blur',clearInput);addEventListener('orientationchange',clearInput);document.addEventListener('visibilitychange',clearInput);
const key=(a,b)=>keys.has(a)||keys.has(b);
function advance(){
 if(by('report').open)return;
 let sx=stickX+(key('KeyD','ArrowRight')?1:0)-(key('KeyA','ArrowLeft')?1:0);
 let sz=stickZ+(key('KeyW','ArrowUp')?1:0)-(key('KeyS','ArrowDown')?1:0);
 if(!locked&&(keys.has('KeyQ')||keys.has('KeyE'))){yaw+=(keys.has('KeyQ')?1:-1)*dtFixed*1.64;turned=true;}
 if(locked&&Math.hypot(state.x-locked.x,state.z-locked.z)>(locked.range??13)+1.6)setLock(null);
 const bearing=locked?targetBearing(state.x,state.z,locked):yaw;
 if(locked)yaw=easeHeading(yaw,bearing,dtFixed);
 const forwardX=Math.sin(bearing),forwardZ=Math.cos(bearing),previous=state.rolls,oldX=state.x,oldZ=state.z;
 step(state,{x:sz*forwardX-sx*forwardZ,z:sz*forwardZ+sx*forwardX,roll:rollQueued},dtFixed,arena.radius-.63);
 for(const t of opponents.targets)clearTargetOverlap(state,oldX,oldZ,t);
 if(locked&&state.rollTime===null)state.heading=easeHeading(state.heading,targetBearing(state.x,state.z,locked),dtFixed);
 rollQueued=false;if(state.rolls>previous)rolled=true;if(state.move>.32)moved=true;
}
function restart(){state=createState();yaw=0;pitch=.136;viewX=state.x;viewZ=state.z;rolled=moved=turned=false;lockHintUntil=0;setLock(false);clearInput();}
function auditLine(name,value,ok=true){
 const line=document.createElement('div');line.className='result';const label=document.createElement('span'),data=document.createElement('b');
 label.textContent=name;data.textContent=value;if(!ok)data.className='warn';line.append(label,data);return line;
}
function frameStats(){
 if(!frames.length)return null;const a=frames.slice().sort((a,b)=>a-b);
 return {median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)]};
}
function paintAudit(){
 let info=renderer.info.render,f=frameStats();
 const g=graphics.stats();
 const items=[auditLine('Moving practice targets',String(opponents.targets.length)),auditLine('Surface reflections',g.ibl),auditLine('Shadow map',String(g.shadowSize??sun.shadow.mapSize.x)+' px'),auditLine('Movement contract',motionAudit.passed+'/'+motionAudit.total+' pass',motionAudit.pass),auditLine('Roll travel and commitment',ROLL.distance.toFixed(2)+' m / '+ROLL.duration.toFixed(2)+' s'),auditLine('i-frame telemetry (no combat yet)',Math.round(ROLL.iframeStart*1000)+'–'+Math.round(ROLL.iframeEnd*1000)+' ms'),auditLine('Arena geometry',arena.audit?.bays?arena.audit.bays+' bays':'loaded'),auditLine('Frame rate · recent median',f?Math.round(1000/f.median)+' FPS':'sampling',!!f&&f.median<36),auditLine('Frame time · 95th percentile',f?f.p95.toFixed(1)+' ms':'sampling',!!f&&f.p95<45),auditLine('Resolution scale',scale.toFixed(2)+'×'),auditLine('Draw calls · last frame',String(info.calls)),auditLine('Training rolls · this session',String(state.rolls))];
 for(const c of motionAudit.checks.filter(x=>!x.pass))items.push(auditLine(c.name,c.detail,false));
 by('results').replaceChildren(...items);
}
lockBtn.addEventListener('click',toggleLock);
switchBtn.addEventListener('click',()=>changeTarget());
by('quality').addEventListener('click',()=>{mode=mode==='auto'?'steady':mode==='steady'?'detail':'auto';by('quality').textContent=mode.toUpperCase();size();});
by('audit').addEventListener('click',()=>{clearInput();paintAudit();by('report').showModal();});
by('close').addEventListener('click',()=>by('report').close());
by('reset').addEventListener('click',()=>{restart();by('report').close();});
function render(now){
 requestAnimationFrame(render);if(document.hidden)return;
 const ms=now-prev;prev=now;
 const dt=Math.min(.062,Math.max(0,ms/1000));elapsed+=dt;
 if(ms>3&&ms<240){frames.push(ms);if(frames.length>160)frames.shift();}
 if(mode==='auto'&&elapsed-qualityAt>4&&frames.length>60){
  qualityAt=elapsed;let old=autoScale,f=frameStats();if(f.p95>32)autoScale=Math.max(.65,autoScale-.08);else if(f.p95<20)autoScale=Math.min(touch?.89:.99,autoScale+.04);
  if(old!==autoScale)size();
 }
 if(!by('report').open){patrolTime+=dt;opponents.update(patrolTime);}
 accum+=dt;while(accum>=dtFixed){advance();accum-=dtFixed;}
 const r=state.rollTime===null?null:rollPose(state.rollTime);
 actor.position.set(state.x,r?.lift||0,state.z);actor.rotation.y=state.heading;
 body.rotation.x=r?.angle||0;
 hero.pose({phase:state.phase,move:state.move,roll:r?.u??null,time:elapsed,grounded:true});
 contact.position.x=state.x;contact.position.z=state.z;
 const follow=1-Math.exp(-dt*(r?8:11));viewX+=(state.x-viewX)*follow;viewZ+=(state.z-viewZ)*follow;
 const frame=lockFrame({x:viewX,z:viewZ,yaw,pitch,portrait:innerWidth/innerHeight<.89,locked:!!locked},locked??undefined);
 tmp.fromArray(frame.camera);
 const lim=arena.radius+2.6,d=Math.hypot(tmp.x,tmp.z);
 if(d>lim){tmp.x*=lim/d;tmp.z*=lim/d;}
 camera.position.lerp(tmp,1-Math.exp(-dt*13));aim.fromArray(frame.aim);camera.lookAt(aim);
 if(locked){
  lockRing.position.set(locked.x,locked.height,locked.z);lockRing.quaternion.copy(camera.quaternion);
  lockRing.scale.setScalar(Math.max(.62,Math.min(1.05,camera.position.distanceTo(lockRing.position)/10)));
 }
 const label=r?(r.u<.16?'COIL':r.u<.76?'DODGE':'RECOVER'):state.move>.17?'IN MOTION':'AT REST';
 const hint=locked?locked.name+' · Circle, roll, or tap Next.':elapsed<lockHintUntil?'Face a nearby target, then tap Lock.':'Face a moving target and tap Lock.';
 if(status.textContent!==label)status.textContent=label;if(goal.textContent!==hint)goal.textContent=hint;
 const bar='scaleX('+(Math.round(state.stamina)/100)+')';
 if(track.style.transform!==bar)track.style.transform=bar;
 const ready=String(!r&&state.stamina>=25);if(rollButton.dataset.ready!==ready)rollButton.dataset.ready=ready;
 arena.update?.(elapsed);mistMaterial.uniforms.time.value=elapsed;
 renderer.render(world,camera);
 if(!loading.hidden)loading.hidden=true;
 if(by('report').open&&now-lastAudit>850){lastAudit=now;paintAudit();}
}
camera.position.set(.3,3.1,2.35);requestAnimationFrame(render);
