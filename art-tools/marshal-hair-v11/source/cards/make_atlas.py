import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import random, math
P=Path(__file__).parent
W,H=384,768
NX,NY=4,2
S=2
rng=random.Random(21425)
atlas=np.zeros((H*NY,W*NX,4),np.uint8)
rough=np.zeros((H*NY,W*NX,3),np.uint8)
normal=np.zeros((H*NY,W*NX,3),np.uint8)
flow=np.zeros((H*NY,W*NX,3),np.uint8)
for tile in range(NX*NY):
    rr=random.Random(1009+tile*37)
    # Each tile is an original stylized macro photograph of a curved bundle.
    # Draw many individual filaments, each with root/tip variation, natural taper and separated ends.
    # RGB in sRGB, not baked lighting. Widths procedural at authoring image scale.
    im=Image.new('RGBA',(W*S,H*S),(115,110,108,0))
    height=Image.new('L',(W*S,H*S),0)
    d=ImageDraw.Draw(im,'RGBA');hd=ImageDraw.Draw(height)
    phase=rr.uniform(-1.1,1.1)
    base=rr.uniform(0.17,0.34)
    n=rr.randint(170,205) if tile<4 else rr.randint(98,150)
    for j in range(n):
        x0=rr.uniform(-.43,.43)
        end=rr.uniform(.72,.99)
        start=rr.uniform(.015,.095)
        col=rr.choices([rr.randint(60,100),rr.randint(104,151),rr.randint(154,193),rr.randint(193,225)],[.15,.29,.42,.14])[0]
        warmth=rr.randint(-3,8)
        wid=rr.uniform(1.5,4.5) if tile<4 else rr.uniform(1.2,3.5)
        shift=rr.uniform(-.05,.05)
        phase0=rr.uniform(-.6,.6)
        pts=[]
        N=74
        for k in range(N):
            t=start+(end-start)*k/(N-1)
            envelope=(.70+.30*math.sin(math.pi*t))*(1-.7*t**2.4)
            xx=.5+x0*envelope + .055*math.sin(2.7*math.pi*t+phase+phase0)*math.sin(math.pi*t)+shift*t
            pts.append((round(xx*W*S),round(t*H*S),t))
        for k in range(N-1):
            x,y,t=pts[k];x2,y2,_=pts[k+1]
            pigment=(.66+.34*min(1,t/.38))*(1-.06*t)
            c=int(col*pigment)
            # smooth root fade; full alphas at most of strand, fine thinning near distal free tip
            a=int(255*min(1,max(.25,(t-start)*45))*min(1,max(.19,(end-t)*45)))
            w=max(1,int(wid*S*(.9+.1*math.sin(math.pi*t))*(1-.54*t*t)))
            d.line([(x,y),(x2,y2)],fill=(min(255,c+warmth),c,max(0,c-3),a),width=w)
            hd.line([(x,y),(x2,y2)],fill=int(75+rr.random()*24),width=w)
    im=im.resize((W,H),Image.Resampling.LANCZOS)
    # Dilate RGB through transparent texels, preserving alpha, using nearest nonempty
    ar=np.array(im)
    from scipy.ndimage import distance_transform_edt
    m=ar[:,:,3]>12
    nearest=distance_transform_edt(~m,return_distances=False,return_indices=True)
    rgb=ar[:,:,:3];rgb[~m]=rgb[nearest[0][~m],nearest[1][~m]]
    y0=(tile//NX)*H;x0=(tile%NX)*W
    atlas[y0:y0+H,x0:x0+W]=ar
    hm=np.array(height.resize((W,H),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.8))).astype(float)/255
    gy,gx=np.gradient(hm)
    Nrm=np.stack([-gx*1.5,gy*1.5,np.ones_like(gx)],-1);Nrm/=np.linalg.norm(Nrm,axis=-1,keepdims=True)
    normal[y0:y0+H,x0:x0+W]=np.clip((Nrm*.5+.5)*255,0,255).astype(np.uint8)
    # glTF ORM, red AO gradient, green roughness, blue nonmetallic.
    t=np.linspace(0,1,H)[:,None];rgh=0.52+0.14*(1-t)+.04*np.sin(np.arange(W)[None,:]*.11+phase)
    rg=np.zeros((H,W,3),np.uint8);rg[:,:,0]=(180+70*np.minimum(1,t/.35)).astype(np.uint8);rg[:,:,1]=(rgh*255).astype(np.uint8)
    rough[y0:y0+H,x0:x0+W]=rg
    # Card U crosswise; V along strand. Highlight elongation across strand, default +U.
    f=np.zeros((H,W,3),np.uint8);f[:,:,0]=254;f[:,:,1]=128;f[:,:,2]=180
    flow[y0:y0+H,x0:x0+W]=f
for name,arr,mode in [('atlas-color',atlas,'RGBA'),('atlas-normal',normal,'RGB'),('atlas-orm',rough,'RGB'),('atlas-flow',flow,'RGB')]:
 Image.fromarray(arr,mode).save(P/(name+'.png'),optimize=True)
