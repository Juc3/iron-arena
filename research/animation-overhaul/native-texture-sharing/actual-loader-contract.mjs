import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {verifiedSharedImagePlugin,disposeNativeModelShared} from './verified-shared-embedded-images.mjs';
import * as T from '../phase-i-next-review/portable/phase-i-native-unarmed-review/game-copy/vendor/three.module.min.js';
import {GLTFLoader} from '../phase-i-next-review/portable/phase-i-native-unarmed-review/game-copy/vendor/addons/loaders/GLTFLoader.js';
globalThis.self=globalThis;globalThis.ProgressEvent??=class{constructor(type,opts){this.type=type;Object.assign(this,opts)}};
const source=new Uint8Array(fs.readFileSync('../hip-armor-audit/marshal-dark-medial-tassets.glb'));
const native=new Uint8Array(fs.readFileSync('../human-upper-body-work/valve-native-glove/target-interface/full-character/marshal-valve-native-main-only-diagnostic.glb'));
const dims=JSON.parse(fs.readFileSync('all-image-dimensions.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(hash(source),'c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9');
assert.equal(hash(native),'71db5b58636482f80a3fbc73e1bd5ba088b9fb69c16d684049e723270a8b13a7');
const decode=[],closed=[];
globalThis.createImageBitmap=async blob=>{
 const sha=hash(Buffer.from(await blob.arrayBuffer())),d=dims[sha];assert(d,'Unknown image '+sha);
 decode.push(sha);return {width:d[0],height:d[1],sha,close(){closed.push(sha);}};
};
const buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
async function load(b,register){const loader=new GLTFLoader();if(register)loader.register(register);const g=await loader.parseAsync(buffer(b),'');return {g,maps:await g.parser.getDependencies('texture')};}
const tex=t=>[t.image.sha,t.image.width,t.image.height,t.colorSpace,t.channel,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.generateMipmaps,t.anisotropy,t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.format,t.internalFormat,t.type,t.mapping,t.offset.toArray(),t.repeat.toArray(),t.center.toArray(),t.rotation,t.matrixAutoUpdate,t.userData.mimeType];
const geom=g=>{const out=[];g.scene.traverse(m=>{if(!m.isMesh)return;const G=m.geometry;
 const attrs=Object.entries(G.attributes).map(([k,a])=>[k,a.itemSize,a.count,hash(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))]);
 const morph=Object.entries(G.morphAttributes).map(([k,as])=>[k,as.map(a=>hash(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)))]);
 const maps=Object.entries(m.material).filter(([k,t])=>t?.isTexture).map(([k,t])=>[k,tex(t)]);
 out.push([m.name,attrs,morph,G.index?hash(Buffer.from(G.index.array.buffer,G.index.array.byteOffset,G.index.array.byteLength)):null,maps]);
 });return out;};
const S=await load(source);assert.equal(decode.length,43);
const before=decode.length;let B=await load(native);assert.equal(decode.length-before,47);
const attached=g=>{const s=new Set();g.scene.traverse(m=>{if(m.isMesh)for(const t of Object.values(m.material))if(t?.isTexture)s.add(t);});return s;};const baselineAttached=attached(B.g),baselineActive=B.maps.map(t=>baselineAttached.has(t));const baselineMaps=B.maps.map(tex),baselineGeom=geom(B.g);assert.equal(baselineMaps.length,50);
disposeNativeModelShared(B.g,B.maps);B=null;closed.length=0;
const shared=verifiedSharedImagePlugin(T,source,native,S.maps),sBefore=decode.length,N=await load(native,shared.register);assert.equal(decode.length-sBefore,4);
const newAttached=attached(N.g),ignoredUnusedColor=[];for(let i=0;i<50;i++){const a=tex(N.maps[i]),b=baselineMaps[i];if(JSON.stringify(a)!==JSON.stringify(b)){assert(!newAttached.has(N.maps[i])&&!baselineActive[i]);assert.deepEqual(a.filter((x,j)=>j!==3),b.filter((x,j)=>j!==3));ignoredUnusedColor.push(i);} }
assert.deepEqual(geom(N.g),baselineGeom);
for(let i=0;i<46;i++){assert.notEqual(N.maps[i],S.maps[i]);assert.equal(N.maps[i].source,S.maps[i].source);}
for(let i=46;i<50;i++)assert(!shared.protectedSources.has(N.maps[i].source));
// Pinned Three WebGLTextures cache key (source object identity + fields).
const key=t=>[t.wrapS,t.wrapT,t.wrapR||0,t.magFilter,t.minFilter,t.anisotropy,t.internalFormat,t.format,t.type,t.generateMipmaps,t.premultiplyAlpha,t.flipY,t.unpackAlignment,t.colorSpace].join();
const srcActive=attached(S.g);
const uniqueGPU=ts=>new Map([...ts].map(t=>[t.source.uuid+':'+key(t),t]));
const srcGPU=uniqueGPU(srcActive),nativeGPU=uniqueGPU(newAttached),overlapGPU=[...nativeGPU].filter(([k])=>srcGPU.has(k));
function gpuBytes(t){let w=t.image.width,h=t.image.height,n=w*h*4;if(t.generateMipmaps)while(w>1||h>1){w=Math.max(1,w>>1);h=Math.max(1,h>>1);n+=w*h*4;}return n;}
const estimatedActiveSharedGPUBytes=overlapGPU.reduce((n,[,t])=>n+gpuBytes(t),0);

let activeGPUKeys=0,activeGPUMatch=0,activeGPUFormerlyUnused=0;
for(let i=0;i<46;i++)if(newAttached.has(N.maps[i])){
 activeGPUKeys++;const same=key(N.maps[i])===key(S.maps[i]);assert(same,'active GPU key '+i);
 if(srcActive.has(S.maps[i]))activeGPUMatch++;else activeGPUFormerlyUnused++;
}
shared.releaseParser();
disposeNativeModelShared(N.g,N.maps,shared.protectedSources,shared.protectedImages,shared.protectedTextures);

assert.equal(closed.length,4);assert(closed.every(x=>!S.maps.some(t=>t.image.sha===x)));
// Failure after images were loaded but before native scene return: only
// new images close, no original image close.
const fail=verifiedSharedImagePlugin(T,source,native,S.maps),failedBefore=decode.length;
closed.length=0;const fl=new GLTFLoader();fl.register(fail.register).register(()=>({name:'intentional-test-failure',afterRoot(){throw Error('deliberate parse failure');}}));
await assert.rejects(()=>fl.parseAsync(buffer(native),''),/deliberate parse failure/);await fail.cleanupIncomplete();
assert.equal(decode.length-failedBefore,4);assert.equal(closed.length,4);assert(closed.every(x=>!S.maps.some(t=>t.image.sha===x)));
const badMaps=S.maps.slice();badMaps[0]=null;assert.throws(()=>verifiedSharedImagePlugin(T,source,native,badMaps),/missing shared source/);
console.log(JSON.stringify({pass:true,decodeCalls:{source:43,nativeBaseline:47,nativeShared:4},sourceIdentityShared:46,protectedSources:shared.protectedSources.size,stats:shared.stats,textureRecordParity:50-ignoredUnusedColor.length,unusedColorSpaceOnly:ignoredUnusedColor,meshSemantics:baselineGeom.length,uniqueNativeClose:closed.length,activeGPUKeys,activeGPUMatch,activeGPUFormerlyUnused,estimatedActiveSharedGPUBytes,activeSharedUniqueGPUKeys:overlapGPU.length,parseFailureCleanup:'PASS',limits:'Actual GLTFLoader & GLBs; image decode mocked at bitmap boundary, no browser/GPU/iPhone proof'},null,2));
