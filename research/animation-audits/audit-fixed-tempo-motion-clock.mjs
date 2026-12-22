/* Actual Three.js r180 stationary rig + fixed 60 Hz game clock. 
   Render-sampling cadence and game tempo are independent. No actual GPU benchmark.
   node audit-fixed-tempo-motion.mjs /absolute/checkout standard > results.json */
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const cwd=process.argv[2]; if(!cwd)throw Error('Supply checkout path');
const detail=process.argv[3]??'standard';
const variants=process.argv.includes('--all-variants')?[0,1,2]:[0];
const mod=file=>import(pathToFileURL(path.join(cwd,'dist',file)).href);
const T=await mod('vendor/three.module.min.js');
const {loadRoster}=await mod('roster-assets.js'),{makeFoundryHero}=await mod('roster-runtime.js');
const {createArmament,ARMAMENT_ART,poseArmamentDetail}=await mod('combat-art.js');
const {makeCombatPose}=await mod('combat-pose.js'),{makeHeroLinkages}=await mod('hero-linkages.js');
const {FORGE_MOVES}=await mod('forge-moves.js'),{forgeFollowupFor}=await mod('forge-combos.js'),{forgeChargedMoveFor}=await mod('forge-charge.js');
const {makeGait,buildFootIK}=await mod('foot-gait.js'),{makeForgeFootwork}=await mod('forge-footwork.js'),{sampleForgeStance}=await mod('forge-stance.js');
const makeVisualClock=(await mod('forge-presentation-clock.js').catch(()=>({}))).makeForgePresentationClock;
const applySupport=(await mod('forge-support-balance.js').catch(()=>({}))).applyForgeSupportBalance;
const {createCombatant,startAttack,advanceCombat}=await mod('combat-core.js'),{gameTempoForMode}=await mod('game-tempo.js');
const roster=await loadRoster(()=>{},async u=>{const b=await readFile(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},detail);
const hero=makeFoundryHero(T,roster.praetor),scene=new T.Scene();scene.add(hero.group);
const pose=makeCombatPose(T,hero.rig,createArmament,poseArmamentDetail),solve=buildFootIK(T,hero.rig),links=makeHeroLinkages(T,hero);
const mount=hero.group.children.find(n=>n===hero.group.children.at(-3)),offMount=hero.group.children.at(-2);
const root={x:0,z:0,heading:0},dtFixed=1/60,st={x:0,z:0,crouch:0};
const point=()=>new T.Vector3(),quat=()=>new T.Quaternion();
const nodes=[hero.rig.hips,hero.rig.torso,hero.rig.head,...hero.rig.legs.flatMap(a=>[a.shoulder,a.elbow,a.thigh,a.knee,a.ankle])];
const names=['hips','torso','head',...hero.rig.legs.flatMap(a=>['shoulder','elbow','thigh','knee','ankle'].map(x=>x+(a.s<0?'L':'R')))];
const base=Object.values(FORGE_MOVES).flat(),specs=[...base.map(move=>({move,kind:'base'})),...base.map(move=>({move:forgeFollowupFor(move.action).move,kind:'link',opener:move.action})),...Object.keys(FORGE_MOVES).map(id=>({move:forgeChargedMoveFor(id),kind:'charged'}))];
const fix=x=>Number(x.toFixed(6));
const rows=[];
for(const {move,kind,opener} of specs){
 if(!move||process.env.IRON_ACTION_FILTER&&!process.env.IRON_ACTION_FILTER.includes(move.action))continue;pose.equip(move.id);
 for(const tempo of [100,115,125])for(const hz of [30,60,120])for(const variant of variants){
  const visualClock=makeVisualClock?.();
  const gait=makeGait(),fw=makeForgeFootwork(),fighter=createCombatant('hero');gait.reset(root);startAttack(fighter,move,0);
  let accum=0,frame=null,t=0,last=null,lastPhase='idle',frames=0,simTicks=0,hitTicks=[],maxJointStep=0,maxElbowStep=0,maxTipStep=0,maxBoundary=0,maxPlant=0,maxGrip=0,worstJoint='',phaseChanges=0;
  const dt=1/hz,scale=gameTempoForMode('combat',tempo);
  function present(f,dt){
   hero.rig.hips.position.x=hero.rig.hips.position.z=0;hero.pose({move:0,phase:0,time:t+.4,grounded:true,strideBalance:!f});
   const y0=hero.rig.hips.position.y,brace=sampleForgeStance(f,st,true);
   const stanceTurn=brace?(st.turn??0):0;
   if(brace){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;hero.rig.hips.rotation.y+=stanceTurn;hero.rig.head.rotation.y-=stanceTurn*.78;}
   const legs=fw.sample(brace?f:null,gait.data,0,dt);
   if(brace&&f.phase!=='active'&&applySupport?.(st,legs,root.x,root.z,0,f)){hero.rig.hips.position.x=st.x;hero.rig.hips.position.z=st.z;}
   let y=solve(legs,0,st.crouch)??0;
   if(brace){const p=f.phaseProgress,u=p*p*(3-2*p),env=f.phase==='windup'?u:f.phase==='active'?1:1-u;y+=(hero.rig.hips.position.y-y0-y)*env;}
   pose.draw({frame:f,variant,time:t+.4,move:0,stanceX:st.x,stanceY:y,stanceZ:st.z,stanceTurn,authoredMotion:true,carryPhase:0,carrySupport:0,carryLoad:0});
   links.update();scene.updateMatrixWorld(true);
   const tips=[mount.localToWorld(point().fromArray(ARMAMENT_ART[move.id].contact))];
   if(move.id==='weavers')tips.push(offMount.localToWorld(point().fromArray(ARMAMENT_ART[move.id].contact)));
   for(const leg of hero.rig.legs){
    const foot=legs.feet.find(a=>a.side===leg.s);
    if(foot.y<.001){const ankle=leg.ankle.getWorldPosition(point());maxPlant=Math.max(maxPlant,ankle.distanceTo(point().set(foot.x,.163,foot.z)));}
   }
   const hands=hero.rig.legs.map(a=>a.elbow.getObjectByName('combat-grip-'+(a.s>0?'R':'L')));
   const checks=move.id==='weavers'?[[hands[1],mount,0],[hands[0],offMount,0]]:ARMAMENT_ART[move.id].support?[[hands[1],mount,0],[hands[0],mount,ARMAMENT_ART[move.id].support[1]]]:[[move.id==='aegis'?hands[0]:hands[1],mount,0]];
   for(const [hand,holder,station] of checks){assert(hand.visible);maxGrip=Math.max(maxGrip,hand.getWorldPosition(point()).distanceTo(holder.localToWorld(point().set(0,station,0))));}
   return {points:nodes.map(n=>n.getWorldPosition(point())),qs:nodes.map(n=>n.getWorldQuaternion(quat())),tips};
  }
  last=present(null,0);
  const cutoff=move.duration/scale+.28;
  for(let n=1;n<=Math.ceil(cutoff*hz);n++){
   t=n*dt;accum+=dt*scale;let advanced=false;
   while(accum+1e-10>=dtFixed){advanced=true;accum-=dtFixed;frame=advanceCombat(fighter,dtFixed);if(frame)frame.presentationVariant=variant;simTicks++;if(frame?.canHit)hitTicks.push(simTicks);}
   const visualFrame=visualClock?.(frame,accum,dtFixed,!advanced&&dt<.012)||frame;
   const current=present(visualFrame,dt),phase=frame?.phase??'idle';
   const angles=current.qs.map((q,k)=>q.angleTo(last.qs[k]));
   const j=Math.max(...angles);
   if(j>maxJointStep){maxJointStep=j;worstJoint=names[angles.indexOf(j)]+' '+phase;}
   maxElbowStep=Math.max(maxElbowStep,...nodes.map((node,i)=>node.name.startsWith('elbow')?current.points[i].distanceTo(last.points[i]):0));
   maxTipStep=Math.max(maxTipStep,...current.tips.map((v,i)=>v.distanceTo(last.tips[i])));
   if(lastPhase!==phase){phaseChanges++;maxBoundary=Math.max(maxBoundary,j);}
   last=current;lastPhase=phase;frames++;
  }
  rows.push({action:move.action,kind,...(opener?{opener}:{}),tempo,hz,variant,frames,simTicks,hitTicks,maxJointStep:fix(maxJointStep),worstJoint,maxElbowStep:fix(maxElbowStep),maxTipStep:fix(maxTipStep),maxBoundary:fix(maxBoundary),maxPlant:fix(maxPlant),maxGrip:fix(maxGrip),phaseChanges});
 }
}
console.log(JSON.stringify({revision:T.REVISION,tier:detail,rows},null,2));
