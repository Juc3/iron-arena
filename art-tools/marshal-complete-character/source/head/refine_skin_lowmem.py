import pathlib,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
root=pathlib.Path(__file__).resolve().parent
im=Image.open(root/'donor-reproject-debug.jpg').convert('RGB')
size=im.width
photo=np.asarray(im,dtype=np.float32)/255
blur=np.asarray(im.filter(ImageFilter.GaussianBlur(radius=70)),dtype=np.float32)/255
target=np.load(root/'head_surface_map.npz')['coords'].astype(np.float32)
rng=np.random.default_rng(801)
def g(a,s):return np.exp(-(a/s)**2)
def smooth(a):a=np.clip(a,0,1);return a*a*(3-2*a)
rgbout=np.empty((size,size,3),np.uint8);wrall=np.empty((size,size),np.float32)
for st in range(0,size,128):
 q=slice(st,min(st+128,size));x,y,z=np.moveaxis(target[q],-1,0);ax=abs(x)
 front=smooth((-y-.055)/.043)
 eye=g(ax-.035,.032)*g(z-1.733,.015)*front
 mouth=g(x,.038)*g(z-1.657,.011)*front
 nostril=g(x,.026)*g(z-1.692,.012)*front
 mask=np.clip(1.35*np.maximum.reduce([eye,mouth,nostril]),0,1)
 p=photo[q]*(1-mask[:,:,None])+blur[q]*mask[:,:,None]
 luma=p@np.array([.2126,.7152,.0722],np.float32)
 p=.52*p+.48*luma[:,:,None]
 p=p*.88+np.array([-.008,.008,.018],np.float32)
 rgb=.84*p+.16*np.array([.55,.51,.47],np.float32)
 orb=g(ax-.035,.023)*g(z-1.718,.013)*front
 hollow=g(ax-.051,.024)*g(z-1.671,.023)*front
 temple=g(ax-.070,.019)*g(z-1.770,.024)*front
 path=.019+.55*(1.695-z)+.12*(1.695-z)**2
 naso=g(ax-path,.0032)*g(z-1.674,.024)*smooth((1.699-z)/.012)*front
 mar=g(ax-(.033+.32*(1.652-z)),.0035)*g(z-1.637,.017)*front
 lip=g(x,.032)*g(z-1.657,.0035)*front
 rgb-=orb[:,:,None]*np.array([.067,.073,.065],np.float32)
 rgb-=hollow[:,:,None]*np.array([.021,.024,.023],np.float32)
 rgb-=temple[:,:,None]*np.array([.016,.017,.018],np.float32)
 rgb-=naso[:,:,None]*np.array([.043,.044,.041],np.float32)
 rgb-=mar[:,:,None]*np.array([.025,.027,.026],np.float32)
 rgb+=lip[:,:,None]*np.array([.007,-.017,-.010],np.float32)
 wr=np.zeros_like(x)
 for zz,ss,amp in [(1.769,.0015,.0013),(1.782,.0015,.0011),(1.793,.0015,.0008)]:
  line=zz+.0028*np.cos(ax*41)-.0014*np.sin(x*55)
  wr+=amp*g(z-line,ss)*g(x,.052)
 wr+=.0017*g(ax-.011,.0028)*g(z-1.761,.012)
 wr+=.0018*naso+.0014*mar
 for k in [-2,-1,0,1,2]:
  line=1.730+(ax-.052)*(.06+k*.20)
  wr+=.0007*g(z-line,.0014)*g(ax-.063,.012)*smooth((ax-.050)/.009)
 for off in [0,.0034,.0067]:
  line=1.716-off+.20*(ax-.034)**2/.02
  wr+=.00065*g(z-line,.0011)*g(ax-.034,.021)
 wr*=front
 wrall[q]=wr
 rgb-=np.clip(wr/.0025,0,1)[:,:,None]*np.array([.027,.028,.026],np.float32)
 rgbout[q]=(np.clip(rgb,0,1)*255).astype(np.uint8)
Image.fromarray(rgbout).save(root/'marshal-age-color-v3-2048.jpg',quality=95,subsampling=0)
del photo,blur,rgbout,target,im,p,rgb,wr
def noise(sig):
 a=gaussian_filter(rng.standard_normal((size,size),dtype=np.float32),sig,mode='wrap');a/=a.std()+1e-6;return a
nlow=noise(24);fine=noise(1.0)
rough=np.clip(.73+.018*nlow+.013*fine,.58,.86)
Image.fromarray(np.uint8(rough*255)).save(root/'marshal-age-roughness-v3-2048.png',compress_level=6)
del rough,nlow
height=-wrall*.65+.000013*fine+.000006*noise(.45)-.000024*np.maximum(0,fine-.8)
del fine,wrall
gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*.00030)
gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*.00015)
inv=1/np.sqrt(gx*gx+gy*gy+1)
normal=np.empty((size,size,3),np.uint8);normal[:,:,0]=np.uint8((-gx*inv*.5+.5)*255);normal[:,:,1]=np.uint8((gy*inv*.5+.5)*255);normal[:,:,2]=np.uint8((inv*.5+.5)*255)
Image.fromarray(normal).save(root/'marshal-age-normal-v3-2048.png',compress_level=6)
print('V3 MAPS READY',flush=True)
