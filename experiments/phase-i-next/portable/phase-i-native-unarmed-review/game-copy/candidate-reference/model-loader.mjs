import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
export const MODEL_SHA='c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9';
export const MOTION_SHA='6dc6922c5f69aec73f3cff53edff401607e0cca4891554d3a47f1f3a4d7ecc6a';
export async function hashBytes(bytes){if(!globalThis.crypto?.subtle)throw Error('Use HTTPS for integrity checks');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
const assetDir=new URL('./assets/',import.meta.url);
async function get(name){const r=await fetch(new URL(name,assetDir));if(!r.ok)throw Error('HTTP '+r.status+' '+name);return r;}
export async function loadMotion(){const b=await (await get('motion.json')).arrayBuffer();if(await hashBytes(b)!==MOTION_SHA)throw Error('Motion asset verification failed');const db=JSON.parse(new TextDecoder().decode(b));if(db.modelSHA!==MODEL_SHA)throw Error('Motion/model mismatch');return db;}
export async function loadMarshal(progress=()=>{},{retainBytes=false}={}){
 const m=await (await get('manifest.json')).json();if(m.sha256!==MODEL_SHA||m.bytes!==58847764||m.textures!==46||m.joints!==53||m.skinnedPrimitives!==63||!Array.isArray(m.parts)||m.parts.length!==8||m.parts.reduce((n,p)=>n+p.bytes,0)!==m.bytes||m.parts.some((p,i)=>p.file!=='marshal-'+String(i).padStart(2,'0')+'.bin'||p.bytes<=0||p.bytes>8388608))throw Error('Model manifest mismatch');
 const bytes=new Uint8Array(m.bytes);let offset=0;progress(0,m.parts.length);
 for(let i=0;i<m.parts.length;i++){const p=m.parts[i],b=await (await get(p.file)).arrayBuffer();if(b.byteLength!==p.bytes||await hashBytes(b)!==p.sha256)throw Error('Model chunk integrity failed');bytes.set(new Uint8Array(b),offset);offset+=p.bytes;progress(i+1,m.parts.length);}
 if(await hashBytes(bytes)!==MODEL_SHA)throw Error('Exact model identity mismatch');
 const {scene,parser}=await new GLTFLoader().parseAsync(bytes.buffer,assetDir.href),maps=await parser.getDependencies('texture');
 if(maps.length!==m.textures||maps.some(t=>!t?.isTexture||!(t.image?.width>0)||!(t.image?.height>0)))throw Error('Model texture decode incomplete');
 let meshes=0;const bones=new Set();scene.traverse(n=>{if(n.name.includes('Body_Inspection'))n.visible=false;if(n.isSkinnedMesh){meshes++;n.frustumCulled=false;n.castShadow=false;for(const b of n.skeleton.bones)bones.add(b.name);}});
 if(meshes!==m.skinnedPrimitives||bones.size!==m.joints)throw Error('Model geometry or skeleton incomplete');
 return {scene,meshes,joints:bones.size,textures:maps.length,sha:MODEL_SHA,...(retainBytes?{sourceBytes:bytes}:{} )};
}
