from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from pathlib import Path
p=Path(__file__).resolve().parent
src=Image.open(p.parent/'concept.png').convert('RGB')
# actual gold eagle motif of approved concept; remove original lighting/backdrop
crop=src.crop((194,137,255,182)); a=np.asarray(crop,dtype=float);r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
m=np.clip((r-b-9)/37,0,1)*np.clip((r-48)/75,0,1)
mask=Image.new('L',crop.size,0);d=ImageDraw.Draw(mask);d.polygon([(0,12),(11,1),(18,6),(27,0),(35,7),(42,3),(60,10),(56,24),(38,26),(35,41),(15,44),(5,32),(8,22)],fill=255)
m*=np.asarray(mask).astype(float)/255
m=Image.fromarray(np.uint8(m*255)).resize((390,390),Image.Resampling.LANCZOS)
# rework into a restrained, weathered ornament rather than embedding a photo
N=1024;base=Image.open(p/'obsidian_color.jpg').convert('RGB');mask=Image.new('L',(N,N));mask.paste(m,(317,317));ma=np.asarray(mask,dtype=float)/255
rng=np.random.default_rng(387);micro=rng.uniform(.80,1.0,(N,N));ma*=micro*.66
out=np.asarray(base,dtype=float)*(1-ma[:,:,None])+np.array([100,72,43])[None,None,:]*ma[:,:,None]
Image.fromarray(np.uint8(out)).save(p/'heraldic_color.jpg',quality=96)
rgh=np.asarray(Image.open(p/'obsidian_rough.jpg'),dtype=float);rgh=rgh*(1-ma)+145*ma;Image.fromarray(np.uint8(rgh)).save(p/'heraldic_rough.jpg',quality=94)
# original forged plate detail extracted from interior of concept's chest metal,
# high-pass to remove directional light while retaining actual weather scratches.
crop=src.crop((281,170,315,195)).resize((N,N),Image.Resampling.LANCZOS)
g=np.asarray(crop.convert('L')).astype(float);glo=np.asarray(crop.convert('L').filter(ImageFilter.GaussianBlur(32))).astype(float)
d=np.clip((g-glo)*.33,-9,19)
base=np.asarray(Image.open(p/'obsidian_color.jpg'),dtype=float)
for k in range(3):base[:,:,k]+=d
Image.fromarray(np.uint8(np.clip(base,0,255))).save(p/'engraved_color.jpg',quality=95)
Image.open(p/'obsidian_rough.jpg').save(p/'engraved_rough.jpg',quality=94)
