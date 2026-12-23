"""Bake decorative material maps from the approved concept-family texture image.

Generated albedo source is an original texture study, not a measured material.
Normals are approximate artistic relief derived from luminance. No game or
physical geometry is encoded. Baked files are local and need no runtime AI.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
import sys
root = Path(__file__).resolve().parents[2]
source = Path(sys.argv[1]) if len(sys.argv)>1 else root/'assets/arsenal/heavy-material-atlas.png'
out = root/'dist/arsenal/materials'
out.mkdir(parents=True, exist_ok=True)
im = Image.open(source).convert('RGB')
w,h=im.size
kinds=[('bronze',0,0),('charcoal',1,0),('ceramic',0,1),('burgundy',1,1)]
def close_seams(a):
    """Softly pair opposing edge strips in both directions (periodic sampling)."""
    a=a.copy()
    band=22
    for axis in (0,1):
        q=np.swapaxes(a,axis,0)
        for i in range(band):
            t=(1-i/(band-1))**2
            pair=(q[i].copy()+q[-1-i].copy())*.5
            q[i]=q[i]*(1-t)+pair*t
            q[-1-i]=q[-1-i]*(1-t)+pair*t
    return a
def write(a,path,quality):
    Image.fromarray(np.uint8(np.clip(a*255,0,255)+.5)).save(path,'WEBP',quality=quality,method=6)
for name,ix,iy in kinds:
    x0,x1=ix*w//2+3,(ix+1)*w//2-3
    y0,y1=iy*h//2+3,(iy+1)*h//2-3
    raw=np.asarray(im.crop((x0,y0,x1,y1)).resize((512,512),Image.Resampling.LANCZOS),dtype=float)/255
    raw=close_seams(raw)
    lum=(raw*np.array([.2126,.7152,.0722])).sum(axis=2)
    med=np.median(raw.reshape(-1,3),axis=0)
    # Base palette stays in mesh vertex colors. Preserve local wear and patina
    # variation without multiplying a dark original photo by an already dark tint.
    neutral=raw/np.maximum(.08,med)[None,None,:]
    # Neutral color mod is deliberately below white; diffuse maps cannot brighten
    # beyond 1 in the standard shader. Chroma and chips remain visible.
    albedo=np.clip(.86+(neutral-1)*(.62 if name=='ceramic' else .52),.35,1)
    write(albedo,out/f'heavy-{name}-color.webp',91)
    # Relief derived from a mixture of broad and fine high-pass luminance.
    gray=Image.fromarray(np.uint8(np.clip(lum*255,0,255)))
    sm=np.asarray(gray.filter(ImageFilter.GaussianBlur(1.25)),dtype=float)/255
    broad=np.asarray(gray.filter(ImageFilter.GaussianBlur(9)),dtype=float)/255
    height=(lum-sm)*(.62 if name=='ceramic' else .45)+(sm-broad)*.66
    height=close_seams(height)
    dx=np.roll(height,-1,axis=1)-np.roll(height,1,axis=1)
    dy=np.roll(height,-1,axis=0)-np.roll(height,1,axis=0)
    strength=3.4 if name=='ceramic' else 2.2
    n=np.stack([-dx*strength,dy*strength,np.ones_like(dx)],axis=-1)
    n/=np.linalg.norm(n,axis=2,keepdims=True)
    write(.5+.5*n,out/f'heavy-{name}-normal.webp',96)
    print(name,med.round(3).tolist(),(out/f'heavy-{name}-color.webp').stat().st_size,(out/f'heavy-{name}-normal.webp').stat().st_size)
