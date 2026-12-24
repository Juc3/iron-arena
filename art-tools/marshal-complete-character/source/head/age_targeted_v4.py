import numpy as np,pathlib,math
from PIL import Image
from scipy.ndimage import gaussian_filter
root=pathlib.Path(__file__).resolve().parent
photo=np.asarray(Image.open(root/'marshal-age-color-v3-2048.jpg'),np.float32)/255
rough0=np.asarray(Image.open(root/'marshal-age-roughness-v3-2048.png'),np.float32)/255
normal0=np.asarray(Image.open(root/'marshal-age-normal-v3-2048.png'),np.float32)/255*2-1
P=np.load(root/'head_surface_map.npz')['coords'].astype(np.float32);n=photo.shape[0]
rgb=np.empty_like(photo,dtype=np.uint8);rough=np.empty((n,n),np.uint8);height=np.empty((n,n),np.float32)
def g(a,s):return np.exp(-(a/s)**2)
def smooth(a):a=np.clip(a,0,1);return a*a*(3-2*a)
# Localized age spots in coordinates, not global noise. Explicit asymmetric position/sizes.
rng=np.random.default_rng(8015)
spots=[]
for side in [-1,1]:
 for region in [('temple',.067,1.777,.010,.018),('cheek',.052,1.685,.018,.019)]:
  _,xc,zc,xspan,zspan=region
  for i in range(13):
   xp=side*(xc+rng.uniform(-xspan,xspan));zp=zc+rng.uniform(-zspan,zspan)
   spots.append((xp,zp,rng.uniform(.00075,.0022),rng.uniform(.0012,.0030),rng.uniform(.25,.85)))
for start in range(0,n,128):
 s=slice(start,min(start+128,n));x,y,z=np.moveaxis(P[s],-1,0);ax=abs(x)
 front=smooth((-y-.055)/.040);f=(front*smooth((1.811-z)/.018)*smooth((z-1.585)/.025))
 # Larger forehead folds track brow/lateral taper, use variable width and asymmetric branches.
 fore=np.zeros_like(x);ridges=np.zeros_like(x)
 for k,(zz,amp,ss) in enumerate([(1.765,.75,.00135),(1.777,1.0,.00150),(1.789,.88,.00145),(1.800,.55,.00125)]):
  line=zz+.0043*np.cos(ax*33)+.0019*np.sin(x*83+k*.8)+.0011*np.sin(x*197+k*1.7)
  taper=g(x-(.004 if k%2 else -.004),.046+.004*k)*smooth((.070-ax)/.014)
  a=amp*taper
  fore+=a*g(z-line,ss)
  ridges+=a*.55*g(z-line-.0027,ss*1.1)
 # Glabellar lines between brows, one central and two short asym folds.
 brow=np.zeros_like(x)
 for cx,amp,zz in [(-.010,1,1.759),(.012,.96,1.761),(.001,.55,1.753)]:
  path=cx+.003*np.sin((z-1.74)*90+cx*99)
  brow+=amp*g(x-path,.0017)*g(z-zz,.010)
 # Sunk orbit lower fold with split creases; circumscribe below iris, retain original eye geometry.
 orbital=np.zeros_like(x)
 for off,amp in [(0,.85),(.0038,.72),(.0072,.42)]:
  line=1.717-off+.25*(ax-.038)**2/.019
  orbital+=amp*g(z-line,.0012)*g(ax-.036,.022)
 crow=np.zeros_like(x)
 for k in [-2,-1,0,1,2]:
  line=1.728+(ax-.052)*(.08+k*.31)+.0007*np.sin((ax-.051)*180+k)
  crow+=.78*g(z-line,.0011)*g(ax-.062,.012)*smooth((ax-.050)/.006)
 # Naso fold runs outward from side of nose, curves to mouth corners;
 # asymmetric small branches emphasize gravity around the oral commissure.
 path=.019+.61*(1.695-z)+.14*(1.695-z)**2+.0018*np.sin(x*36+z*19)
 naso=1.05*g(ax-path,.0019)*g(z-1.672,.023)*smooth((1.699-z)/.010)
 naso+=.50*g(ax-(path+.0041),.0011)*g(z-1.660,.013)
 mar=.85*g(ax-(.035+.37*(1.653-z)),.00155)*g(z-1.636,.014)
 mar+=.50*g(ax-(.039+.45*(1.650-z)),.0012)*g(z-1.632,.012)
 lower=.40*g(ax-(.053+.12*(z-1.647)),.0012)*g(z-1.648,.016)
 # Light adjacent ridges make wrinkles read as relief, not painted heavy stripes.
 nasoridge=.60*g(ax-(path-.0030),.0017)*g(z-1.672,.023)
 crease=(fore+brow+orbital+crow+naso+mar+lower)*f
 ridge=(ridges+nasoridge)*f
 dark_orbit=(.45*g(ax-.037,.022)*g(z-1.716,.012)+.33*g(ax-.037,.021)*g(z-1.744,.0065))*f
 dent=.45*g(ax-.053,.019)*g(z-1.668,.024)*f
 speck=np.zeros_like(x)
 for xp,zp,sx,sz,a in spots:
  speck+=a*g(x-xp,sx)*g(z-zp,sz)*f
 # restrained, sparse brown-grey pigment; no full-surface texture cloud.
 base=photo[s]
 base=base-crease[:,:,None]*np.array([.030,.031,.028],np.float32)+ridge[:,:,None]*np.array([.008,.009,.008],np.float32)
 base-=dark_orbit[:,:,None]*np.array([.030,.034,.031],np.float32)
 base-=dent[:,:,None]*np.array([.015,.019,.017],np.float32)
 base-=speck[:,:,None]*np.array([.029,.035,.031],np.float32)
 rgb[s]=np.uint8(np.clip(base,0,1)*255)
 # Add actual normal-height relief (meters) using targeted fold valleys/ridges.
 height[s]=(-.00057*fore-.00055*brow-.00053*orbital-.00045*crow-.00072*naso-.00048*mar-.00031*lower+.00022*(ridges+nasoridge))*f
 dry=(.65*g(ax-.068,.018)*g(z-1.776,.027)+.65*g(ax-.053,.024)*g(z-1.672,.026))*front
 rough[s]=np.uint8(np.clip(rough0[s]+.050*dry+.018*crease-.010*ridge,.56,.92)*255)
Image.fromarray(rgb).save(root/'marshal-age-color-v4-2048.jpg',quality=95,subsampling=0)
Image.fromarray(rough).save(root/'marshal-age-roughness-v4-2048.png',compress_level=6)
del rgb,rough,photo,rough0,P
gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*.00030);gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*.00015)
# Combine slopes of existing tangent-space normal map + targeted actual bump height, normalize.
nz=np.maximum(normal0[:,:,2],.25);sx=-normal0[:,:,0]/nz+gx;sy=normal0[:,:,1]/nz+gy
inv=1/np.sqrt(sx*sx+sy*sy+1)
norm=np.empty((n,n,3),np.uint8);norm[:,:,0]=np.uint8(np.clip((-sx*inv*.5+.5),0,1)*255);norm[:,:,1]=np.uint8(np.clip((sy*inv*.5+.5),0,1)*255);norm[:,:,2]=np.uint8((inv*.5+.5)*255)
Image.fromarray(norm).save(root/'marshal-age-normal-v4-2048.png',compress_level=6)
print('V4 localized age maps complete')
