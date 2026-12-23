"""Approximate foreground silhouettes from generated concept crops vs actual
Three.js orthographic captures. No pixels are used as runtime texture maps.
Reference illumination and composition differ; this is a diagnostic proxy,
not a proof of visual or semantic 1:1 identity. Thresholds are documented.
"""
from pathlib import Path
import sys,json,numpy as np
from PIL import Image
from scipy import ndimage as ndi
root=Path(sys.argv[1]);rend=Path(sys.argv[2]);output=Path(sys.argv[3])
# Fixed visual front crops, chosen before quantitative comparison.
reference_crops={
"glass-choir":(875,105,1210,865),
"cinder-orrery":(905,115,1203,900),
"null-canticle":(1015,72,1230,955),
"sable-codex":(1035,115,1515,500),
"thunder-reliquary":(985,203,1295,535)}
def segment(a,kind):
 a=np.asarray(a,dtype=np.float32)[...,:3]
 if kind=='reference':
  # Warm metal, colored crystal, and bright ivory stand against nearly
  # neutral black backdrop. Include dark visually connected interiors.
  mask=(np.max(a,axis=-1)>57)|((np.max(a,axis=-1)-np.min(a,axis=-1)>10)&(np.max(a,axis=-1)>29))
 else:mask=np.max(np.abs(a-np.array([37,39,41])),axis=-1)>10
 mask=ndi.binary_closing(mask,iterations=2)
 labels,n=ndi.label(mask)
 counts=np.bincount(labels.ravel());counts[0]=0
 mask=labels==np.argmax(counts)
 # Remove isolated dark specks inside broad silhouette while preserving
 # meaningful open concavities and large negative spaces.
 holes=ndi.binary_fill_holes(mask)&~mask;lab,n=ndi.label(holes)
 for i in range(1,n+1):
  component=lab==i
  if component.sum()<150: mask|=component
 return mask
def normalize(mask,height=700,canvas=980):
 y,x=np.where(mask);crop=mask[y.min():y.max()+1,x.min():x.max()+1]
 h,w=crop.shape
 resized=np.array(Image.fromarray(crop.astype('uint8')*255).resize((round(w*height/h),height),Image.Resampling.NEAREST))>127
 # For wide book normalize by height only; add enough horizontal canvas.
 obj=np.zeros((height+100,canvas),bool)
 y0=50;x0=(canvas-resized.shape[1])//2
 if x0<0:raise ValueError('wider than canvas')
 obj[y0:y0+height,x0:x0+resized.shape[1]]=resized
 # 11 height percent bins, mean foreground span (incl large void gaps).
 widths=[]
 for fraction in np.linspace(.04,.96,13):
  i=round(fraction*(h-1));vs=np.where(crop[i])[0]
  widths.append(round((vs.max()-vs.min()+1)/h,4) if len(vs) else 0)
 return obj,dict(w=int(w),h=int(h),aspect=round(w/h,4),foreground=round(crop.sum()/(h*w),4),widthProfile=widths)
rows=[]
for id,box in reference_crops.items():
 r=segment(Image.open(root/(id+'.png')).crop(box),'reference')
 mimg=Image.open(rend/(id+'-neutral.png'))
 # Orb sheet includes two objects; left primary sphere only. Other
 # front photographs occupy the full second 540px panel.
 crop=(540,30,810,770) if id=='thunder-reliquary' else (540,30,1080,770)
 m=segment(mimg.crop(crop),'runtime')
 rr,rs=normalize(ndi.binary_fill_holes(r));mm,ms=normalize(ndi.binary_fill_holes(m)); rawr,_=normalize(r);rawm,_=normalize(m)
 iou=(rr&mm).sum()/(rr|mm).sum()
 rows.append(dict(id=id,reference=rs,runtime=ms,frontFilledSilhouetteIoU=round(float(iou),4),sensitiveMaskIoU=round(float((rawr&rawm).sum()/(rawr|rawm).sum()),4)))
print(json.dumps(rows,indent=2));output.write_text(json.dumps({"method":"height-normalized, centered foreground mask; visual front crops fixed; coarse RGB thresholds. Filled silhouette proxy excludes internal holes; sensitive mask preserves large internal holes but confounded by dark shading.", "rows":rows},indent=2)+"\n")
