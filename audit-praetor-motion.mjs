import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {PRAETOR_MOTION,samplePraetorMotion} from './dist/praetor-motion.js';
const {FORGE_MOVES}=await import(pathToFileURL(resolve(process.argv[2]??'dist/forge-moves.js')).href);
const moves=Object.values(FORGE_MOVES).flat();
const out=new Float64Array(7), seq=(move,phase,p)=>{assert.equal(samplePraetorMotion({move,phase,phaseProgress:p},out),true);return [...out];};
const zero=Array(7).fill(0), tolerance=[.156,.086,.075,.08,.057,.03,.048];
assert.equal(moves.length,15);
assert.deepEqual(Object.keys(PRAETOR_MOTION).sort(),moves.map(x=>x.action).sort());
assert.equal(samplePraetorMotion(null,out),false);
assert.deepEqual([...out],zero);
let n=0, vmax=0;
for(const m of moves){
 const phases=['windup','active','recovery'];
 const clip=PRAETOR_MOTION[m.action];
 assert.deepEqual(seq(m,'windup',0),zero,m.action+' enters neutral');
 assert.deepEqual(seq(m,'recovery',1),zero,m.action+' exits neutral');
 assert.deepEqual(seq(m,'windup',1),seq(m,'active',0),m.action+' load continuity');
 assert.deepEqual(seq(m,'active',1),seq(m,'recovery',0),m.action+' follow continuity');
 for(const p of phases){
  let last=seq(m,p,0);
  for(let i=1;i<=120;i++){
   const a=seq(m,p,i/120);n++;
   for(let c=0;c<7;c++){
    assert(Number.isFinite(a[c])&&Math.abs(a[c])<=tolerance[c],m.action+' bounds channel '+c);
    vmax=Math.max(vmax,Math.abs(a[c]-last[c])*120/m[p]);
   }
   last=a;
  }
 }
 const contact=m.hitWindows?.[0]??[m.contactFrom,m.contactTo];
 assert.deepEqual(seq(m,'active',(contact[0]+contact[1])/2),[...clip.contact],m.action+' uses actual gameplay contact metadata');
 if(clip.second){
  const second=m.hitWindows[1];
  assert.deepEqual(seq(m,'active',(second[0]+second[1])/2),[...clip.second],m.action+' second contact');
  assert(Math.sign(clip.contact[1])!==Math.sign(clip.second[1]),m.action+' shifts weight in opposite directions');
 }
}
assert(Object.values(FORGE_MOVES).every(set=>new Set(set.map(m=>JSON.stringify(PRAETOR_MOTION[m.action].contact))).size===3));
assert.equal(samplePraetorMotion({move:{action:'unknown'},phase:'active'},out),false);
assert.deepEqual([...out],zero);
console.log(`${moves.length} clips, ${n} sampled phase poses; onsets, contacts, hand-offs, exact neutral recovery, ranges and reversals checked. Peak per-channel sampled rate: ${vmax.toFixed(2)} units/s.`);
