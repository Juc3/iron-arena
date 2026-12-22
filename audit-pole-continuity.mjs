// Deterministic visual pole continuity gate across display cadences.
// Comparison numbers are measured against exact prior public 5915327.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {sampleForgePole,forgeGripStandoff,usesForgePole} from './dist/forge-pole-art.js';
const gates={
 30:{'rivet-sweep':1.62,'rivet-cleave':2.05,'weavers-cross':1.65,'weavers-double':1.42},
 60:{'rivet-sweep':.95,'rivet-cleave':1.40,'weavers-cross':1.02,'weavers-double':.80},
 90:{'rivet-sweep':.70,'rivet-cleave':1.12,'weavers-cross':1.02,'weavers-double':.65},
 120:{'rivet-sweep':.55,'rivet-cleave':.90,'weavers-cross':.85,'weavers-double':.50}
};
for(const action of Object.keys(gates[60]))for(const side of [-1,1]){
 for(const phase of ['idle','windup','active','recovery'])for(const p of [0,.13,.49,.75,1]){
  const f={move:{action},phase,phaseProgress:p};
  const theta=sampleForgePole(f,side,.9);
  assert(Number.isFinite(theta));
  if(phase!=='active'||p===0||p===1||!usesForgePole(f,side))assert.equal(theta,.9);
  const standoff=forgeGripStandoff(f);assert(standoff>=0&&standoff<=.012);
  if(action!=='rivet-cleave'||phase!=='active'||p===0||p===1)assert.equal(standoff,0);
 }
}
const rows=[];
for(const [hz,tier] of [[30,'standard'],[60,'standard'],[90,'standard'],[120,'standard'],[60,'ultra']]){
 const data=JSON.parse(execFileSync(process.execPath,['audit-motion-baseline.mjs',process.cwd()],{encoding:'utf8',maxBuffer:2**21,env:{...process.env,IRON_POSE_HZ:String(hz),IRON_GEOMETRY:tier}}));
 for(const row of data){
  assert(Number.isFinite(row.maxAngle)&&Number.isFinite(row.maxStep));
  assert(row.maxPlantedAnkleError<.02,row.action+' foot anchor error');
  const max=gates[hz][row.action];
  if(max!==undefined){
   assert(row.maxAngle<max,row.action+' '+hz+' Hz arm rotation exceeds the accepted continuity gate: '+row.maxAngle);
   assert(row.maxBoundaryAngle<.56,row.action+' phase seam exceeded bounded rotation');
   rows.push({tier,hz,action:row.action,maxJointRadians:row.maxAngle,maxBoundaryRadians:row.maxBoundaryAngle,tipStep:row.maxActiveTipDelta});
  }
 }
}
console.log(JSON.stringify(rows,null,2));
console.log('PASS 20 actual articulated Standard/Ultra multi-cadence pole continuity comparisons. Physical device cadence unverified.');
