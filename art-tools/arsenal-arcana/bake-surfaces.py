"""Selective material baking from the five approved original concept sheets.
No whole item photograph is used as a billboard. Crop/rectify existing
surface motifs and glyphs, preserve original sheets. Runtime meshes remain
curved, solid, and animated, with these samples only supplying PBR surfaces.
"""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
ROOT=Path(__file__).resolve().parents[2]
SRC=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/"arsenal-art"/"arcana"
OUT=ROOT/"dist"/"arsenal-textures"/"arcana"
OUT.mkdir(exist_ok=True,parents=True)
SIZE=256;PAD=3
def src(id):
 f=SRC/(id+".png")
 if not f.exists(): f=ROOT/"dist"/"arsenal"/"concepts"/(id+".webp")
 return Image.open(f).convert("RGB")
# Each region is a local, recognizable surface patch from the actual art,
# not a complete projected weapon image. Region coordinates are source px.
SPECS=[
 ("glass-crystal","glass-choir",(302,345,400,383),"crystal"),
 ("glass-bronze","glass-choir",(1006,431,1080,473),"metal"),
 ("glass-handle","glass-choir",(1017,505,1068,745),"stone"),
 ("orrery-amber","cinder-orrery",(634,236,661,259),"crystal"),
 ("orrery-band","cinder-orrery",None,"metal"),
 ("orrery-ivory","cinder-orrery",(997,332,1119,395),"stone"),
 ("null-crystal","null-canticle",(1113,184,1145,267),"crystal"),
 ("null-ivory-panel","null-canticle",(1119,398,1140,489),"stone"),
 ("thunder-cobalt","thunder-reliquary",(200,376,264,440),"crystal"),
 ("thunder-band","thunder-reliquary",(397,327,425,407),"metal"),
 ("thunder-lens","thunder-reliquary",(424,505,496,586),"crystal"),
 ("orrery-grip","cinder-orrery",(1042,665,1078,780),"stone"),
 ("codex-cover","sable-codex",(130,506,155,545),"stone"),
 ("cinder-pommel","cinder-orrery",(1037,790,1079,828),"stone"),
 ("orrery-shaft","cinder-orrery",(1044,437,1071,603),"stone"),
 ("null-horn","null-canticle",(1054,178,1072,255),"metal"),
]
def sample_rect(im,box):
 return np.asarray(im.crop(box).resize((SIZE-2*PAD,SIZE-2*PAD),Image.Resampling.LANCZOS),dtype=float)/255
def masked_source(im,box,kind,size):
 # Use exact local front art colors/facets/etched metal, without painting
 # adjacent object parts or background onto the independent solid mesh.
 a=np.asarray(im.crop(box),dtype=float)/255;r,g,b=np.moveaxis(a,-1,0);mx=a.max(-1)
 if kind=="crystal":mask=((g-r>.035)&(b-r>.018)&(mx>.16))|((mx>.58)&(np.abs(r-g)<.10)&(b>=r-.035))
 else:mask=((r-b>.025)&(r>=g-.005)&(g>=b-.02)&(mx>.11))
 if mask.sum()<50:raise ValueError("source patch mask")
 near=distance_transform_edt(~mask,return_distances=False,return_indices=True)
 a=a.copy();a[~mask]=a[tuple(near)][~mask]
 return np.asarray(Image.fromarray(np.uint8(np.clip(a,0,1)*255)).resize(size,Image.Resampling.LANCZOS),dtype=float)/255
def glass_body(im):return masked_source(im,(895,116,1178,424),"crystal",(250,250))
def glass_bronze_parts(im):
 a=np.asarray(im.crop((1006,431,1080,473)).resize((80,250),Image.Resampling.LANCZOS),dtype=float)/255
 b=masked_source(im,(895,219,1178,425),"metal",(170,250))
 return a,b
def amber_body(im):
 # Existing original warm globe paints: use local upper smoky/reflection
 # and lower molten samples, blend into a continuous latitude material.
 a=sample_rect(im,(1090,197,1110,229));b=sample_rect(im,(1086,292,1105,308))
 y,x=np.mgrid[0:250,0:250];t=np.clip((y/249-.36)*1.48+.09*np.sin(x/22)*np.sin(y/32),0,1);t=t*t*(3-2*t)
 base=a*(1-t[...,None])+b*t[...,None]
 # Source samples supply palette and larger mottling. Fine deterministic
 # mineral/grain detail prevents visibly stretched tiny source pixels.
 rng=np.random.default_rng(319);fine=rng.normal(0,1,(250,250));coarse=gaussian_filter(fine,2.2);coarse=(coarse-coarse.mean())/(coarse.std()+1e-8)
 detail=(gaussian_filter(fine,.55)-gaussian_filter(fine,2.1));warm=np.maximum(0,coarse-1.05)*.055
 base=base*(1+detail[...,None]*.16+coarse[...,None]*.07)+warm[...,None]*np.array([1,.45,.09])
 return np.clip(base,0,1)
def strap(im):
 # Rectify the large three-quarter front copper band's curved centerline.
 # The ring's photographed cross-section is broad and holds actual etchwork.
 a=np.asarray(im,dtype=float)/255
 u=np.linspace(0,1,SIZE-2*PAD);v=np.linspace(-1,1,SIZE-2*PAD)
 xx=535+174*u;yc=336+5*np.sin(np.pi*u)+6*u
 yy=yc[None,:]+v[:,None]*10
 xx=np.broadcast_to(xx[None,:],yy.shape)
 return np.stack([map_coordinates(a[...,k],[yy,xx],order=1,mode='nearest') for k in range(3)],axis=-1)
def null_horn_parts(im):
 # Actual right-side orthographic crescent and ivory prong are kept as
 # two separate local projections. Cropped background stays outside the
 # traced volumetric contour; no rune ornament floats in negative space.
 a=im.crop((1138,90,1210,335)).resize((125,250),Image.Resampling.LANCZOS)
 b=im.crop((1137,150,1189,335)).resize((125,250),Image.Resampling.LANCZOS)
 return np.asarray(a,dtype=float)/255,np.asarray(b,dtype=float)/255
def thunder_band(im):
 a=np.asarray(im,dtype=float)/255
 u=np.linspace(0,1,SIZE-2*PAD);v=np.linspace(-1,1,SIZE-2*PAD)
 yy=305+123*u
 cx=398+18*u
 xx=cx[None,:]+v[:,None]*8.5
 yy=np.broadcast_to(yy[None,:],xx.shape)
 return np.stack([map_coordinates(a[...,k],[yy,xx],order=1,mode='nearest') for k in range(3)],axis=-1)
def estimate(rgb,role):
 lum=rgb@np.array([.2126,.7152,.0722])
 spread=gaussian_filter(lum,12)
 # Remove part of broad photo lighting while retaining source cracks,
 # gilded motifs, color transitions and visual texture. Not inverse rendering.
 gain=np.clip((.43/(spread+.14))**.24,.83,1.34)
 albedo=np.clip(rgb*gain[...,None]*1.12,0,1)
 high=gaussian_filter(lum,.65)-gaussian_filter(lum,4.3)
 dy,dx=np.gradient(high)
 normal=np.stack([-dx*3.1,dy*3.1,np.ones_like(lum)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 sat=rgb.max(2)-rgb.min(2)
 if role=="metal":metal=np.clip(.66+.09*(lum-.4),.53,.79);rough=np.clip(.42+.17*(.5-lum),.29,.64)
 elif role=="crystal":metal=np.clip(.05+.12*sat,.05,.18);rough=np.clip(.43+.18*(.45-lum),.27,.68)
 else:metal=np.clip(.09+.15*sat,.08,.24);rough=np.clip(.59+.14*(.5-lum),.43,.82)
 orm=np.stack([np.ones_like(lum),rough,metal],axis=-1)
 return albedo,normal*.5+.5,orm
def enc(a):return np.uint8(np.clip(a,0,1)*255+.5)
def pad(a):return np.pad(a,((PAD,PAD),(PAD,PAD),(0,0)),mode="edge")
atlasA=np.zeros((SIZE*4,SIZE*4,3),dtype=float);atlasN=atlasA.copy();atlasO=atlasA.copy()
tile_info={}
for i,(name,id,box,role) in enumerate(SPECS):
 im=src(id)
 if name in ("null-horn","glass-bronze"):
  parts=null_horn_parts(im) if name=="null-horn" else glass_bronze_parts(im)
  m=estimate(parts[0],"metal");v=estimate(parts[1],"stone" if name=="null-horn" else "metal")
  albedo,norm,orm=tuple(np.concatenate([a,b],axis=1) for a,b in zip(m,v))
 else:
  rgb=strap(im) if name=="orrery-band" else amber_body(im) if name=="orrery-amber" else glass_body(im) if name=="glass-crystal" else thunder_band(im) if name=="thunder-band" else sample_rect(im,box)
  albedo,norm,orm=estimate(rgb,role)
 x=(i%4)*SIZE;y=(i//4)*SIZE
 for canvas,data in ((atlasA,albedo),(atlasN,norm),(atlasO,orm)):canvas[y:y+SIZE,x:x+SIZE]=pad(data)
 tile_info[name]={"index":i,"source":id,"crop":box,"role":role}
def save_webp(name,a,quality,size=None):
 im=Image.fromarray(enc(a))
 if size:im=im.resize(size,Image.Resampling.LANCZOS)
 p=OUT/(name+".webp");im.save(p,"WEBP",quality=quality,method=6)
 return p.stat().st_size
sizes={"surface":save_webp("surface",atlasA,91),"normal":save_webp("normal",atlasN,88),"orm":save_webp("orm",atlasO,85,(512,512))}
# The Sable Codex's exact two source page designs are separately rectified
# using hand-observed endpoints & curvature; left/right stay independent.
# Each visual page gets its own 512px tile on a 1024x512 atlas.
codex=np.asarray(src("sable-codex"),dtype=float)/255
BOOK=512;BPAD=4;X=BOOK-2*BPAD
def leaf(sign):
 t=np.linspace(0,1,X);v=np.linspace(0,1,X)
 if sign<0:
  xx=1252-125*t
  top=205-28*t-4*np.sin(np.pi*t)
  bottom=349-21*t+3*np.sin(np.pi*t)
 else:
  xx=1282+142*t
  top=205-27*t-6*np.sin(np.pi*t)
  bottom=349-21*t+3*np.sin(np.pi*t)
 yy=top[None,:]+v[:,None]*(bottom-top)[None,:]
 xx=np.broadcast_to(xx[None,:],yy.shape)+(-sign)*8*np.sin(np.pi*v[:,None])*t[None,:]**2
 pix=np.stack([map_coordinates(codex[...,k],[yy,xx],order=1,mode="nearest") for k in range(3)],axis=-1)
 # Camera art's black stone contains exact incanted script. Minor lift
 # restores dark page contrast without erasing printed shapes.
 lum=pix@np.array([.2126,.7152,.0722]);light=gaussian_filter(lum,26)
 gain=np.clip((.40/(light+.15))**.20,.85,1.40)
 page=np.clip(pix*gain[...,None]*1.12,0,1)
 gold=(pix[...,0]-pix[...,2]>.13)&(pix[...,0]>0.36)&(pix[...,1]>0.13)
 em=pix*(gold[...,None])*np.clip((lum[...,None]-.16)*1.6,0,1)
 # Fine normal captures engraved line texture only.
 hi=gaussian_filter(lum,.8)-gaussian_filter(lum,5);dy,dx=np.gradient(hi)
 norm=np.stack([-dx*2.8,dy*2.8,np.ones_like(dx)],axis=-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
 return tuple(np.pad(a,((BPAD,BPAD),(BPAD,BPAD),(0,0)),mode="edge") for a in (page,em,norm*.5+.5))
left,right=leaf(-1),leaf(1)
sizes.update({"codex-pages":save_webp("codex-pages",np.concatenate([left[0],right[0]],axis=1),93),
              "codex-emission":save_webp("codex-emission",np.concatenate([left[1],right[1]],axis=1),88),
              "codex-normal":save_webp("codex-normal",np.concatenate([left[2],right[2]],axis=1),88)})
meta={"surfaceAtlas":[SIZE*4,SIZE*4],"tilePixels":SIZE,"padding":PAD,"tiles":tile_info,"bookAtlas":[BOOK*2,BOOK],"bookPadding":BPAD,"bytes":sizes,"note":"Original ImageGen material swatches and separately rectified page scripts only; no flat render billboard. Mild broad light normalization and highpass normal derivation are estimates, not measured PBR."}
(ROOT/"research"/"arsenal-arcana"/"texture-bake-stats.json").write_text(json.dumps(meta,indent=2)+"\n")
print(json.dumps(sizes,indent=2))
