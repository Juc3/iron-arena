from pathlib import Path
import numpy as np, math
from PIL import Image
P=Path(__file__).parent;W,H=1536,512
rng=np.random.default_rng(593)
x=np.arange(W)[None,:]/W;y=np.arange(H)[:,None]/(H-1)
# Nonlighting ash color texture, flow and subtle strand roughness, edge length varies at sub-card scale.
phase=x*2*math.pi
u=x+(.0028*np.sin(y*6+phase*8)+.0011*np.sin(y*13+phase*11))
s=(.44*np.sin(2*math.pi*(u*301+.18*np.sin(phase*5)))+.28*np.sin(2*math.pi*(u*499+.34*np.sin(phase*8)))+.16*np.sin(2*math.pi*u*731))
col=(109+s*25+7*np.sin(2*math.pi*x*19)+rng.normal(0,3,(H,W))).clip(65,155)
# texture v from crown (top=0) to outside edge (bottom=1); irregular fiber tips near edge.
limit=.93+.055*np.sin(2*math.pi*x*253+.35*np.sin(x*255))
alpha=(np.clip((limit-y)*220,0,1)*255).astype(np.uint8)
rgb=np.stack([col+3,col,col-2,alpha],-1).clip(0,255).astype(np.uint8)
Image.fromarray(rgb,'RGBA').save(P/'backing-color.png',optimize=True)
gy,gx=np.gradient(s);n=np.stack([-gx*.20,gy*.20,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray(((n*.5+.5)*255).astype(np.uint8),'RGB').save(P/'backing-normal.png',optimize=True)
