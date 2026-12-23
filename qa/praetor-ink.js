import * as T from '../dist/vendor/three.module.min.js';
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js';
import {makeFoundryHero} from '../dist/roster-runtime.js';
import {makeCharacterInkOutline} from '../dist/character-ink-outline.js';
import {makeArtStyles} from '../dist/art-styles.js';
import {makeComicHero} from '../dist/comic-hero.js';
const w=390,h=490,gl=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false,preserveDrawingBuffer:true});
gl.setSize(w,h,false);gl.toneMapping=T.ACESFilmicToneMapping;
const view=new T.OrthographicCamera(-1.7,1.7,1.7*h/w,-1.7*h/w,.1,24),scene=new T.Scene();
scene.background=new T.Color(0x8c7567);
const key=new T.DirectionalLight(0xffd7a3,3.5);key.position.set(3,6,4);scene.add(key,new T.HemisphereLight(0xe9d7c8,0x9d93ad,1.65));
const tier=new URLSearchParams(location.search).get('tier')==='ultra'?'ultra':'detail';
const asset=await new GLTFLoader().loadAsync('../dist/roster/'+tier+'/praetor.glb');
const hero=makeFoundryHero(T,asset.scene);scene.add(hero.group);
const comic=makeComicHero(T,hero);comic.set?.(true);
const styles=makeArtStyles(T,{armor:hero.group,scene,renderer:gl,sun:key});styles.set('ink-and-brass');
const ink=makeCharacterInkOutline(T,hero.group,hero.casters);scene.add(ink.mesh);
const buffer=( )=>{const a=new Uint8Array(w*h*4),g=gl.getContext();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a;};
let index=0;
function render(){
 const a=.55+index*1.11;hero.pose({phase:.4+index,move:.16*index});view.position.set(4*Math.sin(a),3.4,4*Math.cos(a));view.lookAt(0,1.1,0);
 ink.update(false,w,h);gl.render(scene,view);const before=buffer();
 ink.update(true,w,h,1.05);ink.renderMask(gl,view);gl.render(scene,view);const after=buffer();
 let attached=0,outside=0,seams=0;
 const isBg=i=>before[i]===before[0]&&before[i+1]===before[1]&&before[i+2]===before[2];
 for(let i=0;i<before.length;i+=4){
  if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue;
  if(isBg(i)){outside++;continue;}
  const p=i/4,x=p%w,y=Math.floor(p/w);let border=false;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||isBg(i+4*(dy*w+dx)))border=true;
  }
  if(border)attached++;else seams++;
 }
 return {attached,outside,seams};
}
const reads=[];for(index=0;index<4;index++)reads.push(render());index=0;render();
const passed=reads.every(r=>r.attached>0&&r.outside===0&&r.seams===0);
document.querySelector('#status').textContent=(passed?'PASS':'FAIL')+' four camera angles: '+reads.map(r=>r.attached+' attached, '+r.outside+' outside, '+r.seams+' seams').join(' / ');
document.documentElement.dataset.audit=passed?'pass':'fail';
document.querySelector('#angle').onclick=()=>{index=(index+1)%4;render();};
