import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const stage=document.querySelector('#stage'),canvas=document.querySelector('#canvas'),status=document.querySelector('#status'),fall=document.querySelector('#fallback');
let renderer,scene,camera,model,target=new T.Vector3(),r=1,az=.55,el=.02,zoom=1,loaded=false,failed=false,readyTimer;
const setStatus=s=>status.textContent=s;
function poster(message){failed=true;setStatus(message);fall.hidden=false}
function orbit(){if(!camera)return;let dist=r*2.6/zoom;camera.position.set(target.x+Math.sin(az)*Math.cos(el)*dist,target.y+Math.sin(el)*dist,target.z+Math.cos(az)*Math.cos(el)*dist);camera.lookAt(target);render()}
function resize(){if(!renderer)return;let w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render()}
function render(){if(renderer&&model&&!renderer.getContext().isContextLost()){renderer.render(scene,camera);if(failed){fall.hidden=true;failed=false;setStatus('REAL 3D · DRAG TO ORBIT')}}}
function light(col,int,xyz){let l=new T.DirectionalLight(col,int);l.position.set(...xyz);scene.add(l)}
async function init(){clearTimeout(readyTimer);try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 scene=new T.Scene();scene.background=new T.Color(0x282c30);camera=new T.PerspectiveCamera(37,1,.001,100);
 scene.add(new T.HemisphereLight(0xcfd8e7,0x746358,1.5));light(0xffead7,3,[3,5,6]);light(0xc9d8ff,1.6,[-4,2,2]);light(0xf6e9db,2,[-2,3,-4]);
 readyTimer=setTimeout(()=>{if(!loaded)poster('Loading slowly · static model render')},25000);
 let manifest=await fetch('assets/candidate.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()});document.querySelector('#poster').src=manifest.poster;
 let gltf=await new GLTFLoader().loadAsync(manifest.file);model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);let bbox=new T.Box3().setFromObject(model);bbox.getCenter(target);let sz=bbox.getSize(new T.Vector3());r=Math.max(sz.x,sz.y,sz.z);if(!Number.isFinite(r)||r<=0)throw Error('Invalid geometry bounds');let tris=0,meshes=0;model.traverse(o=>{if(o.isMesh){meshes++;let g=o.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3}});document.querySelector('#metrics').textContent=meshes+' mesh primitives · '+Math.round(tris).toLocaleString()+' triangles · standalone head study';
 loaded=true;clearTimeout(readyTimer);fall.hidden=true;failed=false;setStatus('REAL 3D · DRAG TO ORBIT');resize();orbit();
 }catch(e){poster('Interactive rendering unavailable');console.error(e)}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();poster('Graphics paused · static model render')});
canvas.addEventListener('webglcontextrestored',()=>{if(loaded)render()});
let drag=null;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]});canvas.addEventListener('pointermove',e=>{if(!drag)return;az-=(e.clientX-drag[0])*.012;el=T.MathUtils.clamp(el+(e.clientY-drag[1])*.01,-1.2,1.2);drag=[e.clientX,e.clientY];orbit()});for(let ev of ['pointerup','pointercancel'])canvas.addEventListener(ev,()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.7,2.7);orbit()},{passive:false});for(let b of document.querySelectorAll('[data-view]'))b.onclick=()=>{let v=b.dataset.view;az={hero:.55,front:0,side:Math.PI/2,back:Math.PI}[v];el=.02;for(let s of document.querySelectorAll('[data-view]'))s.setAttribute('aria-pressed',s===b?'true':'false');orbit()};document.querySelector('#zoomin').onclick=()=>{zoom=Math.min(zoom*1.15,2.7);orbit()};document.querySelector('#zoomout').onclick=()=>{zoom=Math.max(zoom/1.15,.7);orbit()};document.querySelector('#retry').onclick=()=>location.reload();new ResizeObserver(resize).observe(stage);init();
