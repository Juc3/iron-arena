from PIL import Image,ImageDraw
import math,random,pathlib,numpy as np
P=pathlib.Path(__file__).resolve().parent
W=1024; H=1024; N=4; T=W//N; S=2
rgba=Image.new('RGBA',(W,H),(77,70,65,0)); normal=Image.new('RGB',(W,H),(128,128,255))
for tid in range(16):
 r=random.Random(322+tid*51); size=T*S
 # coherent but nonuniform strands on independent tuft texture. Padded edges (8%).
 tile=Image.new('RGBA',(size,size),(82,75,69,0)); draw=ImageDraw.Draw(tile)
 strands=10+(tid%4)*2
 for j in range(strands):
  vstart=r.uniform(.02,.19); vend=r.uniform(.78,.995)
  x0=.12+.76*(j+.5)/strands+r.uniform(-.021,.021)
  wave=r.uniform(.018,.085); phase=r.uniform(-1,1); shift=r.uniform(-.09,.09)
  width=r.uniform(.008,.018)*(1.2 if j%3==0 else 1)
  g=r.uniform(.34,.68); g0=g*r.uniform(.40,.68)
  last=None
  for i in range(100):
   t=i/99; v=vstart+(vend-vstart)*t
   x=.5+(x0-.5)*(1-.50*t)+shift*t+wave*math.sin(math.pi*t*1.5+phase)*math.sin(math.pi*t)
   q=(int(x*size),int(v*size)); tone=g0+(g-g0)*(min(1,t/.46)**.60)
   a=round(255*min(1,t/.08+.3)*min(1,(1-t)/.10+.2)); thick=max(1,int(width*size*(.75+.25*math.sin(math.pi*t))*(1-.82*t**5)))
   c=(int(255*tone*1.04),int(255*tone),int(255*tone*.92),a)
   if last:draw.line([last,q],fill=c,width=thick)
   last=q
 tile=tile.resize((T,T),Image.Resampling.LANCZOS)
 rgba.paste(tile,((tid%N)*T,(tid//N)*T))
rgba.save(P/'beard-atlas-v6.png')
normal.save(P/'beard-normal-v6.png')
