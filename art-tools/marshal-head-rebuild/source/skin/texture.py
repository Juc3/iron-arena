from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
p=Path(__file__).resolve().parent
d=np.load(p/'uv-pos.npz');P=d['pos'];x,y,z=np.moveaxis(P,-1,0);a=abs(x)
def g(q,s):return np.exp(-(q/s)**2)
def smooth(q):q=np.clip(q,0,1);return q*q*(3-2*q)
front=smooth((-y-.040)/.065)
rng=np.random.default_rng(2627)
# seam-consistent multiscale object-space pigmentation at physical scale
def noise(scale,seed):
 r=np.random.default_rng(seed);v=np.array([(x+.11)/scale,(y+.18)/scale,(z-1.51)/scale]);size=np.ceil(v.max(axis=(1,2))).astype(int)+3;return map_coordinates(r.normal(0,1,size).astype(np.float32),v,order=1,mode='nearest',prefilter=False)
n1=noise(.012,1);n2=noise(.0045,2);n3=noise(.0014,3);n4=noise(.00060,4)
src=np.asarray(Image.open(p/'diffuse.jpg'),dtype=np.float32)/255
l=src@np.array([.2126,.7152,.0722]);sat=src.max(2)-src.min(2)
# Map approximately photographic base color into ash-rich warm umber skin; keep existing anatomical variations,
# compress deep baked source marks but avoid simply multiplying the diffuse pink.
skinL=.392+(.64*(l-.69));skinL=np.clip(skinL,.15,.51)
# White fused hair is beneath separate groom now; recover scalp tone, rather than tint white giant bald cap.
hair=smooth((.12-sat)/.07)*smooth((l-.65)/.13)
scalp=smooth((z-1.753)/.025)
skinL=skinL*(1-hair*scalp)+(.38+.018*n1)*hair*scalp
# Subtle orbital pigment, hollow cheek and age discoloration, independent of lighting.
orbit=g(a-.035,.025)*g(z-1.718,.017)*front
cheek=g(a-.051,.018)*g(z-1.687,.027)*front
temple=g(a-.072,.019)*g(z-1.75,.044)
mott=.018*n1+.010*n2+.007*n3+.003*n4
skinL+=mott-.065*orbit-.025*cheek-.023*temple
# Wrinkle pattern follows donor anatomy. Existing source normals remain. Add restrained micro-fold color.
wr=np.zeros(x.shape,np.float32)
for k,(h,w,amp) in enumerate([(1.758,.0013,.040),(1.774,.0011,.037),(1.789,.0011,.033),(1.803,.0009,.026)]):
 line=h-.005*np.cos(a*42)+.0018*np.sin(x*102+k*.7)+.0006*n2
 wr+=amp*g(z-line,w)*g(a,.060)*front
# Interbrow vertical glabellar creases, crow's feet, nasolabial
for s in [-1,1]:
 mask=smooth((s*x)/.005)
 for k in range(3):
  line=1.721-(k-1)*.004+(a-.043)*(-.32+k*.23)+.0006*n2
  wr+=.036*g(z-line,.00085)*g(a-.060,.018)*front*mask
for offset in [.007,.014]:
 line=1.718-offset+.20*(a-.035)**2/.020+.0007*n2
 wr+=.039*g(z-line,.0012)*g(a-.034,.021)*front
wr+=.040*g(a-(.014+.07*(z-1.736)+.0005*n2),.0015)*g(z-1.744,.016)*front
naso=.024+.53*(1.696-z)+.001*n2
wr+=.045*g(a-naso,.0016)*g(z-1.678,.019)*front
skinL-=wr
# asymmetric mottled liver spots, physically blended
spots=smooth((n2+.28*n1-1.0)/.55)*(.023+.032*smooth((z-1.70)/.045))
skinL-=spots
color=np.stack([skinL*1.133+.010,skinL*.964,skinL*.846],-1)
# local faded brown-purple aged pigmentation
color[...,0]+=.015*orbit+.010*cheek;color[...,2]+=.026*orbit+.009*temple
# source eyebrows preserved gray not chalk; not a new painted eye or lip.
brow=hair*g(z-1.737,.010)*g(a-.039,.026)*front*(1-scalp)
color=color*(1-.48*brow[...,None])+np.array([.42,.41,.38])*.48*brow[...,None]
# Very faint asymmetric magical vascular discoloration near left temple; use branching thin paths.
branch=np.zeros(x.shape,np.float32)
def seg(x0,z0,x1,z1,w,amp):
 vx=x1-x0;vz=z1-z0;t=np.clip(((x-x0)*vx+(z-z0)*vz)/(vx*vx+vz*vz),0,1)
 dist=np.sqrt((x-x0-t*vx)**2+(z-z0-t*vz)**2)
 return amp*g(dist,w)*(1-.30*n3.clip(-1,1))
for e in [(-.070,1.784,-.061,1.768,.0012,.38),(-.061,1.768,-.067,1.749,.0010,.32),(-.067,1.749,-.061,1.735,.0010,.27),(-.061,1.768,-.052,1.758,.00074,.20),(-.067,1.749,-.077,1.741,.0008,.18),(-.061,1.735,-.071,1.714,.00075,.17),(-.071,1.714,-.069,1.703,.00065,.12)]:
 branch=np.maximum(branch,seg(*e))
branch*=smooth((-y-.015)/.060)
color=color*(1-branch[...,None])+np.array([.226,.279,.327])*branch[...,None]
Image.fromarray(np.uint8(np.clip(color,0,1)*255+.5)).save(p/'ash-color.png')
# Decode donor tangent normals (glTF +Y), add mild photometric wrinkle and pore-height slope.
normal=np.asarray(Image.open(p/'normal.jpg'),np.float32)/127.5-1
# Original fine scan texture can encode hair fabric-like details; attenuate scalp only.
normal[...,:2]*=(1-.7*hair*scalp)[...,None]
H=(-wr*.68+.009*n3+.005*n4)
dy,dx=np.gradient(H)
# Filter gradients from UV boundary discontinuities using same island nearest fill; clamp tiny seams.
normal[...,0]-=np.clip(dx*6,-.22,.22);normal[...,1]+=np.clip(dy*6,-.22,.22)
normal[...,2]=np.maximum(normal[...,2],.45);normal/=np.linalg.norm(normal,axis=2,keepdims=True)
Image.fromarray(np.uint8(np.clip((normal+1)*127.5,0,255)+.5)).save(p/'ash-normal.png')
orm=np.asarray(Image.open(p/'orm.jpg'),np.float32)/255
orm[...,1]=np.clip(.76+.050*n2+.030*n3-.073*orbit+.095*wr,.61,.9);orm[...,2]=0
# preserve original AO channel rather than painting stronger shadows.
Image.fromarray(np.uint8(np.clip(orm,0,1)*255+.5)).save(p/'ash-orm.png')
print('skin valid median',np.median(color[d['valid']],axis=0),'rough range',orm[...,1].min(),orm[...,1].max())
