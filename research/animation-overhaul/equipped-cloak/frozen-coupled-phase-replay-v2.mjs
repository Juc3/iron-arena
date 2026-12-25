/** Actual common phase replay. Each original cloth layer and hem vertex is
 * mapped through the same continuous avatar-local spatial map, no independent
 * panel relaxation. The source-authoritative body, prop, root and mount are
 * never changed. Exact sampled source verification only; no GPU claim. */
import fs from 'node:fs';import crypto from 'node:crypto';
const root=new URL('./coupled-phase-v2/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',root))),names=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'];
const s=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function replayCoupledPhaseV2(T,nativeRoot,props,{frameIndex}){
 if(!Number.isInteger(frameIndex)||frameIndex<0||frameIndex>=79)throw Error('Exact phase scope only');const bytes=fs.readFileSync(new URL(String(frameIndex).padStart(3,'0')+'.json',root));if(crypto.createHash('sha256').update(bytes).digest('hex')!==manifest.index[frameIndex].sha256)throw Error('Phase field SHA mismatch');
 const a=JSON.parse(bytes);if(a.planarLipschitzBound>=1)throw Error('Planar map not certified');const {nx,ny,x0,y0,gridX,gridY,planarValues,rearInnerValues,pinY,topRamp}=a;
 const W=y=>s((pinY-y)/topRamp)*s((y-1)/.12);
 function sample(x,y,arr,stride,k=0){const X=(x-x0)/gridX,Y=(y-y0)/gridY,i=Math.floor(X),j=Math.floor(Y),f=X-i,g=Y-j;if(i<0||j<0||i>=nx-1||j>=ny-1)return 0;const t=(j*nx+i)*stride+k;return arr[t]*(1-f)*(1-g)+arr[t+stride]*f*(1-g)+arr[t+nx*stride]*(1-f)*g+arr[t+(nx+1)*stride]*f*g;}
 nativeRoot.updateMatrixWorld(true);const M=nativeRoot.matrixWorld.clone(),inv=M.clone().invert(),p=new T.Vector3(),q=new T.Vector3(),positions=new Map(),baselinePositions=new Map(),metrics={frameIndex,planarBound:a.planarLipschitzBound,panels:[],maxChange:0};
 for(const name of names)for(const suff of ['','_1','_2']){const m=nativeRoot.getObjectByName(name+suff),N=m.geometry.attributes.position.count,v=new Float32Array(N*3),orig=new Float32Array(N*3),rest=m.geometry.attributes.position;let maxChange=0,pinDrift=0;
  for(let k=0;k<N;k++){m.getVertexPosition(k,p);p.applyMatrix4(m.matrixWorld);orig.set(p.toArray(),k*3);q.copy(p).applyMatrix4(inv);
   if(rest.getY(k)<1.47){const w=W(q.y),gx=w*sample(q.x,q.y,planarValues,2,0),gy=w*sample(q.x,q.y,planarValues,2,1);q.x+=gx;q.y+=gy;q.z+=W(q.y)*sample(q.x,q.y,rearInnerValues,1);}
   q.applyMatrix4(M);v.set(q.toArray(),k*3);const change=q.distanceTo(p);maxChange=Math.max(maxChange,change);if(rest.getY(k)>=1.47)pinDrift=Math.max(pinDrift,change);}
  positions.set(m.name,v);baselinePositions.set(m.name,orig);
  const I=m.geometry.index.array,seen=new Set(),len=(q,a,b)=>Math.hypot(q[3*a]-q[3*b],q[3*a+1]-q[3*b+1],q[3*a+2]-q[3*b+2]);let minRatio=Infinity,maxRatio=0;for(let i=0;i<I.length;i+=3){const tri=[I[i],I[i+1],I[i+2]];for(let j=0;j<3;j++){const u=Math.min(tri[j],tri[(j+1)%3]),w=Math.max(tri[j],tri[(j+1)%3]),key=u+N*w;if(seen.has(key))continue;seen.add(key);const base=len(orig,u,w);if(base>1e-8){const r=len(v,u,w)/base;minRatio=Math.min(minRatio,r);maxRatio=Math.max(maxRatio,r);}}}
  metrics.panels.push({name:m.name,maxChange,pinDrift,minRatio,maxRatio});metrics.maxChange=Math.max(metrics.maxChange,maxChange);
 }return{positions,baselinePositions,metrics};
}
