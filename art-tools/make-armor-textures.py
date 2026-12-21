"""Generate original repeating game-material maps. No external images."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
N=512
out=Path(__file__).resolve().parents[1]/'dist'/'art-materials'
out.mkdir(exist_ok=True)
rng=np.random.default_rng(68071)
yy,xx=np.mgrid[0:N,0:N]
def layered(bands=(5,18,52)):
    result=np.zeros((N,N))
    for i,f in enumerate(bands):
        grid=rng.random((f,f))
        axis=np.linspace(0,f,N,endpoint=False); index=axis.astype(int);t=axis-index;t=t*t*(3-2*t)
        rows=grid[index,:]*(1-t[:,None])+grid[(index+1)%f,:]*t[:,None]
        interp=rows[:,index]*(1-t[None,:])+rows[:,(index+1)%f]*t[None,:]
        result+=(interp-.5)/(i+1)**1.1
    return result
def marks(n,min_len,max_len,slope=.9):
    im=Image.new('L',(N,N)); draw=ImageDraw.Draw(im)
    for i in range(n):
        x,y=rng.uniform(0,N,2);ln=rng.uniform(min_len,max_len);angle=rng.normal(.03,slope)
        dx=np.cos(angle)*ln;dy=np.sin(angle)*ln;intensity=int(rng.integers(28,155))
        for sx in (-N,0,N):
            for sy in (-N,0,N):
                draw.line((x+sx,y+sy,x+dx+sx,y+dy+sy),fill=intensity,width=1 if i%6 else 2)
    return np.array(im,dtype=float)/255
def png(v,path):
    Image.fromarray(np.asarray(np.clip(v,0,1)*255+.5,dtype=np.uint8)).save(out/path,optimize=True)
def webp(v,path):
    Image.fromarray(np.asarray(np.clip(v,0,1)*255+.5,dtype=np.uint8)).save(out/path,format='WEBP',quality=89,method=6)
for typ in ('ceramic','alloy'):
    grain=layered();grime=layered((7,17,71));mic=rng.uniform(-.5,.5,(N,N))
    stroke=marks(660,5,100,.27 if typ=='alloy' else .72)
    brush=np.sin(yy*np.pi*.45+grain*2)*(.018 if typ=='alloy' else .004)
    pores=np.clip((layered((29,51,110))-.26)*1.9,0,.45)
    chip=np.clip((grime+stroke*.44-.28)*2.7,0,.40)
    mean=.78 if typ=='alloy' else .86
    level=mean+grain*.13-grime*.14-stroke*.22-chip*.35+brush+mic*.030
    c=np.stack([level+chip*.04,level+grain*.015,level+brush*.12],-1)
    height=grain*.09+grime*.023+brush*.16-pores*.037-stroke*.026-chip*.046+mic*.0028
    dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*11
    dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*11
    normal=np.stack([-dx,dy,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    packed=np.stack([.97-chip*.42-pores*.24,.87+grain*.13+stroke*.06-chip*.30,.92+chip*.15],-1)
    webp(c,typ+'-color.webp'); png(.5+.5*normal,typ+'-normal.png'); webp(packed,typ+'-orm.webp')
