import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
from math import sin,cos,pi
p=Path(__file__).parent
N=1024; rng=np.random.default_rng(101)
base=np.asarray(Image.open(p/'engraved_color.jpg'),dtype=float)
im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
# deep history heraldry: continuous crest panels, curled stems and ivy leaves
for sign in [-1,1]:
    x0=512+sign*168
    # taper ornamental frame follows full tall panel
    pts=[(x0+sign*30*sin(i*pi/200),112+i*4) for i in range(200)]
    d.line(pts,fill=158,width=5,joint='curve')
    for i in range(22,184,19):
        x,y=pts[i]
        # curled stem to left/right with subtle engraved leaf filled on one edge
        for direction in [-1,1]:
            leaf=[(x,y),(x+direction*12,y-15),(x+direction*31,y-24),(x+direction*44,y-17),(x+direction*31,y-6),(x+direction*15,y)]
            d.line(leaf,fill=170,width=4,joint='curve')
            d.polygon([(x+direction*14,y-2),(x+direction*24,y-13),(x+direction*34,y-13),(x+direction*23,y-6)],fill=115)
        # concentric spiral buds between leaf pairs
        rr=12
        d.arc((x-rr,y+8-rr,x+rr,y+8+rr),20,315,fill=130,width=3)
# central antique magical circuit pattern: exact circular nodes / curved geometric forms
for y in (240,512,770):
    d.ellipse((484,y-24,540,y+24),outline=180,width=5)
    d.ellipse((491,y-17,533,y+17),outline=130,width=3)
    d.line([(512,y-24),(512,y-55)],fill=155,width=4)
    d.line([(512,y+24),(512,y+52)],fill=155,width=4)
# low concentration small engraved dots near boundary, not a bright uniform grid
for i in range(18):
    y=110+i*46
    for sign in (-1,1):
        x=512+sign*273
        d.ellipse((x-3,y-2,x+3,y+2),fill=110)
a=np.asarray(im).astype(float)/255
# selectively wear away the thin marks, keeps age.
wear=(rng.random((N,N))>.10)*rng.uniform(.62,1.0,(N,N));a*=wear*.78
gold=np.array([153.,108.,64.])
out=base*(1-a[:,:,None])+gold[None,None,:]*a[:,:,None]
Image.fromarray(np.uint8(np.clip(out,0,255))).save(p/'scroll_color.jpg',quality=96)
r=np.asarray(Image.open(p/'engraved_rough.jpg'),dtype=float);r=r*(1-a)+132*a
Image.fromarray(np.uint8(r)).save(p/'scroll_rough.jpg',quality=94)
