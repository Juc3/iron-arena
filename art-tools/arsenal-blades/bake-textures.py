"""Bake visual PBR art atlases from the committed original generated concept sheets.

This is a game-art texture projection only. The generated image reference is
retained independently; procedural faceted surfaces contain real depth.
"""
from pathlib import Path
import json,os
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[2]
SRC=Path(os.environ.get('IRON_BLADE_ART_SRC',ROOT.parent/'arsenal-art'/'blades'))
OUT=Path(os.environ.get('IRON_BLADE_ART_OUT',ROOT/'dist'/'arsenal-textures'/'blades'))
READABLE=os.environ.get('IRON_BLADE_ART_PROFILE','readable')=='readable'
COMPACT=os.environ.get('IRON_BLADE_ART_COMPACT','1')=='1'
OUT.mkdir(parents=True,exist_ok=True)
data=json.load(open(Path(__file__).with_name('trace-data.json')))
stats={}
for id, spec in data.items():
    src=Image.open(SRC/spec['source']).convert('RGB')
    face=src.crop(spec['front'])
    w,h=face.size
    im=np.array(face,dtype=np.float64)/255.
    mask=Image.new('1',(w,h)); draw=ImageDraw.Draw(mask)
    draw.polygon([tuple(x) for x in spec['outline']],fill=1)
    for hole in spec['holes']:draw.polygon([tuple(x) for x in hole],fill=0)
    mask=np.asarray(mask,dtype=bool)
    # Bleed pixels outside the trace from nearest genuine surface texel,
    # avoiding black rim artifacts and recording real open windows in mesh.
    dist, inds=distance_transform_edt(~mask,return_indices=True)
    filled=im[tuple(inds)]
    lum=filled@np.array([.2126,.7152,.0722])
    # Partially remove broad directional intensity while retaining source
    # art's oxidation, engraving and hue; this is a stylized albedo estimate.
    smooth=gaussian_filter(lum,8)
    gain=np.clip((.50/(smooth+.17))**.20,.86,1.31)
    albedo=np.clip((filled**(.81 if READABLE else 1.0))*gain[...,None]*(1.10 if READABLE else 1.12),0,1)
    # Surface roughness and metallic variation from visible art regions.
    # Dark grips stay matte; pale/bronze cheeks read metallic, crystal is
    # less metal and glossy. No claim of actual inverse rendering.
    maxc=filled.max(2);minc=filled.min(2);sat=(maxc-minc)/np.maximum(maxc,.001)
    greenblue=np.maximum(filled[:,:,1],filled[:,:,2])-filled[:,:,0]
    glow=((greenblue>(.085 if READABLE else .12))&(sat>.23)&(lum>.20))|((filled[:,:,0]-filled[:,:,1]>(.12 if READABLE else .19))&(filled[:,:,2]-filled[:,:,1]>.05)&(sat>.36)&(lum>.18))
    matte=(lum<.19)
    metal=np.clip(.72-.45*matte-.42*glow,0.12,.82)
    rough=np.clip(.42+.20*matte-.14*glow + .08*(1-sat),.2,.8)
    # Fine tangent-space normal perturbation derived from original surface
    # art, not impact mechanics. Highpass prevents fake broad illumination.
    micro=gaussian_filter(lum,0.5)-gaussian_filter(lum,4)
    dy,dx=np.gradient(micro)
    normals=np.stack([-dx*3.5, dy*3.5, np.ones_like(dx)],axis=-1)
    normals/=np.linalg.norm(normals,axis=-1,keepdims=True)
    packed=np.stack([np.ones_like(lum),rough,metal],axis=-1)
    emission=np.where(glow[...,None],filled*np.clip((lum[...,None]-.16)*2.5,0,1),0)
    # Use artist original side-view crop for real side material color. Fill
    # each side row with nearest sample within reference side width polygon,
    # using the registered side profile. Front/back both share the face art.
    side=np.asarray(src.crop(spec['side']),dtype=np.float64)/255.
    sw,sh=side.shape[1],side.shape[0]
    yy=np.arange(sh)*(h-1)/max(sh-1,1)
    cent=np.interp(yy,*np.asarray(spec['sideC']).T)
    hw=np.interp(yy,*np.asarray(spec['sideW']).T)
    xn=np.arange(sw)[None,:]
    coords=np.clip(xn,np.maximum(0,np.ceil(cent-hw+1)).astype(int)[:,None],np.minimum(sw-1,np.floor(cent+hw-1)).astype(int)[:,None]).astype(int)
    side=side[np.arange(sh)[:,None],coords]
    if READABLE:
        # The side-photo background can leak into artist-estimated profile
        # margins. Fill only low-contrast backdrop-like samples with nearest
        # genuine side surface colors. Deliberately dark metal remains dark.
        raw_side=np.asarray(src.crop(spec['side']),dtype=np.float64)/255.
        backdrop=np.median(np.concatenate([raw_side[:,:3],raw_side[:,-3:]],axis=1),axis=1)
        in_range=(xn>=cent[:,None]-hw[:,None])&(xn<=cent[:,None]+hw[:,None])
        contrast=np.linalg.norm(raw_side-backdrop[:,None,:],axis=2)
        good=in_range&(contrast>.075)
        if good.any():
            _,nearest=distance_transform_edt(~good,return_indices=True)
            recovered=raw_side[tuple(nearest)]
            low=(np.linalg.norm(side-backdrop[:,None,:],axis=2)<.055)
            side=np.where(low[...,None],.70*recovered+.30*side,side)
    side_lum=side@np.array([.2126,.7152,.0722])
    side_blur=gaussian_filter(side_lum,6)
    side=np.clip((side**(.79 if READABLE else 1.0))*np.clip((.50/(side_blur+.17))**.20,.86,1.31)[...,None]*(1.11 if READABLE else 1.14),0,1)
    def bake(name,a,size,quality=89):
        out=OUT/(id+'-'+name+'.webp')
        i=Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5))
        i.resize(size,Image.Resampling.LANCZOS).save(out,'WEBP',quality=quality,method=6)
        return out.stat().st_size
    fw=512 if w>330 else 256
    fh=1024
    sizes={}
    sizes['face']=bake('face',albedo,(fw,fh),91)
    sizes['normal']=bake('normal',normals*.5+.5,(fw,512 if COMPACT else fh),88)
    sizes['orm']=bake('orm',packed,(max(fw//2,128),512),84)
    sizes['emission']=bake('emission',emission,(max(fw//2,128),512),84)
    sizes['edge']=bake('edge',side,(128,1024),89)
    # Round-sleeve texture: project the front image and actual artist's
    # side image around a curved cylinder. Blend at quarter turns to remove
    # the visible pasted-on center seam from two face projections.
    n=256; theta=np.linspace(-np.pi,np.pi,n,endpoint=False)
    st=np.sin(theta); ct=np.cos(theta); wf=ct*ct
    wrap=np.empty((h,n,3),dtype=np.float64)
    def spans(row):
        xs=[]
        for ring in [spec['outline']]+spec['holes']:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                if (a[1]>row)!=(b[1]>row):
                    xs.append(a[0]+(b[0]-a[0])*(row-a[1])/(b[1]-a[1]))
        xs.sort()
        return list(zip(xs[::2],xs[1::2]))
    start,end=spec['wrapRange']
    for row in range(h):
        y=np.clip(row,start+1,end-1)
        choices=spans(y) or [(spec['origin'][0]-4,spec['origin'][0]+4)]
        xlo,xhi=min(choices,key=lambda ab:max(0,ab[0]-spec['origin'][0],spec['origin'][0]-ab[1]))
        fx=np.clip(np.rint((xlo+xhi)/2+(xhi-xlo)/2*st).astype(int),0,w-1)
        iy=round(y);sy=int(np.clip(round(y*(sh-1)/(h-1)),0,sh-1))
        sx=np.clip(np.rint(cent[sy]+hw[sy]*ct*np.sign(st)).astype(int),0,sw-1)
        # Extrapolate rows only beyond the sleeve; they never appear in
        # runtime UVs but prevent sampling dark texels at material seams.
        wrap[row]=albedo[iy,fx]*wf[:,None]+side[sy,sx]*(1-wf[:,None])
    sizes['wrap']=bake('wrap',wrap[start:end+1] if COMPACT else wrap,(256,512 if end-start>230 else 256) if COMPACT else (256,1024),90)
    if id=='oathglass-rapier':
        # The original side view shows the sculpted bust's hair behind its
        # face. Reconstruct a matching neutral rear ivory hair surface from
        # that area rather than duplicating the face on the back of the head.
        rear=albedo.copy()
        for row in range(4,78):
            spans_row=spans(row)
            if not spans_row:continue
            lo,hi=min(spans_row,key=lambda ab:max(0,ab[0]-spec['origin'][0],spec['origin'][0]-ab[1]))
            xx=np.arange(w);tt=np.clip((xx-lo)/max(hi-lo,1),0,1)
            sy=int(np.clip(round(row*(sh-1)/(h-1)),0,sh-1))
            sx=np.clip(np.rint(cent[sy]+hw[sy]*(.25+.67*tt)).astype(int),0,sw-1)
            a=min(1,max(0,(78-row)/9))
            rear[row]=albedo[row]*(1-a)+side[sy,sx]*a
        sizes['rear-finial']=bake('rear-finial',rear[:79] if COMPACT else rear,(256,128) if COMPACT else (fw,fh),91)

    
    stats[id]={'source':spec['source'],'faceCrop':[w,h],'maskPixels':int(mask.sum()),'atlasBytes':sizes}
print(json.dumps(stats,indent=2))
(Path(os.environ.get('IRON_BLADE_ART_STATS',ROOT/'research'/'arsenal-blades'/'texture-bake-stats.json'))).write_text(json.dumps(stats,indent=2)+'\n')
