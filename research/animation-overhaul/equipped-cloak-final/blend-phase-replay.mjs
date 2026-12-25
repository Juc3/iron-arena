/** Convex combination of two actual shared spatial map candidates, parameter
 * chosen by bounded source-local rate/material optimization. Scope only
 * original Sunken forward roll variant0 actual source-frame fixture.
 * No source/mount/gameplay change. Exact independent geometry still required. */
import fs from 'node:fs';import crypto from 'node:crypto';
import {replayRawPhase} from './raw-phase-replay.mjs';
import {replayCoupledPhaseV2} from './coupled-phase-replay-v2.mjs';
const plan=JSON.parse(fs.readFileSync(new URL('./blend-phase-plan.json',import.meta.url)));
for(const [p,sha] of [['./raw-phase/manifest.json',plan.rawManifestSHA],['./coupled-phase-v2/manifest.json',plan.v2ManifestSHA]])if(crypto.createHash('sha256').update(fs.readFileSync(new URL(p,import.meta.url))).digest('hex')!==sha)throw Error('Phase atlas source integrity');
export function replayBlendPhase(T,nativeRoot,props,{frameIndex}){
 if(!Number.isInteger(frameIndex)||frameIndex<0||frameIndex>=79)throw Error('Exact observed phase only');
 const A=replayRawPhase(T,nativeRoot,props,{frameIndex}),B=replayCoupledPhaseV2(T,nativeRoot,props,{frameIndex}),w=plan.weights[frameIndex],positions=new Map(),baselinePositions=A.baselinePositions,metrics={frameIndex,w,panels:[],maxChange:0},inv=nativeRoot.matrixWorld.clone().invert(),localDeltas=new Map(),p=new T.Vector3(),q=new T.Vector3();
 for(const [name,a]of A.positions){const b=B.positions.get(name),src=baselinePositions.get(name);if(!b||b.length!==a.length)throw Error('Candidate topology mismatch');const v=new Float32Array(a.length),deltas=new Float32Array(a.length);let maxChange=0,pinDrift=0;const m=nativeRoot.getObjectByName(name),rest=m.geometry.attributes.position;
  for(let k=0;k<a.length;k+=3){for(let j=0;j<3;j++)v[k+j]=(1-w)*a[k+j]+w*b[k+j];const d=Math.hypot(v[k]-src[k],v[k+1]-src[k+1],v[k+2]-src[k+2]);maxChange=Math.max(maxChange,d);if(rest.getY(k/3)>=1.47)pinDrift=Math.max(pinDrift,d);p.fromArray(v,k).applyMatrix4(inv);q.fromArray(src,k).applyMatrix4(inv);deltas.set(p.sub(q).toArray(),k);}
  const I=m.geometry.index.array,N=v.length/3,seen=new Set(),len=(q,a,b)=>Math.hypot(q[a*3]-q[b*3],q[a*3+1]-q[b*3+1],q[a*3+2]-q[b*3+2]);let minRatio=Infinity,maxRatio=0;for(let i=0;i<I.length;i+=3){const tri=[I[i],I[i+1],I[i+2]];for(let j=0;j<3;j++){const u=Math.min(tri[j],tri[(j+1)%3]),z=Math.max(tri[j],tri[(j+1)%3]),key=u+N*z;if(seen.has(key))continue;seen.add(key);const L=len(src,u,z);if(L>1e-8){const d=len(v,u,z)/L;minRatio=Math.min(minRatio,d);maxRatio=Math.max(maxRatio,d);}}}
  positions.set(name,v);localDeltas.set(name,deltas);metrics.panels.push({name,maxChange,pinDrift,minRatio,maxRatio});metrics.maxChange=Math.max(metrics.maxChange,maxChange);
 }return{positions,baselinePositions,metrics,localDeltas};
}
