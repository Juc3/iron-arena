#!/usr/bin/env python3
"""Original repeatable PBR detail for Foundry Court, derived from existing art.
Normal maps use artistic albedo-to-height proxies and procedural grain, not scans.
"""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
R=Path(__file__).resolve().parents[1]/'dist'; OUT=R/'lighting'; OUT.mkdir(exist_ok=True)
N=512; Y,X=np.mgrid[0:N,0:N]; U=X/N; V=Y/N; rng=np.random.default_rng(54188)

def raster(file):
    x=np.array(Image.open(file).convert('L').resize((N,N),Image.Resampling.LANCZOS),dtype=np.float64)/255
    # Preserve medium detail while reducing unphysical large-scale illumination.
    low=np.array(Image.fromarray(np.uint8(x*255)).filter(ImageFilter.GaussianBlur(9)),dtype=np.float64)/255
    return (x-low)*5.0

def maps(name,height,rough,strength):
    # Toroidal differencing means repeat seams cannot generate a false normal ridge.
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*strength
    dy=(np.roll(height,-1,0)-np.roll(height,1,0))*strength
    norm=np.stack([-dx,dy,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
    Image.fromarray(np.uint8(np.clip(norm*.5+.5,0,1)*255+.5),'RGB').save(OUT/(name+'-normal.png'),optimize=True)
    im=Image.fromarray(np.uint8(np.clip(rough,0.2,1)*255+.5),'L').resize((256,256),Image.Resampling.LANCZOS).convert('RGB')
    im.save(OUT/(name+'-rough.webp'),quality=87,method=6)

# Stronger visible large-scale tonal breakup on the 2.4m floor tiles. Repeat-
# safe wave fields stay below contrast of the combat danger telegraphs.
old=np.array(Image.open(R/'art-materials'/'foundry-ash.webp').convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS),dtype=np.float64)
y,x=np.mgrid[0:1024,0:1024]/1024
macro=7*np.sin(2*np.pi*(3*x+y)+.8*np.sin(2*np.pi*2*y))+5*np.cos(2*np.pi*(5*y-2*x))+3*np.sin(2*np.pi*(8*x+7*y))
ash=np.clip((old-np.array([121,111,103]))*2.05+np.array([119,108,96])+macro[...,None],0,255)
Image.fromarray(np.uint8(ash+.5),'RGB').save(OUT/'ash-color.webp',quality=91,method=6)
h=raster(OUT/'ash-color.webp');maps('ash',h,.86-np.clip(h*.11,-.07,.07),1.5)
h=raster(R/'roster'/'environment'/'carved-limestone.webp');maps('masonry',h,.78-np.clip(h*.16,-.09,.09),2.3)
h=np.sin(2*np.pi*(U*27+np.sin(2*np.pi*V)*.15))*.40+np.sin(2*np.pi*(U*67+np.cos(2*np.pi*V*2)*.2))*.19+np.sin(2*np.pi*(U*8+V*3))*.18+(.5-rng.random((N,N)))*.06;maps('timber',h,.67+.11*np.sin(2*np.pi*(U*16+np.sin(V*2*np.pi)*.2)),2.1)
h=np.sin(2*np.pi*(U*7+V*4))*.15+np.cos(2*np.pi*(V*13-U*3))*.12+np.sin(2*np.pi*(U*43+V*23))*.08+(.5-rng.random((N,N)))*.1;maps('forged',h,.82+.10*np.sin(2*np.pi*(U*5+V*2))+.065*np.cos(2*np.pi*(V*11+U*3)),1.7)
