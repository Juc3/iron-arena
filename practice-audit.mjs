import assert from 'node:assert/strict';
import {spawnPractice,makePractice,stepPractice,practiceLockChange,practiceHud,rollPhaseLabel,swipeDirection,HOLD_TICKS,BEATS} from './dist/practice.js';
import {pickSwipeTarget} from './dist/lock.js';
import {step,ROLL} from './dist/motion.js';
const s=spawnPractice(),p=makePractice();
const f=(x=0,z=3.8,lock=null,started=false,finished=false)=>stepPractice(p,{x,z,lock,started,finished});
assert.equal(s.z,-7);assert.equal(s.heading,0);
let ticks=0;while(s.z<-.01){step(s,{z:1},1/60);f(s.x,s.z);assert(++ticks<200);}
assert.equal(p.stage,1);
f(0,3.8);assert.equal(p.stage,2);
for(const id of ['one','two','three']){
 for(let j=1;j<HOLD_TICKS;j++)f(0,3.8,id);
 assert(!p.targets.has(id));f(0,3.8,id);assert(p.targets.has(id));
}
assert.equal(p.stage,3);
f(0,3.8,'three',true);assert.equal(p.stage,3);
practiceLockChange(p);f(0,3.8,'two',false,true);assert.equal(p.stage,3);
f(0,3.8,'two',true);f(0,3.8,'two',false,true);assert.equal(p.stage,4);
const q=makePractice('timing');
while(q.ticks<BEATS[0]-1)stepPractice(q,{});
stepPractice(q,{started:true});assert(!q.pending,'unpainted cue awards no early input');assert(practiceHud(q)[3]);
q.shown=q.beat;stepPractice(q,{started:true});assert(q.pending);assert.equal(q.hits,0);
stepPractice(q,{finished:true});assert.equal(q.hits,1);stepPractice(q,{finished:true});assert.equal(q.hits,1);
for(let i=0;i<420;i++)stepPractice(q,{});
assert.match(practiceHud(q)[1],/^1 of 3/);
const free=makePractice('free');stepPractice(free,{x:0,z:0,lock:'one',started:true,finished:true});assert.equal(free.stage,0);
const front={x:0,z:7},right={x:-4,z:7},left={x:4,z:7},rear={x:0,z:-3},player={x:0,z:0};
assert.equal(pickSwipeTarget([front,right,left,rear],front,player,0,.28,1),right);
assert.equal(pickSwipeTarget([front,right,left,rear],front,player,0,.28,-1),left);
assert.equal(pickSwipeTarget([front,rear],front,player,0,.28,1),front);
assert.equal(swipeDirection(64,39),0);assert.equal(swipeDirection(-72,15),-1);
for(const [time,reserve,label] of [[null,25,'Ready'],[null,24,'Low reserve'],[.01,75,'Coil'],[ROLL.activeStart,75,'Dodge'],[ROLL.activeEnd,75,'Recover']])assert.equal(rollPhaseLabel({rollTime:time,stamina:reserve}),label);
console.log('PASS: approach, sustained distinct locks, full locked recovery, visible timing, misses, free floor, bounded swipe, and actual roll phases.');
