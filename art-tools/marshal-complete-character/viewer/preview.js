import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js';
import * as P from './poses.js';
import * as A from './assembly.js';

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
let renderer,model,bounds,modelH=1.85,modelWidth=1.45,center=new T.Vector3(0,.925,0),details={},sky=null;
const route=new URLSearchParams(location.search),lightQuality=route.get('quality')==='light',requestedModel=route.get('model')==='v8'?'a':'b';
let expectedRig=null,baselineDisplay=null,candidates=[],current=null,poseID='neutral',poseState=null,wantBones=false,loadSerial=0,activeCandidate=requestedModel;
let fallbackReason=null,slowTimer=null,firstRenderReady=false;
const cache=new Map();
let loaded=false,lost=false,spinning=false,frame=0,prev=0,moon=false,formLight=false;
let yaw=rad(-28),pitch=rad(8),zoom=1,activeView='hero',width=0,height=0;
const pointer=new Map();
let pinchDistance=0;
const preset={
 hero:{name:'THREE QUARTER',yaw:-31,pitch:6,look:.50,scale:1},
 front:{name:'FRONT ELEVATION',yaw:0,pitch:0,look:.50,scale:1,orthographic:true},
 side:{name:'SIDE ELEVATION',yaw:90,pitch:0,look:.50,scale:1,orthographic:true},
 back:{name:'REAR ELEVATION',yaw:180,pitch:0,look:.50,scale:1,orthographic:true},
 iso:{name:'ISOMETRIC · 35.26°',yaw:-45,pitch:35.2643897,look:.47,scale:1.04,orthographic:true},
 game:{name:'GAME SCALE · 100% ZOOM',yaw:-45,pitch:35.2643897,look:1/1.85,scale:1,orthographic:true,gameScale:true},
 face:{name:'FACE DETAIL',yaw:-13,pitch:2,look:.91,scale:.26}
};
let currentTarget=center.clone(),lookHeight=.5,viewScale=1,projection='perspective',gameScaleMode=false,lastSpan=0;
const target=new T.Vector3(),offset=new T.Vector3(),cylindrical=new T.Spherical();
const mix=(v,a,b)=>Math.max(a,Math.min(b,v));
const error=(message)=>{$('loading').hidden=true;$('error').hidden=false;$('error-text').textContent=message};
const webglStats={errors:[],lastSize:null,renders:0};
function liveURL(id=activeCandidate,quality=lightQuality){const u=new URL(location.href);u.search='';u.hash='';if(id==='a')u.searchParams.set('model','v8');if(quality)u.searchParams.set('quality','light');return u.href;}
function showFallback(reason,message){
 fallbackReason=reason;$('loading').hidden=true;$('error').hidden=true;$('fallback').hidden=false;
 const source=activeCandidate==='a'?'./assets/v8-final-render.png':'./assets/v9-final-render.png';$('fallback-image').src=source;
 $('fallback-image').alt='Actual corrected '+(activeCandidate==='a'?'V8':'V9')+' Blender render, not live 3D';$('fallback-full').href=source;
 $('fallback-reason').textContent=message;$('fallback-retry').href=liveURL();$('fallback-light').href=liveURL(activeCandidate,true);$('fallback-light').textContent=lightQuality?'Retry light 3D':'Light 3D';$('fallback-v8').href=liveURL('a',lightQuality);$('fallback-v8').textContent=activeCandidate==='a'?'Retry V8':'V8 instead';
 $('stage-live-label').textContent='STATIC RENDER';syncButtons();
}
function clearFallback(){fallbackReason=null;$('fallback').hidden=true;$('stage-live-label').textContent=lightQuality?'LIGHT 3D · SAME MESH':'REAL SKINNED 3D';syncButtons();}
function fallbackState(){return {active:!$('fallback').hidden,reason:fallbackReason,quality:lightQuality?'light':'high',firstRenderReady,lost,poster:$('fallback-image').getAttribute('src'),posterReady:$('fallback-image').naturalWidth>0,retry:$('fallback-retry').href,light:$('fallback-light').href,v8:$('fallback-v8').href};}
window.__marshalFallbackAudit=fallbackState;
$('fallback-retry').href=liveURL();$('fallback-light').href=liveURL(activeCandidate,true);$('fallback-v8').href=liveURL('a',lightQuality);

try{
 renderer=new T.WebGLRenderer({canvas,antialias:!lightQuality,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.02;
 renderer.shadowMap.enabled=!lightQuality;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.setClearColor(0x101716,0);
}catch(e){lost=true;showFallback('unavailable','Live WebGL could not start on this device. This is an actual still render, not the interactive model.');throw e}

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
function setLighting(mode){
 moon=mode==='moon';formLight=mode==='form';
 $('light-toggle').setAttribute('aria-pressed',String(moon));$('light-toggle').textContent=moon?'Studio light':'Moonlight';
 $('form-light').setAttribute('aria-pressed',String(formLight));$('form-light').textContent=formLight?'Studio light':'Form light';
 key.color.set(moon?0xa0c7ff:0xffce98);key.intensity=moon?1.55:2.55;
 hemi.color.set(moon?0x9eaad5:0xd6cfbf);hemi.groundColor.set(moon?0x302b31:0x594638);hemi.intensity=moon?.78:1.25;
 fill.color.set(moon?0xb5c9e8:0xe8e3d6);fill.intensity=moon?.85:1.05;rim.intensity=moon?2.0:2.35;rim.color.set(moon?0xffa353:0xffbe7d);
 back.color.set(moon?0x8cacda:0xb0c1cc);back.intensity=moon?1.9:.65;scene.environmentIntensity=moon?.42:.57;
 renderer.toneMappingExposure=moon?.90:1.02;
 if(formLight){
  // Neutral, shared photographic lighting only. The exact candidate textures/materials stay untouched.
  key.color.set(0xf0f4ff);key.intensity=4.0;
  hemi.color.set(0xf0f3ff);hemi.groundColor.set(0xc7c7c7);hemi.intensity=2.8;
  fill.color.set(0xffffff);fill.intensity=3.2;rim.color.set(0xe3eef7);rim.intensity=3.0;
  back.color.set(0xe1e9ff);back.intensity=1.4;scene.environmentIntensity=.85;
  renderer.toneMappingExposure=1.35;
 }
 renderer.shadowMap.needsUpdate=true;
 request()
}
function selectedView(id){
 const p=preset[id]; if(!p)return;
 activeView=id;yaw=rad(p.yaw);pitch=rad(p.pitch);zoom=1;lookHeight=p.look;viewScale=p.scale;projection=p.orthographic?'ortho':'perspective';gameScaleMode=!!p.gameScale;
 scene.fog.near=gameScaleMode?32:5.2;scene.fog.far=gameScaleMode?86:11.5;
 // Keep the model framing matched between candidates, not auto-zoomed per pose.
 currentTarget=center.clone();currentTarget.y=modelH*lookHeight;
 if(id==='face'&&current?.rig.bones.head){currentTarget.copy(current.rig.bones.head.getWorldPosition(new T.Vector3()));currentTarget.y+=.105}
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
 // Match Iron Arena isoFrame default unpaired 100% scale (world meters), not pretend this is the live arena.
 const span=(gameScaleMode?2*Math.max(6.8,4.8/aspect):Math.max(baseSpan,horizontalSpan/aspect))/zoom;lastSpan=span;
 const radius=gameScaleMode?Math.max(18,5.25+span/2*Math.cos(pitch)/Math.max(.12,Math.sin(pitch))):span/(2*Math.tan(rad(camera.fov/2)));
 cylindrical.set(Math.max(.28,radius),Math.PI/2-pitch,yaw);offset.setFromSpherical(cylindrical);
 const eye=projection==='ortho'?ortho:camera;
 eye.position.copy(currentTarget).add(offset);
 if(projection==='ortho'){
   eye.left=-span*aspect/2;eye.right=span*aspect/2;eye.top=span/2;eye.bottom=-span/2;eye.far=gameScaleMode?122:40;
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
 const maxDpr=lightQuality?1:Math.min(2,Math.sqrt(1900000/(w*h)));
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
  if(loaded&&!lost&&!gl.isContextLost()&&err===gl.NO_ERROR){firstRenderReady=true;clearTimeout(slowTimer);if(fallbackReason)clearFallback();}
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
$('light-toggle').onclick=()=>setLighting(moon?'studio':'moon');$('form-light').onclick=()=>setLighting(formLight?'studio':'form');$('spin-toggle').onclick=()=>spin(!spinning);
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>{spin(false);selectedView(b.dataset.view)});
document.querySelectorAll('button[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
reduce.addEventListener('change',()=>{if(reduce.matches)spin(false);$('spin-toggle').disabled=reduce.matches});
$('spin-toggle').disabled=reduce.matches;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;firstRenderReady=false;cancelAnimationFrame(frame);frame=0;spin(false);showFallback('context-lost','Live graphics stopped on this device. Retry 3D, try lighter rendering, or switch to V8.');});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;renderer.shadowMap.needsUpdate=true;request()});
new ResizeObserver(()=>resize()).observe(stage);window.addEventListener('orientationchange',()=>{pointer.clear();pinchDistance=0;requestAnimationFrame(resize)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){spin(false);pointer.clear()}else request()});
function measure(g){
 let meshes=0,tris=0,vertices=0,skinnedMeshes=0,skinnedVertices=0;const materials=new Set(),textures=new Set(),bones=new Set();
 g.traverse(o=>{
   if(!o.isMesh)return;
   meshes++;if(o.isSkinnedMesh){skinnedMeshes++;if(!o.geometry.attributes.skinIndex||!o.geometry.attributes.skinWeight)throw Error('Missing attributes on skinned mesh');skinnedVertices+=o.geometry.attributes.position.count;for(const b of o.skeleton.bones)bones.add(b)}const n=o.geometry.index?.count??o.geometry.attributes.position?.count??0;tris+=n/3;vertices+=o.geometry.attributes.position.count;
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
 return {meshes,triangles:Math.round(tris),vertices,skinnedMeshes,skinnedVertices,bones:bones.size,materials:materials.size,textures:textures.size,mapAudit}
}

function syncButtons(){
 document.querySelectorAll('[data-candidate]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.candidate===activeCandidate)));
 document.querySelectorAll('[data-pose]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.pose===poseID));b.disabled=!loaded||lost||!!fallbackReason||!!current?.rig.missing.length});
 $('rig-toggle').disabled=!loaded||lost||!!fallbackReason;
 document.querySelectorAll('button[data-module]').forEach(b=>b.disabled=!loaded||lost||!!fallbackReason);$('reset-outfit').disabled=!loaded||lost||!!fallbackReason;
 document.querySelectorAll('button[data-view],#zoom-in,#zoom-out,#reset-camera,#form-light,#light-toggle').forEach(b=>b.disabled=lost||!!fallbackReason);$('spin-toggle').disabled=reduce.matches||lost||!!fallbackReason;
}
function showModules(){
 const clothing=$('module-tabs'),armor=$('armor-tabs'),appearance=$('appearance-tabs');clothing.replaceChildren();armor.replaceChildren();appearance.replaceChildren();
 $('armor-layer-group').hidden=true;$('garment-layer-group').hidden=true;$('appearance-layer-group').hidden=true;$('reset-outfit').hidden=true;
 if(!current?.assembly?.modules.size){$('module-detail').textContent='Opaque body reference · no exterior modules';return;}
 $('module-detail').textContent=current.assembly.mantleFit?'Cloak adapts to torso/shoulders':'Toggle groups independently';$('reset-outfit').hidden=false;
 for(const m of current.assembly.modules.values()){
  const container=m.kind==='armor'?armor:m.kind==='appearance'?appearance:clothing;$(m.kind==='armor'?'armor-layer-group':m.kind==='appearance'?'appearance-layer-group':'garment-layer-group').hidden=false;
  const button=document.createElement('button');button.dataset.module=m.id;button.textContent=m.label;button.setAttribute('aria-pressed',String(m.visible));
  button.onclick=()=>{const visible=!m.visible;if(!A.setModule(current.assembly,m.id,visible))return;button.setAttribute('aria-pressed',String(visible));refreshPose(poseID);};container.append(button);
 }
}
$('reset-outfit').onclick=()=>{
 if(!loaded||!current?.assembly)return;
 for(const m of current.assembly.modules.values())A.setModule(current.assembly,m.id,true);
 showModules();refreshPose(poseID);
};
function refreshPose(id){
 if(!current||!loaded)return;
 const c=current;
 poseID=id;
 c.wrapper.position.copy(c.baseOffset);
 A.applyCloakPoseMorph(c.assembly,id);
 poseState=P.applyDiagnosticPose(c.rig,id);
 const sample=P.snapshot(c.rig);
 poseState.sampledVertices=sample.length;
 poseState.maxSampleDisplacement=P.displacement(sample,c.restSample);
 const grouped=P.snapshotGroups(c.rig,c.assembly.modules.values());poseState.moduleDisplacement=Object.fromEntries(Object.entries(grouped).map(([id,sample])=>[id,P.displacement(sample,c.moduleRest[id])]));
 // Ground the actual body/boots/sabatons, never an overhanging cape or hair tip.
 const support=new Set([...c.assembly.protectedMeshes,...c.assembly.clothedMeshes,...(c.assembly.modules.get('boots')?.meshes??[]),...(c.assembly.modules.get('armor-lower')?.meshes??[])]);
 bounds=P.actualBounds(c.rig,o=>support.has(o));
 c.wrapper.position.y-=bounds.min.y;
 c.wrapper.updateWorldMatrix(true,true);
 bounds=P.actualBounds(c.rig,o=>support.has(o));
 poseState.floorMin=bounds.min.y;poseState.visibleFloorMin=P.actualBounds(c.rig).min.y;
 if(c.helper)c.helper.updateMatrixWorld(true);
 if(activeView==='face'){currentTarget.copy(c.rig.bones.head.getWorldPosition(new T.Vector3()));currentTarget.y+=.105}
 $('pose-detail').textContent=poseState.description+' · R elbow '+poseState.elbows[1]+'°'+(A.cloakPoseMorphStatus(c.assembly)?.activeNoOp?' · cloak base shape':'');
 syncButtons();renderer.shadowMap.needsUpdate=true;request();
}
function toggleBones(next){
 wantBones=next;
 if(current?.helper)current.helper.visible=next;
 $('rig-toggle').setAttribute('aria-pressed',String(next));
 $('rig-toggle').textContent=next?'Hide bones':'Show bones';
 request();
}
function showError(msg){
 loaded=false;clearTimeout(slowTimer);if(fallbackReason==='slow')clearFallback();syncButtons();
 error(msg);
 $('metrics').textContent='Candidate not loaded';$('rig-metrics').textContent='No rig inspected';
}
async function loadCandidate(id){
 const info=candidates.find(x=>x.id===id);
 if(!info)return;
 const serial=++loadSerial;
 activeCandidate=id;loaded=false;firstRenderReady=false;clearTimeout(slowTimer);clearFallback();spin(false);pointer.clear();
 slowTimer=setTimeout(()=>{if(serial===loadSerial&&!firstRenderReady&&!fallbackReason)showFallback('slow','Live 3D is still preparing a large model. You may wait, retry with lighter rendering, or view V8.');},25000);
 if(current){current.wrapper.visible=false;if(current.helper)current.helper.visible=false;}
 $('error').hidden=true;$('loading').hidden=false;$('loading-text').textContent='Loading '+info.label+'…';
 $('candidate-description').textContent=info.description+' · matched original B2 display scale'+(lightQuality?' · Light 3D (shadows off)':'');
 syncButtons();
 try{
   let c=cache.get(id);
   if(!c){
     if(!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(glb|gltf)$/.test(info.file))throw Error('Invalid local asset path');
     const loader=new GLTFLoader();
     let timer;
     const gltf=await Promise.race([
       loader.loadAsync('./assets/'+info.file,e=>{if(serial===loadSerial&&e.total>0){const pct=Math.min(100,Math.round(100*e.loaded/e.total));$('loading-text').textContent=pct===100?'Preparing '+info.label+' geometry and textures…':'Loading '+info.label+' · '+pct+'%';}}),
       new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Asset transfer timed out. Try the smaller clothing or body reference.')),240000))
     ]).finally(()=>clearTimeout(timer));
     const wrapper=new T.Group();wrapper.name='Candidate '+id;wrapper.add(gltf.scene);rig.add(wrapper);
     wrapper.visible=false;
     const rigData=P.collect(gltf.scene,info.boneAliases);
     if(!rigData.skins.length){rig.remove(wrapper);throw Error('This asset contains no real skinned body mesh');}
     if(rigData.missing.length){rig.remove(wrapper);throw Error('Rig lacks diagnostic joints: '+rigData.missing.join(', '));}
     const assembly=A.validateAssembly(gltf.scene,info,rigData,expectedRig);
     // Normalize both displays against the same opaque reference body, not against garment extents.
     const raw=P.actualBounds(rigData,o=>assembly.protectedMeshes.has(o)),size=raw.getSize(new T.Vector3());
     if(!Number.isFinite(size.y)||size.y<.1||!baselineDisplay)throw Error('Invalid body bounds or reference scale');
     // Both V8 and aged V9 use the exact original V8/B2 reference bounds, not their individually sculpted head extents.
     const refMin=new T.Vector3(...baselineDisplay.min),refMax=new T.Vector3(...baselineDisplay.max),mid=refMin.clone().add(refMax).multiplyScalar(.5),scale=baselineDisplay.targetStature/(refMax.y-refMin.y);
     wrapper.scale.setScalar(scale);wrapper.position.set(-mid.x*scale,-refMin.y*scale,-mid.z*scale);
     wrapper.updateWorldMatrix(true,true);
     // Avoid skinned-mesh bind-pose frustum culling for extreme diagnostic poses.
     gltf.scene.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
     const stats=measure(gltf.scene);
     const helper=new T.SkeletonHelper(gltf.scene);
     helper.material.depthTest=false;helper.material.depthWrite=false;helper.material.transparent=true;helper.material.opacity=.9;
     helper.renderOrder=100;helper.visible=false;scene.add(helper);
     const moduleRest=P.snapshotGroups(rigData,assembly.modules.values());
     A.syncCoverage(assembly);
     c={id,info,wrapper,root:gltf.scene,rig:rigData,assembly,moduleRest,stats,sourceSize:size,scale,baseOffset:wrapper.position.clone(),restSample:P.snapshot(rigData),helper};
     cache.set(id,c);
   }
   if(serial!==loadSerial)return;
   current=c;model=c.root;loaded=true;c.wrapper.visible=true;
   c.helper.visible=wantBones;
   $('metrics').textContent=c.stats.triangles.toLocaleString()+' triangles · '+c.sourceSize.y.toFixed(3)+' m source stature';
   $('rig-metrics').textContent=c.stats.bones+' bones · '+c.stats.skinnedMeshes+' skinned mesh'+(c.stats.skinnedMeshes===1?'':'es');
   $('loading').hidden=true;
   showModules();refreshPose(poseID);
   if(activeView==='face')selectedView('face');
   request();
 }catch(e){if(serial===loadSerial){console.error(e);showError('Candidate unavailable or rig validation failed. '+String(e.message??e));}}
}
document.querySelectorAll('[data-candidate]').forEach(b=>b.onclick=()=>{if(lost||fallbackReason)location.replace(liveURL(b.dataset.candidate));else loadCandidate(b.dataset.candidate)});
document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>refreshPose(b.dataset.pose));
$('rig-toggle').onclick=()=>toggleBones(!wantBones);
$('retry').onclick=()=>loadCandidate(activeCandidate);
window.__marshalAudit=()=>({
 loaded,activeCandidate,fallback:fallbackState(),pose:poseState,poseID,showBones:wantBones,lightMode:moon?'moon':formLight?'form':'studio',spin:spinning,view:activeView,yaw,pitch,zoom,mode:gallery.dataset.mode,projection,gameScaleMode,viewSpan:lastSpan,
 dimensions:current?{x:current.sourceSize.x,y:current.sourceSize.y,z:current.sourceSize.z}:null,displayStature:modelH,displayScale:current?.scale,referenceDisplayScale:'exact V8/B2 source',stats:current?.stats,
 modules:A.moduleStatus(current?.assembly),mantleFit:A.mantleFitStatus(current?.assembly),cloakPoseMorphs:A.cloakPoseMorphStatus(current?.assembly),coverage:current?.assembly?.coverage,sharedRig:current?{bones:current.assembly.sharedBoneCount,skins:current.assembly.skinnedMeshesChecked,maxInverseDiff:current.assembly.maxInverseDiff,maxRestDiff:current.assembly.maxRestDiff,maxBaselineInverseDiff:current.assembly.maxBaselineInverseDiff,maskRequired:current.assembly.maskRequired,protectedMeshes:[...current.assembly.protectedMeshes].map(o=>({name:o.name,visible:o.visible})),clothedMeshes:[...current.assembly.clothedMeshes].map(o=>({name:o.name,visible:o.visible})),alwaysVisibleMeshes:[...current.assembly.alwaysVisibleMeshes].map(o=>({name:o.name,visible:o.visible}))}:null,
 missingBones:current?.rig.missing,environmentReady:!!sky,floorReady:!!webglStats.floorReady,
 gpuTextureCount:renderer.info.memory.textures,meshDraws:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,
 webglErrors:webglStats.errors.slice(),renders:webglStats.renders,viewport:webglStats.lastSize,conceptLoaded:$('concept').querySelector('img').naturalWidth>0
});
async function init(){
 resize();setMode('model');loadSky();loadFloor();syncButtons();
 try{
   const cfg=await fetch('./assets/candidates.json').then(r=>{if(!r.ok)throw Error('Candidate manifest not available');return r.json()});
   candidates=cfg.candidates;
   [expectedRig,baselineDisplay]=await Promise.all([fetch('./assets/baseline-rig.json').then(r=>{if(!r.ok)throw Error('Selected B2 rig signature unavailable');return r.json()}),fetch('./assets/baseline-display.json').then(r=>{if(!r.ok)throw Error('Original B2 display scale unavailable');return r.json()})]);
   if(!Array.isArray(candidates)||!candidates.length)throw Error('No candidate assets');
   selectedView('hero');
   await loadCandidate(candidates.find(c=>c.id===requestedModel)?.id??candidates[0].id);
 }catch(e){showError(String(e.message??e))}
}
init();
