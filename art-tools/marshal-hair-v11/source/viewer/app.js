import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('canvas'),status=$('status'),fallback=$('fallback');
const views={hero:[.55,.02],front:[0,.02],side:[Math.PI/2,.02],back:[Math.PI,.02],iso:[Math.PI/4,.58]};
const viewLabels={hero:'3/4',front:'Front',side:'Profile',back:'Back',iso:'Isometric',custom:'Orbit'};
const lightLabels={studio:'Studio',edge:'Crosslight',moon:'Moonlight'};
const params=new URLSearchParams(location.search);
let manifest,entries=[],renderer,scene,camera,model=null,active=null,target=new T.Vector3(),span=.328;
let az=.55,el=.02,zoom=1,view='hero',lighting='studio',generation=0,busy=false,paused=false,loadTimer,drawn=false;
let lightRig,hemisphere,key,fill,rim,pixelMode=params.get('quality')==='light'?'light':'high',metrics=null,failReason=null,posterView='hero';
const errors=[];
const setStatus=s=>status.textContent=s;
const candidateAvailable=e=>!!(e&&e.id&&e.label&&e.file&&e.posters&&(e.posters.hero||e.posters.front));
function configureButtons(){
 const a=entries[0],b=entries[1];$('baseline').textContent=a?.label||'V10 · Previous hair';
 $('candidate').textContent=b?.label||'New groom not available';
 $('baseline').disabled=busy||!a;$('candidate').disabled=busy||!b;
 for(const [button,entry] of [[$('baseline'),a],[$('candidate'),b]])button.setAttribute('aria-pressed',entry?.id===active?.id?'true':'false');
}
function updateLabel(){
 $('view-label').textContent=(viewLabels[view]||'Orbit')+' · '+lightLabels[lighting];
 $('zoom').textContent=Math.round(zoom*100)+'%';
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view?'true':'false');
 for(const b of document.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',b.dataset.light===lighting?'true':'false');
 if(!fallback.hidden)setPoster();
}
function versioned(file,entry){const u=new URL(file,location.href);if(entry?.sha256)u.searchParams.set('asset',entry.sha256.slice(0,16));return u.href}
function setPoster(){
 if(!active)return;
 const posters=active.posters||{};
 posterView=posters[view]?view:posters.hero?'hero':'front';
 const src=posters[posterView];if(src){const u=versioned(src,active);if($('poster').src!==u)$('poster').src=u;}
 $('poster').alt='Actual Blender render of '+active.label;
 $('fallback-caption').textContent='Static actual model render · '+(viewLabels[posterView]||'3/4')+' · baked lighting';
}
function showPoster(reason,message){
 failReason=reason;setPoster();fallback.hidden=false;setStatus(message);
}
function clearPoster(){
 failReason=null;fallback.hidden=true;setStatus('REAL 3D · DRAG TO ORBIT'+(pixelMode==='light'?' · LIGHT':''));
}
function disposeModel(root){
 if(!root)return;
 const geometry=new Set(),materials=new Set(),tex=new Set(),skeletons=new Set();
 root.traverse(o=>{
  if(o.geometry)geometry.add(o.geometry);
  if(o.skeleton)skeletons.add(o.skeleton);
  for(const m of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)tex.add(value)}
 });
 for(const s of skeletons)s.dispose();
 for(const g of geometry)g.dispose();for(const m of materials)m.dispose();
 for(const t of tex){t.dispose();if(t.image&&typeof t.image.close==='function')t.image.close()}
}
function orbit(){
 if(!camera)return;
 // Framing reference is fixed for both versions. Keep width safe on tall devices.
 let dist=span*2.6/zoom*Math.max(1,.70/Math.max(.2,camera.aspect));
 camera.position.set(target.x+Math.sin(az)*Math.cos(el)*dist,target.y+Math.sin(el)*dist,target.z+Math.cos(az)*Math.cos(el)*dist);
 camera.lookAt(target);render();
}
function resize(){
 if(!renderer||!camera)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(w<1||h<1)return;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();orbit();
}
function render(){
 if(!renderer||!model||busy||paused||renderer.getContext().isContextLost())return;
 try{
  renderer.render(scene,camera);const ec=renderer.getContext().getError();
  if(ec!==renderer.getContext().NO_ERROR)throw Error('WebGL error '+ec);
  drawn=true;if(!fallback.hidden)clearPoster();
 }catch(e){errors.push(String(e));showPoster('render-error','3D rendering unavailable · actual model still')}
}
function light(col,int,xyz){const l=new T.DirectionalLight(col,int);l.position.set(...xyz);lightRig.add(l);return l}
function applyLights(){
 if(!scene)return;
 if(lighting==='studio'){
  scene.background.set(0x282c30);hemisphere.color.set(0xcfd8e7);hemisphere.groundColor.set(0x746358);hemisphere.intensity=1.5;
  key.color.set(0xffead7);key.intensity=3;key.position.set(3,5,6);fill.color.set(0xc9d8ff);fill.intensity=1.6;fill.position.set(-4,2,2);rim.color.set(0xf6e9db);rim.intensity=2;rim.position.set(-2,3,-4);
 }else if(lighting==='edge'){
  scene.background.set(0x22252b);hemisphere.color.set(0xcfd8e7);hemisphere.groundColor.set(0x5b4b3d);hemisphere.intensity=1.1;
  key.color.set(0xffe5bf);key.intensity=2.8;key.position.set(5,3,-1);fill.color.set(0xbecde4);fill.intensity=.7;fill.position.set(-4,2,5);rim.color.set(0xf5e4d3);rim.intensity=3.5;rim.position.set(-2,3,-5);
 }else{
  scene.background.set(0x101722);hemisphere.color.set(0x9dc3f3);hemisphere.groundColor.set(0x343d52);hemisphere.intensity=.8;
  key.color.set(0x9dcaff);key.intensity=2.3;key.position.set(3,5,6);fill.color.set(0x6578b0);fill.intensity=.8;fill.position.set(-4,2,2);rim.color.set(0xffd7a5);rim.intensity=2.2;rim.position.set(-2,3,-4);
 }
 render();
}
function setupRenderer(){
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:pixelMode==='light'?'low-power':'high-performance',preserveDrawingBuffer:false});
  renderer.setPixelRatio(pixelMode==='light'?1:Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  scene=new T.Scene();scene.background=new T.Color(0x282c30);camera=new T.PerspectiveCamera(37,1,.001,100);
  lightRig=new T.Group();scene.add(lightRig);hemisphere=new T.HemisphereLight(0xcfd8e7,0x746358,1.5);lightRig.add(hemisphere);
  key=light(0xffead7,3,[3,5,6]);fill=light(0xc9d8ff,1.6,[-4,2,2]);rim=light(0xf6e9db,2,[-2,3,-4]);applyLights();resize();
  return true;
 }catch(e){errors.push(String(e));renderer=null;showPoster('renderer','3D unavailable · actual model still');return false}
}
async function select(entry){
 if(!entry||busy)return;
 const token=++generation;active=entry;busy=true;drawn=false;metrics=null;
 configureButtons();setPoster();$('metrics').textContent='Loading '+entry.label+'…';setStatus('Loading '+entry.label+'…');
 if(model){scene?.remove(model);disposeModel(model);model=null}
 if(!renderer&&!setupRenderer()){busy=false;configureButtons();$('metrics').textContent='Static actual model render';return}
 if(paused||renderer.getContext().isContextLost()){busy=false;configureButtons();showPoster('context-lost','Graphics paused · actual model still');return}
 clearTimeout(loadTimer);
 // Show poster immediately while loading but do not mislabel it as the rendered view.
 showPoster('loading','Loading '+entry.label+'…');
 loadTimer=setTimeout(()=>{if(busy&&token===generation)showPoster('slow','3D loading slowly · actual model still')},25000);
 try{
  const gltf=await new GLTFLoader().loadAsync(versioned(entry.file,entry));
  if(token!==generation){disposeModel(gltf.scene);return}
  if(!gltf.scene)throw Error('Missing model scene');
  model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);
  const bbox=new T.Box3().setFromObject(model),size=bbox.getSize(new T.Vector3());
  if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid model bounds');
  let tris=0,meshes=0,skinMeshes=0,maskMeshes=0,anisotropic=0;const directionalMaterials=[];
  model.traverse(o=>{if(o.isMesh){meshes++;if(o.isSkinnedMesh)skinMeshes++;
   const g=o.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m?.alphaTest>0)maskMeshes++;if(m?.anisotropy>0){anisotropic++;directionalMaterials.push({name:o.name,material:m.name,strength:m.anisotropy,rotation:m.anisotropyRotation,flow:!!m.anisotropyMap,normal:!!m.normalMap,tangents:!!g.attributes.tangent,uv:!!g.attributes.uv,alphaTest:m.alphaTest,transparent:m.transparent,depthWrite:m.depthWrite});}}
  }});
  metrics={meshes,triangles:Math.round(tris),skinMeshes,maskMeshes,anisotropic,directionalMaterials,bounds:{min:bbox.min.toArray(),max:bbox.max.toArray()}};
  $('metrics').textContent=entry.label+' · '+meshes+' primitives · '+metrics.triangles.toLocaleString()+' triangles · standalone head';
  clearTimeout(loadTimer);busy=false;configureButtons();if(paused||renderer.getContext().isContextLost())showPoster('context-lost','Graphics paused · actual model still');else{setStatus('Rendering '+entry.label+'…');orbit()}
 }catch(e){if(token!==generation)return;clearTimeout(loadTimer);busy=false;configureButtons();errors.push(String(e));showPoster('load-error','3D loading failed · actual model still');$('metrics').textContent=entry.label+' · static actual model render'}
}
async function init(){
 try{
  const res=await fetch('assets/review.json',{cache:'no-cache'});if(!res.ok)throw Error('Review config unavailable');manifest=await res.json();
  if(!candidateAvailable(manifest.baseline))throw Error('Baseline configuration missing');
  entries=[manifest.baseline];if(candidateAvailable(manifest.candidate))entries.push(manifest.candidate);
  if(manifest.framing&&Array.isArray(manifest.framing.target)&&manifest.framing.target.length===3&&manifest.framing.target.every(Number.isFinite)&&Number.isFinite(manifest.framing.span)&&manifest.framing.span>0){target.fromArray(manifest.framing.target);span=manifest.framing.span}else throw Error('Shared camera framing missing');
  const requested=params.get('model')||manifest.default||entries[0].id;
  if(params.has('view')&&views[params.get('view')]){view=params.get('view');[az,el]=views[view]}else if(params.get('view')==='custom')view='custom';
  if(params.has('az')&&Number.isFinite(Number(params.get('az'))))az=Number(params.get('az'));
  if(params.has('el')&&Number.isFinite(Number(params.get('el'))))el=T.MathUtils.clamp(Number(params.get('el')),-1.2,1.2);
  if(params.has('zoom')&&Number.isFinite(Number(params.get('zoom'))))zoom=T.MathUtils.clamp(Number(params.get('zoom')),.65,2.7);
  if(lightLabels[params.get('light')])lighting=params.get('light');
  updateLabel();
  await select(entries.find(e=>e.id===requested)||entries[0]);
 }catch(e){errors.push(String(e));setStatus('Review configuration unavailable');$('metrics').textContent='Unable to open review';fallback.hidden=false}
}
$('baseline').onclick=()=>{if(entries[0]&&active?.id!==entries[0].id)select(entries[0])};
$('candidate').onclick=()=>{if(entries[1]&&active?.id!==entries[1].id)select(entries[1])};
function retry(mode){const q=new URLSearchParams();q.set('model',active?.id||'v10');q.set('view',view);q.set('az',az);q.set('el',el);q.set('zoom',zoom);q.set('light',lighting);if(mode==='light')q.set('quality','light');location.search=q.toString()}
$('retry').onclick=()=>retry(pixelMode);$('light3d').onclick=()=>retry('light');
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;[az,el]=views[view];updateLabel();orbit()};
for(const b of document.querySelectorAll('[data-light]'))b.onclick=()=>{lighting=b.dataset.light;updateLabel();applyLights()};
function adjustZoom(f){zoom=T.MathUtils.clamp(zoom*f,.65,2.7);updateLabel();orbit()}
$('zoomin').onclick=()=>adjustZoom(1.15);$('zoomout').onclick=()=>adjustZoom(1/1.15);
$('reset').onclick=()=>{view='hero';[az,el]=views.hero;zoom=1;lighting='studio';updateLabel();applyLights();orbit()};
const pointers=new Map();
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])});
canvas.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;const before=pointers.get(e.pointerId),after=[e.clientX,e.clientY];
 if(pointers.size===2){const other=[...pointers].find(([k])=>k!==e.pointerId)?.[1];if(other){const d0=Math.hypot(before[0]-other[0],before[1]-other[1]),d1=Math.hypot(after[0]-other[0],after[1]-other[1]);if(d0>2&&d1>2)adjustZoom(d1/d0)}}
 else{az-=(after[0]-before[0])*.012;el=T.MathUtils.clamp(el+(after[1]-before[1])*.01,-1.2,1.2);view='custom';updateLabel();orbit()}
 pointers.set(e.pointerId,after);
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>pointers.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();adjustZoom(Math.exp(-e.deltaY*.001))},{passive:false});
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='+')adjustZoom(1.15);else if(e.key==='-')adjustZoom(1/1.15);else{if(e.key==='ArrowLeft')az+=.1;if(e.key==='ArrowRight')az-=.1;if(e.key==='ArrowUp')el=Math.min(el+.1,1.2);if(e.key==='ArrowDown')el=Math.max(el-.1,-1.2);view='custom';updateLabel();orbit()}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;showPoster('context-lost','Graphics paused · actual model still')});
canvas.addEventListener('webglcontextrestored',()=>{paused=false;if(model&&!busy)render();else if(!busy&&active)select(active)});
$('poster').addEventListener('error',()=>{if(!fallback.hidden)$('fallback-caption').textContent='Static render unavailable; try another model or Retry 3D.'});
new ResizeObserver(resize).observe(stage);
window.__hairReviewAudit=()=>({active:active?.id||null,candidateAvailable:entries.length>1,drawn,busy,poster:!fallback.hidden,posterView,failReason,view,lighting,zoom,az,el,framing:{target:target.toArray(),span},camera:camera?.position.toArray(),metrics,pixelMode,errors:errors.slice(),render:{pixelRatio:renderer?.getPixelRatio(),samples:renderer&&!renderer.getContext().isContextLost()?renderer.getContext().getParameter(renderer.getContext().SAMPLES):null,calls:renderer?.info.render.calls,triangles:renderer?.info.render.triangles},contextLost:renderer?.getContext().isContextLost()||false});
window.__hairReviewCapture=()=>{render();return canvas.toDataURL('image/png')};
init();
