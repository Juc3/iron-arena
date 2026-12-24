import numpy as np, pathlib, math, json
from scipy.ndimage import gaussian_filter,distance_transform_edt
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
d=np.load(root/'Body_Inspection.npz');P=d['V'];F=d['F'];N=d['N']
def clamp(a):return np.clip(a,0.,1.)
def smooth(a):a=clamp(a);return a*a*(3-2*a)
def g(a,s):return np.exp(-(a/s)**2)
def fields(P):
 x,y,z=np.moveaxis(P,-1,0);ax=abs(x)
 # Facial mask fades around sides/back and crown; eyes/inner mouth protected.
 front=smooth((-y-.052)/.043)*smooth((1.806-z)/.018)*smooth((z-1.580)/.021)
 eye_guard=(1-g(ax-.035,.024)*g(z-1.733,.0105)*.99)
 lip_guard=(1-g(x,.034)*g(z-1.656,.009)*.95)
 nose_guard=(1-g(x,.015)*g(z-1.687,.010)*.85)
 mask=front*eye_guard*lip_guard*nose_guard
 # sculpt valleys and strong orbital/zygomatic planes, preserve exact crown/neck perimeter.
 cheek=g(ax-.050,.020)*g(z-1.673,.024)
 hollow=.0090*cheek
 crest=-.0034*g(ax-.054,.017)*g(z-1.705,.014)
 temple=.0045*g(ax-.073,.014)*g(z-1.771,.023)
 orbital=.0025*g(ax-.034,.020)*g(z-1.713,.008)
 brow=-.0030*g(ax-.034,.029)*g(z-1.752,.006)
 # crease paths: rounded curves of expressive chronic folds (positive valley y).
 wr=np.zeros_like(x)
 for zz,ss,amp in [(1.769,.0017,.0013),(1.782,.0016,.0010),(1.793,.0015,.0008)]:
  line=zz+.0028*np.cos(ax*41)-.0014*np.sin(x*55)
  wr+=amp*g(z-line,ss)*g(x,.053)
 # brow furrows
 wr+=.0017*g(ax-.011,.0028)*g(z-1.761,.012)
 # nasolabial and perioral crease
 path=.019+.55*(1.695-z)+.12*(1.695-z)**2
 naso=g(ax-path,.0032)*g(z-1.674,.024)*smooth((1.699-z)/.012)
 wr+=.0033*naso
 mar=g(ax-(.033+.32*(1.652-z)),.0035)*g(z-1.637,.017)
 wr+=.0021*mar
 # crow's feet, small branching skin folds not eye socket
 for k in [-1,0,1]:
  path=1.730+(ax-.052)*(.05+k*.32)
  wr+=.00115*g(z-path,.002)*g(ax-.062,.011)*smooth((ax-.049)/.008)
 # cheek vertical minor gravity folds
 wr+=.00125*g(ax-(.058+.12*(z-1.65)),.003)*g(z-1.650,.019)
 Y=(hollow+crest+temple+orbital+brow+wr)*mask
 # slight hooked nose bridge, preserve nostril opening below 1.691
 nose=g(x,.012)*g(z-1.704,.014)*smooth((z-1.689)/.007)*front
 Y-=.0026*nose
 X=-np.sign(x)*front*(.0034*g(ax-.076,.018)*g(z-1.765,.022)+.0032*g(ax-.054,.019)*g(z-1.639,.027))*eye_guard*lip_guard
 Z=-.0018*nose-.0015*g(ax,.027)*g(z-1.619,.013)*front*lip_guard
 D=np.stack([X,Y,Z],axis=-1)
 # Never move eyeball contact surfaces or narrow mouth/internal openings, or outside zone.
 zero=(z<1.585)|(z>1.805)|(y>-.055)
 D[zero]=0
 return D, wr, cheek,naso,mar
D,*_=fields(P);P1=P+D
np.savez(root/'head_displacements.npz',before=P,after=P1,delta=D,indices=np.where(np.linalg.norm(D,axis=1)>1e-9)[0])
print('SCULPT',np.max(np.linalg.norm(D,axis=1)),(np.linalg.norm(D,axis=1)>1e-9).sum(),P[np.linalg.norm(D,axis=1)>1e-9].min(0),P[np.linalg.norm(D,axis=1)>1e-9].max(0),flush=True)
# Dedicated cylindrical head UV map; front seam-free, back seam and crown under hair.
def head_uv(p):
 x,y,z=np.moveaxis(p,-1,0)
 u=np.arctan2(x,-(y+.020))/(2*np.pi)+.5
 v=np.clip((z-1.555)/.31,0,1)
 return np.stack([u,v],axis=-1)
UV=head_uv(P1);np.save(root/'head_uv.npy',UV)
# Rasterized actual source scan face 3D coordinates per texel; seam interpolation with wrapped coordinates.
size=2048
coords=np.zeros((size,size,3),np.float32);norm=np.zeros_like(coords);coverage=np.zeros((size,size),bool)
# Material region includes upper neck; UV spans entire circumference; frontmost surface chosen on overlap
for f in F[P1[F,2].mean(1)>1.57]:
 uv=UV[f].copy();u=uv[:,0]
 if u.max()-u.min()>.5: u[u<.5]+=1
 for shift in [0,-1] if u.max()>1 else [0]:
  q=uv.copy();q[:,0]+=shift;q[:,0]*=size-1;q[:,1]=(1-q[:,1])*(size-1)
  lo=np.floor(q.min(0)).astype(int);hi=np.ceil(q.max(0)).astype(int)
  lo=np.maximum(lo,0);hi=np.minimum(hi,size-1)
  if np.any(hi<lo):continue
  den=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
  if abs(den)<1e-8:continue
  yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
  w0=((q[1,1]-q[2,1])*(xx-q[2,0])+(q[2,0]-q[1,0])*(yy-q[2,1]))/den
  w1=((q[2,1]-q[0,1])*(xx-q[2,0])+(q[0,0]-q[2,0])*(yy-q[2,1]))/den
  w2=1-w0-w1;m=(w0>=-1e-5)&(w1>=-1e-5)&(w2>=-1e-5)
  if not m.any():continue
  yidx=yy[m];xidx=xx[m]
  b=np.stack([w0[m],w1[m],w2[m]],axis=1)
  p=b@P1[f];n=b@N[f]
  # cylindrical outer surface: prefer greatest radial distance, not inner oral/eye socket.
  old=coords[yidx,xidx]
  dist=p[:,0]**2+(p[:,1]+.020)**2;old_dist=old[:,0]**2+(old[:,1]+.020)**2
  choose=~coverage[yidx,xidx] | (dist>old_dist)
  yidx=yidx[choose];xidx=xidx[choose]
  coords[yidx,xidx]=p[choose];norm[yidx,xidx]=n[choose];coverage[yidx,xidx]=True
print('UV coverage',float(coverage.mean()),flush=True)
# Fill uncovered texels by nearest valid surface to avoid seams and black mip bleed.
idx=distance_transform_edt(~coverage,return_distances=False,return_indices=True)
coords=coords[idx[0],idx[1]]
np.savez_compressed(root/'head_surface_map.npz',coords=coords,coverage=coverage)
x,y,z=np.moveaxis(coords,-1,0);ax=abs(x)
front=smooth((-y-.055)/.035)
# age texture fields matched to sculpt, finer skin response and soft chromatic patches.
_,wr,cheek,naso,mar=fields(coords)
rng=np.random.default_rng(800)
def noise(sig):
 a=rng.standard_normal((size,size)).astype(np.float32);a=gaussian_filter(a,sig,mode='wrap');return a/(a.std()+1e-6)
nlow=noise(17);nmid=noise(4);nfine=noise(1.0);micro=noise(.42)
# Fine pores compressed into realistic tiny dark points; no harsh speckled dirt.
pores=np.maximum(0,nfine-0.65)*(.45+.55*front)
mottle=(.044*nlow+.024*nmid+.012*nfine)
orb=g(ax-.035,.023)*g(z-1.721,.010)*front
temple=g(ax-.066,.020)*g(z-1.771,.025)*front
flush=g(ax-.020,.026)*g(z-1.690,.018)*front
cheekwarm=g(ax-.054,.025)*g(z-1.699,.025)*front
lip=g(x,.032)*g(z-1.657,.004)*front
# Small irregular pigmentation from multiscale fields, warm brown/olive melanin not black dirt.
spot=smooth((nlow*.6+nmid*.4-1.0)/1.3)*front
# diffuse base in sRGB, weathered cool grey-beige with faint warm skin. Keep pores and wrinkles scale distinct.
base=np.array([.55,.49,.44],np.float32)
rgb=np.broadcast_to(base,(size,size,3)).copy()
rgb+=mottle[:,:,None]*np.array([1,.9,.8])
rgb-=spot[:,:,None]*np.array([.065,.065,.059])
rgb-=orb[:,:,None]*np.array([.055,.067,.059])
rgb-=temple[:,:,None]*np.array([.025,.018,.014])
rgb+=flush[:,:,None]*np.array([.027,-.007,-.005])
rgb+=cheekwarm[:,:,None]*np.array([.018,.005,-.001])
rgb+=lip[:,:,None]*np.array([.008,-.025,-.018])
rgb-=pores[:,:,None]*.015
valley=np.clip(wr/.0034,0,1)*front
rgb-=valley[:,:,None]*np.array([.037,.036,.033])
rgb=np.clip(rgb,0,1)
# roughness high and localized lipid variation nose/forehead/lips. No wet plastic face.
rough=np.clip(.76+.040*nlow+.025*nmid+.032*pores-.07*flush-.045*lip,.57,.92)
# Tangent normal map from physical wrinkle height + pore relief. Height amplitude modest in meters.
height=-wr*front*.45 + .000045*nfine + .000018*micro -.000055*pores
# UV contour derivative; physical spacing per texel about 0.3 mm across circumference, 0.15mm vertical
gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*.00030)
gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*.00015)
nn=np.stack([-gx,gy,np.ones_like(gx)],axis=-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
Image.fromarray(np.uint8(np.clip(rgb,0,1)*255),'RGB').save(root/'marshal-age-color-2048.png',compress_level=7)
Image.fromarray(np.uint8(np.clip(rough,0,1)*255),'L').save(root/'marshal-age-roughness-2048.png',compress_level=7)
Image.fromarray(np.uint8((nn*.5+.5)*255),'RGB').save(root/'marshal-age-normal-2048.png',compress_level=7)
print('MAPS READY',flush=True)
