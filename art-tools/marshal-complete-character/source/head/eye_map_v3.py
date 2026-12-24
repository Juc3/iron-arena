from PIL import Image
import numpy as np, pathlib
from scipy.ndimage import gaussian_filter
root=pathlib.Path(__file__).resolve().parent
n=512;y,x=np.mgrid[0:n,0:n];x=(x-(n-1)/2)/(n-1)*2;y=(y-(n-1)/2)/(n-1)*2
r=np.sqrt(x*x+y*y);a=np.arctan2(y,x);rng=np.random.default_rng(701)
iris=.46;pupil=.18
noise=gaussian_filter(rng.normal(0,1,(n,n)),1.3);noise/=noise.std()+1e-6
base=np.zeros((n,n,3));base[:]=[.53,.52,.49]
# subtle faint vessels limited to outer sclera, no gory eye
vein=np.exp(-((np.sin(a*11+7*r)+.35*np.sin(a*23-6*r))/.10)**2)*np.clip((r-.57)/.30,0,1)
base-=vein[:,:,None]*np.array([.018,.044,.033])
# warm amber-brown radial iris fibres; subtle irregular rings and dark limbal ring.
fib=(np.sin(a*91+8*r+2*np.sin(a*13))+np.sin(a*157-10*r)+.7*np.cos(a*47+12*r))/2.7
band=.55+.45*np.sin((r-pupil)*35+1.3*np.sin(a*6))
ir_col=np.stack([.27+.055*fib+.025*band,.21+.043*fib+.018*band,.13+.025*fib],axis=-1)
ir_col*=1-.60*np.exp(-((r-iris+.018)/.032)**2)[:,:,None]
ir_col+=noise[:,:,None]*.015
mask=(r<=iris)&(r>pupil)
base[mask]=ir_col[mask]
base[r<=pupil]=[.018,.013,.010]
Image.fromarray(np.uint8(np.clip(base,0,1)*255),'RGB').save(root/'marshal-eye-muted-amber-v3-512.png')
