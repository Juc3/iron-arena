// Fake browser texture loader/fetch test for lazy, retry-isolated packet ownership.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as Three from './dist/vendor/three.module.min.js';
import {primeHeavy,createHeavyProp} from './dist/arsenal-heavy.js';
global.document={};let hangImage=null,hangPacket=null;const nativeTimer=global.setTimeout;global.setTimeout=(fn,ms,...args)=>nativeTimer(fn,ms===12000&&(hangImage||hangPacket)?80:ms,...args);let failImage='gate-front-projection',failPacket='rift-talons',imageLoads=[],packetLoads=[];
class ImageLoader {
 load(url,onLoad,_progress,onError){
  imageLoads.push(url);
  if(hangImage&&url.includes(hangImage))return;
  queueMicrotask(()=>url.includes(failImage||'neverfail')?onError(Error('test fault')):onLoad({width:1,height:1}));
 }
}
const packetBytes=new Map();for(const id of ['gateward','carillon-maul','rift-talons','caldera-axe'])packetBytes.set(id,await readFile(new URL('./dist/arsenal-models/heavy/'+id+'.iah',import.meta.url)));
global.fetch=async url=>{
 const pathname=new URL(url).pathname,id=pathname.split('/').pop().replace('.iah','');packetLoads.push(id);
 if(id===hangPacket)return await new Promise(()=>{});
 if(id===failPacket)return {ok:false};
 const b=packetBytes.get(id);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
const T={...Three,ImageLoader};
assert.deepEqual(await Promise.all([primeHeavy(T,'gateward'),primeHeavy(T,'gateward')]),[false,false]);
assert.equal(packetLoads.filter(id=>id==='gateward').length,1);
assert.equal(await primeHeavy(T,'carillon-maul'),true);
assert.equal(await primeHeavy(T,'gateward'),false);
failImage=null;
assert.equal(await primeHeavy(T,'gateward'),true);
assert.equal(packetLoads.filter(id=>id==='gateward').length,1);
assert.equal(await primeHeavy(T,'rift-talons'),false);
failPacket=null;assert.equal(await primeHeavy(T,'rift-talons'),true);
assert.equal(packetLoads.filter(id=>id==='rift-talons').length,2);
assert.equal(createHeavyProp(T,'gateward').children.length>0,true);
hangPacket='caldera-axe';assert.equal(await primeHeavy(T,'caldera-axe'),false);hangPacket=null;
hangImage='caldera-head-projection';assert.equal(await primeHeavy(T,'caldera-axe'),false);hangImage=null;assert.equal(await primeHeavy(T,'caldera-axe'),true);
assert.equal(packetLoads.filter(x=>x==='caldera-axe').length,2);
console.log(JSON.stringify({success:true,packetLoads,imageRequests:imageLoads.length,failedMapAttempts:imageLoads.filter(url=>url.includes('gate-front-projection')).length}));
