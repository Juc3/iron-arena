import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
export const ROSTER_IDS=Object.freeze(['praetor','kilnback','loomstalker','trunnion','bellrook','lanternray']);
export const ROOT_PARTS=Object.freeze(['hips','torso','head','shoulder_L','elbow_L','thigh_L','knee_L','ankle_L','shoulder_R','elbow_R','thigh_R','knee_R','ankle_R']);
// Avoid indefinite loading on a stalled asset transfer, including default
// Ultra startup. The caller can retain Standard and retry the detail tier.
async function fetchRosterAsset(url){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
 try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.arrayBuffer();}
 finally{clearTimeout(timeout);}
}
export async function readRosterAsset(loader,id,reader=fetchRosterAsset,detail=false){
 const folder=detail==='ultra'?'ultra/':detail===true||detail==='standard'||detail==='high'?'detail/':'';
 const file=new URL('./roster/'+folder+id+'.glb',import.meta.url);
 try{
  const buffer=await reader(file);const g=await loader.parseAsync(buffer,new URL('.',file).href);
  if(!g.scene)throw Error('missing scene');
  if(id==='praetor')for(const p of ROOT_PARTS)if(!g.scene.getObjectByName(p))throw Error('missing articulation '+p);
  return g.scene;
 }catch(err){throw Error('Could not load '+id+': '+err.message);}
}
export async function loadRoster(progress=()=>{},reader,detail=false){
 const loader=new GLTFLoader(),result={};let cursor=0,done=0;
 await Promise.all([0,1,2].map(async()=>{
  while(cursor<ROSTER_IDS.length){const id=ROSTER_IDS[cursor++];result[id]=await readRosterAsset(loader,id,reader,detail);progress(++done,ROSTER_IDS.length,id);}
 }));
 return result;
}
