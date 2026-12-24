from pathlib import Path
import numpy as np
from PIL import Image
p=Path(__file__).resolve().parent
P=np.load(p/'uv-pos.npz')['pos'];x,y,z=np.moveaxis(P,-1,0)
# Forehead can tolerate sharper horizontal detail, while cheek hollow is more sensitive to etched patterns.
f=np.clip((z-1.728)/.032,0,1); f=f*f*(3-2*f)
w=(.34+.29*f)*(.82+.18*np.sin(x*69+z*35)**2)
for n in ['color','normal','orm']:
 a=np.asarray(Image.open(p/f'ash-{n}.png'),np.float32);b=np.asarray(Image.open(p/f'ash-v2-{n}.png'),np.float32)
 c=a*(1-w[...,None])+b*w[...,None]
 if n=='normal':
  c=c/127.5-1;c/=np.linalg.norm(c,axis=2,keepdims=True);c=(c+1)*127.5
 Image.fromarray(np.uint8(np.clip(c,0,255)+.5)).save(p/f'ash-v3-{n}.png')
