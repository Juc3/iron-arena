from PIL import Image,ImageDraw
import numpy as np, math
from pathlib import Path
P=Path(__file__).parent;src=P.parent/'marshal-lab/authoring-source/body-assets'
base=Image.open(src/'obsidian_color.jpg').convert('RGB')
N=1024
for kind in ['tasset','cuisse','knee','greave','sabatons']:
 im=base.copy();d=ImageDraw.Draw(im)
 gold=(135,103,63);shade=(101,75,48);lite=(174,136,84)
 # Suits panel UV. Etched double-line geometric tracery gracefully follows shape.
 def line(P,w=3,fill=gold):d.line(P,fill=fill,width=w,joint='curve')
 if kind=='greave':
  line([(512,92),(512,920)],5,shade)
  for sign in [-1,1]:
   line([(512,165),(512+165*sign,305),(512+105*sign,485),(512,660),(512+76*sign,790),(512,900)],4)
   for y in [270,526,756]:
    cx=512+sign*96
    line([(cx-24,y-24),(cx,y-50),(cx+24,y-24),(cx,y),(cx-24,y-24)],3)
  d.ellipse([473,475,551,553],outline=lite,width=5);d.ellipse([491,493,533,535],outline=shade,width=4)
 elif kind=='knee':
  for r in [105,159]:
   for k in range(4):
    a=k*math.pi/2+.5
    pts=[(512+math.cos(a+j*math.pi/30)*r,512+math.sin(a+j*math.pi/30)*r) for j in range(14)]
    line(pts,4)
  line([(512,240),(690,512),(512,790),(334,512),(512,240)],6)
  line([(512,333),(612,512),(512,691),(412,512),(512,333)],3,shade)
 elif kind in ('tasset','cuisse'):
  for sign in [-1,1]:
   line([(512+sign*76,128),(512+sign*210,256),(512+sign*180,390),(512+sign*95,540),(512,790)],5)
   for y in [320,415,510]:
    d.arc([512+sign*145-28,y-32,512+sign*145+28,y+32],10,310,fill=shade,width=4)
  line([(512,250),(565,350),(512,450),(459,350),(512,250)],4,lite)
 else:
  line([(512,200),(512,820)],5,shade)
  line([(512,330),(586,515),(512,700),(438,515),(512,330)],4)
 im.save(P/f'{kind}-color.jpg',quality=96,subsampling=0)
