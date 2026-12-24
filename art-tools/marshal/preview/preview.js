import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),stage=$('stage'),gallery=$('gallery'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const rad=d=>Math.PI*d/180,clamp=T.MathUtils.clamp;
const camera=new T.PerspectiveCamera(33,1,.05,40),ortho=new T.OrthographicCamera(-1,1,1,-1,.05,40);
const scene=new T.Scene();
const backdrop=document.createElement('canvas');backdrop.width=backdrop.height=128;
const paint=backdrop.getContext('2d');const gradient=paint.createRadialGradient(62,42,2,62,43,96);
gradient.addColorStop(0,'#303632');gradient.addColorStop(.48,'#202727');gradient.addColorStop(1,'#131719');
paint.fillStyle=gradient;paint.fillRect(0,0,128,128);
const background=new T.CanvasTexture(backdrop);background.colorSpace=T.SRGBColorSpace;scene.background=background;
scene.fog=new T.Fog(0x131719,5.2,11.5);
const rig=new T.Group();
scene.add(rig);
let renderer,model,bounds,modelH=2.05,modelWidth=.86,center=new T.Vector3(0,1.025,0),details={},sky=null;
let loaded=false,lost=false,spinning=false,frame=0,prev=0,moon=false;
let yaw=rad(-28),pitch=rad(8),zoom=1,activeView='hero',width=0,height=0;
const pointer=new Map();
let pinchDistance=0;
const preset={
 hero:{name:'THREE QUARTER',yaw:-31,pitch:6,look:.50,scale:1},
 front:{name:'FRONT ELEVATION',yaw:0,pitch:0,look:.50,scale:1,orthographic:true},
 side:{name:'SIDE ELEVATION',yaw:90,pitch:0,look:.50,scale:1,orthographic:true},
 back:{name:'REAR ELEVATION',yaw:180,pitch:0,look:.50,scale:1,orthographic:true},
 iso:{name:'ISOMETRIC · 35.26°',yaw:-45,pitch:35.2643897,look:.47,scale:1.04,orthographic:true},
 face:{name:'FACE DETAIL',yaw:-13,pitch:2,look:.91,scale:.25},
 book:{name:'GRIMOIRE DETAIL',yaw:24,pitch:8,look:.48,scale:.35}
};
let currentTarget=center.clone(),lookHeight=.5,viewScale=1,projection='perspective';
const target=new T.Vector3(),offset=new T.Vector3(),cylindrical=new T.Spherical();
const mix=(v,a,b)=>Math.max(a,Math.min(b,v));
const error=(message)=>{$('loading').hidden=true;$('error').hidden=false;$('error-text').textContent=message};
const webglStats={errors:[],lastSize:null,renders:0};
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.02;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.setClearColor(0x101716,0);
}catch(e){error('A WebGL 2 renderer could not start. Open this link in Safari or a WebGL-enabled browser.');throw e}

// Actual world geometry under the model; no generated-image billboard.
const floor=new T.Mesh(new T.CircleGeometry(5.8,80),new T.MeshStandardMaterial({color:0x161a18,roughness:.97,metalness:0}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.006;floor.receiveShadow=true;scene.add(floor);
const floorLoader=new T.TextureLoader();
const loadFloor=async()=>{
 try{
  const [albedo,normal]=await Promise.all([floorLoader.loadAsync('./assets/studio-floor-color.webp'),floorLoader.loadAsync('./assets/studio-floor-normal.webp')]);
  albedo.colorSpace=T.SRGBColorSpace;
  for(const map of [albedo,normal]){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3.4,3.4);map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)}
  floor.material.color.set(0x727875);floor.material.map=albedo;floor.material.normalMap=normal;floor.material.normalScale.set(.27,.27);floor.material.needsUpdate=true;
  webglStats.floorReady=true;request();
 }catch(e){console.warn('Solid neutral stage retained: floor maps unavailable',e)}
};
const grid=new T.Group();grid.name='Studio concentric rings';
for(const [r,o] of [[.82,.30],[1.0,.45],[1.04,.21],[1.40,.17],[1.96,.13],[2.48,.08]]){
 const line=new T.Mesh(new T.RingGeometry(r,r+.0028,96),new T.MeshBasicMaterial({color:0xb5a375,transparent:true,opacity:o,depthWrite:false}));
 line.rotation.x=-Math.PI/2;line.position.y=-.002;grid.add(line)
}
scene.add(grid);
const hemi=new T.HemisphereLight(0xd6cfbf,0x594638,1.25);scene.add(hemi);
const key=new T.DirectionalLight(0xffce98,2.55);
key.position.set(-3.5,4.6,4.0);key.target.position.set(0,1.25,0);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2.1;key.shadow.camera.right=2.1;key.shadow.camera.top=2.1;key.shadow.camera.bottom=-2.1;key.shadow.camera.near=.2;key.shadow.camera.far=12;key.shadow.normalBias=.016;key.shadow.bias=-.0002;key.shadow.radius=3;
scene.add(key,key.target);
const fill=new T.DirectionalLight(0xe8e3d6,1.05);fill.position.set(3,2.4,3);scene.add(fill);
const rim=new T.DirectionalLight(0xffbe7d,2.35);rim.position.set(2,4,-3);scene.add(rim);
const back=new T.DirectionalLight(0xb0c1cc,.65);back.position.set(-3,3,-4);scene.add(back);
async function loadSky(){
 try{
  const texture=await new HDRLoader().loadAsync('./assets/studio.hdr');
  texture.mapping=T.EquirectangularReflectionMapping;
  sky=texture;scene.environment=texture;scene.environmentIntensity=.57;
  request();
 }catch(e){console.warn('Studio HDR unavailable; directional studio lighting retained.',e);request()}
}
function setMoon(next){
 moon=next;const btn=$('light-toggle');btn.setAttribute('aria-pressed',String(moon));btn.textContent=moon?'Studio light':'Moonlight';
 key.color.set(moon?0xa0c7ff:0xffce98);key.intensity=moon?1.55:2.55;
 hemi.color.set(moon?0x9eaad5:0xd6cfbf);hemi.groundColor.set(moon?0x302b31:0x594638);hemi.intensity=moon?.78:1.25;
 fill.color.set(moon?0xb5c9e8:0xe8e3d6);fill.intensity=moon?.85:1.05;rim.intensity=moon?2.0:2.35;rim.color.set(moon?0xffa353:0xffbe7d);
 back.color.set(moon?0x8cacda:0xb0c1cc);back.intensity=moon?1.9:.65;scene.environmentIntensity=moon?.42:.57;
 renderer.toneMappingExposure=moon?.90:1.02;
 request()
}
function selectedView(id){
 const p=preset[id]; if(!p)return;
 activeView=id;yaw=rad(p.yaw);pitch=rad(p.pitch);zoom=1;lookHeight=p.look;viewScale=p.scale;projection=p.orthographic?'ortho':'perspective';
 // Grimoire anchor auto-detected from an authored object's name if available.
 currentTarget=center.clone();currentTarget.y=bounds?bounds.min.y+modelH*lookHeight:modelH*lookHeight;
 if(id==='book'&&details.book){currentTarget.copy(details.book);currentTarget.y=clamp(currentTarget.y,.32,modelH*.72)}
 if(id==='face'&&details.head){currentTarget.copy(details.head);currentTarget.y=clamp(currentTarget.y,modelH*.88,modelH*.94)}
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===id)));
 $('view-name').textContent=p.name;
 request()
}
function orbitChanged(){
 if(activeView==='front'||activeView==='side'||activeView==='back'||activeView==='iso') projection='perspective';
 activeView='custom';document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));
 $('view-name').textContent='FREE ORBIT';
 request()
}
function updateCamera(){
 const aspect=Math.max(.22,width/Math.max(1,height));
 const baseSpan=modelH*viewScale*1.16;
 const horizontalSpan=modelWidth*viewScale*1.33;
 const span=Math.max(baseSpan,horizontalSpan/aspect)/zoom;
 const radius=span/(2*Math.tan(rad(camera.fov/2)));
 cylindrical.set(Math.max(.28,radius),Math.PI/2-pitch,yaw);offset.setFromSpherical(cylindrical);
 const eye=projection==='ortho'?ortho:camera;
 eye.position.copy(currentTarget).add(offset);
 if(projection==='ortho'){
   eye.left=-span*aspect/2;eye.right=span*aspect/2;eye.top=span/2;eye.bottom=-span/2;
 }else eye.aspect=aspect;
 eye.lookAt(currentTarget);eye.updateProjectionMatrix();return eye;
}
function request(){if(!frame&&!lost)frame=requestAnimationFrame(draw)}
function resize(){
 const r=stage.getBoundingClientRect();
 const w=Math.floor(r.width-2),h=Math.floor(r.height-2);
 if(w<2||h<2)return;
 if(w===width&&h===height)return;
 width=w;height=h;
 const maxDpr=Math.min(2,Math.sqrt(1900000/(w*h)));
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,maxDpr));
 renderer.setSize(w,h,false);
 webglStats.lastSize=[w,h];
 request()
}
function draw(t){
 frame=0;if(lost||!width||!height||gallery.dataset.mode==='concept')return;
 if(spinning&&!reduce.matches){const dt=Math.min(.04,Math.max(0,(t-(prev||t))/1000));yaw+=dt*.31}
 prev=t;
 try{
  const eye=updateCamera();
  renderer.render(scene,eye);
  webglStats.renders++;
  const gl=renderer.getContext(),err=gl.getError();
  if(err!==gl.NO_ERROR){webglStats.errors.push(err);console.warn('WebGL error',err)}
 }catch(e){error('The 3D viewer encountered a rendering problem. Reload to retry.');console.error(e);return}
 if(spinning&&!reduce.matches)request()
}
function doZoom(factor){zoom=clamp(zoom*factor,.65,3.2);request()}
function spin(next){
 spinning=next&&!reduce.matches;
 $('spin-toggle').textContent=spinning?'Pause rotation':'Rotate model';$('spin-toggle').setAttribute('aria-pressed',String(spinning));
 prev=0;request()
}
function setMode(mode){
 gallery.dataset.mode=mode;
 $('concept').hidden=mode==='model';$('camera-panel').hidden=mode==='concept';
 $('stage').hidden=mode==='concept';$('camera-panel').setAttribute('aria-hidden',String(mode==='concept'));
 document.querySelectorAll('[data-mode]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});
 if(mode==='concept')spin(false);
 requestAnimationFrame(()=>{resize();request()})
}
canvas.addEventListener('pointerdown',e=>{
 if(!loaded||lost)return;e.preventDefault();spin(false);canvas.setPointerCapture(e.pointerId);pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointer.size===2){const [a,b]=pointer.values();pinchDistance=Math.hypot(a.x-b.x,a.y-b.y)}
});
canvas.addEventListener('pointermove',e=>{
 if(!pointer.has(e.pointerId))return;e.preventDefault();const a=pointer.get(e.pointerId);const dx=e.clientX-a.x,dy=e.clientY-a.y;
 a.x=e.clientX;a.y=e.clientY;
 if(pointer.size===1){yaw-=dx*6.0/Math.max(280,width);pitch=clamp(pitch+dy*4.1/Math.max(280,height),rad(-25),rad(77));orbitChanged()}
 else if(pointer.size===2){const [p,q]=pointer.values();const distance=Math.hypot(p.x-q.x,p.y-q.y);if(pinchDistance>4)doZoom(distance/pinchDistance);pinchDistance=distance}
});
function endPointer(e){pointer.delete(e.pointerId);pinchDistance=0}
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,endPointer);
canvas.addEventListener('wheel',e=>{if(!loaded)return;e.preventDefault();doZoom(Math.exp(-e.deltaY*.00125))},{passive:false});
canvas.addEventListener('keydown',e=>{
 if(!loaded)return;const step=rad(8);if(e.key==='ArrowLeft'){yaw+=step;orbitChanged()}
 else if(e.key==='ArrowRight'){yaw-=step;orbitChanged()}
 else if(e.key==='ArrowUp'){pitch=clamp(pitch+step,rad(-25),rad(77));orbitChanged()}
 else if(e.key==='ArrowDown'){pitch=clamp(pitch-step,rad(-25),rad(77));orbitChanged()}
 else if(e.key==='+'||e.key==='=')doZoom(1.18);
 else if(e.key==='-')doZoom(1/1.18);
 else if(e.key==='Home')selectedView('hero');else return;e.preventDefault()
});
$('zoom-in').onclick=()=>doZoom(1.18);$('zoom-out').onclick=()=>doZoom(1/1.18);$('reset-camera').onclick=()=>{spin(false);selectedView('hero')};
$('light-toggle').onclick=()=>setMoon(!moon);$('spin-toggle').onclick=()=>spin(!spinning);
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>{spin(false);selectedView(b.dataset.view)});
document.querySelectorAll('button[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
reduce.addEventListener('change',()=>{if(reduce.matches)spin(false);$('spin-toggle').disabled=reduce.matches});
$('spin-toggle').disabled=reduce.matches;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;spin(false);$('loading-text').textContent='Graphics paused. Waiting for the device…';$('loading').hidden=false});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;if(loaded)$('loading').hidden=true;request()});
new ResizeObserver(()=>resize()).observe(stage);window.addEventListener('orientationchange',()=>{pointer.clear();pinchDistance=0;requestAnimationFrame(resize)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){spin(false);pointer.clear()}else request()});
function measure(g){
 let meshes=0,tris=0,vertices=0;const materials=new Set(),textures=new Set();
 g.traverse(o=>{
   if(!o.isMesh)return;
   meshes++;const n=o.geometry.index?.count??o.geometry.attributes.position?.count??0;tris+=n/3;vertices+=o.geometry.attributes.position.count;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
     materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
   }
   o.castShadow=true;o.receiveShadow=true;
 });
 const mapAudit={baseSRGB:0,baseWrongColor:0,dataLinear:0,dataWrongColor:0,imageReady:0,imageMissing:0,maxDims:[0,0]};
 for(const m of materials){
   if(m.map){if(m.map.colorSpace===T.SRGBColorSpace)mapAudit.baseSRGB++;else mapAudit.baseWrongColor++}
   for(const key of ['normalMap','roughnessMap','metalnessMap','aoMap'])if(m[key]){if(m[key].colorSpace===T.NoColorSpace||m[key].colorSpace===T.LinearSRGBColorSpace)mapAudit.dataLinear++;else mapAudit.dataWrongColor++}
 }
 for(const map of textures){const im=map.image,w=im?.width??0,h=im?.height??0;if(w>0&&h>0){mapAudit.imageReady++;mapAudit.maxDims[0]=Math.max(mapAudit.maxDims[0],w);mapAudit.maxDims[1]=Math.max(mapAudit.maxDims[1],h)}else mapAudit.imageMissing++}
 return {meshes,triangles:Math.round(tris),vertices,materials:materials.size,textures:textures.size,mapAudit}
}
async function init(){
 resize();setMode('model');loadSky();loadFloor();
 try{
  const manager=new T.LoadingManager();
  manager.onProgress=(_,done,total)=>{$('loading-text').textContent='Preparing model and surfaces · '+done+' / '+total};
  const loader=new GLTFLoader(manager);
  const config=await fetch('./assets/model.json').then(r=>r.ok?r.json():{file:'marshal.glb'}).catch(()=>({file:'marshal.glb'}));
  const file=config.file==='marshal.gltf'?'marshal.gltf':'marshal.glb';
  let timer;
  const gltf=await Promise.race([
   loader.loadAsync('./assets/'+file,p=>{if(p.total>0){const pct=Math.floor(100*p.loaded/p.total);$('loading-text').textContent=pct>=100?'Preparing surfaces and geometry…':'Loading Marshal geometry · '+pct+'%'}}),
   new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Model transfer timed out')),150000))
  ]).finally(()=>clearTimeout(timer));
  model=gltf.scene;rig.add(model);rig.updateMatrixWorld(true);
  const raw=new T.Box3().setFromObject(model);const rawSize=raw.getSize(new T.Vector3());
  if(!Number.isFinite(rawSize.y)||rawSize.y<=.1)throw Error('Asset bounds are invalid');
  raw.getCenter(center);model.position.x-=center.x;model.position.y-=raw.min.y;model.position.z-=center.z;
  rig.updateMatrixWorld(true);bounds=new T.Box3().setFromObject(model);bounds.getCenter(center);
  const size=bounds.getSize(new T.Vector3());modelH=size.y;modelWidth=Math.max(size.x,size.z);
  model.traverse(o=>{
   if(!o.isMesh)return;
   const n=o.name.toLowerCase(), materialName=(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name??'').join(' ').toLowerCase();
   if(/(?:grimoire|book[_ -]?cover|codex|atlascover)/.test(n+' '+materialName)&&!details.book){o.geometry.computeBoundingBox();details.book=o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld)}
   if((/^(?:head|face|marshal[_ -]?face)(?:_|$)/.test(n)||/ashen skin/.test(materialName))&&!details.head){o.geometry.computeBoundingBox();details.head=o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld)}
  });
  const stats=measure(model);renderer.shadowMap.needsUpdate=true;
  $('metrics').textContent=Math.round(stats.triangles).toLocaleString()+' triangles · '+stats.materials+' materials';
  loaded=true;$('loading').hidden=true;selectedView('hero');
  request();
  window.__marshalAudit=()=>({
   loaded,spin:spinning,view:activeView,yaw,pitch,zoom,mode:gallery.dataset.mode,projection,dimensions:{x:size.x,y:size.y,z:size.z},stats,
   textures:stats.textures,environmentReady:!!sky,floorReady:!!webglStats.floorReady,gpuTextureCount:renderer.info.memory.textures,meshDraws:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,webglErrors:webglStats.errors.slice(),renders:webglStats.renders,viewport:webglStats.lastSize,
   conceptLoaded:$('concept').querySelector('img').naturalWidth>0
  });
 }catch(e){console.error(e);error('Unable to load the actual 3D model. Please reload when the model package is ready.')}
}
init();
