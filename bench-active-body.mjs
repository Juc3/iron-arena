import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const roots=[process.argv[2]??'/tmp/strike-r4a-bench-base',process.argv[3]??'.'];
async function create(root){
 const load=f=>import(pathToFileURL(resolve(root,'dist',f)).href);
 const [T,roster,loader,rt,art,poseLib,st,combat,moves]=await Promise.all(['vendor/three.module.min.js','roster-assets.js','vendor/addons/loaders/GLTFLoader.js','roster-runtime.js','combat-art.js','combat-pose.js','forge-stance.js','combat-core.js','forge-moves.js'].map(load));
 const body=await roster.readRosterAsset(new loader.GLTFLoader(),'praetor',async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},'standard');
 const hero=rt.makeFoundryHero(T,body),pose=poseLib.makeCombatPose(T,hero.rig,art.createArmament,art.poseArmamentDetail),world=new T.Group();world.add(hero.group);
 const scenarios={single:[],twoHand:[],paired:[]};
 for(const [id,rows] of Object.entries(moves.FORGE_MOVES))for(const move of rows)for(const pace of [0,.8]){
  const actor=combat.createCombatant('player');combat.startAttack(actor,move,0);
  while(actor.attack){const f=combat.advanceCombat(actor,1/60);if(f.phase==='active')scenarios[id==='anvil'||id==='survey'?'twoHand':id==='weavers'?'paired':'single'].push({id,frame:{...f},pace});}
 }
 const stance={};
 function run(group,repeat,loops){
  const frames=scenarios[group];let poses=0;
  // Measure *pose.draw* wall CPU separately from base pose and stance. The
  // entire batch process CPU includes the same setup for A/B, useful to
  // reduce host scheduling influence. No renderer or device FPS claim.
  const cpuStart=process.cpuUsage(),wallStart=performance.now();
  let drawMs=0;
  for(let n=0;n<loops;n++){
   let current='';
   for(const q of frames){
    if(current!==q.id){pose.equip(q.id);current=q.id;}
    const p=q.frame.phaseProgress,weight=Math.cos(p*6.6),reaction=-.8,leanX=weight*.052+ .02,leanZ=-.044;
    st.sampleForgeStance(q.frame,stance);
    for(let sub=0;sub<repeat;sub++){
     hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({phase:.34,move:q.pace,time:q.frame.t,strideBalance:false});
     hero.rig.hips.position.x=stance.x;hero.rig.hips.position.z=stance.z;
     hero.rig.hips.rotation.y+=stance.turn;hero.rig.head.rotation.y-=stance.turn*.78;hero.rig.torso.rotation.x+=leanX;hero.rig.torso.rotation.z+=leanZ;
     const begin=performance.now();
     pose.draw({frame:q.frame,move:q.pace,time:q.frame.t,weight,reaction,leanX,leanZ,stanceX:stance.x,stanceY:-stance.crouch,stanceZ:stance.z,stanceTurn:stance.turn});
     drawMs+=performance.now()-begin;poses++;
    }
   }
  }
  const cpu=process.cpuUsage(cpuStart);
  return {poses,drawWallPerFrame:drawMs/poses,batchCpuPerFrame:(cpu.user+cpu.system)/1000/poses,batchWallPerFrame:(performance.now()-wallStart)/poses};
 }
 return {run};
}
const kits=await Promise.all(roots.map(create));
const result={notes:'Standard GLB actual mount draw, 60 Hz fixed active ticks duplicated per render at 120Hz; same pose setup both; CPU test shared host, not GPU/iPhone',groups:{}};
const median=xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)];
for(const group of ['single','twoHand','paired']){
 for(const repeat of [1,2]){
  const key=group+'-'+(repeat*60)+'Hz';
  for(const kit of kits)kit.run(group,repeat,4); // warm distinct JITs
  const measurements=[[],[]];
  for(let pass=0;pass<7;pass++){
   const order=pass%2?[1,0]:[0,1];
   for(const i of order)measurements[i].push(kits[i].run(group,repeat,4));
  }
  const summarize=rows=>({posesPerBatch:rows[0].poses,drawWallMedian:median(rows.map(x=>x.drawWallPerFrame)),cpuMedian:median(rows.map(x=>x.batchCpuPerFrame)),wallMedian:median(rows.map(x=>x.batchWallPerFrame)),raw:rows});
  const a=summarize(measurements[0]),b=summarize(measurements[1]);
  result.groups[key]={baseline:a,candidate:b,deltaCpuMs:b.cpuMedian-a.cpuMedian,deltaDrawWallMs:b.drawWallMedian-a.drawWallMedian,cpuPercentChange:(b.cpuMedian/a.cpuMedian-1)*100};
  process.stderr.write(key+' CPU delta '+(b.cpuMedian-a.cpuMedian).toFixed(4)+'ms\n');
 }
}
console.log(JSON.stringify(result,null,2));
