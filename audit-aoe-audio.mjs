// Mock host + real virtual spell state: opt-in musical cues only on actual
// committed casts/confirmed game contacts. Not a real audio device test.
import assert from 'node:assert/strict';
import {makeWeaponSound} from './dist/weapon-sound.js';
import {AOE_SPELLS,makeAllSpellState,requestAllSpell,stepAllSpell,cancelAoe} from './dist/aoe-protocols.js';
const voices=[];let contexts=0,context=null,disconnects=0;
class Param{events=[];setValueAtTime(v,t){this.events.push(['set',v,t]);}linearRampToValueAtTime(v,t){this.events.push(['lin',v,t]);}exponentialRampToValueAtTime(v,t){this.events.push(['exp',v,t]);}}
class AudioMock{
 constructor(){contexts++;context=this;this.state='suspended';this.currentTime=0;this.destination={};}
 async resume(){this.state='running';}
 addEventListener(){}
 createOscillator(){const o={frequency:new Param(),connect:()=>{},disconnect:()=>{disconnects++;},start(t){this.startAt=t;},stop(t){this.stopAt=t;}};voices.push(o);return o;}
 createGain(){return {gain:new Param(),connect:()=>{},disconnect:()=>{disconnects++;}};}
}
const sound=makeWeaponSound({AudioContext:AudioMock});
sound.hit('sparks-cast');assert.equal(contexts,0);assert.equal(voices.length,0);assert(await sound.setEnabled(true));assert.equal(contexts,1);
const pitches=new Set();
for(const id of Object.keys(AOE_SPELLS))for(const type of ['cast','hit']){
 const before=voices.length;sound.hit(id+'-'+type);assert.equal(voices.length-before,2);
 const pair=voices.slice(before).map(o=>o.frequency.events[0][1]);pitches.add(pair.join('/'));for(const o of voices.slice(before)){assert(o.stopAt-o.startAt<.205);o.onended();}
}
assert.equal(pitches.size,6);assert.equal(disconnects,24);
let cases=0,commits=0,hits=0,denied=0,maxCues=0,peak=0;
for(const [id,spec] of Object.entries(AOE_SPELLS))for(const tempo of [1,1.15,1.25])for(const distance of [.9,1.5,2.6,4.1])for(const scenario of ['normal','cancel','preview','muted']){
 const s=makeAllSpellState(),p={x:0,z:0,heading:.17,stamina:100},m={target:{x:.17*distance,z:.985*distance},actor:{hp:100},collider:{radius:.61}};const before=voices.length;
 await sound.setEnabled(scenario!=='muted');assert.equal(requestAllSpell(s,id,p,m,null,false),null);let events=0,nHits=0;
 const n=Math.ceil((spec.windup+spec.duration+spec.cooldown+.2)*60);
 for(let k=0;k<n;k++){
  context.currentTime+=1/60/tempo;
  if(scenario==='cancel'&&k===Math.floor(spec.windup*60*.5))cancelAoe(s);
  const e=stepAllSpell(s,p,m,1/60,null);
  if(e?.kind==='cast'){events++;commits++;assert.match(requestAllSpell(s,id,p,m,null,false),/recharging/);denied++;if(scenario!=='preview')sound.hit(id+'-cast');}
  if(e?.kind==='hit'){events++;nHits++;hits++;if(scenario!=='preview')sound.hit(id+'-hit');}
 }
 assert(nHits<=spec.maxHits);maxCues=Math.max(maxCues,events);if(scenario==='cancel'){assert.equal(events,0);assert.equal(p.stamina,100);}
 if(scenario==='normal')assert.equal(voices.length-before,events*2);else assert.equal(voices.length-before,0);
 const current=voices.slice(before);for(const o of current){const count=current.filter(v=>v.startAt<=o.startAt&&v.stopAt>o.startAt).length;peak=Math.max(peak,count);}
 cases++;
}
assert.equal(contexts,1);assert(peak<=4);await sound.setEnabled(false);const n=voices.length;sound.hit('halo-cast');assert.equal(voices.length,n);
console.log({cases,commits,hits,denied,maxCues,peak,uniquePitchPairs:pitches.size,muteDefault:true});
