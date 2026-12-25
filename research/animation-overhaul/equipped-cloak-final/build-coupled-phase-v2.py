"""One common continuous spatial garment map across all original panels,
all 120-Hz observed roll samples. Anticipate exact inner-side contact by a
rate-limited conservative temporal envelope; no framewise side switch.
The output MUST pass actual replay including body, self and phase strain."""
import numpy as np,pathlib,json,sys,hashlib
p=pathlib.Path(__file__).parent
r=sorted([json.loads(l)for l in (p/'common-shear-sweep-sunken-crown-forward-roll-all-rows.jsonl').read_text().splitlines()],key=lambda q:2*q['i']+(q['kind']=='mid'))
assert len(r)==79
nx,ny=41,25;x0,y0=-.60,.94;hx,hy=1.2/(nx-1),.72/(ny-1);xx,yy=np.meshgrid(x0+np.arange(nx)*hx,y0+np.arange(ny)*hy)
def s(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def W(pin,y):return s((pin-y)/.09)*s((y-1.0)/.12)
def resample(spec,dims):
 vals=np.asarray(spec['values'],np.float32).reshape(spec['ny'],spec['nx'],dims)
 X=(xx-spec['x0'])/spec['gridX'];Y=(yy-spec['y0'])/spec['gridY']
 i=np.clip(np.floor(X).astype(int),0,spec['nx']-2);j=np.clip(np.floor(Y).astype(int),0,spec['ny']-2);f=np.clip(X-i,0,1);g=np.clip(Y-j,0,1)
 out=vals[j,i]*(1-f)[...,None]*(1-g)[...,None]+vals[j,i+1]*f[...,None]*(1-g)[...,None]+vals[j+1,i]*(1-f)[...,None]*g[...,None]+vals[j+1,i+1]*f[...,None]*g[...,None]
 return out
g=[];a=[];pins=[];kinds=[]
for i,q in enumerate(r):
 m=q['metrics']; pin=m['pinY']-.001;plan=np.zeros((ny,nx,2),np.float32);z=np.zeros((ny,nx),np.float32);typ='common'
 if 35<=i<=43:
  d=json.loads((p/'coupled-fields'/f'{i:03d}.json').read_text())
  pin=d['field']['pinY'];z=resample(d['field'],1)[:,:,0]
  if i==40:
   correction=json.loads((p/'seeded-f40-field.json').read_text());assert abs(correction['field']['pinY']-pin)<1e-6;z=resample(correction['field'],1)[:,:,0]
  if d.get('planarField'):plan=resample(d['planarField'],2)
  typ='coupled'
 else:
  P=m['profile']
  if m['amp']>0:
   y=yy;old=s((P['pinY']-y)/(P['pinY']-P['topPlateau']))*s((y-P['bottomEnd'])/(P['bottomPlateau']-P['bottomEnd']))
   w=W(pin,y);z=np.where(w>1e-4,m['amp']*old/np.maximum(w,1e-6),0);z=np.clip(z,0,.13)
 g.append(plan);a.append(z);pins.append(pin);kinds.append(typ)
G=np.asarray(g,np.float32);A=np.asarray(a,np.float32);G0=G.copy();A0=A.copy()
# Bound per-sample coefficient rates to anticipate contact while retaining
# each measured source field. Source native/mid step 1/120 second.
rate=float(sys.argv[1]) if len(sys.argv)>1 else 1.5;step=rate/120
for i in range(1,len(A)):A[i]=np.maximum(A[i],A[i-1]-step)
for i in range(len(A)-2,-1,-1):A[i]=np.maximum(A[i],A[i+1]-step)
# Preserve the exact corrected inner-side f20 solution. Constrain coefficient
# envelope to the measured anchor's rate-compatible upper field.
fixed=A0[40].copy();A=np.minimum(A, np.stack([fixed+step*abs(i-40) for i in range(len(A))]));A[40]=fixed
raw_shortfall=float(np.max(A0-A))
# Smooth coupled tangential map across neighboring samples; convex mix of
# already analytically Lipschitz-bounded fields followed by fresh bound.
kernel=np.array([1,2,3,2,1],np.float32);kernel/=kernel.sum();padded=np.pad(G,((2,2),(0,0),(0,0),(0,0)),mode='edge');G=np.zeros_like(G)
for j,w in enumerate(kernel):G+=w*padded[j:j+len(G)]
assert np.max(A[0])<1e-6 and np.max(A[-1])<1e-6 and np.max(np.abs(G[0]))<1e-7 and np.max(np.abs(G[-1]))<1e-7,'Rate envelope would change source rest endpoints'
out=p/'coupled-phase-v2';out.mkdir(exist_ok=True)
index=[]
for fi in range(len(A)):
 g=G[fi];gx=float(np.max(np.linalg.norm(np.diff(g,axis=1),axis=2))/hx);gy=float(np.max(np.linalg.norm(np.diff(g,axis=0),axis=2))/hy);v=float(np.max(np.linalg.norm(g,axis=2)));bound=float(np.hypot(gx,gy+v*1.5/.09));scale=min(1,.75/max(bound,1e-9));g=g*scale
 m={'fi':fi,'i':r[fi]['i'],'kind':r[fi]['kind'],'rollU':r[fi]['rollU'],'pinY':pins[fi],'sourceKind':kinds[fi],'nx':nx,'ny':ny,'x0':x0,'y0':y0,'gridX':hx,'gridY':hy,'topRamp':.09,'planarValues':g.ravel().tolist(),'planarLipschitzBound':bound*scale,'rearInnerValues':A[fi].ravel().tolist(),'maxCoefficient':float(A[fi].max())}
 txt=json.dumps(m,separators=(',',':'));file=out/f'{fi:03d}.json';file.write_text(txt);index.append({'fi':fi,'sha256':hashlib.sha256(txt.encode()).hexdigest(),'rollU':m['rollU']})
manifest={'scope':'Private Sunken Crown forward variant0 exact source 120Hz common continuous planar/inner shear prototype. Source original equipment mounts and gameplay unchanged. Must pass actual replay; no release.','samples':79,'coefficientRateMps':rate,'sourceModelSHA':'c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9','nativeModelSHA':'71db5b58636482f80a3fbc73e1bd5ba088b9fb69c16d684049e723270a8b13a7','maxExtraCoefficient':float(np.max(A-A0)),'rawShortfall':raw_shortfall,'maxRawStep':float(np.max(np.abs(np.diff(A0,axis=0)))),'maxEnvelopeStep':float(np.max(np.abs(np.diff(A,axis=0)))),'index':index}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps({k:v for k,v in manifest.items()if k!='index'}))
