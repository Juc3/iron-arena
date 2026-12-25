// Local private opt-in native visual assets. Default game never imports this.
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {applyNativeShadowPolicy} from '../native-shadow-policy.mjs';
import {makeStage,createRenderTransaction} from './native-render-transaction.mjs';
const full='../../human-upper-body-work/valve-native-glove/target-interface/full-character/',contact='../../human-upper-body-work/digital-native-contact/',nativeAssets='../native-assets/';
const SOURCE_SHA='71db5b58636482f80a3fbc73e1bd5ba088b9fb69c16d684049e723270a8b13a7',MANIFEST_SHA='f28a87542a40c544497af06b1b9521f1453f222a5168d295c65ab1cdeea299aa';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function get(path,signal,expected=null){const r=await fetch(new URL(path,import.meta.url),{signal,cache:'no-store'});if(!r.ok)throw Error('Native private HTTP '+r.status+' '+path);const b=await r.arrayBuffer();if(expected&&await hash(b)!==expected)throw Error('Native private SHA mismatch '+path);return b;}
function abort(signal){if(signal?.aborted)throw new DOMException('Native private preparation aborted','AbortError');}
export async function loadNativePrivateBytes({signal,onProgress=()=>{}}={}){
 const data=await get(nativeAssets+'manifest.json',signal,MANIFEST_SHA),m=JSON.parse(new TextDecoder().decode(data));
 if(m.schema!=='private-native-visual-source-v1'||m.sha256!==SOURCE_SHA||m.bytes!==64020960||m.parts?.length!==8||m.parts.reduce((n,p)=>n+p.bytes,0)!==m.bytes||m.parts.some((p,i)=>p.file!=='native-'+String(i).padStart(2,'0')+'.bin'||p.bytes<=0||p.bytes>8388608))throw Error('Native private manifest invalid');
 const bytes=new Uint8Array(m.bytes);let off=0;onProgress(0,m.parts.length);
 for(let i=0;i<m.parts.length;i++){abort(signal);const p=m.parts[i],b=await get(nativeAssets+p.file,signal,p.sha256);if(b.byteLength!==p.bytes)throw Error('Native private chunk size invalid');bytes.set(new Uint8Array(b),off);off+=p.bytes;onProgress(i+1,m.parts.length);}
 if(await hash(bytes)!==SOURCE_SHA)throw Error('Native private full model SHA mismatch');return bytes;
}
function disposeOwnedModel(gltf,maps=[]){if(!gltf?.scene)return;const G=new Set(),M=new Set(),T=new Set(maps),I=new Set();gltf.scene.traverse(o=>{if(o.geometry)G.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){M.add(m);for(const v of Object.values(m))if(v?.isTexture)T.add(v);}});for(const g of G)g.dispose();for(const m of M)m.dispose();for(const t of T){if(t.image?.close)I.add(t.image);t.dispose();}for(const im of I)im.close();}
export async function prepareNativeUnarmed({THREE:T,world,sourceRoot,originalBindRoot,originalBytes,weaponPose,renderer,post,signal,onProgress=()=>{}}){
 let nativeGltf=null,maps=[],adapter=null,mount=null,bridge=null;try{
  // Canonical module URL maps the frozen adapter's original Three import to
  // the exact same Phase D renderer module via the isolated HTML import map.
  const canonical=await import('../../site/.sites-checkout/dist/vendor/three.module.min.js');
  if(canonical.Mesh!==T.Mesh)throw Error('Native private Three module identity differs; original renderer retained');
  await Promise.all([
   get(contact+'integration/native-visual-integration-exact-morph.mjs',signal,'0f867aa2c2105c2e936c4b54d29cd328142e60c35f0238aac7525853934c7569'),
   get(full+'eight-influence-skin.mjs',signal,'52db6d62324fae27ba15c38a0a0ab56bf7e0caae5fc92307de3a9c81f2aeee9b'),
   get(full+'tome-seating/redesign/smaller-book/candidate-68/compact-book-mount.mjs',signal,'6b1bfa72ae64685d79fbf8a653dfc7fc88c2ddff96b9d5c563cfc623c7d10ad3')]);
  abort(signal);
  const [{makeNativeVisualIntegration},{installCompactBookMount}]=await Promise.all([import('../../human-upper-body-work/digital-native-contact/integration/native-visual-integration-exact-morph.mjs'),import('../../human-upper-body-work/valve-native-glove/target-interface/full-character/tome-seating/redesign/smaller-book/candidate-68/compact-book-mount.mjs')]);
  let raw=await loadNativePrivateBytes({signal,onProgress});abort(signal);
  nativeGltf=await new GLTFLoader().parseAsync(raw.buffer,new URL(nativeAssets,import.meta.url).href);maps=await nativeGltf.parser.getDependencies('texture');
  if(maps.length!==50||maps.some(t=>!t?.isTexture||!(t.image?.width>0)||!(t.image?.height>0)))throw Error('Native private texture decode incomplete');abort(signal);
  const {staging,renderParent}=makeStage(T,world);
  const [bank,seam,sunken,eclipse,broad,specBytes]=await Promise.all([get(full+'native-main-hand-pose-bank.json',signal),get('../../human-hand-audit/native-hand-architecture/seam-audit.json',signal),get(contact+'sunken-crown-result.json',signal),get(contact+'eclipse-proportion/original-contact-result.json',signal),get(contact+'broad-source-role-audit/role-results.json',signal),get(full+'tome-seating/redesign/smaller-book/candidate-68/mount-spec.json',signal,'e12251ceb282332380062a4ce842099241f3dc66d7350c933a5350d585077f69')]);abort(signal);
  // Unarmed only: do not call equip or construct a visual relic at all.
  adapter=await makeNativeVisualIntegration(T,{sourceRoot,originalBindRoot,originalBytes,gltf:nativeGltf,nativeBytes:raw,assets:{bank,seam,sunken,eclipse,broad},renderParent,readBytes:p=>get(contact+p,signal),mode:'cpu'});
  raw=null;abort(signal);
  const spec=JSON.parse(new TextDecoder().decode(specBytes));mount=installCompactBookMount({THREE:T,gltf:nativeGltf,parent:renderParent,spec});
  applyNativeShadowPolicy(sourceRoot,adapter,mount,spec);
  bridge=createRenderTransaction(T,{world,sourceRoot,staging,renderParent,adapter,mount,kind:'unarmed',getAuthorityProp:weaponPose.traceProp,onTransition:()=>{renderer.shadowMap.needsUpdate=true;world.traverse(o=>{if(o.isLight&&o.castShadow&&o.shadow)o.shadow.needsUpdate=true;});post?.resetHistory();}});
  abort(signal);const dispose=bridge.dispose;bridge.dispose=()=>{dispose();disposeOwnedModel(nativeGltf,maps);nativeGltf=null;maps=[];};return bridge;
 }catch(e){if(bridge)bridge.dispose();else{mount?.restore();adapter?.dispose();}disposeOwnedModel(nativeGltf,maps);throw e;}
}
