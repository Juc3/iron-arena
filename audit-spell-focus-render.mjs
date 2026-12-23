// Optional 390×844 production-camera visual audit; focus geometry only.
// BROWSER_BINARY=/path/to/chromium node audit-spell-focus-render.mjs <output>
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const root=resolve(fileURLToPath(new URL('./dist',import.meta.url))),out=resolve(process.argv[2]||'/tmp/iron-cast-focus-render');
const script=String.raw`
import * as T from '/vendor/three.module.min.js';
import {GLTFLoader} from '/vendor/addons/loaders/GLTFLoader.js';
import {readRosterAsset} from '/roster-assets.js';
import {makeFoundryHero} from '/roster-runtime.js';
import {createArmament,poseArmamentDetail} from '/combat-art.js';
import {makeCombatPose} from '/combat-pose.js';
import {makeForgeCastArt} from '/forge-cast-art.js';
import {makeGait,buildFootIK} from '/foot-gait.js';
import {SPELLS} from '/combat-spells.js';
import {spellVisuals,spellFocus} from '/spell-fx.js';
import {isoFrame,isoScreen,ISO_NEAR} from '/isometric.js';
const W=390,H=844,CH=178,CW=164,HEAD=25,canvas=document.querySelector('#sheet'),ctx=canvas.getContext('2d');
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setSize(W,H,false);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;
const gl=renderer.getContext();
const world=new T.Scene();world.background=new T.Color(0x403a35);
world.add(new T.HemisphereLight(0xc8dbff,0x837351,1.75));
for(const [color,intensity,x,y,z] of [[0xffe6cf,3.0,4,5,3],[0x8fc5f9,1.3,-4,2,-3]]){
 const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);world.add(light);
}
const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x5f5147,roughness:1}));floor.rotation.x=-Math.PI/2;world.add(floor);
const asset=await readRosterAsset(new GLTFLoader(),'praetor',undefined,'standard'),hero=makeFoundryHero(T,asset);world.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),gait=makeGait(),solve=buildFootIK(T,hero.rig),controller=makeForgeCastArt();
const drawFX=spellVisuals(T,world),fx=world.getObjectByName('Foundry protocol effects'),tick=fx.getObjectByName('Cast windup').children[2];
const camera=new T.OrthographicCamera(-5,5,5,-5,ISO_NEAR,122),focus=new T.Vector3(),state={x:0,z:0,heading:0};
const pixels=()=>{const data=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;};
const delta=(a,b,k)=>Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]);
function render(){renderer.render(world,camera);return pixels();}
function poseAt(weapon,pending){
 pose.equip(weapon);gait.reset(state);hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({grounded:true,move:0,time:.7});
 const art=controller.sample(pending,{dt:1/60}),c=art.channels,sy=solve(gait.data,0,c[6])??0;
 hero.rig.torso.rotation.x+=c[0];hero.rig.torso.rotation.y+=c[1];hero.rig.torso.rotation.z+=c[2];
 hero.rig.head.rotation.x+=c[3];hero.rig.head.rotation.y+=c[4];hero.rig.head.rotation.z+=c[5];
 pose.draw({time:.7,leanX:c[0],leanZ:c[2],stanceY:sy,castArt:art});
 world.updateMatrixWorld(true);
 return spellFocus(hero.rig,pending.id,weapon,focus);
}
window.makeSheet=async weapon=>{
 const rows=[],spells=['arc','flux','shell'];canvas.width=CW*3;canvas.height=(CH+HEAD)*4;
 ctx.fillStyle='#191d22';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(const [i,zoom] of [100,145].entries()){
  const view=isoFrame({x:0,z:0,aspect:W/H,zoom});camera.position.fromArray(view.camera);camera.lookAt(...view.aim);
  Object.assign(camera,{left:-view.halfWidth,right:view.halfWidth,top:view.halfHeight,bottom:-view.halfHeight,far:view.far});
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  for(const [col,id] of spells.entries()){
   const pending={id,left:SPELLS[id].windup*(1-(id==='flux'?.62:.68))};
   hero.group.visible=true;const source=poseAt(weapon,pending);
   drawFX({},state,false,false,.7);const body=render();
   hero.group.visible=false;const backdrop=render();hero.group.visible=true;
   drawFX({pending},state,true,false,.7);const prior=render();
   const x=col*CW,y=i*2*(CH+HEAD);
   ctx.fillStyle='#d7e3e7';ctx.font='12px system-ui';ctx.fillText('Floor only '+id+' '+zoom+'%',x+5,y+16);
   ctx.drawImage(renderer.domElement,(W-CW)/2,(H-CH)/2,CW,CH,x,y+HEAD,CW,CH);
   drawFX({pending},state,true,false,.7,source,camera);world.updateMatrixWorld(true);const next=render();
   ctx.fillStyle='#d7e3e7';ctx.fillText('Body focus '+id+' '+zoom+'%',x+5,y+CH+HEAD+16);
   ctx.drawImage(renderer.domElement,(W-CW)/2,(H-CH)/2,CW,CH,x,y+CH+2*HEAD,CW,CH);
   const pos=tick.getWorldPosition(new T.Vector3()),a=isoScreen(view,pos),cx=(a.x+1)*W/2,cy=(a.y+1)*H/2;
   const pxR=.33*tick.scale.x*H/(2*view.halfHeight);
   let changed=0,bodyPixels=0,changedBody=0;
   for(let iy=0;iy<H;iy++)for(let ix=0;ix<W;ix++){
    const k=(iy*W+ix)*4,isBody=delta(body,backdrop,k)>12;
    if(isBody)bodyPixels++;
    if(Math.hypot(ix-cx,iy-cy)>pxR+3||delta(prior,next,k)<18)continue;
    changed++;if(isBody)changedBody++;
   }
   rows.push({weapon,id,zoom,changed,bodyPixels,changedBody,overlap:changedBody/Math.max(1,bodyPixels)});
  }
 }
 return rows;
};
`;
const server=createServer(async(req,res)=>{
 try {const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><meta charset=utf-8><body style="margin:0"><canvas id=sheet></canvas><script type=module>'+script+'</script>');return;}
 const file=resolve(root,'.'+u.pathname);if(!file.startsWith(root+sep))throw Error('path');
 const mime={'.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
 res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
 }catch{res.writeHead(404).end('missing');}
});
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try {
 browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:492,height:812},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof window.makeSheet==='function');
 const all=[];
 for(const weapon of ['rivet','anvil','survey','weavers','aegis']){
  const result=await page.evaluate(w=>window.makeSheet(w),weapon);
  all.push(...result);
  await page.locator('#sheet').screenshot({path:resolve(out,weapon+'-focus.png'),timeout:90000});
  console.log(JSON.stringify(result));
 }
 if(errors.length)throw Error(errors.join('\n'));
 const worst=all.reduce((a,b)=>b.overlap>a.overlap?b:a),least=all.reduce((a,b)=>b.changed<a.changed?b:a);
 console.log(JSON.stringify({samples:all.length,worst,least}));
 if(least.changed<8)throw Error('focused cue unreadable at game scale');
 if(worst.overlap>.08)throw Error('focused cue overwhelms the silhouette');
}finally{await browser?.close();server.close();}
