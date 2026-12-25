/** Exact raw common map at true 120Hz source samples; continuous weighted
 * interpolation of same common maps between them, never side switching.
 * No source model/prop/gameplay mutation. */
import fs from 'node:fs';import crypto from 'node:crypto';
const root=new URL('./raw-phase/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',root))),names=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'],cache=new Map();
const s=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function get(i){if(cache.has(i))return cache.get(i);const bytes=fs.readFileSync(new URL(String(i).padStart(3,'0')+'.json',root));if(crypto.createHash('sha256').update(bytes).digest('hex')!==manifest.index[i].sha256)throw Error('Raw phase field hash');const f=JSON.parse(bytes);cache.set(i,f);return f;}
function sample(spec,x,y,arr,stride,k=0){const X=(x-spec.x0)/spec.gridX,Y=(y-spec.y0)/spec.gridY,i=Math.floor(X),j=Math.floor(Y),f=X-i,g=Y-j;if(i<0||j<0||i>=spec.nx-1||j>=spec.ny-1)return 0;const t=(j*spec.nx+i)*stride+k;return arr[t]*(1-f)*(1-g)+arr[t+stride]*f*(1-g)+arr[t+spec.nx*stride]*(1-f)*g+arr[t+(spec.nx+1)*stride]*f*g;}
function displacement(f,x,y,z,pin=null){if(f.type==='fade'){const q=displacement(f.source,x,y,z,pin??f.pinY);return q.map(v=>v*f.scale);}
 if(f.type==='common'){const p=f.profile,shift=(pin??f.pinY)-f.pinY;if(!f.amp)return[0,0,0];const w=s((p.pinY+shift-y)/(p.pinY-p.topPlateau))*s((y-p.bottomEnd-shift)/(p.bottomPlateau-p.bottomEnd));return[0,0,f.amp*w];}
 const q=f.field,pl=f.planar,shift=(pin??f.pinY)-f.pinY;let gx=0,gy=0;if(pl){const w=s((pl.pinY+shift-y)/.09)*s((y-1)/.12);gx=w*sample(pl,x,y,pl.values,2,0);gy=w*sample(pl,x,y,pl.values,2,1);}
 const Y=y+gy,W=s((q.pinY+shift-Y)/q.topRamp)*s((Y-1)/.12);return[gx,gy,W*sample(q,x+gx,Y,q.values,1)];}
export function replayRawPhase(T,nativeRoot,props,{frameIndex}){
 if(!Number.isFinite(frameIndex)||frameIndex<0||frameIndex>78)throw Error('Outside exact captured source range');const lo=Math.floor(frameIndex),hi=Math.ceil(frameIndex),t=frameIndex-lo,F=get(lo),G=get(hi);
 nativeRoot.updateMatrixWorld(true);const M=nativeRoot.matrixWorld.clone(),inv=M.clone().invert(),p=new T.Vector3(),q=new T.Vector3(),positions=new Map(),baselinePositions=new Map(),localDeltas=new Map(),metrics={frameIndex,panels:[],maxChange:0};
 for(const n of names)for(const suff of ['','_1','_2']){const m=nativeRoot.getObjectByName(n+suff),N=m.geometry.attributes.position.count,rest=m.geometry.attributes.position,v=new Float32Array(N*3),orig=new Float32Array(N*3),deltas=new Float32Array(N*3);let maxChange=0,pinDrift=0;
  for(let k=0;k<N;k++){m.getVertexPosition(k,p);p.applyMatrix4(m.matrixWorld);orig.set(p.toArray(),3*k);q.copy(p).applyMatrix4(inv);
   if(rest.getY(k)<1.47){const a=displacement(F,q.x,q.y,q.z),b=hi===lo?a:displacement(G,q.x,q.y,q.z);for(let j=0;j<3;j++)deltas[3*k+j]=(1-t)*a[j]+t*b[j];q.x+=deltas[3*k];q.y+=deltas[3*k+1];q.z+=deltas[3*k+2];}
   q.applyMatrix4(M);v.set(q.toArray(),3*k);const D=q.distanceTo(p);maxChange=Math.max(maxChange,D);if(rest.getY(k)>=1.47)pinDrift=Math.max(pinDrift,D);}
  positions.set(m.name,v);baselinePositions.set(m.name,orig);localDeltas.set(m.name,deltas);
  const I=m.geometry.index.array,seen=new Set(),len=(x,a,b)=>Math.hypot(x[3*a]-x[3*b],x[3*a+1]-x[3*b+1],x[3*a+2]-x[3*b+2]);let minRatio=Infinity,maxRatio=0;for(let i=0;i<I.length;i+=3){const tri=[I[i],I[i+1],I[i+2]];for(let j=0;j<3;j++){const u=Math.min(tri[j],tri[(j+1)%3]),w=Math.max(tri[j],tri[(j+1)%3]),key=u+N*w;if(seen.has(key))continue;seen.add(key);const L=len(orig,u,w);if(L>1e-8){const d=len(v,u,w)/L;minRatio=Math.min(minRatio,d);maxRatio=Math.max(maxRatio,d);}}}metrics.panels.push({name:m.name,maxChange,pinDrift,minRatio,maxRatio});metrics.maxChange=Math.max(metrics.maxChange,maxChange);
 }return{positions,baselinePositions,metrics,localDeltas};
}
