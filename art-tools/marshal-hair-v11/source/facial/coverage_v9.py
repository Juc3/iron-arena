from PIL import Image,ImageFilter
import numpy as np,pathlib
from scipy.ndimage import distance_transform_edt
P=pathlib.Path(__file__).resolve().parent
src=np.array(Image.open(P/'beard-atlas-v6.png').convert('RGBA'));out=src.copy()
for i in range(4):
 for j in range(4):
  s=src[i*256:(i+1)*256,j*256:(j+1)*256];a=s[:,:,3]; idx=distance_transform_edt(a<90,return_distances=False,return_indices=True);rgb=s[idx[0],idx[1],:3]
  # Fill hidden RGB from nearest actual strand; never paint in alpha-zero regions. This
  # avoids opaque black at tiny texture mips (straight-alpha RGB filtering).
  dst=out[i*256:(i+1)*256,j*256:(j+1)*256]; dst[:,:,:3]=rgb
  # Keep pigment variation, compensate for mip loss with restrained +10% mid/ends.
  fac=np.linspace(1,1.16,256)[:,None,None];dst[:,:,:3]=np.clip(dst[:,:,:3].astype(float)*fac,0,255).astype(np.uint8)
  grown=np.array(Image.fromarray(a).filter(ImageFilter.MaxFilter(3)));dst[:,:,3]=np.maximum(a,np.round(grown*.85)).astype(np.uint8)
Image.fromarray(out).save(P/'beard-atlas-v9-coverage.png')
for cutoff in [.08,.10,.12,.15]:print(cutoff,[round(float(100*(np.array(Image.fromarray(out[:,:,3]).resize((s,s),Image.Resampling.BOX))>=255*cutoff).mean()),1)for s in [1024,256,64,32,16]],'RGB mean',out[:,:,:3].mean((0,1)))
