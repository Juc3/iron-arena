import assert from 'node:assert/strict';
import {makeLatestSelection} from './dist/arsenal-selection.js';
const controller=makeLatestSelection(),deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const a=deferred(),b=deferred();
const first=controller.request('first',()=>a.promise);const next=controller.request('next',()=>b.promise);
assert(first.loading&&next.loading);assert.equal(controller.take(),null);a.resolve(true);assert.equal(await first.promise,false);assert.equal(controller.pending(),next);
b.resolve(true);assert.equal(await next.promise,true);assert.equal(controller.take().id,'next');assert.equal(controller.take(),null);
const c=deferred(),cancelled=controller.request('cancelled',()=>c.promise);controller.cancel();c.resolve(true);assert.equal(await cancelled.promise,false);assert.equal(controller.take(),null);
const d=deferred(),failed=controller.request('failed',()=>d.promise);d.reject(Error('offline'));assert(await failed.promise);assert.equal(controller.take().prepared,false);
const sync=controller.request('original',()=>null);assert.equal(sync.loading,false);assert.equal(controller.pending(),null);
let checks=0;for(let i=0;i<100;i++){const x=deferred(),y=deferred(),u=controller.request('x',()=>x.promise),v=controller.request('y',()=>y.promise);if(i%2){y.resolve(true);await v.promise;x.resolve(true);await u.promise;}else{x.resolve(true);await u.promise;y.resolve(true);await v.promise;}assert.equal(controller.take().id,'y');checks++;}
console.log({latestIntentCases:checks+4});
const syncFailure=controller.request('bad-sync',()=>{throw Error('bad packet')});assert.equal(syncFailure.loading,false);assert.equal(syncFailure.prepared,false);assert.equal(controller.pending(),null);
const syncFalse=controller.request('missing',()=>false);assert.equal(syncFalse.prepared,false);assert.equal(controller.pending(),null);
const {ARSENAL}=await import('./dist/arsenal-registry.js');const {arsenalRequiresPrepared}=await import('./dist/arsenal-props.js');
assert.equal(ARSENAL.filter(x=>arsenalRequiresPrepared(x.id)).length,10);assert(ARSENAL.slice(0,5).every(x=>!arsenalRequiresPrepared(x.id)));assert(ARSENAL.filter(x=>x.spells).every(x=>!arsenalRequiresPrepared(x.id)));
console.log({syncFailures:2,requiredPackets:10,explicitArcanaFallback:5});
