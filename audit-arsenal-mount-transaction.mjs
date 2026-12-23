import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {loadAuditRoster} from './qa-arsenal-roster-tier.mjs';
import {makeFoundryHero} from './dist/roster-runtime.js';
import {makeCombatPose} from './dist/combat-pose.js';
import {createArsenalProp,poseArsenalDetail} from './dist/arsenal-props.js';
const {result:source}=await loadAuditRoster('standard');
const hero=makeFoundryHero(T,source.praetor);let fail=false;
const create=(t,id,options)=>{if(fail&&(id==='gateward'||id==='eclipse-talon'&&options?.mirror))throw Error('fixture unavailable');return createArsenalProp(t,id,options);};
const pose=makeCombatPose(T,hero.rig,create,poseArsenalDetail);
hero.pose({time:.5});pose.draw({time:.5});const old=pose.traceProp();assert(old?.userData.armamentId==='rivet');
fail=true;for(const [family,id] of [['aegis','gateward'],['weavers','eclipse-talon']]){
 assert.throws(()=>pose.equip(family,id));hero.pose({time:.5});pose.draw({time:.5});assert.equal(pose.traceProp(),old);assert.equal(pose.traceProp(1),null);
}
fail=false;assert(pose.equip('aegis','gateward'));hero.pose({time:.5});pose.draw({time:.5});assert.equal(pose.traceProp().userData.armamentId,'gateward');
assert(pose.equip('weavers','eclipse-talon'));hero.pose({time:.5});pose.draw({time:.5});assert.equal(pose.traceProp().userData.armamentId,'eclipse-talon');assert.equal(pose.traceProp(1).userData.armamentId,'eclipse-talon');
console.log('PASS failed single/paired mount transactions preserve old rig and exact ready prop; retry succeeds');
