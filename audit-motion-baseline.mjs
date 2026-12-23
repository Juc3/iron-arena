import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const cwd = process.argv[2];
if(!cwd) throw new Error('Usage: node audit-motion-baseline.mjs /absolute/repo/path');
const mod = async file => import(pathToFileURL(path.join(cwd,'dist',file)).href);
const T=await mod('vendor/three.module.min.js');
const {loadRoster}=await mod('roster-assets.js');
const {makeFoundryHero}=await mod('roster-runtime.js');
const {createArmament,poseArmamentDetail,ARMAMENT_ART}=await mod('combat-art.js');
const {makeCombatPose}=await mod('combat-pose.js');
const {FORGE_MOVES}=await mod('forge-moves.js');
const {sampleForgeStance}=await mod('forge-stance.js');
const {makeForgeFootwork}=await mod('forge-footwork.js');
const {makeGait,buildFootIK}=await mod('foot-gait.js');
const roster=await loadRoster(()=>{},async url=>{const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},process.env.IRON_GEOMETRY||'standard');
const hero=makeFoundryHero(T,roster.praetor),world=new T.Group(),actor=new T.Group();
world.add(actor);actor.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig);
const hz=Number(process.env.IRON_POSE_HZ)||60,dt=1/hz,point=()=>new T.Vector3(),q=()=>new T.Quaternion(),root={x:0,z:0,heading:0};
const nodes=[hero.rig.hips,hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee,a.ankle])];
const snap=id=>{
 world.updateMatrixWorld(true);
 const prop=hero.group.children.at(-2), tip=prop.localToWorld(point().fromArray(ARMAMENT_ART[id].contact));
 return {points:[...nodes.map(n=>n.getWorldPosition(point())),tip],rot: nodes.map(n=>n.getWorldQuaternion(q()))};
};
const fmt=n=>Number(n.toFixed(5));
const names=['hips','torso','head',...hero.rig.legs.flatMap(a=>['shoulder','elbow','thigh','knee','ankle'].map(x=>x+(a.s<0?'L':'R'))),'weaponTip'];
const report=[];
for(const [id,moves] of Object.entries(FORGE_MOVES)){
 pose.equip(id);
 for(const move of moves){
   const gait=makeGait(),footwork=makeForgeFootwork(),st={x:0,z:0,crouch:0};gait.reset(root);
   const frames=[],angles=[],samples=[],duration=move.windup+move.active+move.recovery;
   let maxStep=0,maxAngle=0,worst='',worstAngle='',maxBoundary=0,maxBoundaryAngle=0,minAnchor=Infinity,maxAnchor=0;
   function sample(t,frame){
    hero.rig.hips.position.x=hero.rig.hips.position.z=0;
    hero.pose({grounded:true,time:.4+t,move:0,strideBalance:!frame});
    const authored=hero.rig.hips.position.y;
    const brace=sampleForgeStance(frame,st,true);
    const stanceTurn=brace?(st.turn??0):0;
    if(brace){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;}
    const g=footwork.sample(brace?frame:null,gait.data,0,dt);
    let y=solve(g,0,st.crouch)??0;
    if(brace){const p=frame.phaseProgress,u=p*p*(3-2*p);const envelope=frame.phase==='windup'?u:frame.phase==='active'?1:1-u;y+=(hero.rig.hips.position.y-authored-y)*envelope;}
    pose.draw({frame,time:.4+t,move:0,stanceX:st.x,stanceY:y,stanceZ:st.z,stanceTurn,authoredMotion:true,carryPhase:0,carrySupport:0,carryLoad:0});
    world.updateMatrixWorld(true);
    for(const leg of hero.rig.legs){const f=g.feet.find(a=>a.side===leg.s);if(f.y<.001){const p=leg.ankle.getWorldPosition(point());let e=p.distanceTo(point().set(f.x,.163,f.z));minAnchor=Math.min(minAnchor,e);maxAnchor=Math.max(maxAnchor,e);}}
    return snap(id);
   }
   let last=sample(-dt,null),prevPhase='idle';
   for(let i=0;i<=Math.ceil(duration/dt)+2;i++){
    const t=i*dt;
    let phase='idle',p=0;
    if(t<move.windup){phase='windup';p=t/move.windup;}
    else if(t<move.windup+move.active){phase='active';p=(t-move.windup)/move.active;}
    else if(t<duration){phase='recovery';p=(t-move.windup-move.active)/move.recovery;}
    const frame=phase==='idle'?null:{move,t,phase,phaseProgress:p,yaw:0};
    const s=sample(t,frame);
    const d=s.points.map((v,k)=>v.distanceTo(last.points[k])),a=s.rot.map((v,k)=>v.angleTo(last.rot[k]));
    const dm=Math.max(...d),am=Math.max(...a);
    if(dm>maxStep){maxStep=dm;worst=names[d.indexOf(dm)]+' '+phase+' '+fmt(t);}
    if(am>maxAngle){maxAngle=am;worstAngle=names[a.indexOf(am)]+' '+phase+' '+fmt(t);}
    if(phase!==prevPhase){maxBoundary=Math.max(maxBoundary,dm);maxBoundaryAngle=Math.max(maxBoundaryAngle,am);}
    if(phase==='active')frames.push(d.at(-1));
    samples.push({t:fmt(t),phase,tip:s.points.at(-1).toArray().map(fmt),hips:s.points[0].toArray().map(fmt),maxNodeStep:fmt(dm),maxNodeAngle:fmt(am)});
    last=s;prevPhase=phase;
   }
   report.push({action:move.action,maxStep:fmt(maxStep),worst,maxAngle:fmt(maxAngle),worstAngle,maxBoundary:fmt(maxBoundary),maxBoundaryAngle:fmt(maxBoundaryAngle),maxPlantedAnkleError:fmt(maxAnchor),minActiveTipDelta:fmt(Math.min(...frames)),maxActiveTipDelta:fmt(Math.max(...frames)),samples});
 }
}
console.log(JSON.stringify(report));
