import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path
p=Path(__file__).parent
N=1024
rng=np.random.default_rng(196)
def noise(sz):
  return np.array(Image.fromarray((rng.random((sz,sz))*255).astype("uint8")).resize((N,N), Image.Resampling.BICUBIC)).astype(float)/255-.5
fine=noise(512); coarse=noise(19); medium=noise(117)
scratch=np.zeros((N,N), np.float32)
# subtle abrasion traces, not patchy checker
for _ in range(300):
    x,y=rng.integers(0,N,2); length=int(rng.integers(2,90)); dy=.12*rng.normal(); val=rng.uniform(.05,.25)
    for j in range(length):
        ix=(x+j)%N; iy=(y+int(j*dy))%N
        scratch[iy,ix]+=val*np.sin(np.pi*j/length)
scratch=np.minimum(scratch,.5)
metal_height= .014*fine+.022*medium+.016*coarse-.07*scratch
dy,dx=np.gradient(metal_height)
norm=np.stack([-dx*7,-dy*7,np.ones_like(dx)],-1); norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
Image.fromarray(np.uint8(np.clip(norm*.5+.5,0,1)*255)).save(p/'armor_normal.jpg',quality=95)
for name, rgb, rough, k in [('obsidian',(61,64,68),.58,1),('silver',(126,127,123),.49,.7),('bronze',(151,107,66),.56,.62),('gold',(185,146,90),.52,.56),('leather',(59,39,28),.86,.95),('chain',(68,67,64),.75,.9),('cloth',(38,35,32),.94,.9),('red',(81,39,34),.89,.7)]:
    var=(coarse*.37+medium*.23+fine*.17+scratch*.25)*k
    rgb=np.array(rgb)
    c=rgb[None,None,:]*(1+var[:,:,None])
    c+=np.stack([coarse*5,coarse*2,-coarse*4],-1)
    Image.fromarray(np.uint8(np.clip(c,0,255))).save(p/(name+'_color.jpg'),quality=94)
    r=np.clip(rough+medium*.17+fine*.11+coarse*.17+scratch*.1,.15,1)
    Image.fromarray(np.uint8(r*255),'L').save(p/(name+'_rough.jpg'),quality=92)
# Chainmail texture: staggered interlocking elliptical ring lattice with directional
# highlights and normal map derived from the curved cross-section.
yy,xx=np.mgrid[0:N,0:N].astype(float)
height=np.zeros((N,N),float)
for row in range(-1,25):
    cy=(row+.5)*N/24
    for col in range(-1,33):
        cx=(col+.5*(row%2))*N/32
        sx=(xx-cx);sy=(yy-cy)
        # angled elliptic links alternate with next row
        u=(sx+(.26 if row%2 else -.26)*sy)/15.8;v=sy/13.
        d=np.sqrt(u*u+v*v)
        ring=np.maximum(0,1-((d-.77)/.19)**2)
        height=np.maximum(height,ring)
rgb=np.stack([31+height*68+fine*5,30+height*66+fine*5,28+height*60+fine*5],-1)
Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(p/'chain_color.jpg',quality=95)
dy,dx=np.gradient(height)
norm=np.stack([-dx*.9,-dy*.9,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
Image.fromarray(np.uint8(np.clip(norm*.5+.5,0,1)*255)).save(p/'chain_normal.jpg',quality=96)
# Fine directional cloth weave, subordinate to rubbed and sun-bleached variation
for key,base in [('cloth',(38,35,32)),('red',(81,39,34))]:
    weave=.052*np.sin(xx*2*np.pi/5)+.034*np.sin(yy*2*np.pi/4)+.045*np.sin(xx*2*np.pi/5)*np.sin(yy*2*np.pi/4)
    rgb=np.array(base)[None,None,:]*(1+((coarse*.28+medium*.19+fine*.14)+weave)[:,:,None])
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(p/(key+'_color.jpg'),quality=94)
