// Private engineering prototype, exact two pinned models only. This is a GLTFLoader
// plugin using its pinned parser.sourceCache. No changes to GLB/assets.
const stable=v=>v===undefined?null: v===null||typeof v!=='object'?v:Array.isArray(v)?v.map(stable):Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));
const eq=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function parse(raw){
 const b=raw instanceof Uint8Array?raw:new Uint8Array(raw),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==b.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('Texture reuse GLB header');
 const len=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(b.subarray(20,20+len))),offset=20+len;
 if(d.getUint32(offset+4,true)!==0x004e4942||offset+8+d.getUint32(offset,true)!==b.byteLength)throw Error('Texture reuse GLB BIN');
 return {j,bin:b.subarray(offset+8)};
}
function image(p,i){
 const def=p.j.images[i],v=p.j.bufferViews[def.bufferView];if(def.uri||!v||v.buffer!==0||!def.mimeType)throw Error('Texture reuse embedded source expected');
 const first=v.byteOffset??0,last=first+v.byteLength;if(first<0||last>p.bin.length||last<=first)throw Error('Texture reuse image range');
 return {meta:Object.fromEntries(Object.entries(def).filter(([k])=>k!=='bufferView')),bytes:p.bin.subarray(first,last)};
}
function sameBytes(a,b){if(a.byteLength!==b.byteLength)return false;for(let i=0;i<a.byteLength;i++)if(a[i]!==b[i])return false;return true;}

// Model's active glTF slots choose the decoded source's color role before
// other sampler variants are cloned, mirroring GLTFLoader's sourceCache.
// Unused texture definitions keep the loader's default no-color-space.
function activeImageColors(j){
 const mi=new Set(),seen=new Set(),roles=new Map(),colorKeys=new Set(['baseColorTexture','emissiveTexture','sheenColorTexture','specularColorTexture']);
 const node=i=>{if(seen.has(i))return;seen.add(i);const n=j.nodes[i];if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives)if(p.material!==undefined)mi.add(p.material);for(const c of n.children??[])node(c);};
 for(const s of j.scenes)for(const i of s.nodes??[])node(i);
 function walk(x){if(!x||typeof x!=='object')return;for(const [k,v] of Object.entries(x)){if(k.endsWith('Texture')&&v&&Number.isInteger(v.index)){const n=j.textures[v.index];if(!n||n.source===undefined)throw Error('Texture reuse active role contract');const role=colorKeys.has(k);if(roles.has(n.source)&&roles.get(n.source)!==role)throw Error('Texture reuse conflicting active color roles');roles.set(n.source,role);}walk(v);}}
 for(const i of mi)walk(j.materials[i]);return roles;
}

export function verifiedSharedImagePlugin(T,sourceBytes,nativeBytes,sourceMaps){
 const a=parse(sourceBytes),b=parse(nativeBytes),sa=a.j.textures,nb=b.j.textures;
 if(a.j.images.length!==43||b.j.images.length!==47||sa.length!==46||nb.length!==50||sourceMaps.length!==46||!eq(sa,nb.slice(0,46))||!eq(a.j.samplers,b.j.samplers))throw Error('Texture reuse exact record contract');
 // Existing texture records, sampler and embedded image payloads are checked;
 // new hand images go through original GLTFLoader decoding.
 const nativeJSON=b.j,activeColors=activeImageColors(nativeJSON),imageMaps=new Map(),protectedSources=new Set(),protectedImages=new Set(),protectedTextures=new Set(sourceMaps);
 let compressedBytes=0,decodedRGBA=0;
 for(let i=0;i<43;i++){
  const old=image(a,i),now=image(b,i);if(!eq(old.meta,now.meta)||!sameBytes(old.bytes,now.bytes))throw Error('Texture reuse embedded image mismatch '+i);
  compressedBytes+=old.bytes.length;
  const maps=sa.map((x,t)=>x.source===i?sourceMaps[t]:null).filter(Boolean),first=maps[0];
  if(!first?.isTexture||!first.source?.data||!(first.image?.width>0)||!(first.image?.height>0)||maps.some(t=>!t.isTexture||t.source!==first.source||t.colorSpace!==first.colorSpace))throw Error('Texture reuse missing shared source '+i);
  imageMaps.set(i,first);protectedSources.add(first.source);protectedImages.add(first.image);decodedRGBA+=first.image.width*first.image.height*4;
 }
 if(protectedSources.size!==43)throw Error('Texture reuse source identity count');
 // Do not capture 123MB of raw GLB bytes in the registered callback.
 a.bin=null;b.bin=null;sourceBytes=null;nativeBytes=null;
 const stats={sharedImageCount:imageMaps.size,sharedTextureRecords:46,compressedBytes,decodedRGBA};
 let activeParser=null;
 const releaseParser=()=>{activeParser=null;imageMaps.clear();};
 async function cleanupIncomplete(already={textures:new Set(),images:new Set()}){
   const parser=activeParser;if(!parser){releaseParser();return;}
   const textures=new Set(),images=new Set();
   // A parse failure can occur after the original loader has started image
   // requests but before returning its scene. Wait for those requests and
   // clean only owned native resources; never close a protected source image.
   const pending=[...Object.values(parser.sourceCache??{}),...Object.values(parser.textureCache??{})];
   for(const r of await Promise.allSettled(pending))if(r.status==='fulfilled'&&r.value?.isTexture)textures.add(r.value);
   for(const t of textures)if(!protectedTextures.has(t)&&!already.textures.has(t)){if(t.image?.close&&!protectedSources.has(t.source)&&!protectedImages.has(t.image)&&!already.images.has(t.image))images.add(t.image);t.dispose();}
   for(const image of images)image.close();releaseParser();
 }

 function register(parser){
  activeParser=parser;return {name:'PRIVATE_verified_embedded_source_reuse',beforeRoot(){
    if(!eq(parser.json.textures,nb)||!eq(parser.json.images,nativeJSON.images)||!eq(parser.json.samplers,nativeJSON.samplers)||!parser.sourceCache||Object.keys(parser.sourceCache).length)throw Error('Texture reuse pinned parser contract');
    for(const [i,original] of imageMaps){
     const base=new T.Texture();base.source=original.source;if(activeColors.get(i)){if(original.colorSpace!==T.SRGBColorSpace)throw Error('Texture reuse original color role mismatch');base.colorSpace=T.SRGBColorSpace;}base.userData=structuredClone(nativeJSON.images[i].extras??{});base.userData.mimeType=nativeJSON.images[i].mimeType;
     parser.sourceCache[i]=Promise.resolve(base);
    }
  }};
 }
 return {register,stats,protectedSources,protectedImages,protectedTextures,releaseParser,cleanupIncomplete};
}
export function disposeNativeModelShared(gltf,maps=[],protectedSources=new Set(),protectedImages=new Set(),protectedTextures=new Set()){
 if(!gltf?.scene)return {textures:new Set(),images:new Set()};
 const G=new Set(),M=new Set(),T=new Set(maps),I=new Set();
 gltf.scene.traverse(o=>{if(o.geometry)G.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){M.add(m);for(const v of Object.values(m))if(v?.isTexture)T.add(v);}});
 for(const g of G)g.dispose();for(const m of M)m.dispose();
 for(const t of T){if(protectedTextures.has(t))continue;if(t.image?.close&&!protectedSources.has(t.source)&&!protectedImages.has(t.image))I.add(t.image);t.dispose();}
 for(const im of I)im.close();return {textures:T,images:I};
}
