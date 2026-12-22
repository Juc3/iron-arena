import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const reference=process.argv[2]??'.',current=process.argv[3]??'.',id=process.env.IRON_FAMILY??'anvil';
const EPS=1e-7;
async function collect(path){
 const load=file=>import(pathToFileURL(resolve(path,'dist',file)).href);
 const [T,roster,loader,rt,footLib,footMoves,st,combat,moves,poseLib,art,support,iso]=await Promise.all(['vendor/three.module.min.js','roster-assets.js','vendor/addons/loaders/GLTFLoader.js','roster-runtime.js','foot-gait.js','forge-footwork.js','forge-stance.js','combat-core.js','forge-moves.js','combat-pose.js','combat-art.js','forge-support-balance.js','isometric.js'].map(load));
 const body=await roster.readRosterAsset(new loader.GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
 const hero=rt.makeFoundryHero(T,body),frame=iso.isoFrame({x:0,z:0,aspect:390/844,target:{x:0,z:2},zoom:145});
 const game=new T.OrthographicCamera(-frame.halfWidth,frame.halfWidth,frame.halfHeight,-frame.halfHeight,.01,frame.far);game.position.set(...frame.camera);game.lookAt(...frame.aim);game.updateProjectionMatrix();game.updateMatrixWorld();
 const side=new T.OrthographicCamera(-2.2,2.2,2.2,-2.2,.05,50);side.position.set(Math.sin(1.25)*7,3.4,Math.cos(1.25)*7);side.lookAt(0,1.11,0);side.zoom=1.3;side.updateProjectionMatrix();side.updateMatrixWorld();
 const gait=footLib.makeGait(),foot=footMoves.makeForgeFootwork(),solve=footLib.buildFootIK(T,hero.rig),pose=poseLib.makeCombatPose(T,hero.rig,art.createArmament,art.poseArmamentDetail),root=new T.Group(),v=new T.Vector3();root.add(hero.group);
 const joints=[hero.rig.hips,hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(l=>[l.shoulder,l.elbow,l.thigh,l.knee,l.ankle])];
 const wrists=hero.rig.legs.map(l=>l.elbow);
 function draw(f){
  hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({time:f.t,strideBalance:false});
  const y0=hero.rig.hips.position.y,stance={};st.sampleForgeStance(f,stance);hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
  const turn=stance.turn??0;hero.rig.hips.rotation.y+=turn;hero.rig.head.rotation.y-=turn*.78;
  const feet=foot.sample(f,gait.data,0,1/60);if(support.applyForgeSupportBalance(stance,feet,0,0,0,f)){hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;}
  let y=solve(feet,0,stance.crouch)??0;const p=f.phaseProgress,e=p*p*(3-2*p);y+=(hero.rig.hips.position.y-y0-y)*(f.phase==='windup'?e:f.phase==='active'?1:1-e);
  pose.draw({frame:f,time:f.t,stanceX:stance.x,stanceY:y,stanceZ:stance.z,stanceTurn:turn});
  root.updateMatrixWorld(true);
 }
 const rows=[];
 for(const move of moves.FORGE_MOVES[id]){
  gait.reset({x:0,z:0,heading:0});foot.reset();pose.equip(id);const actor=combat.createCombatant('player');combat.startAttack(actor,move,0);
  const records={game:[],side:[]};let now=0,f;
  const sampleTimes=['windup','active','recovery'].flatMap(phase=>Array.from({length:13},(_,k)=>({phase,p:k/12,t:phase==='windup'?move.windup*k/12:phase==='active'?move.windup+move.active*k/12:move.windup+move.active+move.recovery*k/12})));
  for(const {phase,p,t} of sampleTimes){
   while(now<t-EPS&&actor.attack){const d=Math.min(1/60,t-now);f=combat.advanceCombat(actor,d);draw(f);now+=d;}
   if(!f){f=combat.advanceCombat(actor,0);draw(f);}
   const points=joints.map(j=>j.getWorldPosition(new T.Vector3())).concat(wrists.map(j=>j.localToWorld(new T.Vector3(0,-.335,.042))));
   for(const [name,c,w,h] of [['game',game,390,844],['side',side,340,340]]){
    records[name].push({phase,p,actualPhase:f.phase,actualP:f.phaseProgress,points:points.map(q=>{v.copy(q).project(c);return [(v.x+1)*w/2,(1-v.y)*h/2];})});
   }
  }
  rows.push({action:move.action,records});
 }
 return rows;
}
const [a,b]=await Promise.all([collect(reference),collect(current)]);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function compare(a,b,cam,phase){
 const p=a.records[cam].filter(r=>r.phase===phase),q=b.records[cam].filter(r=>r.phase===phase);
 let sum=0,n=0,peak=0;
 for(let i=0;i<p.length;i++)for(let j=0;j<p[i].points.length;j++){const d=dist(p[i].points[j],q[i].points[j]);sum+=d*d;peak=Math.max(peak,d);n++;}
 return {rms:Math.sqrt(sum/n),peak};
}
const stats={family:id,tiers:'Standard GLB rig',beforeAfter:{},pairSeparation:{}};
for(const cam of ['game','side'])for(const phase of ['windup','active','recovery']){
 const key=cam+'-'+phase;stats.beforeAfter[key]=a.map((r,i)=>({action:r.action,...compare(r,b[i],cam,phase)}));
 stats.pairSeparation[key]=[[0,1],[0,2],[1,2]].map(([i,j])=>({pair:a[i].action+' / '+a[j].action,before:compare(a[i],a[j],cam,phase).rms,after:compare(b[i],b[j],cam,phase).rms}));
 if(phase==='active'&&process.env.IRON_ALLOW_ACTIVE!=='1')assert(stats.beforeAfter[key].every(r=>r.peak<.03),'active pose changed');
}
console.log(JSON.stringify(stats,null,2));
