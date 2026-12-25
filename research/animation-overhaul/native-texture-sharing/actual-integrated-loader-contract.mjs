import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const game=new URL('./integration/phase-i-native-unarmed-review/game-copy/',import.meta.url);
const threeURL=new URL('vendor/three.module.min.js',game).href;
// Exact portable browser import map canonicalizes the other Three path to this
// renderer. Node test maps only that one path, not source/asset internals.
registerHooks({resolve(specifier,context,nextResolve){if(specifier.includes('site/.sites-checkout/dist/vendor/three.module.min.js'))return nextResolve(threeURL,context);return nextResolve(specifier,context);}});
const T=await import(threeURL);
const {loadMarshal}=await import(new URL('candidate-reference/model-loader.mjs',game));
const {prepareNativeUnarmed}=await import(new URL('native-private-loader.mjs',game));
const {snapshotBindWrists}=await import(new URL('native-render-transaction.mjs',game));
globalThis.self=globalThis;
globalThis.ProgressEvent??=class {constructor(type,opts){this.type=type;Object.assign(this,opts)}};
const dims=JSON.parse(fs.readFileSync('all-image-dimensions.json'));
const decode=[],closed=[];
globalThis.createImageBitmap=async blob=>{
 const sha=crypto.createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex'),d=dims[sha];
 assert(d,'Unknown exact texture bytes '+sha);decode.push(sha);return {width:d[0],height:d[1],sha,close(){closed.push(sha);}};
};
const builtinFetch=globalThis.fetch;
let corruptMount=false,abortAtNativeChunk=false;
globalThis.fetch=async(u,o={})=>{
 const url=u instanceof URL?u:new URL(u);if(url.protocol!=='file:')return builtinFetch(u,o);
 if(o.signal?.aborted)throw new DOMException('Aborted','AbortError');
 let b=fs.readFileSync(url);if(corruptMount&&url.pathname.endsWith('/mount-spec.json')){b=Buffer.from(b);b[0]^=1;}
 return new Response(b,{status:200});
};
const L=await loadMarshal(()=>{},{retainBytes:true});
assert.equal(L.textures,46);assert.equal(L.sourceTextures.length,46);assert.equal(decode.length,43);
const world=new T.Scene(),source=L.scene;world.add(source);world.updateMatrixWorld(true);
const bind=snapshotBindWrists(T,source);
const renderer={shadowMap:{}},camera=new T.PerspectiveCamera(),weaponPose={traceProp:()=>null};
const opts={THREE:T,world,sourceRoot:source,originalBindRoot:bind,originalBytes:L.sourceBytes,sourceTextures:L.sourceTextures,weaponPose,renderer,post:null};
function snap(){const a=[];source.traverse(o=>a.push([o.name,o.visible,o.layers.mask,o.castShadow,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()]));return a;}
const originalSnap=snap(),first=decode.length;
const bridge=await prepareNativeUnarmed(opts);assert.equal(decode.length-first,4);
const rows=[];bridge.renderParent.traverse(m=>{if(m.isMesh)for(const t of Object.values(m.material))if(t?.isTexture)rows.push(t);});
const sourceBySHA=new Map(L.sourceTextures.map(t=>[t.image.sha,t.source]));
assert(rows.filter(t=>sourceBySHA.has(t.image.sha)).every(t=>t.source===sourceBySHA.get(t.image.sha)));
assert.equal(source.getObjectByName('hand_l').isBone,true);
const nativeBones=new Set();bridge.renderParent.traverse(o=>{if(o.isBone)nativeBones.add(o.name);});assert.equal(nativeBones.size,115);
const eight=[];bridge.renderParent.traverse(o=>{if(o.userData.valveNativeEightInfluences)eight.push(o);});assert(eight.length>=2);
for(const o of eight){if(!o.isSkinnedMesh)continue;assert(o.geometry.getAttribute('skinIndex2'));assert(o.geometry.getAttribute('skinWeight2'));}
const eligible={ok:true},r=bridge.syncAfterFixed({tick:1,eligible});assert(r.active,r.reason);let drawCount=0;
const d=bridge.draw({camera,renderer,eligible,drawWorld(){drawCount++;return 1;}});assert(d.active);assert.equal(drawCount,1);assert.deepEqual(snap(),originalSnap);
bridge.dispose();assert.equal(closed.length,4);assert(closed.every(s=>!sourceBySHA.has(s)));assert.deepEqual(snap(),originalSnap);
const beforeFail=decode.length;closed.length=0;corruptMount=true;
await assert.rejects(()=>prepareNativeUnarmed(opts),/SHA mismatch/);assert.equal(decode.length-beforeFail,4);assert.equal(closed.length,4);assert(closed.every(s=>!sourceBySHA.has(s)));assert.deepEqual(snap(),originalSnap);corruptMount=false;
closed.length=0;const abortController=new AbortController(),beforeAbort=decode.length;await assert.rejects(()=>prepareNativeUnarmed({...opts,signal:abortController.signal,onProgress(i){if(i===2)abortController.abort();}}),/aborted|Abort/);assert.equal(decode.length-beforeAbort,0);assert.equal(closed.length,0);
console.log(JSON.stringify({pass:true,actualSourceLoader:{images:43,textures:46,meshes:L.meshes,bones:L.joints},actualNativePrepare:{newDecode:4,bones:nativeBones.size,eightWeightMeshCount:eight.filter(o=>o.isSkinnedMesh).length,drawCount,sourceUnchanged:true},normalDispose:'4 unique images only',mountDigestFailure:'4 unique images only',nativeChunkAbort:'0 decodes/close',limits:'Exact loader/GLBs/adapter/mount and CPU draw transaction; fake bitmap decode and no actual GPU/device'},null,2));
