"""Marshal character: original sculpt with orthographic portrait projected PBR maps.
Coordinates: front -Y, up Z, head crown 2.08 m; all dimensions in meters.
Texture image source is original conceptual character orthographic art. Geometry remains fully volumetric.
"""
import math,os
from math import sin,cos,pi,sqrt,exp,atan2
from pathlib import Path
import numpy as np
BASE=Path(__file__).resolve().parent/'head-assets'
S=.000365
ZTOP=2.095
CX=390
CY=1120
# Each row: image vertical coordinate; head half width (front); base midface front profile, side profile, occiput.
# Deliberately sculpture-oriented smooth sections matching the frontal/side painted orthographs.
HEAD=np.array([
[55,8,1092,1122,1160],[75,97,1000,1125,1287],[110,166,950,1135,1373],
[150,197,914,1142,1410],[200,205,882,1147,1430],[250,204,859,1149,1437],
[300,199,846,1155,1451],[330,205,831,1155,1444],[360,201,847,1154,1437],
[390,196,856,1152,1429],[420,199,859,1153,1419],[450,217,851,1152,1406],
[480,220,855,1150,1394],[510,211,854,1146,1384],[540,197,852,1140,1372],
[570,194,839,1131,1357],[600,190,817,1119,1343],[627,180,827,1105,1328],
[652,179,837,1094,1310],[680,182,827,1083,1294],[705,175,816,1072,1278],
[730,155,827,1063,1261],[752,139,843,1054,1242],[777,121,874,1054,1226],
[795,107,918,1061,1213],[811,99,966,1068,1206]])
NECK=np.array([[770,130,945,1085,1230],[810,110,968,1080,1215],[850,105,980,1083,1218],[900,119,989,1090,1250],[950,150,985,1095,1290],[985,175,984,1095,1302]])
def interp(tab,p):
    # cubic Hermite slope estimates, preserves smoothness through rings without overshooting silhouette.
    j=np.clip(np.searchsorted(tab[:,0],p)-1,0,len(tab)-2); a,b=tab[j],tab[j+1]; d=b[0]-a[0]; t=np.clip((p-a[0])/d,0,1)
    m=(tab[min(j+1,len(tab)-1),1:]-tab[max(j-1,0),1:])/(tab[min(j+1,len(tab)-1),0]-tab[max(j-1,0),0]); n=(tab[min(j+2,len(tab)-1),1:]-tab[j,1:])/(tab[min(j+2,len(tab)-1),0]-tab[j,0]);
    return (2*t**3-3*t*t+1)*a[1:]+(t**3-2*t*t+t)*d*m+(-2*t**3+3*t*t)*b[1:]+(t**3-t*t)*d*n

def gauss(x,z,a,b,sx,sz):return exp(-((x-a)/sx)**2-((z-b)/sz)**2)

def pos(v,a,neck=False):
    tab=NECK if neck else HEAD; w,f,side,back=interp(tab,v); x=w*sin(a); ca=cos(a)
    # Rounded but flatter cheek plane across front face; rear is ellipsoidal.
    y=side-(side-f)*max(0,ca)**.64 if ca>=0 else side+(back-side)*(-ca)**.92
    if not neck and ca>0:
        # Nose bridge follows longer narrow bony aquiline nose, smoothly spreads to nostrils.
        nose=np.interp(v,[285,325,360,390,420,450,478,500,515,532,550,570],[0,4,15,30,47,67,86,98,86,40,12,0],left=0,right=0)
        y-=nose*exp(-(x/(32+15*gauss(x,v,0,500,90,48)))**2)
        # Nasal wing volume and central philtrum. Deep mouth furrow and subtle lip rolls.
        y-=20*(gauss(x,v,-37,513,25,24)+gauss(x,v,37,513,25,24)); y+=8*(gauss(x,v,-28,530,11,12)+gauss(x,v,28,530,11,12))
        y-=10*gauss(x,v,0,597,85,25); y+=11*gauss(x,v,0,618,83,8); y-=8*gauss(x,v,0,634,76,15)
        y+=10*(gauss(x,v,-91,626,24,23)+gauss(x,v,91,626,24,23)); y+=13*gauss(x,v,0,661,75,15)
        # Orbital rim, eye socket, cheekbone, temple, masseter hollows, tear trough.
        for s in [-1,1]:
            y-=26*gauss(x,v,s*103,335,78,18); y+=29*gauss(x,v,s*102,377,64,28)
            y-=14*gauss(x,v,s*102,385,32,13); y+=17*gauss(x,v,s*106,415,50,17)
            y-=29*gauss(x,v,s*150,453,46,31); y+=24*gauss(x,v,s*141,536,45,59)
            y+=10*gauss(x,v,s*148,286,50,39); y-=7*gauss(x,v,s*152,691,36,36)
            # nasolabial crease sweeps from wing toward mouth
            line=s*(52+max(0,v-530)*.40); y+=7*exp(-((x-line)/10)**2-((v-574)/56)**2)
        # small, subtle horizontal forehead creases and glabellar folds.
        y+=3.5*exp(-((v-245-0.00023*x*x)/4)**2)*exp(-(x/143)**2)
        y+=3.8*exp(-((v-283-0.00016*x*x)/5)**2)*exp(-(x/133)**2)
        y+=4*gauss(x,v,-22,306,6,27)+4*gauss(x,v,22,306,6,27)
    if neck and ca>0:
        y-=6*gauss(x,v,-60,862,17,86)+6*gauss(x,v,60,862,17,86)
        y-=12*gauss(x,v,0,880,32,50)
    # units
    return x*S,(y-CY)*S,ZTOP-v*S

def texture_maps():
    """Unwrap painted frontal and side orthographs against this actual sculpt; no billboarding."""
    from PIL import Image, ImageFilter
    src=np.asarray(Image.open(BASE/'portrait-reference.png').convert('RGB'),dtype=np.float32)/255
    # Baking this map from actual sculpt ring parameterization maintains aligned features while turning.
    def bake(v0,v1,neck,name,res=(1536,1536)):
        W,H=res
        aa=np.arange(W)/(W-1)*2*pi-pi
        vv=np.linspace(v0,v1,H)
        out=np.empty((H,W,3),dtype=np.float32)
        # vectorization for expensive sampling: interpolate full geometry only at a coarse 1/2 grid then upsample using PIL
        # 768^2 direct surface evaluations take too long; 256x256 spatial fields are enough for precise sample coordinates.
        rw,rh=384,384
        from scipy.ndimage import map_coordinates, gaussian_filter
        fields=np.empty((rh,rw,2),float)
        for i,v in enumerate(np.linspace(v0,v1,rh)):
            for j,a in enumerate(np.linspace(-pi,pi,rw)):
                p=pos(v,a,neck); fields[i,j]=[p[0]/S+CX,p[1]/S+CY]
        I,J=np.meshgrid(np.linspace(0,rh-1,H),np.linspace(0,rw-1,W),indexing='ij')
        fx=map_coordinates(fields[:,:,0],[I,J],order=1); py=map_coordinates(fields[:,:,1],[I,J],order=1); fy=np.broadcast_to(vv[:,None],(H,W))
        def sample(x,y):return np.stack([map_coordinates(src[:,:,k],[y,x],order=1,mode='nearest') for k in range(3)],axis=-1)
        front=sample(fx,fy); side=sample(py,fy)
        # full face in front, gradual transition around temples. Back remains naturally aged texture with consistent scalp.
        ang=np.broadcast_to(aa[None,:],(H,W)); q=np.clip((np.abs(ang)-.76)/.68,0,1); q=q*q*(3-2*q)
        # avoid sides sampling image background at sharp outer contours via mild edge clamping
        # generate aged skin noise for back/hidden neck; side portrait uses identical projection for mirrored side.
        # Rear head largely hair-covered, so the undercap can be dark neutral desaturated skin.
        rng=np.random.default_rng(1874); noise=gaussian_filter(rng.normal(size=(H,W)),2)*.035
        rgb=front*(1-q[...,None])+side*q[...,None]
        # Source figure's neck edges bleed charcoal at silhouettes; replace extremely dark neutral background pixels.
        bad=(rgb.max(axis=-1)<.20)&((rgb.max(axis=-1)-rgb.min(axis=-1))<.035)
        # The original eye shadows are colored; only replace neutral dark gray at rare contour pixels.
        rgb[bad]=np.array([.42,.34,.30])
        # Rear scalp side projection contains hair; appropriately desaturate original art and preserve skin tone.
        avg=rgb@np.array([.299,.587,.114]); rgb=rgb*.83+avg[...,None]*.17
        rgb=np.clip(rgb*.91+np.array([.04,.045,.052])+noise[...,None],0,1)
        Image.fromarray(np.uint8(rgb*255)).save(BASE/f'{name}-base.png')
        # aged pore high frequency from texture; finite gradient tangent space normal with soft strength.
        l=rgb@np.array([.299,.587,.114]); high=l-gaussian_filter(l,2.4); gy,gx=np.gradient(gaussian_filter(high,.6)); normals=np.stack([-gx*4.4,gy*4.4,np.ones_like(gx)],axis=-1); normals/=np.linalg.norm(normals,axis=-1)[...,None]
        Image.fromarray(np.uint8((normals*.5+.5)*255)).save(BASE/f'{name}-normal.png')
        rough=np.clip(.72-.7*high,.48,.89)
        Image.fromarray(np.uint8(rough*255)).save(BASE/f'{name}-rough.png')
    bake(55,811,False,'head',(1536,1536)); bake(770,985,True,'neck',(768,512))
    # Optimize baked maps for shipping. Color remains high quality; normal/roughness are smaller,
    # because the projected head occupies only a limited portion of the game camera.
    for name,size in [('head-base',1280),('neck-base',512)]:
        im=Image.open(BASE/(name+'.png'));im.thumbnail((size,size));rgb=np.asarray(im,dtype=float)/255; H,W,_=rgb.shape
        lum=np.sum(rgb*np.array([.299,.587,.114]),axis=-1,keepdims=True);rgb=(rgb*.83+lum*.17)*.78
        if name=='head-base':
            vv=np.linspace(55,811,H); V,A=np.meshgrid(vv,np.linspace(-pi,pi,W),indexing='ij');w=np.array([interp(HEAD,v)[0] for v in vv])[:,None];X=w*np.sin(A);front=np.exp(-(A/.7)**6)
            mask=np.clip((V-751)/42,0,1)*np.exp(-(X/110)**4)*front
            rgb=rgb*(1-mask[...,None]*.85)+np.array([.37,.34,.325])*mask[...,None]*.85
            for c in [-98,119]:
                rr=np.sqrt(((X-c)/15)**2+((V-385)/13)**2);m=np.clip((1.15-rr)*2,0,1)*np.exp(-(A/.86)**8);ring=m*np.clip((rr-.38)*4,0,1)*.36
                rgb=rgb*(1-ring[...,None])+np.array([.50,.30,.077])*ring[...,None];pupil=np.clip((.57-rr)*6,0,1)*m*.8
                rgb=rgb*(1-pupil[...,None])+np.array([.075,.057,.05])*pupil[...,None]
        Image.fromarray(np.uint8(np.clip(rgb,0,1)*255)).save(BASE/(name+'.jpg'),quality=94,subsampling=0,optimize=True)
    for name,size in [('head-normal',768),('head-rough',384),('neck-normal',384),('neck-rough',256)]:
        im=Image.open(BASE/(name+'.png'));im.thumbnail((size,size));im.save(BASE/(name+'.png'),optimize=True)
    Image.open(BASE/'portrait-reference.png').crop((1140,405,1330,635)).save(BASE/'ear-base.png')
    # Separate swept-hair cap atlas; do not accidentally project skin or ear pixels onto the nape.
    from PIL import ImageOps
    base=Image.open(BASE/'head-base.jpg');W,H=base.size;rgb=np.asarray(base,dtype=float)/255
    tex=Image.open(BASE/'portrait-reference.png').crop((1270,125,1450,345)).resize((W//3,H//3));tile=Image.new('RGB',(W,H))
    for i in range(4):
        for j in range(4):
            patch=ImageOps.mirror(tex) if i%2 else tex
            if j%2:patch=ImageOps.flip(patch)
            tile.paste(patch,(i*tex.width,j*tex.height))
    t=np.asarray(tile,dtype=float)/255*.80;V,A=np.meshgrid(np.linspace(55,811,H),np.linspace(-pi,pi,W),indexing='ij');m=np.clip((np.abs(A)-.94)/.72,0,1)*np.clip((V-180)/140,0,1)*.96
    rgb=rgb*(1-m[...,None])+t*m[...,None];Image.fromarray(np.uint8(np.clip(rgb,0,1)*255)).save(BASE/'hair-base.jpg',quality=94,subsampling=0,optimize=True)
    from scipy.ndimage import gaussian_filter
    l=np.asarray(Image.fromarray(np.uint8(rgb*255)).resize((640,640)),dtype=float)@np.array([.299,.587,.114])/255;hi=l-gaussian_filter(l,1.9);gy,gx=np.gradient(hi);n=np.stack([-gx*3,gy*3,np.ones_like(gx)],axis=-1);n/=np.linalg.norm(n,axis=-1)[...,None];Image.fromarray(np.uint8((n*.5+.5)*255)).save(BASE/'hair-normal.png',optimize=True)

if __name__=='__main__' and '--bake' in __import__('sys').argv:texture_maps()

def _mesh(name,verts,faces,mat,uv=None,segment='head'):
    import bpy
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob['marshal_segment']=segment
    if mat:ob.data.materials.append(mat)
    for p in me.polygons:p.use_smooth=True
    if uv is not None:
        layer=me.uv_layers.new(name='UVMap');
        for i,l in enumerate(me.loops):layer.data[i].uv=uv[l.vertex_index]
    return ob

def solid(name,rgb,rough=.64,metal=0):
    import bpy
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.use_nodes=True; bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;m.diffuse_color=(*rgb,1);return m

def texmat(name,base,normal=None,rough=None):
    import bpy
    m=solid(name,(.27,.21,.17),.68);n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
    def image(p,linear=False):
        im=bpy.data.images.load(str(BASE/p),check_existing=True); im.pack(); nd=n.new('ShaderNodeTexImage');nd.image=im;nd.extension='EXTEND'
        if linear:im.colorspace_settings.name='Non-Color'
        return nd
    l.new(image(base).outputs['Color'],bs.inputs['Base Color'])
    if normal:
        no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.5;l.new(image(normal,True).outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],bs.inputs['Normal'])
    if rough:l.new(image(rough,True).outputs['Color'],bs.inputs['Roughness'])
    return m

def surface(name,v0,v1,nr,na,mat,neck=False):
    vs=[];fs=[];uv=[]
    for i in range(nr+1):
        t=i/nr;v=v0+(v1-v0)*t
        for j in range(na+1):
            u=j/na; a=2*pi*u-pi;vs.append(pos(v,a,neck));uv.append((u,1-t))
    for i in range(nr):
        for j in range(na):
            p=i*(na+1)+j;fs.append((p,p+1,p+na+2,p+na+1))
    # topology winding checked separately in Blender test
    return _mesh(name,vs,fs,mat,uv,'torso' if neck else 'head')

def _at_surface(xpix,v):
    w=interp(HEAD,v)[0]; a=math.asin(max(-.99,min(.99,xpix/w)));return np.array(pos(v,a))

def tubes(name,paths,mat,side=5):
    """Merge tapered true mesh filaments, no Blender-only curves or alpha hair cards."""
    vs=[];fs=[]
    for pts,rad in paths:
        off=len(vs); pp=np.asarray(pts,float)
        for i,p in enumerate(pp):
            t=pp[min(i+1,len(pp)-1)]-pp[max(i-1,0)];t/=max(1e-8,np.linalg.norm(t))
            a=np.cross(t,[0,0,1]);
            if np.linalg.norm(a)<.05:a=np.cross(t,[1,0,0])
            a/=np.linalg.norm(a);b=np.cross(t,a)
            r=rad*(.65+.35*sin(pi*i/(len(pp)-1)))*(1-.94*(i/(len(pp)-1))**5)
            for j in range(side):vs.append(tuple(p+(cos(2*pi*j/side)*a+sin(2*pi*j/side)*b)*r))
        for i in range(len(pp)-1):
            for j in range(side):
                k=off+i*side+j; kn=off+i*side+(j+1)%side;fs.append((k,kn,kn+side,k+side))
    return _mesh(name,vs,fs,mat)

def scalp_point(v,a,offset):
    p=np.array(pos(v,a));u=p-np.array([0,.008,1.955]);u/=np.linalg.norm(u);# subtly reduce rearward bulge and give the cranium a rounded crown
    p[1]-=max(0,p[1]-.018)*.085
    return p+u*offset

def build_hair():
    import random
    rng=random.Random(9334);objs=[]
    mats=[solid('Hair silver | old ash',(.16,.15,.14),.73),solid('Hair silver | slate',(.07,.065,.06),.78),solid('Hair silver | ivory',(.29,.28,.26),.64),solid('Hair silver | highlight',(.41,.39,.36),.6)]
    # scalp mass, irregular receded hairline and extended wave behind ears
    vs=[];fs=[];uv=[];nr=30;na=96
    for i in range(nr+1):
        t=i/nr
        for j in range(na+1):
            a=2*pi*j/na-pi; q=abs(a)
            vmax=np.interp(q,[0,.4,.75,1.05,1.4,1.8,2.4,pi],[153,158,195,300,385,572,690,720]);vmax+=9*sin(a*9)+5*sin(a*15)
            v=56+t*(vmax-56);th=.0016+.008*sin(pi*t)**.75+.0018*sin(a*13+v*.03)+.0012*sin(a*27+v*.038)
            vs.append(tuple(scalp_point(v,a,th)));uv.append((j/na,1-(v-55)/(811-55)))
    for i in range(nr):
        for j in range(na):p=i*(na+1)+j;fs.append((p,p+1,p+na+2,p+na+1))
    # cap the tiny crown opening; geometry remains fully volumetric at overhead gameplay angles.
    fs.append(tuple(reversed(range(na))));objs.append(_mesh('Marshal hair sculpted swept-back undercap',vs,fs,texmat('Marshal hair painted fiber relief','hair-base.jpg','hair-normal.png'),uv))
    # broad overlapping locks trace flow from part toward rear, slightly wavy and tapering.
    pathgroups=[[],[],[],[]]
    for j in range(158):
        s=-1 if j%2 else 1;r=rng.random();a0=s*(.04+1.12*r);v0=135+max(0,r-.42)*285+rng.uniform(-16,15)
        ae=s*(2.15+rng.random()*.95);vend=570+rng.random()*190
        # crown paths sweep around curve rather than across the face. Temple paths start lower.
        pts=[]
        for k in range(16):
            t=k/15;a=(1-t)*a0+t*ae+.04*sin(t*3*pi+j)
            v=v0*(1-t)+vend*t-(120 if r<.5 else 55)*sin(pi*t)
            v=max(62,min(750,v)); off=.008+.003*sin(pi*t)+rng.uniform(-.0007,.0007)
            p=scalp_point(v,a,off);p+=np.array([.0018*sin(t*3*pi+j),0,.0008*sin(j+t*6)])
            pts.append(p)
        pathgroups[rng.choices(range(4),[.34,.18,.34,.14])[0]].append((pts,rng.uniform(.00065,.0013)))
    # strands streaming down rear and temples: shorter secondary filaments introduce real silhouette detail.
    for j in range(88):
        s=-1 if j%2 else 1;a0=s*rng.uniform(.75,2.9); v0=rng.uniform(130,450)
        pts=[]
        for k in range(14):
            t=k/13;a=s*min(pi,abs(a0)+.33*t+.05*sin(t*3*pi+j));v=v0+(200+rng.random()*10)*t
            p=scalp_point(v,a,.007+.003*sin(pi*t));pts.append(p)
        pathgroups[rng.randrange(4)].append((pts,rng.uniform(.0003,.00075)))
    # Sweep crown hair upward from the natural receded center part and back over the skull.
    for j in range(160):
        s=-1 if j%2 else 1;u=rng.random();a0=s*rng.uniform(.04,.75);v0=150+22*u;ae=s*rng.uniform(1.8,3.06);ve=rng.uniform(300,520);pts=[]
        for k in range(18):
            t=k/17;a=(1-t)*a0+t*ae+.022*sin(t*5*pi+j);v=v0*(1-t)+ve*t-(180+40*u)*sin(pi*t)**.75;v=max(56,v)
            pts.append(scalp_point(v,a,.006+.004*sin(pi*t)+.001*sin(t*4*pi+j)))
        pathgroups[rng.choices(range(4),[.45,.16,.32,.07])[0]].append((pts,rng.uniform(.00045,.00085)))
    # Natural asymmetric crossover at the crown; short swept fibers break the sharp mirrored part.
    for j in range(45):
        a0=-.45+rng.uniform(-.32,.30);ae=rng.uniform(.18,1.80);v0=rng.uniform(130,185);ve=rng.uniform(170,300);pts=[]
        for k in range(15):
            t=k/14;a=a0*(1-t)+ae*t;v=max(56,v0*(1-t)+ve*t-145*sin(pi*t));pts.append(scalp_point(v,a,.010+.002*sin(pi*t)))
        pathgroups[rng.choices(range(4),[.44,.16,.34,.06])[0]].append((pts,rng.uniform(.00045,.0009)))
    for i,paths in enumerate(pathgroups):objs.append(tubes('Marshal swept silver hair fibers '+str(i),paths,mats[i],4))
    # beard and moustache: original sculpt's textured hair has actual irregular strand relief.
    beard=[[],[],[],[]]
    for j in range(205):
        x=rng.uniform(-76,76); v=rng.uniform(685,752);length=rng.uniform(19,49)*(1-abs(x)/180); pts=[]
        for k in range(10):
            t=k/9;vv=min(798,v+t*length);xx=x+.10*x*t+3*sin(t*pi+j);p=_at_surface(xx,vv);p[1]-=.0022+.002*sin(t*pi);pts.append(p)
        beard[rng.randrange(4)].append((pts,rng.uniform(.00024,.00055)))
    # Longer fine chin wisps over the shaded jaw underside, with a soft uneven taper.
    for j in range(95):
        x=rng.uniform(-66,66);v=rng.uniform(724,759);length=rng.uniform(21,46);pts=[]
        for k in range(11):
            t=k/10;vv=min(804,v+t*length);xx=x+.075*x*t+2*sin(t*pi+j);p=_at_surface(xx,vv);p[1]-=.0028+.0045*sin(t*pi);pts.append(p)
        beard[rng.choices(range(4),[.42,.08,.37,.13])[0]].append((pts,rng.uniform(.00023,.00045)))
    for j in range(100):
        s=-1 if j%2 else 1;x=s*rng.uniform(8,72);v=rng.uniform(552,593);length=rng.uniform(15,28);pts=[]
        for k in range(9):
            t=k/8;vv=v+t*length;xx=x+(.1*x+3*s)*t;p=_at_surface(xx,vv);p[1]-=.0014+.0009*sin(t*pi);pts.append(p)
        beard[rng.randrange(4)].append((pts,rng.uniform(.00019,.00036)))
    for i,paths in enumerate(beard):objs.append(tubes('Marshal wispy beard and moustache '+str(i),paths,mats[i],4))
    return objs

def build_ears(mat):
    objs=[]
    # tapered helix/antihelix sculpt as a real cupped ear with outer rim and ear canal cavity.
    for s in [-1,1]:
        vs=[];fs=[];uv=[];nr=15;na=50
        for i in range(nr+1):
            r=i/nr
            for j in range(na+1):
                a=2*pi*j/na;v=519+103*r*sin(a);px=1224+70*r*cos(a)+16*r*sin(a)
                yt=(px-CY)*S;z=ZTOP-v*S
                rim=exp(-((r-.78)/.16)**2);bowl=.074+.013*rim+.004*r
                x=s*(bowl-.005*(1-r)+.002*sin(a));vs.append((x,yt,z));uv.append(((px-1140)/190,1-(v-405)/230))
        for i in range(nr):
            for j in range(na):
                q=i*(na+1)+j;f=(q,q+1,q+na+2,q+na+1);fs.append(f if s>0 else tuple(reversed(f)))
        objs.append(_mesh('Marshal cupped helix '+str(s),vs,fs,mat,uv))
    return objs

def build_eye_relief():
    import bpy
    eye=texmat('Marshal amber eye corneal relief','head-base.jpg')
    bs=eye.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.55;bs.inputs['Specular IOR Level'].default_value=.16
    obs=[]
    # Elliptic eye aperture skin/iris texture rides on genuine shallow convex relief.
    # Same original UV transform as underlying face avoids offset pupils or double eyes.
    for idx,(cx,cy) in enumerate([(-98,385),(119,385)]):
        vs=[];fs=[];uv=[];nr=8;na=40
        for i in range(nr+1):
            r=i/nr
            for j in range(na+1):
                a=j*2*pi/na;x=cx+36*r*cos(a);v=cy+9*r*sin(a)+1.2*r*cos(a)
                p=_at_surface(x,v);p[1]-=.00015+.0011*(1-r*r)**1.2;vs.append(tuple(p))
                w=interp(HEAD,v)[0];az=math.asin(max(-.99,min(.99,x/w)));uv.append(((az+pi)/(2*pi),1-(v-55)/(811-55)))
        for i in range(nr):
            for j in range(na):q=i*(na+1)+j;fs.append((q,q+1,q+na+2,q+na+1))
        obs.append(_mesh('Marshal convex eye relief '+str(idx),vs,fs,eye,uv))
    return obs

def build_head(head_drop=.028):
    """Creates parentable real meshes with packed glTF-compatible PBR images."""
    skin=texmat('Marshal ashen skin PBR','head-base.jpg','head-normal.png','head-rough.png');neck=texmat('Marshal ashen neck PBR','neck-base.jpg','neck-normal.png','neck-rough.png')
    ear=texmat('Marshal ear PBR','ear-base.png')
    objs=[surface('Marshal continuous cranial and facial sculpt',55,811,128,120,skin),surface('Marshal overlapping cervical anatomy',770,985,28,48,neck,True)]
    objs+=build_ears(ear);objs+=build_eye_relief();objs+=build_hair()
    # Broaden facial planes slightly without stretching jaw corners into a box.
    for ob in objs:
        if ob.get('marshal_segment')=='head':
            for vert in ob.data.vertices:
                v=(ZTOP-vert.co.z)/S
                vert.co.x*=1+.065*exp(-((v-500)/190)**2)+.025*exp(-((v-650)/90)**2)-.025*exp(-((v-735)/43)**2)
    # Keep skull nestled into the high gorget; head bone can remain near base of neck.
    # Compress cervical mesh toward unchanged collar base rather than leaving an exposed seam.
    if head_drop:
        for ob in objs:
            for vert in ob.data.vertices:
                fade=max(0,min(1,(vert.co.z-(ZTOP-985*S))/.070)) if ob.get('marshal_segment')=='torso' else 1
                vert.co.z-=head_drop*fade
    # all faces recalc outward robustly; glTF export is real geometry.
    import bmesh
    for ob in objs:
        bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(ob.data);bm.free()
    return objs
