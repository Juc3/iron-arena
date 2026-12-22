"""Original concept-sheet face crops for actual modeled 3D artifact surfaces.

These are authored visual textures, not measured physical albedos. The image
already contains diffuse art lighting; preserve its detailed ornaments while
slightly compressing contrast. Derived normals are art approximations.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
import sys,json
root=Path(__file__).resolve().parents[2]
source=Path(sys.argv[1]) if len(sys.argv)>1 else root/'assets/arsenal/concepts-original/heavy'
if not (source/'carillon-maul.png').is_file():raise SystemExit('Pass the directory containing the five locked original concept PNGs as the first argument.')
out=root/'dist/arsenal/materials'
out.mkdir(parents=True,exist_ok=True)
# Coordinates refer to the locked generated original, never a design spec.
crops={
 'carillon-bell':('carillon-maul',[892,230,1077,393]),
 'carillon-yoke':('carillon-maul',[907,150,1284,337]),
 'carillon-shaft':('carillon-maul',[1069,327,1123,750]),
 'carillon-finial':('carillon-maul',[1018,750,1175,902]),
 'carillon-clapper':('carillon-maul',[958,371,1007,419]),
 'carillon-side':('carillon-maul',[1352,100,1509,405]),
 'caldera-head':('caldera-axe',[1096,62,1401,414]),
 'caldera-shaft':('caldera-axe',[1269,348,1340,752]),
 'caldera-finial':('caldera-axe',[1268,741,1350,889]),
 'caldera-side':('caldera-axe',[968,65,1039,380]),
 'caldera-orb':('caldera-axe',[1285,317,1322,355]),
 'lantern-head':('lantern-glaive',[992,22,1284,301]),
 'lantern-shaft':('lantern-glaive',[1132,345,1171,837]),
 'lantern-crystal':('lantern-glaive',[1157,135,1204,204]),
 'lantern-neck':('lantern-glaive',[1102,263,1197,379]),
 'lantern-finial':('lantern-glaive',[1120,829,1184,972]),
 'lantern-side':('lantern-glaive',[1382,20,1467,321]),
 'gate-front':('gateward',[1182,26,1592,410]),
 'gate-back':('gateward',[1177,420,1600,835]),
 'gate-side':('gateward',[971,79,1083,832]),
 'gate-orb':('gateward',[1371,198,1404,231]),
 'rift-cuff':('rift-talons',[1165,23,1356,263]),
 'rift-orb':('rift-talons',[1254,208,1281,239]),
 'rift-side':('rift-talons',[1160,445,1358,710])
}
def export(data,path,q=93):
 Image.fromarray(np.uint8(np.clip(data*255,0,255)+.5)).save(path,'WEBP',quality=q,method=6)
for id,(name,box) in crops.items():
 if (out/f'heavy-{id}-projection.webp').exists() and (out/f'heavy-{id}-relief.webp').exists():continue
 im=Image.open(source/(name+'.png')).convert('RGB').crop(tuple(box))
 # 512 px in largest axis; retain natural aspect instead of stretching.
 cap=128 if id.endswith('-orb') or id=='carillon-clapper' else 256 if id.endswith('-finial') or id in ('lantern-crystal','lantern-neck') else 512
 factor=cap/max(im.size)
 im=im.resize(tuple(round(x*factor) for x in im.size),Image.Resampling.LANCZOS)
 raw=np.asarray(im,dtype=float)/255
 lum=(raw*np.array([.2126,.7152,.0722])).sum(axis=2)
 # Compress already baked lighting very gently, retaining source's painted
 # inlays and detailed dark recesses. These same details map on relief meshes.
 data=np.clip(raw*.94+.04,0,1)
 export(data,out/f'heavy-{id}-projection.webp',94)
 smooth=np.asarray(Image.fromarray(np.uint8(lum*255)).filter(ImageFilter.GaussianBlur(1.4)),dtype=float)/255
 broad=np.asarray(Image.fromarray(np.uint8(lum*255)).filter(ImageFilter.GaussianBlur(8)),dtype=float)/255
 height=(lum-smooth)*.28+(smooth-broad)*.72
 dx=np.gradient(height,axis=1);dy=np.gradient(height,axis=0)
 n=np.stack([-dx*2.8,dy*2.8,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=2,keepdims=True)
 export(.5+.5*n,out/f'heavy-{id}-relief.webp',94)
 print(id,im.size,box,(out/f'heavy-{id}-projection.webp').stat().st_size,(out/f'heavy-{id}-relief.webp').stat().st_size)
