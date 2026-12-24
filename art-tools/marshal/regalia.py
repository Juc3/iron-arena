"""Marshal historian regalia. Z-up, front -Y. Distinct skinned segment hints for integration.
Run build_regalia() in existing Blender scene, returns created objects.
"""
import bpy, math, os, random
from mathutils import Vector
from pathlib import Path
ASSETS=Path('/tmp/iron-marshal/regalia-assets')
if '__file__' in globals():
    _a=Path(__file__).resolve().parent/'regalia-assets'
    if _a.exists(): ASSETS=_a

_REG=[]
def _mark(o, name, seg, mat=None):
    o.name='Regalia_'+name
    o["marshal_segment"]=seg
    if mat is not None: o.data.materials.append(mat)
    _REG.append(o)
    return o
def plain(name,color,metal=.0,rough=.5):
    m=bpy.data.materials.get('Regalia_'+name)
    if m:return m
    m=bpy.data.materials.new('Regalia_'+name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
def tex(name,img,rough,metal=0):
    m=plain(name,(.16,.1,.08),metal,rough)
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(ASSETS/(img+'.jpg')),check_existing=True);t.name='BaseColor';l.new(t.outputs['Color'],p.inputs['Base Color'])
    q=n.new('ShaderNodeTexImage');q.image=bpy.data.images.load(str(ASSETS/(img+'-normal.png')),check_existing=True);q.image.colorspace_settings.name='Non-Color';q.name='NormalTexture'
    normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.64;l.new(q.outputs['Color'],normal.inputs['Color']);l.new(normal.outputs['Normal'],p.inputs['Normal'])
    return m
def _smooth(o):
    for p in o.data.polygons:p.use_smooth=True
def _mesh(name,vertices,faces,uv,seg,mat,mat2=None):
    me=bpy.data.meshes.new('Regalia_'+name);me.from_pydata(vertices,[],faces);me.update();o=bpy.data.objects.new('Regalia_'+name,me);bpy.context.collection.objects.link(o)
    if uv:
        layer=me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for i in p.loop_indices:layer.data[i].uv=uv[me.loops[i].vertex_index]
    _mark(o,name,seg,mat);_smooth(o)
    if mat2:me.materials.append(mat2)
    return o
def grid(name,func,rows,cols,seg,mat,mat2=None):
    v=[];uv=[];f=[]
    for j in range(rows+1):
        t=j/rows
        for i in range(cols+1):
            u=i/cols;v.append(func(u,t));uv.append((u,1-t))
    for j in range(rows):
        for i in range(cols):
            a=j*(cols+1)+i;f.append((a,a+1,a+cols+2,a+cols+1))
    return _mesh(name,v,f,uv,seg,mat,mat2)
def thick(o,t=.004,mat2=False):
    s=o.modifiers.new('Fabric lining and edge thickness','SOLIDIFY');s.thickness=t;s.offset=0
    if mat2:s.material_offset=1;s.material_offset_rim=1
    return o
def cube(name,center,size,seg,mat,bevel=.009,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=rot
    b=o.modifiers.new('Rounded worn edges','BEVEL');b.width=bevel;b.segments=3
    n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');n.keep_sharp=True
    return _mark(o,name,seg,mat)
def cylinder(name,center,radius,depth,seg,mat,rot=(math.pi/2,0,0),vertices=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=center,rotation=rot);o=bpy.context.object
    b=o.modifiers.new('Beveled rim','BEVEL');b.width=min(radius*.13,.0025);b.segments=2
    n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return _mark(o,name,seg,mat)
def torus(name,center,r1,r2,seg,mat,rot=(math.pi/2,0,0),scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_segments=16,minor_segments=8,location=center,major_radius=r1,minor_radius=r2,rotation=rot)
    o=bpy.context.object;o.scale=scale;_smooth(o);return _mark(o,name,seg,mat)
def tube(name,coords,r,seg,mat):
    cu=bpy.data.curves.new('Regalia_'+name,'CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=r;cu.bevel_resolution=2
    sp=cu.splines.new('POLY');sp.points.add(len(coords)-1)
    for p,co in zip(sp.points,coords):p.co=(*co,1)
    o=bpy.data.objects.new('Regalia_'+name,cu);bpy.context.collection.objects.link(o);return _mark(o,name,seg,mat)
def border(name,func,edge,seg,mat):
    if edge in (0,1):co=[func(edge,i/80) for i in range(81)]
    else:co=[func(i/80,edge-2) for i in range(81)]
    return tube(name,co,.0018,seg,mat)
def build_regalia():
    _REG.clear()
    coal=tex('CharcoalMantle','cape-charcoal',.89)
    lining_coal=tex('CharcoalLining','lining-charcoal',.92)
    lining_red=tex('OxbloodLining','lining-oxblood',.91)
    sash=tex('CampaignSash','sash',.89)
    leather=tex('AgedLeather','leather',.72)
    atlas=tex('AtlasCover','atlas-cover',.62)
    parchment=tex('CampaignParchment','parchment',.90)
    gold=plain('TarnishedBronze',(.29,.14,.059),.78,.4)
    thread=plain('DulledEmbroidery',(.25,.13,.05),.22,.85)
    iron=plain('OxidizedHardware',(.11,.08,.055),.72,.5)
    paper=plain('GiltPageEdges',(.26,.16,.082),.12,.76)
    darkpaper=plain('PageGrooves',(.085,.05,.028),0,.96)
    # Sample authored breastplate before placing cloth. Cache UV positions to avoid querying
    # the cloth itself; no dependencies when stand-alone.
    _sash_cache={}
    deps=bpy.context.evaluated_depsgraph_get()
    scene=bpy.context.scene
    def sashsurf(u,t):
        key=(round(u,6),round(t,6))
        if key in _sash_cache:return _sash_cache[key]
        w=.074+.027*math.sin(t*math.pi)
        x=.185-.355*t+(u-.5)*w
        z=1.62-.436*t-(u-.5)*w*.83
        # analytic cuirass profile, with nearby ray samples protecting metal relief.
        y=-(.115+.062*math.sin(t*math.pi))+.008*abs(u-.5)
        hit_values=[]
        for dx,dz in [(0,0),(-.006,0),(.006,0),(0,.004),(0,-.004)]:
            hit,point,normal,ind,ob,matrix=scene.ray_cast(deps,Vector((x+dx,-.65,z+dz)),Vector((0,1,0)),distance=1)
            if hit and ob.get('marshal_segment') in ('torso','pelvis','upper_arm.L','upper_arm.R') and not ob.name.startswith('Regalia_'):hit_values.append(point.y)
        if hit_values:
            y=min(y,min(hit_values)-.006)
        y-=.002*math.sin(u*math.pi*4+t*5)+.0015*math.sin(t*30)
        _sash_cache[key]=(x,y,z)
        return _sash_cache[key]
    for j in range(36):
        for i in range(13):sashsurf(i/12,j/35)
    for j in range(81):
        for u in (0,1):sashsurf(u,j/80)
    for i in range(11):sashsurf(i/10,0)
    sashsurf(.5,.012)
    # Double asymmetrical rear campaign mantle: overlap center at shoulders, split toward hem.
    # Geometry folds run vertically, irregular wavy torn hem. Drape away from feet and arms.
    for side in [-1,1]:
        _cape_cache={}
        def cape(u,t,side=side):
            key=(round(u,6),round(t,6))
            if key in _cape_cache:return _cape_cache[key]
            # u=inner to outer. Top edge follows collar to the shoulder; outer edge hangs onto back.
            span=.20+.177*(t**.73)
            inner=.005+.044*t**1.2
            x=side*(inner+span*u)
            x+=.012*math.sin(t*8+u*5)*t + side*.012*math.sin(u*7)*t
            z=1.635-.065*u-1.42*t + t**8*(.024*math.sin(u*13+side*1.7)+.008*math.sin(u*29)+.018*math.sin(u*5)+.025*u+side*.015)
            # Traces of underlying drape over rear shoulder blades, then topples outwards.
            base=.124+.135*math.sin(t*math.pi*.83)+.13*t*t
            fold=(.022+.032*t)*math.sin(u*math.pi*7+side*.5+t*.8)*(.26+.74*min(1,t*4))
            y=base+fold+.018*math.cos(t*12+u*5)*t
            # Collar and edges return toward body's sides, not a floating sheet.
            y-=.044*u**4*(1-t)**3
            # Over upper scapulae, follow the actual dorsal plate surface. Prevent
            # the overlapping shoulder/torso shell from showing through the cloth.
            if t<.29:
                back=[]
                for dx,dz in [(0,0),(-.008,0),(.008,0),(0,.006),(0,-.006)]:
                    hit,p,n,ind,ob,matrix=scene.ray_cast(deps,Vector((x+dx,.65,z+dz)),Vector((0,-1,0)),distance=1)
                    if hit and ob.get('marshal_segment') in ('torso','pelvis','upper_arm.L','upper_arm.R') and not ob.name.startswith('Regalia_'):back.append(p.y)
                if back:y=max(y,max(back)+.008)
            _cape_cache[key]=(x,y,z)
            return _cape_cache[key]
        # Capture all mesh and border points before adding the panel itself.
        for j in range(49):
            for i in range(29):cape(i/28,j/48)
        for j in range(81):
            for u in (0,1):cape(u,j/80)
        m=coal if side==1 else lining_red
        lining=lining_red if side==1 else lining_coal
        o=grid('Mantle_Left' if side==-1 else 'Mantle_Right',cape,48,28,'torso',m,lining)
        if side==-1:o.data.flip_normals()
        thick(o,.0045,True)
        # border seam around actual periphery: lightweight real mesh threads.
        for edge in (0,1,3):border(('Coal' if side==1 else 'Red')+'_Hem_'+str(edge),cape,edge,'torso',thread)
    # Golden clasps at collar and shoulder. chain arcs across the rear collar rather than through armor.
    for side in [-1,1]:
        cylinder('ShoulderBrooch_'+str(side),(side*.178,-.085,1.585),.030,.010,'torso',gold)
        cylinder('BroochInset_'+str(side),(side*.178,-.092,1.585),.021,.006,'torso',iron)
        torus('BroochFiligree_'+str(side),(side*.178,-.097,1.585),.021,.002,'torso',thread)
        cylinder('BroochStud_'+str(side),(side*.178,-.101,1.585),.008,.005,'torso',gold)
    # The sash travels from wearer left shoulder (+X) to right hip (-X), hugs convex cuirass.
    o=grid('Crossbody_Crimson_Sash',sashsurf,35,12,'torso',sash);o.data.flip_normals();thick(o,.004)
    for edge in (0,1):border('SashBraid_'+str(edge),sashsurf,edge,'torso',thread)
    # Shoulder pin is seated on the visible end so there is no detached tab over
    # the pauldron. A short implied return runs under the collar in the concept.
    sx,sy,sz=sashsurf(.5,.012)
    cylinder('SashShoulderPin',(sx,sy-.006,sz),.023,.010,'torso',gold)
    cylinder('SashShoulderPinInset',(sx,sy-.013,sz),.016,.004,'torso',iron)
    torus('SashShoulderPinRim',(sx,sy-.016,sz),.016,.0016,'torso',gold)
    cylinder('SashShoulderPinStud',(sx,sy-.018,sz),.0065,.004,'torso',gold)
    # Atlas grimoire, hung on left hip. Work in local system and transform all objects as group.
    # Main book is an actual closed thick three-dimensional codex, not a textured plane.
    from mathutils import Matrix, Euler
    book_origin=Vector((.258,-.128,.909))
    R=Euler((math.radians(8),math.radians(-10),math.radians(-16))).to_matrix().to_4x4()
    def transform_book(objs):
        bpy.context.view_layer.update()
        for q in objs:
            q.matrix_world=Matrix.Translation(book_origin) @ R @ q.matrix_world
    start=len(_REG)
    cube('BookTextblock',(0,0,0),(.141,.050,.206),'pelvis',paper,.005)
    for i in range(18):
        y=-.021+i*.0025
        # tiny embossed page lines on right opening edge and top/bottom
        tube('BookForeEdgePage_%02d'%i,[(.0708,y,-.097),(.0717,y,.097)],.00031,'pelvis',darkpaper)
    cube('BookSpine',(-.074,0,0),(.024,.081,.219),'pelvis',leather,.010)
    cube('BookBack',(0,.032,0),(.165,.010,.227),'pelvis',leather,.005)
    cube('BookFront',(0,-.032,0),(.165,.010,.227),'pelvis',leather,.004)
    # Dedicated correct aspect UV for the atlas front; slightly curved to read as leather.
    def cover(u,t):
        return((u-.5)*.159,-.038-.0018*math.sin(u*math.pi)*math.sin(t*math.pi),(.5-t)*.221)
    atlas_mesh=grid('BookFront_Embossed_Atlas',cover,10,10,'pelvis',atlas)
    atlas_mesh.data.flip_normals();thick(atlas_mesh,.0015)
    for yy in [-.028,.027]:
        for zz in [-.08,-.041,0,.041,.08]:
            cube('SpineRaisedBand_'+str(yy)+'_'+str(zz),(-.082,yy,zz),(.008,.030,.009),'pelvis',leather,.002)
    # Real corner protectors (small decorative angular gold shapes)
    for sx in [-1,1]:
        for sz in [-1,1]:
            coords=[(sx*.077,-.042,sz*.109),(sx*.050,-.042,sz*.109),(sx*.077,-.042,sz*.082)]
            _mesh('BookCorner_'+str(sx)+'_'+str(sz),coords,[(0,1,2)],None,'pelvis',gold)
            cylinder('BookCornerRivet_'+str(sx)+'_'+str(sz),(sx*.071,-.044,sz*.103),.0034,.004,'pelvis',iron,vertices=12)
    for i,z in enumerate([.062,-.060]):
        cube('BookClaspBase_'+str(i),(.070,-.044,z),(.041,.008,.019),'pelvis',gold,.004)
        cube('BookClaspWrap_'+str(i),(.087,-.004,z),(.010,.082,.019),'pelvis',gold,.003)
        cube('BookClaspInner_'+str(i),(.052,-.049,z),(.019,.003,.010),'pelvis',iron,.0015)
        cylinder('BookClaspRivet_'+str(i),(.080,-.051,z),.004,.003,'pelvis',gold,vertices=12)
        torus('ClaspScroll_'+str(i),(.052,-.052,z),.005,.0015,'pelvis',gold)
    transform_book(_REG[start:])
    # Belt-to-book chain drapes: 14 interlocking oval links, correctly oriented along curve.
    # Positions offset in front of sash and book, not embedded in his abdomen.
    p0=Vector((.194,-.149,1.065));p1=Vector((.291,-.205,.832))
    for i in range(17):
        t=i/16
        p=p0.lerp(p1,t);p.y-=.038*math.sin(t*math.pi);p.x+=.013*math.sin(t*math.pi)
        tangent=(p1-p0).normalized()
        # Torus axis aligned alternating normals; individual oval links.
        normal=Vector((0,1,0)) if i%2==0 else tangent.cross(Vector((0,1,0))).normalized()
        rot=normal.to_track_quat('Z','Y').to_euler()
        o=torus('AtlasChain_%02d'%i,p,.0082,.0019,'pelvis',gold,rot,(.83,1.36,1))
        o.rotation_euler.rotate_axis('Z',math.atan2(tangent.x,-tangent.z))
    # Three worn leather utility pouches on opposite hip, each gusseted flap & stud.
    for i,(x,y,z,w,h) in enumerate([(-.190,-.142,1.007,.064,.118),(-.116,-.177,.999,.061,.124),(-.047,-.179,1.013,.053,.091)]):
        cube('PouchBody_'+str(i),(x,y,z),(w,.047,h),'pelvis',leather,.014)
        cube('PouchFlap_'+str(i),(x,y-.024,z+.026),(w*.90,.009,h*.48),'pelvis',leather,.010)
        cube('PouchLoop_'+str(i),(x,y+.016,z+.057),(w*.42,.010,.052),'pelvis',leather,.005)
        cylinder('PouchStud_'+str(i),(x,y-.030,z+.001),.0055,.004,'pelvis',gold,vertices=16)
        # leather seams trace flap
        tube('PouchSeam_'+str(i),[(x-w*.35,y-.030,z+.04),(x-w*.35,y-.031,z+.008),(x,y-.032,z-.008),(x+w*.35,y-.031,z+.008),(x+w*.35,y-.030,z+.04)],.00068,'pelvis',thread)
    # Parchment map slips underneath pouches and hangs at viewer left.
    def map_sheet(u,t):
        x=-.156+(u-.5)*(.111+.013*t)
        z=1.002-.238*t + .010*t**8*math.sin(u*18)+.006*t**7*math.sin(u*41)
        y=-.168-.034*t-.012*math.sin(u*math.pi*3+t*6)
        return(x,y,z)
    map_obj=grid('FoldingCampaignMap',map_sheet,18,20,'pelvis',parchment);map_obj.data.flip_normals();thick(map_obj,.0015)
    # rolled document and small brass survey instrument.
    cylinder('ScrollRoll',(-.228,-.111,1.075),.015,.118,'pelvis',paper,(0,.11,-.08),vertices=24)
    cylinder('ScrollUpperEnd',(-.234,-.111,1.133),.016,.009,'pelvis',gold,(0,.11,-.08),vertices=24)
    cylinder('ScrollLowerEnd',(-.223,-.111,1.017),.016,.007,'pelvis',gold,(0,.11,-.08),vertices=24)
    for n in range(2):
        torus('ScrollTie_'+str(n),(-.228,-.112,1.056+n*.026),.015,.002,'pelvis',leather,(0,0,0))
    # Separate side-hanging waist tabards reveal the legs, anchor the long ceremonial
    # cloth visually to the belt, and support a readable isometric silhouette.
    for side in (-1,1):
        def tabard(u,t,side=side):
            # taper and asymmetrical angular hem; folds become deeper toward the free edge
            xc=side*(.130+.123*t)
            w=.118+.019*math.sin(t*math.pi)-.026*t
            x=xc+(u-.5)*w
            z=1.063-(.62 if side==-1 else .55)*t+.025*t**6*math.sin(u*9)
            y=-.133-.012*math.sin(t*math.pi)+.082*t*t+.019*math.sin(u*math.pi*3+t*3)*(.28+.72*t)
            return x,y,z
        color=lining_red if side==-1 else lining_coal
        o=grid('HipTabard_'+str(side),tabard,30,16,'pelvis',color);o.data.flip_normals();thick(o,.004)
        border('TabardTrimOuter_'+str(side),tabard,0 if side==-1 else 1,'pelvis',thread)
        border('TabardTrimHem_'+str(side),tabard,3,'pelvis',thread)
    # historical campaign medallion on the belt. Bronze disc with concentric maps and a compass star.
    x,y,z=.137,-.184,.925
    tube('MedalChain',[(.127,-.153,1.053),(.145,-.174,.992),(x,y,z+.022)],.0024,'pelvis',gold)
    cylinder('ChronicleMedal',(x,y,z),.028,.008,'pelvis',gold)
    cylinder('ChronicleMedalInset',(x,y-.006,z),.023,.004,'pelvis',iron)
    torus('ChronicleMedalRim',(x,y-.009,z),.021,.0017,'pelvis',gold)
    for i in range(8):
        a=i*math.pi/4;length=.016 if i%2==0 else .010
        tube('CompassNeedle_'+str(i),[(x,y-.010,z),(x+math.sin(a)*length,y-.010,z+math.cos(a)*length)],.0011,'pelvis',gold)
    bpy.context.view_layer.update()
    for ob in _REG:
        if ob.get('marshal_segment')=='pelvis':ob.location.z+=.10
    bpy.context.view_layer.update()
    return list(_REG)
