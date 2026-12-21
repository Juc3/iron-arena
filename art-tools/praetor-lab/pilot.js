import * as THREE from 'three';
import { makeFoundryHero } from './original-rig.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const $ = id => document.getElementById(id);
const [stage,canvas,scrub,play,replay,rotate,zoom,status,phase,time,view] =
  ['stage','viewport','scrub','play','replay','rotate','zoom','status','phase','time','mode-label'].map($);
let renderer,mixer,clip,action,clockId,drag,last,level,armed=false,t=0,playing=false,azimuth=Math.PI/4;
const originalButton=$('original'), pilotButton=$('pilot');

const target=new THREE.Vector3(), scene=new THREE.Scene(), camera=new THREE.OrthographicCamera();
try {
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'default'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.16;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
} catch(error) {
  status.textContent='WebGL 2 is unavailable. Open this link in a browser with 3D rendering enabled.';
  phase.textContent='3D unavailable';
  stage.setAttribute('aria-busy','false');
}
if(renderer) {
  scene.background=new THREE.Color(0x28262c);
  scene.fog=new THREE.Fog(0x28262c,9,34);
  scene.add(new THREE.HemisphereLight(0xffe3c4,0x736c81,2.45));
  const key=new THREE.DirectionalLight(0xffdda9,3.25);
  key.position.set(3,7,5);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.25,far:15});
  key.shadow.normalBias=.025; key.shadow.bias=-.0003;
  scene.add(key);
  const rim=new THREE.DirectionalLight(0x90b9ff,2.45);
  rim.position.set(-4,4,-5); scene.add(rim);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(64,64),new THREE.MeshStandardMaterial({color:0x574639,roughness:.93}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const ring=(radius,thickness,color)=>{
    const mesh=new THREE.Mesh(new THREE.RingGeometry(radius,radius+thickness,72),new THREE.MeshBasicMaterial({color}));
    mesh.position.y=.003;mesh.rotation.x=-Math.PI/2;scene.add(mesh);
  };
  ring(2.25,.015,0xaa8c60);ring(2.34,.035,0x745a3d);
  const grid=new THREE.GridHelper(12,24,0xbda277,0x907457);
  grid.position.y=.005;
  grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
  const root=new THREE.Group(), originalRoot=new THREE.Group();
  originalRoot.visible=false;scene.add(root,originalRoot);
  function fitModel(model,wrapper){
    const box=new THREE.Box3().setFromObject(model,true);
    if(box.isEmpty())return null;
    const center=box.getCenter(new THREE.Vector3());
    model.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;}});
    wrapper.add(model);
    wrapper.position.set(-center.x,-box.min.y,-center.z);
    return box.getSize(new THREE.Vector3());
  }
  function compare(baseline) {
    setPlay(false);
    root.visible=!baseline;originalRoot.visible=baseline;
    originalButton.setAttribute('aria-pressed',String(baseline));
    pilotButton.setAttribute('aria-pressed',String(!baseline));
    for (const element of [scrub,play,replay]) element.disabled=baseline;
    status.textContent=baseline?'Current mesh • live resting pose; no attack in this comparison':'Rebuilt mesh • '+clip.duration.toFixed(2)+' second attack clip';
    if(baseline)phase.textContent='Static reference';
    render(true);
  }
  originalButton.addEventListener('click',()=>compare(true));
  pilotButton.addEventListener('click',()=>compare(false));
  function render(moved=false){
    if(moved)renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
  }
  function frameCamera() {
    const width=stage.clientWidth,height=stage.clientHeight;
    const half=(zoom.getAttribute('aria-pressed')==='true'?1.66:3.67)*level;
    const aspect=width/Math.max(height,1), vertical=half*Math.max(1,.80/aspect);
    camera.left=-vertical*aspect;camera.right=-camera.left;camera.top=vertical;camera.bottom=-vertical;
    camera.near=.25;camera.far=64;
    camera.position.set(target.x+Math.sin(azimuth)*7,target.y+5.7,target.z+Math.cos(azimuth)*7);
    camera.lookAt(target);camera.updateProjectionMatrix();renderer.setSize(width,height,false);render();
  }
  function setTime(value){
    t=THREE.MathUtils.clamp(value,0,clip.duration);
    action.reset().play(); // Random access also works after the final frame.
    mixer.setTime(t);
    scrub.value=Math.round(t/clip.duration*1000);
    time.value=t.toFixed(2)+' s / '+clip.duration.toFixed(2)+' s';
    scrub.setAttribute('aria-valuetext',t.toFixed(2)+' seconds');
    phase.textContent=playing?'Playing':'Inspecting';
    render(true);
  }
  function setPlay(on) {
    playing=on; play.textContent=on?'Pause':'Play'; phase.textContent=on?'Playing':'Inspecting';
    cancelAnimationFrame(clockId);
    if(on){last=performance.now();clockId=requestAnimationFrame(frame);}
  }
  function frame(now){
    if(!playing)return;
    const next=t+Math.min(.05,(now-last)/1000);last=now;
    if(next>=clip.duration){setPlay(false);setTime(clip.duration);return;}
    setTime(next);clockId=requestAnimationFrame(frame);
  }
  new GLTFLoader().load('./praetor.glb',asset=>{
    const model=asset.scene;
    const size=fitModel(model,root);
    if(!size || !asset.animations.length || !(asset.animations[0].duration>0)){
      status.textContent='The model loaded without a usable attack clip.';phase.textContent='Clip missing';stage.setAttribute('aria-busy','false');return;
    }
    level=Math.max(.66,size.y/2.35);
    target.y=size.y*.52;
    mixer=new THREE.AnimationMixer(model);clip=asset.animations.length===1 ? asset.animations[0] : new THREE.AnimationClip('Full-body attack',-1,asset.animations.flatMap(anim=>anim.tracks));
    action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
    action.clampWhenFinished=true;
    for(const element of [scrub,play,replay,rotate,zoom])element.disabled=false;
    armed=true; stage.setAttribute('aria-busy','false');
    status.textContent='Attack clip • '+clip.duration.toFixed(2)+' seconds • paused for inspection';
    frameCamera();setTime(0);
    new GLTFLoader().load('./praetor-original.glb',reference=>{
      if(!fitModel(makeFoundryHero(THREE,reference.scene).group,originalRoot))return;
      originalButton.disabled=false;pilotButton.disabled=false;
    });
  },undefined,()=>{
    stage.setAttribute('aria-busy','false');phase.textContent='Asset unavailable';
    status.textContent='Could not load the model. Reopen the preview to retry.';
  });
  new ResizeObserver(()=>{if(armed)frameCamera();}).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setPlay(false);});
  play.addEventListener('click',()=>{if(playing){setPlay(false);return;}if(t>=clip.duration)setTime(0);setPlay(true);});
  replay.addEventListener('click',()=>{setTime(0);setPlay(true);});
  scrub.addEventListener('input',()=>{setPlay(false);setTime(Number(scrub.value)/1000*clip.duration);});
  rotate.addEventListener('click',()=>{azimuth+=Math.PI/4;frameCamera();});
  zoom.addEventListener('click',()=>{
    const close=zoom.getAttribute('aria-pressed')!=='true';
    zoom.setAttribute('aria-pressed',String(close));zoom.textContent=close?'Arena zoom':'Close inspect';
    view.textContent=close?'CLOSE INSPECTION':'ARENA VIEW';frameCamera();
  });
  canvas.addEventListener('pointerdown',event=>{if(!armed||drag)return;drag={id:event.pointerId,x:event.clientX};canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    azimuth-=(event.clientX-drag.x)*.012;drag.x=event.clientX;frameCamera();
  });
  const end=event=>{if(drag?.id===event.pointerId)drag=null;};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
}
