from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math
from pathlib import Path
P=Path(__file__).parent; rng=np.random.default_rng(8207)
W,H=1024,2048
x,y=np.meshgrid(np.arange(W),np.arange(H))
def coarse(sx,sy):
 a=np.uint8(rng.random((sy,sx))*255);return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC),dtype=np.float32)/255-.5
lo=coarse(15,29);med=coarse(83,140);hi=coarse(320,510);fiber=.4*np.sin(x*math.tau/4)*np.cos(y*math.tau/4)+.24*np.sin(y*math.tau/3)+.16*np.cos(x*math.tau/7)
height=med*.07+hi*.04+fiber*.025
dy,dx=np.gradient(height);normal=np.stack((-dx*1.7,-dy*1.7,np.ones_like(dx)),-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
Image.fromarray(np.uint8((normal*.5+.5)*255)).save(P/'wool-normal.jpg',quality=95)
rough=np.uint8(np.clip(.87+med*.05+hi*.04,0,1)*255);Image.fromarray(rough).save(P/'wool-rough.jpg',quality=94)
def fabric(name,base,design=False):
 rgb=np.array(base,dtype=np.float32)
 var=lo*.13+med*.095+hi*.042+fiber*.035
 a=rgb[None,None,:]*(1+var[:,:,None])+rng.normal(0,.8,(H,W,1))
 # lower fabric weathering subtle worn fibers not literal holes
 wear=np.clip((lo+.1)*np.maximum(0,(y/H-.72))*12,0,.18)
 a+=wear[:,:,None]*np.array([18,14,10])
 im=Image.fromarray(np.uint8(np.clip(a,0,255)));d=ImageDraw.Draw(im)
 gold=(129,95,53); dim=(85,65,41); light=(162,120,73)
 def line(p,w=3,c=gold):d.line(p,fill=c,width=w,joint='curve')
 if design:
  # sewn decorative edge with narrow double braid and repeated small leaf-like stitch
  for p in (32,W-33):
   line([(p,30),(p,H-48)],5,dim)
   line([(p+(10 if p<512 else -10),35),(p+(10 if p<512 else -10),H-58)],3,gold)
   for yy in range(75,H-60,27):
    s=1 if p<512 else -1
    line([(p+s*13,yy-7),(p+s*22,yy),(p+s*13,yy+7)],2,dim)
  line([(33,H-50),(W-33,H-50)],5,gold);line([(47,H-65),(W-47,H-65)],3,dim)
  # upper collar band: repeated ancient eclipse triangles
  line([(48,95),(W-48,95)],3,dim)
  for xx in range(70,W-75,84):
   line([(xx-23,136),(xx,111),(xx+23,136),(xx,161),(xx-23,136)],3)
   d.ellipse([xx-5,131,xx+5,141],fill=light)
  if name=='charcoal':
   # Winged sun and laurel belonging to an imagined war historian: embroidered original graphic.
   cx,cy,R=508,1110,170
   d.ellipse([cx-R,cy-R,cx+R,cy+R],outline=dim,width=4)
   for side in [-1,1]:
    pts=[]
    for j in range(45):
     a0=.35+2.20*j/44;pts.append((cx+side*R*math.sin(a0),cy+R*math.cos(a0)))
    line(pts,5,gold)
    for j in range(5,42,5):
     a0=.35+2.20*j/44;px,py=pts[j]
     line([(px,py),(px+side*24*math.cos(a0),py-22*math.sin(a0)),(px+side*8,py-29)],4,light)
   # stylized double wings and sunwheel
   for side in [-1,1]:
    ox=cx+side*18
    for k in range(7):
     pivot=(ox+side*(12+k*10),cy+36-k*8)
     line([pivot,(ox+side*(55+k*15),cy-22-k*12),(ox+side*(66+k*15),cy-49-k*15)],8, gold)
     line([(ox+side*(35+k*11),cy+29-k*8),(ox+side*(52+k*14),cy+5-k*13)],3,light)
   d.ellipse([cx-48,cy-48,cx+48,cy+48],outline=light,width=7)
   for i in range(12):
    aa=i*math.tau/12;line([(cx+55*math.cos(aa),cy+55*math.sin(aa)),(cx+82*math.cos(aa),cy+82*math.sin(aa))],4,gold)
   line([(cx,cy+55),(cx,cy+90),(cx-28,cy+120)],8,gold);line([(cx,cy+90),(cx+28,cy+120)],8,gold);line([(cx-48,cy+127),(cx+48,cy+127)],5,dim)
  elif name=='oxblood':
   # red reverse panel: smaller star diagram, subtle archival frame
   cx,cy=512,1470;R=96
   d.ellipse([cx-R,cy-R,cx+R,cy+R],outline=dim,width=4)
   pts=[]
   for k in range(16):
    r=R if k%2==0 else 36;tt=math.pi/8*k;pts.append((cx+r*math.cos(tt),cy+r*math.sin(tt)))
   line(pts+[pts[0]],5,gold)
  # break shine with fiber-wear texture over embroidery for worn, not printed flat neon
  imarr=np.asarray(im,dtype=np.float32);imarr*=1+(.13*hi+.035*fiber)[:,:,None];im=Image.fromarray(np.uint8(np.clip(imarr,0,255)))
 im.save(P/(name+'-color.jpg'),quality=94,subsampling=0)
fabric('charcoal',(18,17,19),True);fabric('charcoal-plain',(16,16,18),True);fabric('oxblood',(53,16,23),True);fabric('lining',(38,10,16),False);fabric('hem',(30,19,21),False)
