// Offline diagnostic: actual rigid GLB joint trajectories projected through the
// game's existing isometric camera. Body-only position/rotation proxies, not a
// rendered-silhouette, quality, collision, hit-timing or device-FPS gate.
// Usage: node audit-action-screen-motion.mjs <public-baseline> <candidate>
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const oldRoot=process.argv[2],newRoot=process.argv[3];if(!oldRoot||!newRoot)throw Error('Supply baseline and candidate checkout paths');
const dt=1/60,detail=process.env.IRON_MOTION_TIER??'standard',W=Number(process.env.IRON_QA_WIDTH)||390,H=Number(process.env.IRON_QA_HEIGHT)||844;
const groups={core:['hips','chest','head'],arms:['shoulderL','elbowL','foreL','shoulderR','elbowR','foreR'],legs:['thighL','kneeL','ankleL','thighR','kneeR','ankleR']};
const avg=a=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),round=x=>Math.round(x*1e5)/1e5;
async function run(root){
 const mod=p=>import(pathToFileURL(resolve(root,'dist',p)).href);
 const T=await mod('vendor/three.module.min.js'),{GLTFLoader}=await mod('vendor/addons/loaders/GLTFLoader.js');
 const {readRosterAsset}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
 const {makeCombatPose}=await mod('combat-pose.js'),{createArmament,poseArmamentDetail,ARMAMENT_ART}=await mod('combat-art.js');
 const {buildFootIK,makeGait}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js'),{sampleForgeStance}=await mod('forge-stance.js');
 const {makeHeroLinkages}=await mod('hero-linkages.js'),{FORGE_MOVES}=await mod('forge-moves.js'),{createCombatant,startAttack,advanceCombat}=await mod('combat-core.js');
 const {ISO_YAW,isoFrame,isoScreen}=await mod('isometric.js');let support;try{support=(await mod('forge-support-balance.js')).applyForgeSupportBalance;}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
 const asset=await readRosterAsset(new GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},detail);
 const hero=makeFoundryHero(T,asset),scene=new T.Scene();scene.add(hero.group);const rig=hero.rig,pose=makeCombatPose(T,rig,createArmament,poseArmamentDetail),feetIK=buildFootIK(T,rig),links=makeHeroLinkages(T,hero);
 const views=[];
 for(const zoom of process.env.IRON_QA_SINGLE_VIEW?[100]:[100,145])for(const [name,yaw] of process.env.IRON_QA_SINGLE_VIEW?[['iso',ISO_YAW]]:[['iso',ISO_YAW],['orbit90',ISO_YAW+Math.PI/2]])views.push({key:zoom+'-'+name,zoom,name,frame:isoFrame({x:0,z:0,aspect:W/H,yaw,zoom})});
 const N=320, K=9, labels=['core','upperL','foreL','upperR','foreR','legs','propL','propR'];
 function label(o){for(let p=o;p&&p!==hero.group;p=p.parent){if(p===propR) return 8;if(p===propL)return 7;if(p.name==='shoulder_L')return 2;if(p.name==='elbow_L')return 3;if(p.name==='shoulder_R')return 4;if(p.name==='elbow_R')return 5;if(/^(thigh|knee|ankle)_[LR]$/.test(p.name))return 6;}return 1;}
 let propR,propL;
 function masks(v){
  const depth=new Float32Array(N*N).fill(Infinity),id=new Uint8Array(N*N),own=Array.from({length:K},()=>new Uint8Array(N*N)),coords=new T.Vector3();
  hero.group.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh)return;const mat=o.material;if(Array.isArray(mat)&&mat.every(m=>m.transparent))return;if(!Array.isArray(mat)&&mat?.transparent)return;
   const pos=o.geometry?.attributes.position;if(!pos)return;const lab=label(o),idx=o.geometry.index,arr=new Float64Array(pos.count*3),world=o.matrixWorld;
   for(let i=0;i<pos.count;i++){coords.fromBufferAttribute(pos,i).applyMatrix4(world);const p=isoScreen(v.frame,coords);arr[3*i]=N/2+p.x*W/2;arr[3*i+1]=N/2-p.y*H/2;arr[3*i+2]=p.depth;}
   const count=idx?idx.count:pos.count;
   for(let j=0;j<count;j+=3){const a=(idx?idx.getX(j):j)*3,b=(idx?idx.getX(j+1):j+1)*3,c=(idx?idx.getX(j+2):j+2)*3; const ax=arr[a],ay=arr[a+1],az=arr[a+2],bx=arr[b],by=arr[b+1],bz=arr[b+2],cx=arr[c],cy=arr[c+1],cz=arr[c+2],d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(N-1,Math.floor(Math.max(ax,bx,cx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(N-1,Math.floor(Math.max(ay,by,cy)-.5));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d,w=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d,t=1-u-w;if(u<-.00001||w<-.00001||t<-.00001)continue;const k=y*N+x,z=u*az+w*bz+t*cz;own[lab][k]=1;if(z<depth[k]){depth[k]=z;id[k]=lab;}}
   }
  });
  const pixels=new Uint32Array(K);for(const i of id)pixels[i]++;
  let edge=0;for(let i=0;i<N;i++)if(id[i]||id[(N-1)*N+i]||id[N*i]||id[N*i+N-1])edge++;
  const stats={};for(let i=1;i<K;i++){const n=own[i].reduce((a,b)=>a+b,0);stats[labels[i-1]]={visible:pixels[i],alone:n,visibleFraction:n?pixels[i]/n:null};}
  return {stats,edge,id};
 }
 const specs=Object.values(FORGE_MOVES).flat(),rows=[];
 for(const move of specs){
  pose.equip(move.id);const mounts=hero.group.children.filter(o=>o.type==='Group'&&o.name==='');if(mounts.length!==2)throw Error('mount contract');propR=mounts[0];propL=mounts[1];const gait=makeGait(),fw=makeForgeFootwork(),state={x:0,z:0,heading:0},fighter=createCombatant('hero'),stance={x:0,z:0,crouch:0,turn:0};gait.reset(state);
  const samples=[];
  function draw(frame,i){
   rig.hips.position.x=rig.hips.position.z=0;hero.pose({move:0,phase:0,time:.61+i*dt,grounded:true,strideBalance:!frame});
   const y0=rig.hips.position.y,braced=sampleForgeStance(frame,stance,true),turn=braced?(stance.turn??0):0;
   if(braced){rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;rig.hips.rotation.y+=turn;rig.head.rotation.y-=turn*.78;}
   const desired=fw.sample(braced?frame:null,gait.data,0,dt);
   if(braced&&frame.phase!=='active'&&support?.(stance,desired,0,0,0,frame)){rig.hips.position.x=stance.x;rig.hips.position.z=stance.z;}
   let y=feetIK(desired,0,stance.crouch)??0;if(braced){const p=frame.phaseProgress,u=p*p*(3-2*p),w=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;y+=(rig.hips.position.y-y0-y)*w;}
   pose.draw({frame,time:.61+i*dt,move:0,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn,carryPhase:0,carrySupport:0,carryLoad:0,authoredMotion:true});links.update();scene.updateMatrixWorld(true);
   if(!frame)return null;return {phase:frame.phase,p:frame.phaseProgress};
  }
  draw(null,0);startAttack(fighter,move,0);const got=new Set();
  for(let i=1;i<Math.ceil(move.duration/dt)+4;i++){const f=advanceCombat(fighter,dt);if(!f)break;f.presentationVariant=0;draw(f,i);
   if(f.phase!=='windup'&&f.phase!=='recovery')continue;
   for(const p of [.25,.55,.80]){const k=f.phase+'-'+p;if(f.phaseProgress+1e-7<p||got.has(k))continue;got.add(k);
    const view={};for(const v of views){const m=masks(v);view[v.key]={stats:m.stats,edge:m.edge,id:m.id};}samples.push({phase:f.phase,target:p,p:f.phaseProgress,view});break;
   }
  }
  rows.push({id:move.id,action:move.action,samples});
 }
 const families={};
 for(const id of Object.keys(FORGE_MOVES)){const actions=rows.filter(r=>r.id===id);families[id]={};for(const v of views){const pairs=[];for(let a=0;a<actions.length;a++)for(let b=a+1;b<actions.length;b++){
  let sum=0,tot=0,body=0,bodyTot=0,n=0;for(const x of actions[a].samples){const y=actions[b].samples.find(y=>y.phase===x.phase&&y.target===x.target);if(!y)continue;const ai=x.view[v.key].id,bi=y.view[v.key].id;let union=0,diff=0,bodyUnion=0,bodyDiff=0;for(let i=0;i<ai.length;i++){if(ai[i]||bi[i]){union++;if(ai[i]!==bi[i])diff++;}const av=ai[i]<=6?ai[i]:0,bv=bi[i]<=6?bi[i]:0;if(av||bv){bodyUnion++;if(av!==bv)bodyDiff++;}}
   if(union){sum+=diff/union;tot++;}if(bodyUnion){body+=bodyDiff/bodyUnion;bodyTot++;}n++;
  }pairs.push({a:actions[a].action,b:actions[b].action,samples:n,semanticMismatch:sum/tot,bodySemanticMismatch:body/bodyTot});
 }families[id][v.key]=pairs;}}
 let edgeFrames=0;
 for(const r of rows)for(const s of r.samples)for(const v of Object.values(s.view)){if(v.edge)edgeFrames++;delete v.id;}
 return {tier:detail,edgeFrames,actions:rows,families};
}
const baseline=await run(oldRoot),candidate=await run(newRoot);
console.log(JSON.stringify({detail,viewport:[W,H],method:'rigid visible geometry CPU orthographic raster, 320px crop matched actual CSS camera scales; union semantic label mismatch, own mesh vs final depth visibility; no FX/light/culling/shaders; windup/recovery crossing checkpoints',baseline,candidate},null,2));
