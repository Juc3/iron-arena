"""Bounded temporal/material tradeoff fit between two measured common-map
candidates. Evaluate source-local displacement and same-frame source cloth
edge strain on the actual captured source vertices; DP selects convex map
weights under a local displacement rate limit. Actual geometry still gates."""
import numpy as np, pathlib,json,gzip,hashlib
p=pathlib.Path(__file__).parent;raw=p/'raw-temporal-frames';rp=p/'raw-phase';vp=p/'coupled-phase-v2'
N=79;Ls=np.linspace(0,1,6,dtype=np.float32);lim=.0225
def s(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def sample(spec,x,y,values,stride=1):
 V=np.asarray(values,np.float32).reshape(spec['ny'],spec['nx'],stride);X=(x-spec['x0'])/spec['gridX'];Y=(y-spec['y0'])/spec['gridY'];i=np.floor(X).astype(int);j=np.floor(Y).astype(int);f=X-i;g=Y-j;mask=(i>=0)&(j>=0)&(i<spec['nx']-1)&(j<spec['ny']-1);i=np.clip(i,0,spec['nx']-2);j=np.clip(j,0,spec['ny']-2)
 out=V[j,i]*(1-f)[:,None]*(1-g)[:,None]+V[j,i+1]*f[:,None]*(1-g)[:,None]+V[j+1,i]*(1-f)[:,None]*g[:,None]+V[j+1,i+1]*f[:,None]*g[:,None];out[~mask]=0;return out
def rawmap(f,a,pin=None):
 x,y,z=a.T
 if f['type']=='fade':return rawmap(f['source'],a,f['pinY']if pin is None else pin)*f['scale']
 if f['type']=='common':
  P=f['profile'];shift=(f['pinY'] if pin is None else pin)-f['pinY']
  if not f['amp']:return np.zeros_like(a)
  w=s((P['pinY']+shift-y)/(P['pinY']-P['topPlateau']))*s((y-P['bottomEnd']-shift)/(P['bottomPlateau']-P['bottomEnd']))
  return np.column_stack([np.zeros(len(a)),np.zeros(len(a)),f['amp']*w]).astype(np.float32)
 Q=f['field'];pl=f['planar'];shift=(f['pinY']if pin is None else pin)-f['pinY'];xy=np.zeros((len(a),2),np.float32)
 if pl:xy=sample(pl,x,y,pl['values'],2)* (s((pl['pinY']+shift-y)/.09)*s((y-1)/.12))[:,None]
 Y=y+xy[:,1];w=s((Q['pinY']+shift-Y)/Q['topRamp'])*s((Y-1)/.12);zz=w*sample(Q,x+xy[:,0],Y,Q['values'])[:,0]
 return np.column_stack([xy,zz]).astype(np.float32)
def vmap(a,q):
 x,y,z=a.T;w=s((q['pinY']-y)/q['topRamp'])*s((y-1)/.12);xy=sample(q,x,y,q['planarValues'],2)*w[:,None];Y=y+xy[:,1];w=s((q['pinY']-Y)/q['topRamp'])*s((Y-1)/.12);zz=w*sample(q,x+xy[:,0],Y,q['rearInnerValues'])[:,0];return np.column_stack([xy,zz]).astype(np.float32)
def edges(N,w):
 h=N//w; A=np.arange(N).reshape(h,w);return np.concatenate([np.stack([A[:,:-1].ravel(),A[:,1:].ravel()],1),np.stack([A[:-1,:].ravel(),A[1:,:].ravel()],1),np.stack([A[:-1,:-1].ravel(),A[1:,1:].ravel()],1),np.stack([A[:-1,1:].ravel(),A[1:,:-1].ravel()],1)],0)
# Exact baseline pin record from original glTF rest vertices is unavailable in
# these captured arrays, but raw fields inherently zero at actual pin. Any
# residual cloth-specific pin condition checked in actual replay.
fore=[];cost=[];stats=[];labels=['Character_Cloak_OxbloodTrainMesh','Character_Cloak_Train_LMesh','Character_Cloak_Train_RMesh'];width=[41,67,67]
for i in range(N):
 m=json.loads((raw/f'{i:03d}.json').read_text());z=gzip.decompress((raw/f'{i:03d}.bin.gz').read_bytes());F=json.loads((rp/f'{i:03d}.json').read_text());Q=json.loads((vp/f'{i:03d}.json').read_text())
 poses={};r0={};v0={}
 for a in m['layout']:
  count=a['count']*3;src=np.frombuffer(z,dtype='<f4',count=count,offset=a['offset']).reshape(-1,3).copy();name=a['name'];poses[name]=src;r0[name]=rawmap(F,src);v0[name]=vmap(src,Q)
 R=np.concatenate([r0[name]for name in sorted(r0)]);V=np.concatenate([v0[name]for name in sorted(v0)]);variants=np.stack([(1-l)*R+l*V for l in Ls]);fore.append(variants)
 cr=[];st=[]
 for l in Ls:
  p95=0;mx=0
  for n,w in zip(labels,width):
   B=(poses[n]+poses[n+'_1'])*.5;D=((1-l)*(r0[n]+r0[n+'_1'])+l*(v0[n]+v0[n+'_1']))*.5;Y=B+D;E=edges(len(B),w);old=np.linalg.norm(B[E[:,0]]-B[E[:,1]],axis=1);fit=np.linalg.norm(Y[E[:,0]]-Y[E[:,1]],axis=1);q=fit[old>1e-7]/old[old>1e-7];log=np.abs(np.log(np.clip(q,.01,100)));p95=max(p95,float(np.percentile(log,95)));mx=max(mx,float(log.max()))
  # Relative same-frame material strain: primarily 95th percentile,
  # penalize isolated extremes without falsely claiming threshold pass.
  cr.append(p95+max(0,mx-np.log(1.25))*.3);st.append((p95,mx))
 cost.append(cr);stats.append(st)
print('Built actual source samples',len(fore),flush=True)
dp=np.full((N,len(Ls)),np.inf);prev=np.full((N,len(Ls)),-1,np.int32);dp[0]=cost[0]
trans=[]
for i in range(1,N):
 T=np.empty((len(Ls),len(Ls)),np.float32)
 for j in range(len(Ls)):
  for k in range(len(Ls)):
   d=fore[i][k]-fore[i-1][j];T[j,k]=np.sqrt(np.max(np.sum(d*d,axis=1)))
 trans.append(T)
 for k in range(len(Ls)):
  cand=dp[i-1]+np.where(T[:,k]<=lim,0,1e3*(T[:,k]-lim)+2)+.006*np.abs(Ls-Ls[k])
  j=int(np.argmin(cand));dp[i,k]=cand[j]+cost[i][k];prev[i,k]=j
k=int(np.argmin(dp[-1]));choice=[k]
for i in range(N-1,0,-1):choice.append(int(prev[i,choice[-1]]))
choice.reverse();steps=[float(trans[i-1][choice[i-1],choice[i]])for i in range(1,N)]
weights=[float(Ls[k])for k in choice]
out={'scope':'Bounded offline blend of actual raw and V2 common-spatial cloak field candidates; source-local rate and same-frame material fit only, actual full geometry gate remains.','rawManifestSHA':hashlib.sha256((rp/'manifest.json').read_bytes()).hexdigest(),'v2ManifestSHA':hashlib.sha256((vp/'manifest.json').read_bytes()).hexdigest(),'weights':weights,'localStepLimit':lim,'maxActualPredictedLocalStep':max(steps),'maxPredictedP95EdgeFactor':float(np.exp(max(stats[i][k][0]for i,k in enumerate(choice)))),'maxPredictedEdgeFactor':float(np.exp(max(stats[i][k][1]for i,k in enumerate(choice)))),'weightsCritical':weights[30:49]}
(p/'blend-phase-plan.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
