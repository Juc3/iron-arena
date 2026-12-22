from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
root=Path(__file__).resolve().parents[2];out=root/'dist/arsenal/materials';img=Image.open(root/'assets/arsenal/heavy-rift-facet-study.png').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
a=np.asarray(img,dtype=float)/255
# Opposite edges pair gently for a continuous side wrap.
for axis in (0,1):
 q=np.swapaxes(a,axis,0)
 for i in range(20):
  t=(1-i/19)**2;mid=(q[i].copy()+q[-i-1].copy())*.5
  q[i]=q[i]*(1-t)+mid*t;q[-i-1]=q[-i-1]*(1-t)+mid*t
# Source claws have darker violet core and restrained pearl-gold lit facets.
l0=(a*np.array([.2126,.7152,.0722])).sum(axis=2,keepdims=True)
a=a*.82+l0*.18
pearl=np.clip((l0-.48)/.44,0,1)**.8
a=a*(1-.28*pearl)+np.array([.96,.88,.79])*.28*pearl
a=np.clip(a*np.array([.95,1.00,1.02]),0,1)
Image.fromarray(np.uint8(np.clip(a*255,0,255)+.5)).save(out/'heavy-rift-facet-color.webp','WEBP',quality=94,method=6)
l=(a*np.array([.2126,.7152,.0722])).sum(axis=2)
sm=np.asarray(Image.fromarray(np.uint8(l*255)).filter(ImageFilter.GaussianBlur(2)),float)/255
h=(l-sm)*.31;dx=np.roll(h,-1,1)-np.roll(h,1,1);dy=np.roll(h,-1,0)-np.roll(h,1,0)
n=np.stack([-dx*2,dy*2,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray(np.uint8(np.clip((.5+.5*n)*255,0,255)+.5)).save(out/'heavy-rift-facet-normal.webp','WEBP',quality=94,method=6)
