import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {buildCustomization} from './customize.js';
import {makeFit,formatFit,storageKey,restoreFit} from './fit-transfer.js';
const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('canvas'),fallback=$('fallback');
const params=new URLSearchParams(location.search),quality=params.get('quality')==='light'?'light':'high';
const views={hero:{az:.55,el:.05,center:.50,span:1.14},front:{az:0,el:0,center:.50,span:1.12,ortho:true},side:{az:Math.PI/2,el:0,center:.50,span:1.12,ortho:true},back:{az:Math.PI,el:0,center:.50,span:1.12,ortho:true},portrait:{az:.30,el:.035,center:.91,span:.26}};
const labels={hero:'Hero',front:'Front',side:'Profile',back:'Back',portrait:'Face closeup',custom:'Orbit'};
let manifest,active,scene,renderer,camera,ortho,model,bodyWrapper,customization,customError=null,bounds,center=new T.Vector3(),height=1.85,width=1.1,depth=.5;
let view='hero',az=.55,el=.05,zoom=1,viewCenter=.50,viewSpan=1.14,useOrtho=false,loaded=false,busy=false,paused=false;
let bytesReceived=0,bytesVerified=0,hashVerified=false,chunkVerified=0,drawn=false,failReason=null,posterView='hero',metrics=null,envReady=false,envError=null;
let raf=0;const errors=[];let renderCount=0;
const setStatus=s=>$('status').textContent=s;
function versioned(file,hash){const u=new URL(file,location.href);if(hash)u.searchParams.set('asset',hash.slice(0,16));return u.href}
function setPoster(){
 if(!active)return;
 const p=active.posters||{};
 posterView=p[view]?view:p.hero?'hero':'front';
 if(p[posterView]){const u=versioned(p[posterView],active.posterHashes?.[posterView]||active.sha256);if($('poster').src!==u)$('poster').src=u;}
 $('poster').alt='Actual Blender render of '+active.label;
 $('fallback-caption').textContent='Static actual model render · '+(labels[posterView]||'Hero');
}
function syncCustom(){
 const enabled=!!customization&&drawn&&!paused&&fallback.hidden;
 for(const id of ['body-size','armor-piece','armor-size','reset-piece','reset-customization','save-fit'])$(id).disabled=!enabled;
 if(!enabled){$('custom-status').textContent=customError?'Sizing unavailable: '+customError:!fallback.hidden?'Static render shows original 100% sizing. Retry live 3D to customize.':'Customization becomes available after 3D loads.';return}
 const selected=customization.groups.get($('armor-piece').value);
 $('body-size').value=customization.body;$('body-size-value').textContent=customization.body+'%';
 $('body-size-help').textContent='Entire character scales from the ground · '+(height*customization.body/100).toFixed(2)+' m preview stature.';
 if(selected){$('armor-size').value=selected.value;$('armor-size-value').textContent=selected.value+'%';$('armor-size-help').textContent=selected.label+' · anchored scaling in neutral pose.'}
 const changed=[...customization.groups.values()].filter(g=>g.value!==100).length+(customization.body!==100?1:0);
 $('custom-count').textContent=changed?changed+' changed':'100% original';
 $('custom-status').textContent=changed?'Preview sizing active. Reset all returns exact original fit.':'Original sizing. All armor groups ready.';
}
function showPoster(reason,message){failReason=reason;setPoster();fallback.hidden=false;setStatus(message);$('progress-wrap').hidden=!busy;syncCustom();}
function markLive(){fallback.hidden=true;failReason=null;setStatus(quality==='light'?'REAL 3D · LIGHT RESOLUTION':'REAL 3D · DRAG TO ORBIT');syncCustom()}
function updateLabel(){ $('view-label').textContent=labels[view]||'Orbit';$('zoom').textContent=Math.round(zoom*100)+'%';for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view?'true':'false');if(!fallback.hidden)setPoster()}
function progress(message){
 const pct=active?Math.min(100,Math.round(bytesReceived/active.byteLength*100)):0;
 $('progress').value=pct;$('progress-label').textContent=message||pct+'% · exact model';
 if(busy)setStatus(message||'Downloading exact 3D · '+pct+'%');
}
async function digest(bytes){
 if(!globalThis.crypto?.subtle)throw Error('Secure asset verification unavailable');
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
async function obtainExactModel(entry){
 const total=entry.byteLength;
 if(!Number.isInteger(total)||total<=20||total>256*1024*1024||!Array.isArray(entry.parts)||!entry.parts.length||! /^[0-9a-f]{64}$/.test(entry.sha256))throw Error('Invalid exact model manifest');
 // Allocate once; each streamed chunk is copied immediately, avoiding a second aggregate buffer.
 const data=new Uint8Array(total);let offset=0;
 for(const part of entry.parts){
  if(!Number.isInteger(part.bytes)||part.bytes<1||offset+part.bytes>total||!part.file||! /^[0-9a-f]{64}$/.test(part.sha256))throw Error('Invalid model part');
  const start=offset,r=await fetch(versioned(part.file,part.sha256),{cache:'force-cache'});if(!r.ok)throw Error('Part download failed: '+r.status);
  if(r.body?.getReader){const reader=r.body.getReader();try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>start+part.bytes)throw Error('Part length overflow');data.set(value,offset);offset+=value.length;bytesReceived=offset;progress()}}finally{reader.releaseLock()}}
  else{const p=new Uint8Array(await r.arrayBuffer());if(p.length!==part.bytes)throw Error('Part length mismatch');data.set(p,offset);offset+=p.length;bytesReceived=offset;progress()}
  if(offset-start!==part.bytes)throw Error('Part length mismatch');
  // Part digests limit verification copies to one small segment; full digest validates order and exact assembled bytes.
  if(await digest(data.subarray(start,offset))!==part.sha256)throw Error('Part integrity check failed');
  chunkVerified++;bytesVerified=offset;
 }
 if(offset!==total)throw Error('Assembled size mismatch');
 progress('Verifying exact GLB…');
 if(await digest(data)!==entry.sha256)throw Error('Whole asset integrity check failed');
 hashVerified=true;
 if(new DataView(data.buffer).getUint32(0,true)!==0x46546c67||new DataView(data.buffer).getUint32(8,true)!==total)throw Error('Invalid GLB header');
 return data.buffer;
}
function setupRenderer(){
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:quality==='high',alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(quality==='light'?1:Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  scene=new T.Scene();scene.background=new T.Color(0x282c30);
  camera=new T.PerspectiveCamera(34,1,.008,60);ortho=new T.OrthographicCamera(-1,1,1,-1,.008,60);
  scene.add(new T.HemisphereLight(0xdbe3ee,0x746358,1.5));
  for(const [c,i,p] of [[0xffead7,3,[3,5,6]],[0xc9d8ff,1.6,[-4,2,2]],[0xf6e9db,2,[-2,3,-4]]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l)}
  return true;
 }catch(e){errors.push(String(e));return false}
}
async function studioEnvironment(){
 try{const texture=await new HDRLoader().loadAsync('assets/studio.hdr');if(paused||renderer.getContext().isContextLost()){texture.dispose();return}
  texture.mapping=T.EquirectangularReflectionMapping;scene.environment=texture;scene.environmentIntensity=.72;envReady=true;
 }catch(e){envError=String(e)}
}
function applyVisibility(entry,root){
 const named=new Map();root.traverse(o=>{if(!named.has(o.name))named.set(o.name,[]);named.get(o.name).push(o)});
 function exact(name){const a=named.get(name);if(!a||a.length!==1)throw Error('Missing/ambiguous approved visibility node '+name);return a[0]}
 const hidden=entry.hideNodes||[],shown=entry.showNodes||[];
 if(!Array.isArray(hidden)||!Array.isArray(shown)||hidden.some(n=>shown.includes(n)))throw Error('Invalid visibility contract');
 for(const name of hidden)exact(name).visible=false;for(const name of shown)exact(name).visible=true;
}
function analyzeVisible(root){
 const box=new T.Box3(),bones=new Set();let meshCount=0,visibleCount=0,skinCount=0,triCount=0,visibleTriangles=0,hiddenCount=0;
 root.updateMatrixWorld(true);
 const world=new T.Box3();
 root.traverse(o=>{
  if(!o.isMesh)return;meshCount++;
  const g=o.geometry,n=Math.round((g.index?g.index.count:g.attributes.position.count)/3);triCount+=n;
  if(o.isSkinnedMesh){skinCount++;for(const b of o.skeleton.bones)bones.add(b)}
  let visible=true;for(let p=o;p;p=p.parent)if(!p.visible){visible=false;break}
  if(!visible){hiddenCount++;return}
  visibleCount++;visibleTriangles+=n;
  // GLTF inverse binds were independently audited. A one-time skinned world bbox captures neutral pose.
  if(o.isSkinnedMesh){o.computeBoundingBox();world.copy(o.boundingBox)}else{if(!g.boundingBox)g.computeBoundingBox();world.copy(g.boundingBox)}
  box.union(world.applyMatrix4(o.matrixWorld))
 });
 if(!Number.isFinite(box.min.y)||!Number.isFinite(box.max.y)||box.max.y-box.min.y<.5||visibleCount<1)throw Error('Invalid visible whole-model bounds');
 return {box,metrics:{meshes:meshCount,visibleMeshes:visibleCount,hiddenMeshes:hiddenCount,skinMeshes:skinCount,triangles:triCount,visibleTriangles,joints:bones.size,bounds:{min:box.min.toArray(),max:box.max.toArray()}}};
}
function aim(){
 if(!camera||!bounds)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(w<1||h<1)return;
 const aspect=w/h,bodyScale=(customization?.body||100)/100,actualHeight=height*bodyScale;
 const fullSpan=(viewSpan>.4?Math.max(height*viewSpan,actualHeight*1.12):actualHeight*viewSpan)/zoom;
 const target=new T.Vector3(center.x,bounds.min.y+actualHeight*viewCenter,center.z);
 let span=fullSpan;
 if(viewSpan>.4)span=Math.max(span,(Math.hypot(width,depth)*bodyScale*(customization?.maxArmorScale||1)*1.03/aspect)/zoom);
 else if(aspect<.60)span*=.60/aspect;
 const distance=useOrtho?5:span*.5/Math.tan(T.MathUtils.degToRad(camera.fov/2));
 for(const c of [camera,ortho]){c.position.set(target.x+Math.sin(az)*Math.cos(el)*distance,target.y+Math.sin(el)*distance,target.z+Math.cos(az)*Math.cos(el)*distance);c.lookAt(target)}
 camera.aspect=aspect;camera.updateProjectionMatrix();
 ortho.left=-span*.5*aspect;ortho.right=span*.5*aspect;ortho.top=span*.5;ortho.bottom=-span*.5;ortho.updateProjectionMatrix();
}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);aim();request()}
function render(){
 if(!renderer||!loaded||!model||busy||paused||renderer.getContext().isContextLost())return;
 try{
  aim();renderer.render(scene,useOrtho?ortho:camera);renderCount++;
  const gl=renderer.getContext(),ec=gl.getError();if(ec!==gl.NO_ERROR)throw Error('WebGL error '+ec);
  drawn=true;markLive()
 }catch(e){errors.push(String(e));showPoster('render-error','Live 3D failed · actual model still')}
}
function request(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})}
function preset(id){if(!views[id])return;view=id;({az,el,center:viewCenter,span:viewSpan}=views[id]);useOrtho=!!views[id].ortho;zoom=1;updateLabel();request()}
function adjustZoom(f){zoom=T.MathUtils.clamp(zoom*f,.65,2.7);updateLabel();request()}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>preset(b.dataset.view);
$('body-size').oninput=()=>{if(customization?.applyBody($('body-size').value)){syncCustom();request()}};
$('armor-piece').onchange=syncCustom;
$('armor-size').oninput=()=>{if(customization?.applyGroup($('armor-piece').value,$('armor-size').value)){syncCustom();request()}};
$('reset-piece').onclick=()=>{if(customization?.applyGroup($('armor-piece').value,100)){syncCustom();request()}};
$('reset-customization').onclick=()=>{if(customization){customization.reset();syncCustom();request()}};
$('save-fit').onclick=async()=>{
 if(!customization||$('save-fit').disabled)return;
 const value=formatFit(makeFit(active,customization)), box=$('fit-text');
 let stored=false;
 try{localStorage.setItem(storageKey(active),value);stored=true}catch{}
 $('fit-export').hidden=false;box.value=value;
 const prefix=stored?'Saved on this browser. ':'Browser storage is unavailable. ';
 try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);$('fit-status').textContent=prefix+'Copied. Paste the fit into chat.'}
 catch{box.focus();box.select();box.setSelectionRange(0,box.value.length);$('fit-status').textContent=prefix+'Select and copy the fit text, then paste it into chat.'}
};

$('zoomin').onclick=()=>adjustZoom(1.15);$('zoomout').onclick=()=>adjustZoom(1/1.15);$('reset').onclick=()=>preset('hero');
function retry(mode){const q=new URLSearchParams();if(mode==='light')q.set('quality','light');q.set('view',view==='custom'?'hero':view);location.search=q.toString()}
$('retry').onclick=()=>retry(quality);$('light3d').onclick=()=>retry('light');
const pointers=new Map();
canvas.addEventListener('pointerdown',e=>{if(!loaded||paused)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])});
canvas.addEventListener('pointermove',e=>{
 if(!loaded||!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),now=[e.clientX,e.clientY];
 if(pointers.size===2){const other=[...pointers].find(([k])=>k!==e.pointerId)?.[1];if(other){const d0=Math.hypot(old[0]-other[0],old[1]-other[1]),d1=Math.hypot(now[0]-other[0],now[1]-other[1]);if(d0>2&&d1>2)adjustZoom(d1/d0)}}
 else{az-=(now[0]-old[0])*.012;el=T.MathUtils.clamp(el+(now[1]-old[1])*.01,-.8,1.1);view='custom';updateLabel();request()}
 pointers.set(e.pointerId,now);
});
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,a=>pointers.delete(a.pointerId));
canvas.addEventListener('wheel',e=>{if(!loaded)return;e.preventDefault();adjustZoom(Math.exp(-e.deltaY*.001))},{passive:false});
canvas.addEventListener('keydown',e=>{if(!loaded||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='+')adjustZoom(1.15);else if(e.key==='-')adjustZoom(1/1.15);else{if(e.key==='ArrowLeft')az+=.1;if(e.key==='ArrowRight')az-=.1;if(e.key==='ArrowUp')el=Math.min(el+.1,1.1);if(e.key==='ArrowDown')el=Math.max(el-.1,-.8);view='custom';updateLabel();request()}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;showPoster('context-lost','Graphics paused · actual model still')});
canvas.addEventListener('webglcontextrestored',()=>{paused=false;if(loaded&&!busy)request();else showPoster('context-restored','Graphics restored · tap Retry 3D')});
$('poster').addEventListener('error',()=>{if(!fallback.hidden)$('fallback-caption').textContent='Static render unavailable; select another angle or retry live 3D.'});
new ResizeObserver(resize).observe(stage);
async function init(){
 try{
  const r=await fetch('assets/review.json',{cache:'no-cache'});if(!r.ok)throw Error('Model manifest unavailable');manifest=await r.json();active=manifest.model;
  if(!active?.label||!(active.posters?.hero||active.posters?.front))throw Error('Whole-model candidate not staged');
  $('model-label').textContent=active.label;
  if(views[params.get('view')])preset(params.get('view'));else preset('hero');
  busy=true;showPoster('loading','Preparing exact full model…');progress('Loading exact asset…');
  if(!setupRenderer()){busy=false;showPoster('renderer','Live 3D unavailable · actual model still');return}
  resize();let timer=setTimeout(()=>{if(!drawn&&busy)setStatus('Large 3D still loading · actual model render')},25000);
  let bytes=await obtainExactModel(active);progress('Decoding original geometry and textures…');
  const gltf=await new GLTFLoader().parseAsync(bytes,new URL('assets/',location.href).href);bytes=null;
  model=gltf.scene;if(!model)throw Error('No model scene');
  applyVisibility(active,model);bodyWrapper=new T.Group();bodyWrapper.name='V12 reversible whole-character size';bodyWrapper.add(model);scene.add(bodyWrapper);
  const got=analyzeVisible(model);bounds=got.box;metrics=got.metrics;
  if(active.expectedJoints&&metrics.joints!==active.expectedJoints)throw Error('Unexpected joint count');
  if(active.expectedTriangles&&metrics.triangles!==active.expectedTriangles)throw Error('Unexpected triangle count');
  center=bounds.getCenter(new T.Vector3());const size=bounds.getSize(new T.Vector3());height=size.y;width=size.x;depth=size.z;
  try{
   if(active.customization?.groups?.length){
    customization=buildCustomization(model,bodyWrapper,active.customization.groups,new T.Vector3(center.x,bounds.min.y,center.z));
    for(const group of customization.groups.values()){const option=document.createElement('option');option.value=group.id;option.textContent=group.label;$('armor-piece').append(option)}
    try{const saved=localStorage.getItem(storageKey(active));if(saved){restoreFit(JSON.parse(saved),active,customization);$('fit-status').textContent='Restored your last saved fit on this browser.'}}catch(e){$('fit-status').textContent='Saved fit could not be restored; original sizes retained.'}
   }else customError='No verified size groups in this asset';
  }catch(e){customError=String(e.message||e);console.warn('Customization disabled:',e)}

  // Neutral studio world floor, separate from exact character. No geometry decimation or pose edits.
  const floor=new T.Mesh(new T.CircleGeometry(2.5,64),new T.MeshStandardMaterial({color:0x303631,roughness:.94,metalness:0}));
  floor.rotation.x=-Math.PI/2;floor.position.y=bounds.min.y-.007;scene.add(floor);
  progress('Preparing studio light…');await studioEnvironment();
  clearTimeout(timer);loaded=true;busy=false;
  $('metrics').textContent=metrics.visibleMeshes+' visible primitives · '+metrics.visibleTriangles.toLocaleString()+' visible triangles · '+metrics.joints+' shared joints · verified exact GLB';
  resize();render();
 }catch(e){busy=false;errors.push(String(e));showPoster('load-error','Live 3D unavailable · actual model still');$('metrics').textContent='Static actual model render · '+String(e.message||e)}
}
window.__wholeReviewAudit=()=>({label:active?.label,sha256:active?.sha256,bytesReceived,bytesVerified,hashVerified,chunkVerified,quality,loaded,busy,drawn,poster:!fallback.hidden,posterView,failReason,view,zoom,viewCenter,viewSpan,az,el,projection:useOrtho?'ortho':'perspective',camera:(useOrtho?ortho:camera)?.position.toArray(),metrics,customization:customization?.audit()||null,customError,envReady,envError,errors:errors.slice(),render:{calls:renderer?.info.render.calls,triangles:renderer?.info.render.triangles,pixelRatio:renderer?.getPixelRatio(),samples:renderer&&!renderer.getContext().isContextLost()?renderer.getContext().getParameter(renderer.getContext().SAMPLES):null,count:renderCount},contextLost:renderer?.getContext().isContextLost()||false});
window.__wholeReviewCapture=()=>{render();return canvas.toDataURL('image/png')};
init();
