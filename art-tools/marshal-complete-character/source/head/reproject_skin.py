import numpy as np,pathlib
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
d=np.load(root/'donor_old_mpfb.npz');P=d['V'];F=d['F'];UV=d['uv'];FL=d['fl']
target=np.load(root/'head_surface_map.npz')['coords'];x,y,z=np.moveaxis(target,-1,0);ax=abs(x)
size=2048
# Bridge anatomically corresponding vertical landmarks, not raw nearest-position texture graft.
z_d=np.array([1.435,1.465,1.506,1.534,1.562,1.601,1.618,1.651,1.685,1.71824])
z_t=np.array([1.555,1.585,1.624,1.657,1.696,1.733,1.753,1.780,1.815,1.850])
dp=P.copy();dp[:,2]=np.interp(P[:,2],z_d,z_t)
# slightly widened lower donor face; cylindrical project around matching front center
u=np.arctan2(dp[:,0],-(dp[:,1]+.020))/(2*np.pi)+.5;v=np.clip((dp[:,2]-1.555)/.31,0,1)
cuv=np.c_[u,v]
src=np.asarray(Image.open(root.parent/'character-pipeline-research/old_eurasian_male_diffuse.png').convert('RGB'),np.float32)/255
sy,sx=src.shape[:2]
out=np.zeros((size,size,3),np.float32);depth=np.zeros((size,size),np.float32);valid=np.zeros((size,size),bool)
for fi in np.where(P[F,2].mean(1)>1.435)[0]:
 f=F[fi];uv=cuv[f].copy();u=uv[:,0];tex=UV[FL[fi]]
 if u.max()-u.min()>.5:u[u<.5]+=1
 for shift in [0,-1] if u.max()>1 else [0]:
  q=uv.copy();q[:,0]+=shift;q[:,0]*=size-1;q[:,1]=(1-q[:,1])*(size-1)
  lo=np.maximum(np.floor(q.min(0)).astype(int),0);hi=np.minimum(np.ceil(q.max(0)).astype(int),size-1)
  if np.any(hi<lo):continue
  den=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
  if abs(den)<1e-8:continue
  yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
  w0=((q[1,1]-q[2,1])*(xx-q[2,0])+(q[2,0]-q[1,0])*(yy-q[2,1]))/den
  w1=((q[2,1]-q[0,1])*(xx-q[2,0])+(q[0,0]-q[2,0])*(yy-q[2,1]))/den
  w2=1-w0-w1;m=(w0>=-1e-5)&(w1>=-1e-5)&(w2>=-1e-5)
  if not m.any():continue
  b=np.stack([w0[m],w1[m],w2[m]],axis=1);p=b@P[f];dd=p[:,0]**2+(p[:,1]+.020)**2
  yy=yy[m];xx=xx[m];choose=~valid[yy,xx]|(dd>depth[yy,xx])
  yy=yy[choose];xx=xx[choose];t=b[choose]@tex
  # bilinear photo texture sample, clamp original UV and invert image y
  tx=np.clip(t[:,0],0,1)*(sx-1);ty=(1-np.clip(t[:,1],0,1))*(sy-1)
  cc=np.stack([map_coordinates(src[:,:,i],[ty,tx],order=1,mode='nearest')for i in range(3)],axis=1)
  out[yy,xx]=cc;depth[yy,xx]=dd[choose];valid[yy,xx]=True
idx=distance_transform_edt(~valid,return_distances=False,return_indices=True);out=out[idx[0],idx[1]]
Image.fromarray(np.uint8(np.clip(out,0,1)*255)).save(root/'donor-reproject-debug.jpg',quality=92)
print('photo coverage',float(valid.mean()),flush=True)
def g(a,s):return np.exp(-(a/s)**2)
def smooth(a):a=np.clip(a,0,1);return a*a*(3-2*a)
front=smooth((-y-.055)/.043)
# Remove donor feature-specific pigmentation around lips/eyes/nose by smoothing only those areas;
# own exact scan local pigment and geometry controls likeness, avoids double eyes/lips.
eye=g(ax-.035,.029)*g(z-1.733,.012)*front
mouth=g(x,.036)*g(z-1.657,.010)*front
nostril=g(x,.024)*g(z-1.692,.010)*front
mask=np.maximum.reduce([eye,mouth,nostril])
# Photo carries true diffuse skin tonal structure; combine reduced saturation and macro variation.
blur=gaussian_filter(out,(14,14,0),mode='nearest');photo=out*(1-mask[:,:,None])+blur*mask[:,:,None]
luma=photo@np.array([.2126,.7152,.0722])
photo=.52*photo+.48*luma[:,:,None]
# Weathered ghoul cool neutral hues, brighter base skin and restrained localized contrast.
photo=photo*.88+np.array([-.008,.008,.018])
skinbase=np.array([.55,.51,.47])
rgb=.84*photo+.16*skinbase
orb=g(ax-.035,.023)*g(z-1.718,.013)*front
hollow=g(ax-.051,.024)*g(z-1.671,.023)*front
temple=g(ax-.070,.019)*g(z-1.770,.024)*front
path=.019+.55*(1.695-z)+.12*(1.695-z)**2
naso=g(ax-path,.0032)*g(z-1.674,.024)*smooth((1.699-z)/.012)*front
mar=g(ax-(.033+.32*(1.652-z)),.0035)*g(z-1.637,.017)*front
lip=g(x,.032)*g(z-1.657,.0035)*front
# Pigment based only exact scan coordinates, no baked lighting/shadows.
rgb-=orb[:,:,None]*np.array([.066,.074,.067])
rgb-=hollow[:,:,None]*np.array([.019,.023,.023])
rgb-=temple[:,:,None]*np.array([.015,.017,.018])
rgb-=naso[:,:,None]*np.array([.041,.043,.039])
rgb-=mar[:,:,None]*np.array([.026,.029,.026])
rgb+=lip[:,:,None]*np.array([.009,-.016,-.010])
wr=np.zeros_like(x)
# Fine branching wrinkles map, sharp valleys softened and localized; no large random mottles.
for zz,ss,amp in [(1.769,.0015,.0013),(1.782,.0015,.0011),(1.793,.0015,.0008)]:
 line=zz+.0028*np.cos(ax*41)-.0014*np.sin(x*55)
 wr+=amp*g(z-line,ss)*g(x,.052)
wr+=.0017*g(ax-.011,.0028)*g(z-1.761,.012)
wr+=.0018*naso+.0014*mar
for k in [-2,-1,0,1,2]:
 line=1.730+(ax-.052)*(.06+k*.20)
 wr+=.0007*g(z-line,.0014)*g(ax-.063,.012)*smooth((ax-.050)/.009)
# Lower orbital fine creases and nasolabial secondary branches.
for off in [0,.0034,.0067]:
 line=1.716-off+.20*(ax-.034)**2/.02
 wr+=.00065*g(z-line,.0011)*g(ax-.034,.021)
wr*=front
rng=np.random.default_rng(801)
def noise(sig):
 a=gaussian_filter(rng.standard_normal((size,size)).astype(np.float32),sig,mode='wrap');return a/(a.std()+1e-6)
nlow=noise(24);fine=noise(1.0);micro=noise(.45);spots=smooth((noise(7)*.6+nlow*.4-1.4)/1.2)*front
rgb+=fine[:,:,None]*.004;rgb-=spots[:,:,None]*np.array([.022,.025,.020])
rgb-=np.clip(wr/.0025,0,1)[:,:,None]*np.array([.025,.027,.025])
rgb=np.clip(rgb,0,1)
rough=np.clip(.72+.018*nlow+.013*fine-.035*g(ax-.019,.025)*g(z-1.69,.02)*front,.58,.86)
pores=np.maximum(0,fine-.8)
height=-wr*.65+.000013*fine+.000006*micro-.000024*pores
gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*.00030)
gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*.00015)
nn=np.stack([-gx,gy,np.ones_like(gx)],axis=-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
Image.fromarray(np.uint8(rgb*255)).save(root/'marshal-age-color-v3-2048.jpg',quality=95,subsampling=0)
Image.fromarray(np.uint8(rough*255)).save(root/'marshal-age-roughness-v3-2048.png',compress_level=7)
Image.fromarray(np.uint8((nn*.5+.5)*255)).save(root/'marshal-age-normal-v3-2048.png',compress_level=7)
print('REFINED MAPS READY',flush=True)
