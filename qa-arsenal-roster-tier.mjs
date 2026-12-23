// Test-only explicit current roster tier loader. A test result must verify
// both requested path and actual hero triangle count, never trust a label.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRoster} from './dist/roster-assets.js';
export async function loadAuditRoster(tier='standard'){
 assert(['standard','ultra'].includes(tier),'invalid audit tier '+tier);
 const paths=[],folder=tier==='ultra'?'ultra':'detail';
 const result=await loadRoster(()=>{},async url=>{
  paths.push(url.pathname);const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 },tier);
 assert.equal(paths.length,6);assert(paths.every(path=>path.includes('/roster/'+folder+'/')),paths.join('\n'));
 let heroTriangles=0;result.praetor.traverse(o=>{if(o.isMesh)heroTriangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;});
 assert.equal(heroTriangles,tier==='ultra'?131104:65552,'actual Praetor geometry must match current audited tier');
 return {result,heroTriangles,tier,folder};
}
