from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
p=Path(__file__).resolve().parent
d=np.load(p/'uv-pos.npz'); P=d['pos'];x,y,z=np.moveaxis(P,-1,0);a=abs(x)
def g(q,s):return np.exp(-(q/s)**2)
def smooth(q):q=np.clip(q,0,1);return q*q*(3-2*q)
front=smooth((-y-.04)/.065)
im=np.asarray(Image.open(p.parent/'marshal-body-v10-release/ancient-head-turnaround-reference.png').convert('RGB'),np.float32)/255
l=np.log(.045+im@np.array([.213,.715,.072]))
# clean intrinsic high-frequency concept texture samples, no eyes, nose, lips, hair or lighting baked.
# Use mirror-extended patch rather than full-face projection to avoid duplicating facial features.
# These windows selected visually on actual source pixels (front image 724x724).
fore=l[116:195,285:440];cheek=l[335:386,197:272]
fore=gaussian_filter(fore,.55)-gaussian_filter(fore,4.5)
cheek=gaussian_filter(cheek,.55)-gaussian_filter(cheek,4.)
def patch(ar,u,v):
 return map_coordinates(ar,np.array([v,u]),order=1,mode='mirror',prefilter=False)
# orient texture on anatomical surface, same coordinate system across disconnected UV islands.
# Concept forehead sample follows brow/forehead tangent planes, cheek detail follows cheek planes.
f=patch(fore,x*2200+77,(1.79-z)*2500+35)
c=patch(cheek,a*2500+y*910-30,(1.695-z)*2800+11)
# texture only on exposed skin, never projected to orbital openings or lips.
F=smooth((z-1.747)/.018)*smooth((1.821-z)/.020)*front*g(x,.077)
C=g(z-1.679,.033)*g(a-.049,.025)*front
neck=g(z-1.583,.043)*smooth((-y-.019)/.065)*g(a-.034,.035)
noise=patch(cheek,x*4300+y*890,(1.66-z)*4450)
M=f*F+c*C*.9+noise*(.28*front+.50*neck)
col=np.asarray(Image.open(p/'ash-color.png'),np.float32)/255
# stronger but bounded pigmentation contrast: concept band-pass is zero-centered so it cannot transfer large directional lighting.
# Broken pronounced age creases follow actual projected anatomical forehead and orbital bands.
wr=np.zeros_like(M)
for i,(h,w) in enumerate([(1.760,.0009),(1.775,.00085),(1.789,.00075),(1.802,.0007)]):
    line=h-.005*np.cos(a*42)+.0018*np.sin(x*102+i*.7)+.0012*np.sin(x*240+i)
    wr+=g(z-line,w)*g(x,.057)*front*(.44+.56*smooth(f*7+.4))
for i in range(3):
    line=1.717-i*.005+(a-.047)*(.12-i*.22)+.0011*np.sin(a*230+i)
    wr+=.65*g(z-line,.0008)*g(a-.047,.021)*front
for i in range(2):
    line=.024+.48*(1.696-z)+i*.005+.0011*np.sin(z*300)
    wr+=.62*g(a-line,.0010)*g(z-1.678,.023)*front
mod=np.clip(M*.47-wr*.047,-.12,.078)
col+=mod[...,None]*np.array([1,.91,.83])
# dark brown rather than neutral clay; aged lighter highlight on actual cheek and forehead planes, no fixed painted shine.
col[...,0]+=.010*F+.013*C
col[...,2]-=.006*F
# reduce an existing extreme donor-baked dark neck stripe (geometry still provides lighting shadows)
base=col@np.array([.213,.715,.072]);lift=np.maximum(.19-base,0)*g(z-1.585,.05)*front*.55
col+=lift[...,None]*np.array([1.13,1,.90])
Image.fromarray(np.uint8(np.clip(col,0,1)*255+.5)).save(p/'ash-v2-color.png')
# raise fine surface gradient slightly, skin-specific high-frequency wrinkle detail. Existing donor normal retained.
normal=np.asarray(Image.open(p/'ash-normal.png'),np.float32)/127.5-1
dy,dx=np.gradient(np.clip(M-.08*wr,-.3,.3))
normal[...,0]-=np.clip(dx*2.6,-.20,.20);normal[...,1]+=np.clip(dy*2.6,-.20,.20)
normal[...,2]=np.maximum(normal[...,2],.45);normal/=np.linalg.norm(normal,axis=2,keepdims=True)
Image.fromarray(np.uint8(np.clip((normal+1)*127.5,0,255)+.5)).save(p/'ash-v2-normal.png')
orm=np.asarray(Image.open(p/'ash-orm.png'),np.float32)/255
orm[...,1]=np.clip(orm[...,1]-M*.055,.61,.9)
Image.fromarray(np.uint8(orm*255+.5)).save(p/'ash-v2-orm.png')
print('Band-pass patch quantile',np.quantile(M[d['valid']],[.01,.1,.5,.9,.99]),'color delta quantile',np.quantile(mod[d['valid']],[.01,.1,.5,.9,.99]))
