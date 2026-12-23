#!/usr/bin/env python3
"""Original, repeat-safe Eclipse Crucible basalt paving PBR tiles.

Deterministic analytic stone, mortar and metal, not baked from the concept photo.
One four-metre repeat is shared by the floor disk and stone inlay. All dents
and seams are shading (never change the flat locomotion surface).
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

D=Path(__file__).resolve().parents[1]/'dist'/'lighting'
N=1024
U,V=np.meshgrid(np.arange(N)/N,np.arange(N)/N)
rng=np.random.default_rng(473121)
def periodic(kx,ky=None):
    ky=ky or kx
    g=rng.uniform(-1,1,(ky,kx))
    x=U*kx;y=V*ky
    ix=x.astype(int);iy=y.astype(int)
    sx=x-ix;sy=y-iy
    sx=sx*sx*(3-2*sx);sy=sy*sy*(3-2*sy)
    return (g[iy%ky,ix%kx]*(1-sx)+g[iy%ky,(ix+1)%kx]*sx)*(1-sy)+(g[(iy+1)%ky,ix%kx]*(1-sx)+g[(iy+1)%ky,(ix+1)%kx]*sx)*sy
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def jpgish(name,arr,quality=92):
    Image.fromarray(np.uint8(np.clip(arr,0,255)+.5)).save(D/f'eclipse-{name}.webp',quality=quality,method=6)
# Warped periodic staggered flagstones: six courses, four columns.
wide=periodic(5);med=periodic(17);fine=periodic(45);grain=periodic(184);dust=periodic(400)
v=(V+.00065*med+.00035*fine)%1;row=np.floor(v*6).astype(int)
x=(U+(row%2)*.125+.0034*wide+.0006*fine)%1;col=np.floor(x*4).astype(int)
dx=np.minimum(x*4-col,1-(x*4-col))/4
dy=np.minimum(v*6-row,1-(v*6-row))/6
edge=np.minimum(dx,dy)
# Chipping is concentrated near bedding edges and occasionally breaks a seam.
chipfield=smooth(.30,.70,periodic(73))*smooth(.02,.46,periodic(29))
edge=edge-chipfield*.0038
interior=smooth(.0015,.0056,edge);lip=smooth(.0035,.0082,edge)
tone=rng.uniform(-23,23,(6,4))[row,col]
mottled=wide*9+med*17+fine*13+grain*11+dust*5
# sparse subtle mineral streaks run through the stone, not the bedding joints
vein=np.exp(-np.square((np.sin(2*np.pi*(7*U+3*V)+1.5*wide+.55*med))/.17))
wet=smooth(.08,.42,periodic(8)+.28*periodic(22)+.14*fine)
chip=smooth(.35,.71,periodic(64))*smooth(.12,.75,periodic(23))
# A few branched, hairline fractures in individual pavers. Keep cracks
# irregular and short rather than making a high-contrast global network.
crackim=Image.new('L',(N,N)); draw=ImageDraw.Draw(crackim)
for j in range(6):
 for i in range(4):
  if rng.random()>.65: continue
  x0=(i*.25-(j%2)*.125)*N;y0=j*N/6
  x=x0+rng.uniform(.05,.20)*N;y=y0+rng.uniform(.025,.14)*N
  sign=rng.choice([-1,1]);points=[(x,y)]
  for k in range(rng.integers(3,7)):
   x+=rng.uniform(.005,.016)*N*sign;y+=rng.uniform(-.012,.021)*N
   if not x0+8<x<x0+N/4-8 or not y0+8<y<y0+N/6-8: break
   points.append((x,y))
  if len(points)>1:
   for shift in [-N,0,N]:
    draw.line([(x+shift,y) for x,y in points],fill=190,width=int(rng.integers(1,3)))
   if len(points)>3:
    x,y=points[2]
    branch=[(x,y),(x+rng.uniform(-.017,.017)*N,y-rng.uniform(.008,.016)*N),(x+rng.uniform(-.028,.028)*N,y-rng.uniform(.022,.038)*N)]
    for shift in [-N,0,N]:draw.line([(x+shift,y) for x,y in branch],fill=120,width=1)
fracture=np.array(crackim.filter(ImageFilter.GaussianBlur(.65)),dtype=np.float64)/255*interior
luma=(154+tone+mottled+vein*9-chip*21)-wet*12-fracture*53
luma=interior*luma+(1-interior)*(53+6*med+3*grain)
edgeHighlight=(interior-lip)*11
luma=luma+edgeHighlight
stone=np.stack([luma*.985,luma*1.002,luma*1.023],-1)
jpgish('basalt-color',stone)
# physical slope in four-meter repeating texture; y derivative converted to +V.
height=interior*(.003+.0013*wide+.0009*med+.00048*fine+.00025*grain+.00010*dust-.0007*chip-.0017*fracture)
dxh=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))/(8/N)
dyh=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))/(8/N)
n=np.stack([-dxh,dyh,np.ones_like(dxh)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray(np.uint8((n*.5+.5)*255+.5),'RGB').save(D/'eclipse-basalt-normal.png',optimize=True)
rough=np.clip((.67-.34*wet+.08*fine+.055*grain)*interior+.92*(1-interior),.21,.94)
roughRGB=np.repeat((rough*255)[...,None],3,-1)
jpgish('basalt-rough',roughRGB,89)
# Fine weathered metallic surface for grate and decorative joins. 512², seamless.
scuff=periodic(8,91);fineBrush=periodic(64,210);oxid=periodic(18);pitting=smooth(.44,.72,periodic(95))
base=183+14*scuff+8*fineBrush+12*oxid-21*pitting
metal=np.stack([base,base*.998,base*.99],-1)
Image.fromarray(np.uint8(np.clip(metal,0,255)+.5),'RGB').resize((512,512),Image.Resampling.LANCZOS).save(D/'eclipse-metal-color.webp',quality=90,method=6)
