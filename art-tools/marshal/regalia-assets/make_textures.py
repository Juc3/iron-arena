from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random, math, os
from pathlib import Path
out=Path(__file__).parent
rng=np.random.default_rng(811)
random.seed(811)
N=1024
x,y=np.meshgrid(np.arange(N),np.arange(N))
def noise(n):
    a=(rng.random((n,n))*255).astype('uint8')
    return np.asarray(Image.fromarray(a).resize((N,N),Image.Resampling.BICUBIC))/255-.5
lo=noise(14); med=noise(70); fine=noise(210); grains=rng.normal(0,1,(N,N))
def base(rgb, fabric=False):
    h=lo*.12+med*.07+fine*.025
    if fabric:
        h+=.016*np.sin(x*math.pi)+.018*np.cos(y*math.pi/2)+.013*np.sin((x+y)*math.pi/2)
    c=np.array(rgb)[None,None,:]*(1+h[:,:,None]) + grains[:,:,None]*2.0
    return Image.fromarray(np.uint8(np.clip(c,0,255)))
def draw_border(draw, x0,x1,y0,y1,c=(123,88,49),dim=(72,52,38)):
    draw.rectangle([x0,y0,x1,y1],outline=c,width=3)
    draw.rectangle([x0+9,y0+9,x1-9,y1-9],outline=dim,width=2)
    for yy in range(y0+18,y1-18,26):
        draw.line([(x0+7,yy),(x0+19,yy+9),(x0+7,yy+18)],fill=c,width=2)
        draw.line([(x1-7,yy),(x1-19,yy+9),(x1-7,yy+18)],fill=c,width=2)
def laurel(draw, cx,cy,r,c):
    for side in [-1,1]:
        pts=[]
        for i in range(61):
            t=i/60
            a=math.radians(30+129*t)
            px=cx+side*r*math.sin(a);py=cy+r*math.cos(a)
            pts.append((px,py))
        draw.line(pts, fill=c,width=3)
        for i in range(5,59,7):
            px,py=pts[i]; a=math.radians(30+129*i/60)
            dx=side*math.sin(a);dy=math.cos(a)
            for sign in [1,-1]:
                draw.ellipse([px+sign*dx*12-4,py+sign*dy*10-9,px+sign*dx*12+5,py+sign*dy*10+9],fill=c)
def star(draw,cx,cy,r,c):
    pts=[]
    for i in range(16):
        ang=math.pi*i/8-math.pi/2; t=r*(.4 if i%2 else 1)
        pts.append((cx+t*math.cos(ang),cy+t*math.sin(ang)))
    draw.polygon(pts,outline=c);draw.line([cx-r,cy,cx+r,cy],fill=c,width=2);draw.line([cx,cy-r,cx,cy+r],fill=c,width=2)
def wear(im, amount=.15):
    a=np.asarray(im).astype(float)
    m=np.clip((lo+.3)*amount,0,.1)
    return Image.fromarray(np.uint8(np.clip(a*(1-m[:,:,None])+grains[:,:,None]*1.4,0,255)))
def output(im,name,height):
    im.save(out/(name+'.jpg'),quality=96,subsampling=0)
    dy,dx=np.gradient(height)
    vec=np.stack([-dx*.75,-dy*.75,np.ones_like(dx)],axis=-1)
    vec/=np.maximum(np.linalg.norm(vec,axis=-1,keepdims=True),1e-8)
    Image.fromarray(np.uint8(np.clip((vec*.5+.5)*255,0,255))).save(out/(name+'-normal.png'))
def woven(c,name,decor):
    im=base(c,True);d=ImageDraw.Draw(im)
    gold=(134,91,48) if c[0]>50 else (128,94,54)
    if decor=='cape':
        draw_border(d,19,1004,15,1004,gold,(75,56,36))
        d.rectangle([30,28,994,180],outline=(89,62,37),width=2)
        for xx in range(50,980,72):
            star(d,xx,75,22,gold)
            d.arc([xx-23,106,xx+23,163],15,165,fill=gold,width=2)
        before=im.crop((280,500,744,965))
        laurel(d,512,735,205,gold)
        # Heraldic spread-wing guardian, embroidered against the field.
        d.ellipse([485,693,539,792],fill=gold)
        d.polygon([(501,700),(490,668),(501,646),(529,652),(549,666),(532,675),(529,704)],fill=gold)
        d.polygon([(484,767),(540,767),(570,812),(552,827),(512,798),(475,827),(454,812)],fill=gold)
        for side in [-1,1]:
            def P(dx,dy):return (512+side*dx,735+dy)
            d.polygon([P(17,-25),P(76,-66),P(111,-108),P(125,-112),P(104,-48),P(76,-18),P(38,10)],fill=gold)
            for i in range(8):
                a=30+i*13; b=2-i*6
                d.polygon([P(a-12,b-22),P(a+30,b-54-i*3),P(a+39,b-40-i*3),P(a+18,b+21),P(a+2,b+34)],fill=gold)
                d.line([P(a,b-12),P(a+26,b-40-i*3)],fill=(70,49,34),width=2)
            d.line([P(19,40),P(44,75),P(64,71)],fill=gold,width=5)
        for v in range(14):
            t=random.random()*6.283;r=random.uniform(20,100);X=512+r*math.cos(t);Y=735+r*math.sin(t);d.ellipse([X-2,Y-2,X+2,Y+2],fill=gold)
        logo=im.crop((280,500,744,965)).resize((420,145),Image.Resampling.LANCZOS)
        im.paste(before,(280,500));im.paste(logo,(302,665));d=ImageDraw.Draw(im)
    elif decor=='sash':
        d.rectangle([36,5,987,1018],outline=gold,width=4)
        d.rectangle([46,15,977,1008],outline=(91,62,38),width=2)
        for yy in range(10,1012,40):
            for xx in (55,969):
                d.polygon([(xx,yy),(xx+10,yy+11),(xx,yy+22),(xx-10,yy+11)],outline=gold)
        star(d,512,530,130,(197,141,67));laurel(d,512,540,175,gold)
    else:
        draw_border(d,25,998,25,998,(81,57,39),(57,42,30))
        for xx in range(52,990,60):
            d.arc([xx-21,945,xx+21,991],20,160,fill=(93,67,39),width=2)
    h=med*.9+fine*.4+.32*np.sin(x*math.pi/2)*np.cos(y*math.pi/2)
    output(wear(im),name,h)
woven((38,35,35),'cape-charcoal','cape')
woven((72,27,32),'cape-oxblood','cape')
woven((92,35,37),'sash','sash')
woven((35,31,30),'lining-charcoal','lining')
woven((67,24,29),'lining-oxblood','lining')
im=base((67,43,31));d=ImageDraw.Draw(im)
for i in range(1450):
    X=random.randrange(N);Y=random.randrange(N);L=random.randint(2,17)
    d.line((X,Y,X+L,Y+random.randint(-4,4)),fill=(81+random.randrange(16),56,40),width=1)
draw_border(d,28,996,22,1000,(114,84,48),(53,39,31))
output(wear(im),'leather',fine*1.5+med*.65)
im=base((42,38,31));d=ImageDraw.Draw(im)
gold=(148,111,62); dim=(100,78,46); bright=(187,143,75)
draw_border(d,28,996,26,998,gold,dim)
for r in range(80,321,48):d.ellipse([512-r,500-r,512+r,500+r],outline=dim,width=2)
for a in range(0,360,15):
    a=math.radians(a);d.line([512+42*math.cos(a),500+42*math.sin(a),512+330*math.cos(a),500+330*math.sin(a)], fill=dim,width=2)
for r in (160,260,356):d.arc([512-r,500-r,512+r,500+r],25,315,fill=gold,width=3)
for i,C in enumerate([(-130,-119),(90,-175),(123,102),(-176,131),(18,40)]):
    cx,cy=512+C[0],500+C[1]; pts=[]
    for k in range(37):
        a=k*math.tau/36;rad=48+14*math.sin(a*3+i)+random.random()*20
        pts.append((cx+rad*math.cos(a),cy+rad*.72*math.sin(a)))
    d.line(pts,fill=gold,width=3)
star(d,512,500,86,bright)
for px,py in [(87,88),(936,88),(87,936),(936,936)]:
    d.ellipse([px-27,py-27,px+27,py+27],outline=bright,width=4);star(d,px,py,21,gold)
for X in range(102,924,35):
    for Y in (180,850):
        d.line((X,Y,X+11,Y+9,X+2,Y+18),fill=gold,width=2)
output(wear(im),'atlas-cover',fine+med*.7)
im=base((143,112,76));d=ImageDraw.Draw(im)
for i in range(9):
    X=90+i*98
    pts=[(X+random.randrange(-18,17),38+j*110+random.randrange(-10,10)) for j in range(10)]
    d.line(pts,fill=(80,56,34),width=8)
for i in range(8):
    Y=60+i*121;d.line((30,Y,995,Y+random.randint(-56,56)),fill=(100,71,42),width=5)
for i in range(12):
    cx=random.randrange(50,975);cy=random.randrange(50,975)
    d.ellipse([cx-4,cy-4,cx+4,cy+4],outline=(68,55,38),width=3)
    d.line((cx,cy,cx+35,cy-15,cx+90,cy-15),fill=(63,43,28),width=5)
d.arc([120,120,900,900],12,330,fill=(65,44,26),width=5)
for C in [(280,300,120),(610,370,165),(385,650,138),(780,790,102)]:
    cx,cy,r=C;pts=[]
    for i in range(65):
        a=i*math.tau/64;rr=r*(1+.20*math.sin(a*3)+.12*math.sin(a*9)+.07*math.sin(a*17))
        pts.append((cx+rr*math.cos(a),cy+rr*.76*math.sin(a)))
    d.line(pts,fill=(53,40,28),width=8)
star(d,690,670,75,(68,47,28))
output(wear(im,.2),'parchment',fine*.7+med*.6)
