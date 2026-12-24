"""Marshal body Mk II, anatomically fitted original forged plate construction.
No meshes or profile shapes from V4 re-used. Z-up, front -Y, units metres.
Approved first-party concept used as plate-surface texture reference, not a billboard.
"""
from pathlib import Path
import bpy, math, random
from math import pi,sin,cos
from mathutils import Vector
ASSET=Path(__file__).resolve().parent/'body-assets'
CONCEPT=Path(__file__).resolve().parent/'concept.png'
JOINTS={
 'shoulder':(.225,0,1.625), 'elbow':(.305,-.020,1.347), 'wrist':(.355,-.050,1.095),
 'hip':(.121,0,1.100), 'knee':(.129,-.026,.610), 'ankle':(.139,.009,.127)
}

def build_body():
    before=set(bpy.data.objects)
    rng=random.Random(19352)
    def material(name,c,metal=0.,rough=.65,tex=None,art=False):
        m=bpy.data.materials.new('Marshal II · '+name)
        m.diffuse_color=(*c,1);m.use_nodes=True
        n=m.node_tree.nodes;b=n.get('Principled BSDF')
        b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
        def image(path,non=False):
            im=bpy.data.images.load(str(path),check_existing=True)
            if non:im.colorspace_settings.name='Non-Color'
            t=n.new('ShaderNodeTexImage');t.image=im;t.interpolation='Linear';return t
        if art:
            t=image(CONCEPT);m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
        elif tex:
            t=image(ASSET/(tex+'_color.jpg'));m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
            f=ASSET/(tex+'_rough.jpg')
            if f.exists():
                t=image(f,True);m.node_tree.links.new(t.outputs['Color'],b.inputs['Roughness'])
            f=ASSET/('armor_normal.jpg' if tex!='chain' else 'chain_normal.jpg')
            if f.exists():
                t=image(f,True);nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.28 if tex!='chain' else .5
                m.node_tree.links.new(t.outputs['Color'],nm.inputs['Color']);m.node_tree.links.new(nm.outputs['Normal'],b.inputs['Normal'])
        return m
    steel=material('smoke-black hammered steel',(.11,.105,.099),.70,.53,'obsidian')
    silver=material('worn raised steel edges',(.31,.27,.20),.72,.43,'silver')
    brass=material('aged engraved bronze inset',(.39,.263,.116),.64,.58,'bronze')
    art=material('hammered blue charcoal plate',(.20,.21,.22),.72,.46,'marshal_steel')
    engraved=material('engraved dark forged plates',(.17,.18,.19),.70,.51,'engraved')
    emblem=material('antique imperial heraldry',(.22,.22,.21),.68,.49,'marshal_heraldry')
    red=material('oxide crimson metal',(.19,.055,.028),.6,.56,'red')
    dark=material('oxide seams',(.015,.012,.010),.18,.86)
    leather=material('wrinkled hide harness',(.055,.025,.015),.01,.83,'leather')
    cloth=material('black charcoal quilt and wool',(.035,.028,.023),0,.94,'cloth')
    mail=material('worn linked iron',(.12,.104,.083),.72,.52)
    mailground=material('mail backing fabric',(.022,.020,.017),.03,.82,'chain')
    bronze=material('small worn bronze fasteners',(.31,.188,.063),.62,.58)
    # Accumulate trim and actual chain links in one mesh per material+bones.
    batch={}
    def tag(o,seg,name):
        o.name=f'MarshalII {seg} {name}';o['marshal_segment']=seg;return o
    def obj(name,seg,V,F,materials,UV=None,indices=None,smooth=None):
        me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);tag(ob,seg,name)
        for m in materials: me.materials.append(m)
        if UV is not None:
            uv=me.uv_layers.new(name='UVMap')
            for p in me.polygons:
                for li in p.loop_indices:uv.data[li].uv=UV[me.loops[li].vertex_index]
        for i,p in enumerate(me.polygons):
            p.material_index=indices[i] if indices else 0;p.use_smooth=bool(smooth[i] if smooth is not None else True)
        return ob
    def add_batch(seg,mat,V,F):
        key=(seg,mat.name);v,f=batch.setdefault(key,([],[]))
        n=len(v);v.extend(V);f.extend(tuple(n+i for i in face) for face in F)
    def tube(seg,points,mat=bronze,r=.00125,n=6,closed=False):
        pts=[Vector(p) for p in points]
        if len(pts)<2:return
        sides=[]
        for i,p in enumerate(pts):
            tangent=(pts[(i+1)%len(pts)]-pts[(i-1)%len(pts)] if closed else pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            u=tangent.cross(Vector((0,1,0)))
            if u.length<.02:u=tangent.cross(Vector((1,0,0)))
            u.normalize();w=tangent.cross(u)
            sides.extend(tuple(p+r*(cos(k*2*pi/n)*u+sin(k*2*pi/n)*w)) for k in range(n))
        f=[]
        for j in range(len(pts) if closed else len(pts)-1):
            q=((j+1)%len(pts))*n
            for i in range(n):f.append((j*n+i,j*n+(i+1)%n,q+(i+1)%n,q+i))
        add_batch(seg,mat,sides,f)
    def rivet(seg,p,axis=(0,-1,0),r=.004,mat=bronze):
        c=Vector(p);w=Vector(axis).normalized();u=w.cross(Vector((0,0,1)))
        if u.length<.01:u=w.cross(Vector((1,0,0)))
        u.normalize();v=w.cross(u);N=10;verts=[tuple(c+w*.004)]
        verts.extend(tuple(c+(u*cos(k*2*pi/N)+v*sin(k*2*pi/N))*r+w*.0016) for k in range(N))
        faces=[(0,1+k,1+(k+1)%N) for k in range(N)]
        add_batch(seg,mat,verts,faces)
    def basis(A,B):
        A,B=Vector(A),Vector(B);w=(B-A).normalized();u=w.cross(Vector((0,-1,0)))
        if u.length<.01:u=w.cross(Vector((1,0,0)))
        u.normalize();v=u.cross(w).normalized()
        return A,B,u,v,w
    def S(x):return math.copysign(abs(x)**.83,x)
    def anatomy(name,seg,A,B,rows,mat,teeth=0,front=False,n=36,fold=0.):
        """Continuous nonspherical anatomy section. Rows specify independent mediolateral,
        anterior/posterior radii and offset along its length; slight real asymmetric muscle bulge."""
        A,B,u,v,w=basis(A,B);V=[];UV=[];F=[]
        for j,row in enumerate(rows):
            t,rx,fa,ba,*rest=row;off=rest[0] if rest else 0.;c=A+(B-A)*t+Vector((0,off,0))
            for i in range(n):
                a=i*2*pi/n
                # Front/back asymmetric; medial lateral contours taper and flatten naturally.
                x=S(cos(a))*rx
                y=S(sin(a))*(fa if sin(a)>0 else ba)
                bump=fold*(sin(t*37+2*cos(a))+.4*sin(t*61-4*a))*(sin(pi*max(0,min(1,t)))**.35)
                p=c+u*(x+bump*cos(a))+v*(y+bump*sin(a))
                V.append(tuple(p));UV.append((i/n,j/(len(rows)-1)))
        for j in range(len(rows)-1):
            for i in range(n):F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
        F.append(tuple(range(n-1,-1,-1)));F.append(tuple((len(rows)-1)*n+i for i in range(n)))
        return obj(name,seg,V,[tuple(reversed(f)) for f in F],[mat],UV)
    def plate(name,seg,poly,center,normal=(0,-1,0),axis_u=(1,0,0),axis_v=(0,0,1),
              depth=.018,edge=.0055,mat=steel,patch=None,rim=False,orn=True,rivets=True,crease=.38,warp=0.0):
        """Closed, coined plate. Explicit bevel + recessed engraving border, thin undercut sidewall,
        central ridge vs. bulb. All surface vertices in the plate's independent sculpting frame."""
        C=Vector(center);U=Vector(axis_u).normalized();W=Vector(axis_v).normalized();N=Vector(normal).normalized()
        # Order boundary for consistent normals. Add linear substeps for shaped smooth face reflection.
        P=[];p0=[Vector((float(u),float(v))) for u,v in poly]
        signed=sum(p0[i].x*p0[(i+1)%len(p0)].y-p0[(i+1)%len(p0)].x*p0[i].y for i in range(len(p0)))
        if signed<0:p0.reverse()
        centroid=sum(p0,Vector((0.,0.)))/len(p0)
        for i,p in enumerate(p0):
            q=p0[(i+1)%len(p0)]
            count=max(2,round((q-p).length/.013))
            P.extend(p.lerp(q,j/count) for j in range(count))
        xr=max(abs(p.x-centroid.x) for p in P);yr=max(abs(p.y-centroid.y) for p in P)
        any_x=max(p.x for p in P);min_x=min(p.x for p in P);any_y=max(p.y for p in P);min_y=min(p.y for p in P)
        def surf(p,scale=1):
            x,y=p
            # Defined longitudinal crest and angled planes; convexity limited to width and ends.
            crest=depth*(1.-min(1,abs(x-centroid.x)/xr)**.85)*(1.-.36*min(1,abs(y-centroid.y)/yr)**1.8)
            return C+U*x+W*y+N*(crest+warp*(y-centroid.y)/yr)
        def uv(p):
            u=(p.x-min_x)/max(.001,any_x-min_x);v=(p.y-min_y)/max(.001,any_y-min_y)
            if patch and mat==None:
                a,b,c,d=patch
                return ((a+(c-a)*u)/1536,1-(d-(d-b)*v)/1024)
            return u,v
        points=len(P);V=[];UV=[];F=[];mi=[];sm=[]
        # Wide plate face, 2 raised fine inlay strips inside edge, outer bevel and thickness.
        scales=[.035,.26,.50,.72,.88,.955,.971,.985,1.0]
        offsets=[0,0,0,0,0,.0007,.0016,.0017,-.0012]
        for j,rs in enumerate(scales):
            for p in P:
                pp=centroid+(p-centroid)*rs;v=surf(pp)+N*offsets[j]
                V.append(tuple(v));UV.append(uv(pp))
        # backside offset using same outline, shallow thickness
        for p in P:V.append(tuple(surf(p)-N*edge));UV.append(uv(p))
        for j in range(len(scales)):
            for i in range(points):
                f=(j*points+i,j*points+(i+1)%points,(j+1)*points+(i+1)%points,(j+1)*points+i)
                F.append(f)
                # integrally coined rim not crude bright outlines
                mi.append((0 if j<=4 else (2 if j==5 and rim else 0) if j<7 else (1 if rim else 0) if j==7 else 3))
                sm.append(j<6)
        F.append(tuple(range(points-1,-1,-1)));mi.append(0);sm.append(True)
        F.append(tuple(len(scales)*points+i for i in range(points)));mi.append(3);sm.append(False)
        # Orient normals consistently outward.
        if U.cross(W).dot(N)>0:F=[tuple(reversed(a)) for a in F]
        o=obj(name,seg,V,F,[mat,silver,brass,dark],UV,mi,sm)
        # Subtle worn rivets, no toy spheres. A few peened authentic studs near internal corners.
        if rivets:
            for p in p0:
                pp=centroid+(p-centroid)*.87;rv=surf(pp)+N*.0015;rivet(seg,rv,N,r=.0036)
        if orn:
            # engraved fine two symmetrical curved fern tracers on each broad plate; buried fine wires.
            # Keep detail small and in radial surface. Full character silhouette retains clear authored edges.
            for side in (-1,1):
                for k in range(4):
                    tt=-.46+k*.245
                    if abs(tt)>.6:continue
                    x=centroid.x+side*xr*.20;yy=centroid.y+yr*tt
                    # avoid surface beyond irregular polygon. Fine arc follows sculpt ridge.
                    pp=[Vector((x+side*xr*.12*sin(a),yy+yr*.09*a)) for a in (0,.38,.73,1.0)]
                    tube(seg,[surf(p)+N*.0007 for p in pp],bronze,.00064,5)
        return o,surf
    def frontal(name,seg,pts,C,**kw):return plate(name,seg,pts,C,**kw)
    def sympoly(pts,s):return [(s*x,z) for x,z in pts]
    def sidepoint(s,x,y,z):return(s*x,y,z)
    # Actual CC0 MakeHuman human surface, not protected game geometry.
    # Source in decimetres, Y up, +Z forward. Articulation fitted to our existing rig.
    rawV=[];rawF=[];g=''
    for li in (ASSET/'makehuman-base.obj').read_text().splitlines():
        if li.startswith('v '):rawV.append(Vector(tuple(map(float,li.split()[1:4]))))
        elif li.startswith('g '):g=li.split()[1]
        elif li.startswith('f ') and g=='body':rawF.append(tuple(int(t.split('/')[0])-1 for t in li.split()[1:]))
    def skin_piece(name,seg,select,transform,mat):
        faces=[f for f in rawF if all(select(rawV[i]) for i in f)]
        ids=sorted(set(i for f in faces for i in f));table={v:n for n,v in enumerate(ids)}
        verts=[tuple(transform(rawV[i])) for i in ids]
        faces=[tuple(table[i] for i in f) for f in faces]
        uv=[((rawV[i].x*.41+rawV[i].z*.19)%1,(rawV[i].y*.35)%1) for i in ids]
        # Source's three-dimensional anatomical surface, appropriately oriented.
        o=obj(name,seg,verts,faces,[mat],uv)
        # Recalculate all winding after handedness/coordinate transforms.
        import bmesh
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
        return o
    def hand_fit(s,SD,hx,hy):
        W=Vector((.53,-.63,.57)).normalized();U=Vector((-.593,.377,.711));U=(U-W*U.dot(W)).normalized();D=W.cross(U)
        a=Vector((3.95,2.80,1.60))
        def select(p):
            v=Vector((s*p.x,p.y,p.z))-a
            return s*p.x>3.7 and p.y<3.5 and v.dot(W)>-.17
        def transform(p):
            v=Vector((s*p.x,p.y,p.z))-a;t=v.dot(W)
            return Vector((hx+s*(v.dot(U)*(.094-.030*max(0,min(1,t-1)))+.007),hy+v.dot(D)*.080-.014*t-.012*max(0,t-1)**2,1.103-.080*(t+.16)+.005*max(0,t-1)**2))
        return skin_piece('CC0 fitted anatomical gloved hand','hand.'+SD,select,transform,leather)
    def foot_fit(s,SD,cx):
        # Match anatomical heel, toe/arch and foot proportions. Retain our closed sabaton above.
        def select(p):return s*p.x>1.2 and p.y< -7.05
        def transform(p):
            return Vector((cx+s*(s*p.x-2.22)*.094,.012-p.z*.099,.002+(p.y+8.168)*.125))
        return skin_piece('CC0 anatomical foot liner','foot.'+SD,select,transform,leather)
    # === Human underlying anatomy (narrow shoulder/chest, clear waist-to-hip transitions) ===
    # Fit the CC0 human chest, waist and ribcage to this armor and rig without importing the source head.
    def torso_select(p):
        # shoulders and sleeves are separate rig segments; remove their distant source surface.
        return .2<p.y<6.25 and abs(p.x)<(2.04 if p.y<3.1 else (2.12 if p.y<5.25 else max(.82,2.12-.96*(p.y-5.25))))
    def torso_transform(p):
        z=1.14+(p.y-.2)/6.05*.61
        return Vector((p.x*.084,-(p.z-.30)*.078,z))
    skin_piece('CC0 fitted human ribcage and waist with quilt', 'torso',torso_select,torso_transform,cloth)
    anatomy('pelvic girdle fitted leather','pelvis',(0,0,.96),(0,0,1.202),[
      (0,.099,.078,.080),(.17,.148,.100,.100),(.40,.169,.11,.125),(.7,.166,.100,.106),(1,.140,.091,.091)],leather,fold=.0011)
    # Main breastplate: swept, wide ribcage silhouette tapering to true pointed waist. Independent L/R planes.
    breast=[(-.187,.136),(-.144,.173),(-.086,.193),(0,.168),(.086,.193),(.144,.173),(.187,.136),(.181,.053),(.162,-.044),(.124,-.127),(0,-.169),(-.124,-.127),(-.162,-.044),(-.181,.053)]
    breastplate,breast_surf=frontal('single cast anatomical master cuirass with peaked center keel','torso',breast,(0,-.113,1.485),depth=.081,edge=.012,mat=art,orn=False,rim=False,rivets=False,crease=.65)
    # Embossed thin heraldic motif follows the forged relief. No quadranted breast plates or toy gold borders.
    for sign in (-1,1):
        vals=[(.025,.14),(.057,.144),(.092,.118),(.124,.082),(.141,.031),(.130,-.027),(.097,-.067),(.055,-.092)]
        tube('torso',[breast_surf(Vector((sign*x,z)))+Vector((0,-.0009,0)) for x,z in vals],bronze,.0010,8)
        # raised sweeping rib and engraved feather motif with uneven patina.
        for j in range(6):
            z=.092-j*.022;x=.050+j*.006
            pts=[Vector((sign*(x+.050*t),z-.032*t+.006*sin(t*pi))) for t in (0,.16,.33,.50,.66,.84,1)]
            tube('torso',[breast_surf(p)+Vector((0,-.0009,0)) for p in pts],bronze,.0007,6)
    # Narrow physical keel ridge along central sternum and lower cuirass point.
    tube('torso',[breast_surf(Vector((0,z)))+Vector((0,-.0010,0)) for z in (-.120,-.09,-.055,-.01,.037,.079,.118,.142)],silver,.002,8)
    # Imperial chest yoke. Narrow sweeping chevron visibly distinct from breast.
    frontal('upper engraved clavicle chevron','torso',[(-.154,.025),(-.11,.049),(-.06,.018),(0,-.002),(.06,.018),(.11,.049),(.154,.025),(.121,-.030),(0,-.065),(-.121,-.030)],(0,-.138,1.658),depth=.014,edge=.007,mat=engraved,patch=(745,251,810,280),orn=False)
    # Dorsal profile; cape covers center and remains attached to torso, but actual shoulder blades underlie it.
    frontal('dorsal scapular cuirass','torso',[(-.183,.14),(-.11,.17),(0,.21),(.11,.17),(.183,.14),(.171,-.04),(.125,-.13),(0,-.17),(-.125,-.13),(-.171,-.04)],(0,.105,1.46),normal=(0,1,0),depth=.036,edge=.008,mat=steel,orn=True)
    # Fitted oblique rib panels link front and rear cuirass with curved angular profile.
    for s in (-1,1):
        plate('cuirass fitted flank rib', 'torso',[(-.088,.126),(-.015,.151),(.081,.110),(.097,.035),(.066,-.078),(.028,-.145),(-.057,-.124),(-.087,-.04)],(s*.162,0,1.465),normal=(s,0,0),axis_u=(0,1,0),axis_v=(0,0,1),depth=.035,edge=.006,mat=engraved,orn=True)
        for j,z in enumerate((1.33,1.27,1.215)):
            plate('waist lateral lames '+str(j),'torso',[(-.085,.040),(.074,.036),(.076,-.025),(0,-.038),(-.079,-.023)],(s*(.133-.003*j),0,z),normal=(s,0,0),axis_u=(0,1,0),axis_v=(0,0,1),depth=.014,edge=.005,mat=art,orn=False,rivets=False)
    # Overlapping chevron abdominal defense. No wrapped cylinders.
    for j,(z,w) in enumerate([(1.339,.151),(1.279,.146),(1.219,.139)]):
        pts=[(-w,.042),(-w*.68,.041),(0,.012),(w*.68,.041),(w,.042),(w*.955,-.016),(0,-.048),(-w*.955,-.016)]
        frontal('waist articulated pointed lame '+str(j),'torso',pts,(0,-.108+0.005*j,z),depth=.023,edge=.006,mat=engraved,patch=(280,255,329,291),orn=False,rivets=False)
        frontal('rear articulated waist lame '+str(j),'torso',pts,(0,.10-0.005*j,z),normal=(0,1,0),depth=.012,edge=.005,mat=steel,orn=False,rivets=False)
    # Low gorget with thin sectional shaped plates, jaw remains human visible.
    for s in (-1,1):
        p=[(.018,-.047),(.082,-.032),(.100,.005),(.075,.056),(.03,.050),(.021,.006)]
        frontal('raised throat collar half '+str(s),'torso',sympoly(p,s),(0,-.075,1.725),depth=.014,edge=.005,mat=art,patch=(1253,354,1496,426),orn=False,rivets=False)
    anatomy('close neck-to-gorget quilted transition','torso',(0,.006,1.675),(0,.006,1.748),[(0,.073,.046,.052),(.45,.065,.042,.044),(1,.058,.039,.040)],cloth,n=24)
    # Side and back collar flared wing. Shaped angular sections instead of floating thick ring.
    frontal('rear high gorget','torso',[(-.080,-.030),(-.078,.028),(-.045,.054),(.045,.054),(.078,.028),(.080,-.030),(0,-.050)],(0,.063,1.73),normal=(0,1,0),depth=.006,edge=.004,mat=steel,rivets=False,orn=True)
    # Hard leather waist cinch. Rectangular cross-section and visible metal buckle.
    anatomy('waist broad leather belt','pelvis',(0,0,1.12),(0,0,1.179),[(0,.153,.105,.101),(.10,.156,.108,.104),(.9,.156,.108,.104),(1,.153,.105,.101)],leather,n=42)
    frontal('waist engraved belt buckle','pelvis',[(-.035,.025),(0,.034),(.035,.025),(.031,-.025),(0,-.034),(-.031,-.025)],(0,-.120,1.15),depth=.004,edge=.005,mat=art,patch=(357,324,412,360),orn=False,rivets=True)
    # Long narrow central scale-plate skirt hides groin, not a diaper. A separate dark hanging crotch of mail.
    frontal('pointed central cuirass skirting','pelvis',[(-.055,.12),(.055,.12),(.058,.039),(.032,-.09),(0,-.128),(-.032,-.09),(-.058,.039)],(0,-.129,.997),depth=.012,edge=.005,mat=art,patch=(761,399,786,450),orn=False)
    for s in (-1,1):
        # thighs hang independently from hip and retain visible leg separation
        hip=sidepoint(s,*JOINTS['hip']);knee=sidepoint(s,*JOINTS['knee']);ankle=sidepoint(s,*JOINTS['ankle'])
        sh=sidepoint(s,*JOINTS['shoulder']);el=sidepoint(s,*JOINTS['elbow']);wr=sidepoint(s,*JOINTS['wrist'])
        SD='L' if s==1 else 'R';UA='upper_arm.'+SD;FA='forearm.'+SD;HA='hand.'+SD;TH='thigh.'+SD;SH='shin.'+SD;FT='foot.'+SD
        # Visible fitted sleeve, dynamic anatomically varying bicep and forearm. Gap behind elbow remains cloth.
        anatomy('chain-backed close upper sleeve',UA,el,sh,[
           (0,.042,.043,.04),(.12,.044,.047,.041),(.35,.055,.057,.049),(.56,.065,.062,.055),
           (.73,.066,.057,.054),(.88,.059,.047,.05),(1,.052,.047,.047)],mailground,n=32,fold=.0015)
        anatomy('fitted vambrace liner',FA,wr,el,[(0,.037,.037,.033),(.13,.04,.041,.035),(.35,.051,.052,.042),(.6,.055,.055,.046),(.83,.053,.052,.046),(1,.039,.043,.039)],leather,n=30,fold=.001)
        # Shoulder masterplate has pointed inner crest and angular splayed exterior. True front and back depth.
        # Separate side shell runs along outer shoulder profile; no full cylindrical wrap or spherical caps.
        p=[(-.091,.086),(-.060,.119),(-.003,.105),(.055,.076),(.099,.018),(.104,-.057),(.061,-.073),(.011,-.039),(-.057,-.061),(-.075,-.021)]
        C=(s*.226,-.072,1.643)
        frontal('forged heraldic high pauldron crest',UA,sympoly(p,s),C,depth=.048,edge=.009,mat=emblem,patch=(170,130,274,193),orn=False,rim=True)
        frontal('rear heraldic shoulder wing',UA,sympoly(p,s),(s*.226,.072,1.643),normal=(0,1,0),depth=.046,edge=.007,mat=steel,orn=True,rivets=False)
        # Side cap with sloping surface tied to raised front crest and dorsal wing, angular edges.
        plate('shoulder lateral plate',UA,[(-.082,.067),(-.048,.085),(.044,.087),(.081,.044),(.082,-.047),(.021,-.073),(-.062,-.057)],(s*.291,0,1.634),normal=(s,0,0),axis_u=(0,1,0),axis_v=(0,0,1),depth=.025,edge=.005,mat=art,patch=(193,163,261,194),orn=False,rivets=False)
        # Precisely separate three long articulated flared lames on shoulder-outer bicep.
        for j in range(3):
            z=1.567-.053*j;x=s*(.250+.013*j);w=.075-.008*j
            p=[(-w,.036),(-w*.30,.05),(w*.54,.044),(w,.015),(w*.91,-.055),(w*.29,-.041),(-w*.73,-.024)]
            frontal('overlapping sloped shoulder lame %d'%j,UA,sympoly(p,s),(x,-.056+.005*j,z),depth=.026-.002*j,edge=.006,mat=art,patch=(178,194+12*j,250,223+12*j),orn=False,rivets=False)
            frontal('dorsal sloped shoulder lame %d'%j,UA,sympoly(p,s),(x,.057-.004*j,z),normal=(0,1,0),depth=.020-.002*j,edge=.005,mat=steel,orn=False,rivets=False)
            # narrow overlapping lateral lamella between fore/rear sections
            plate('sloped outer shoulder lame %d'%j,UA,[(-.060,.041),(.056,.034),(.061,-.024),(0,-.040),(-.056,-.027)],(s*(.302+.009*j),0,z+.004),normal=(s,0,0),axis_u=(0,1,0),depth=.011,edge=.005,mat=steel,orn=False,rivets=False)
        # Elbow poleyn-like couter, front angular point and wrap exterior.
        frontal('angular pointed couter elbow guard',FA,sympoly([(-.050,.044),(0,.067),(.054,.031),(.066,-.006),(.036,-.049),(0,-.062),(-.040,-.025)],s),(s*.309,-.066,1.345),depth=.021,edge=.006,mat=art,patch=(156,285,214,332),orn=False)
        plate('elbow lateral hinged wing',FA,[(-.035,.047),(0,.069),(.043,.029),(.047,-.025),(0,-.038),(-.037,-.013)],(s*.349,-.005,1.347),normal=(s,0,0),axis_u=(0,1,0),depth=.009,edge=.0045,mat=steel,orn=False)
        # Tapered forged forearm: visible flattened central ridge, not cylindrical bands.
        A=Vector(wr);B=Vector(el);mid=(A+B)/2;V=(B-A).normalized();U=Vector((1,0,0));U=(U-V*U.dot(V)).normalized()
        p=[(-.041,-.106),(.037,-.106),(.058,-.053),(.062,.060),(.038,.111),(-.040,.106),(-.058,.053),(-.054,-.048)]
        plate('long angular front vambrace',FA,sympoly(p,s),(mid.x,mid.y-.045,mid.z),axis_u=U,axis_v=V,depth=.036,edge=.007,mat=art,patch=(172,341,220,400),orn=False)
        plate('inner forearm splint',FA,sympoly([(-.035,-.104),(.036,-.104),(.051,.075),(.018,.099),(-.04,.077)],s),(mid.x,mid.y+.038,mid.z),normal=(0,1,0),axis_u=U,axis_v=V,depth=.012,edge=.004,mat=steel,orn=False)
        # Wrist fittings in two flat directional bevel pieces.
        frontal('wrist forged front cuff',HA,[(-.047,.030),(.046,.030),(.042,-.016),(0,-.031),(-.042,-.016)],(wr[0],wr[1]-.036,1.091),depth=.010,edge=.0045,mat=art,patch=(144,405,197,432),orn=False,rivets=False)
        # Anatomical hand: 4 individual digits with knuckles, curvature and length hierarchy.
        hx=s*.365;hy=-.051;hz=1.036
        hand_fit(s,SD,hx,hy)
        frontal('angular metacarpal gauntlet',HA,[(-.036,.04),(.036,.04),(.043,-.005),(.029,-.043),(-.028,-.043),(-.043,-.006)],(hx,hy-.032,hz),depth=.009,edge=.0035,mat=art,orn=False,rivets=False)
        # Thigh/quadriceps and lower leg shape (independent knee/calf and ankle). Slim, no barrel armor.
        # Source anatomy maps separate thigh and shin. Preserve quad/calf taper and real knee profile.
        def thigh_sel(p):return s*p.x>.12 and -4.55<p.y<-.65
        def thigh_x(p):
            t=max(0,min(1,(p.y+4.55)/3.90));source_center=1.62-.35*t
            return Vector((s*(.129-.008*t+(s*p.x-source_center)*.101),-(p.z-.25)*.105,.603+.482*t))
        skin_piece('CC0 human anatomical thigh breeches',TH,thigh_sel,thigh_x,cloth)
        def shin_sel(p):return s*p.x>.85 and -7.35<p.y<-4.10
        def shin_x(p):
            t=max(0,min(1,(p.y+7.35)/3.25));source_center=2.24-.62*t
            return Vector((s*(.139-.010*t+(s*p.x-source_center)*.115),-(p.z-.16)*.095,.123+.493*t))
        skin_piece('CC0 human anatomical calf and ankle liner',SH,shin_sel,shin_x,leather)
        # Three pointed tassets, overlapped angular slabs close on thigh; asymmetry in length.
        for j in range(3):
            z=1.048-j*.083;x=s*(.138+.004*j);w=.097-j*.007
            p=[(-w*.79,.043),(w*.49,.064),(w,.021),(w*.92,-.051),(w*.21,-.096),(-w*.77,-.058)]
            frontal('pointed tasset fauld '+str(j),TH,sympoly(p,s),(x,-.095-.002*j,z),depth=.018,edge=.006,mat=art,patch=(285,450+j*16,366,499+j*16),orn=True)
            # flank panel at side profile protects lateral thigh; angled and narrower.
            plate('side overlapping tasset '+str(j),TH,[(-.065,.045),(.045,.062),(.066,.018),(.042,-.052),(-.014,-.080),(-.060,-.040)],(s*(.205-j*.004),-.006,z),normal=(s,0,0),axis_u=(0,1,0),depth=.009,edge=.005,mat=steel,orn=False,rivets=False)
        # Narrow lower cuisse with shape that follows thigh, vertically pointed articulated.
        frontal('lower thigh splinted cuisse',TH,sympoly([(-.058,.092),(.014,.117),(.063,.07),(.052,-.076),(0,-.109),(-.05,-.074)],s),(s*.128,-.087,.752),depth=.027,edge=.006,mat=art,patch=(244,532,318,572),orn=False)
        # Angular articulated knee shield with a longitudinal ridged crest and wings.
        frontal('forged poleyn pointed kneecap',SH,sympoly([(-.061,.074),(-.028,.096),(0,.106),(.038,.090),(.066,.054),(.072,-.020),(.029,-.073),(0,-.102),(-.052,-.062),(-.068,-.018)],s),(s*.129,-.092,.605),depth=.036,edge=.007,mat=art,patch=(244,573,328,642),orn=True,rivets=True)
        plate('knee lateral articulated wing',SH,[(-.055,.049),(.04,.068),(.07,.026),(.065,-.036),(.006,-.055),(-.048,-.023)],(s*.18,-.015,.604),normal=(s,0,0),axis_u=(0,1,0),depth=.013,edge=.006,mat=steel,orn=True)
        # Elongated apex greave follows calf taper. Edges and central keel are part of actual geometry.
        p=[(-.034,-.218),(.025,-.218),(.031,-.146),(.043,-.073),(.064,.022),(.065,.104),(.043,.170),(0,.200),(-.039,.176),(-.049,.09),(-.044,.004),(-.034,-.094)]
        frontal('long sculpted tapered greave',SH,sympoly(p,s),(s*.138,-.059,.369),depth=.043,edge=.008,mat=art,patch=(212,696,264,848),orn=True)
        # Lateral anatomical shell shaped to the flare of calf and narrower ankle.
        for side in (-1,1):
            C=(s*.138+side*.037,-.005,.365)
            plate('tapered lateral calf shell',SH,[(-.052,-.211),(.037,-.205),(.049,-.111),(.065,.015),(.072,.112),(.039,.180),(-.024,.188),(-.049,.125),(-.049,-.01)],C,normal=(side,0,0),axis_u=(0,1,0),axis_v=(0,0,1),depth=.027,edge=.008,mat=art,orn=False,rivets=False)
        # Rear and lateral heel guards follow muscle, reveal ankle and boot.
        frontal('rear greave splint',SH,sympoly([(-.038,-.185),(.038,-.185),(.059,.015),(.068,.136),(.004,.16),(-.052,.128),(-.058,.025)],s),(s*.139,.051,.350),normal=(0,1,0),depth=.013,edge=.005,mat=steel,orn=False)
        # Real foot shape: custom boot profile, toe extends naturally forward and narrows.
        cx=s*.138
        foot_fit(s,SD,cx)
        # A real closed slim sabaton shell uses shaped transverse foot sections, not a toe ball.
        # Hard steel cap extends over pointed tip, top and both side faces. Heel/instep width follows the actual foot.
        # Rows: posterior heel through narrow pointed toe; sole is roughly planar and trim is a thin dark strip only.
        rows=[(.061,.033,.052,.010),(.047,.043,.077,.006),(.011,.046,.095,.005),(-.026,.051,.099,.004),(-.071,.054,.078,.004),(-.114,.052,.065,.004),(-.163,.045,.053,.005),(-.198,.030,.041,.007),(-.219,.012,.028,.013),(-.228,.004,.019,.016)]
        vv=[];ff=[];mi=[];uv=[]
        # loop from sole-inner around metal side/upper to sole-outer: sharp flat sole, triangular crest.
        for j,(y,w,top,btm) in enumerate(rows):
            b=btm;z=top
            pts=[(-.84*w,b),(-w,b+.008),(-w,b+.024),(-.80*w,z*.88),(-.46*w,z*.98),(0,z+.003),(.46*w,z*.98),(.80*w,z*.88),(w,b+.024),(w,b+.008),(.84*w,b),(0,b)]
            for k,(x,zz) in enumerate(pts):
                vv.append((cx+x,y,zz));uv.append((k/len(pts),j/(len(rows)-1)))
        for j in range(len(rows)-1):
            for k in range(12):
                ff.append((j*12+k,j*12+(k+1)%12,(j+1)*12+(k+1)%12,(j+1)*12+k))
                mi.append(1 if k in (0,10,11) else 0)
        ff.append(tuple(range(11,-1,-1)));mi.append(0);ff.append(tuple((len(rows)-1)*12+k for k in range(12)));mi.append(0)
        sab=obj('closed forged full steel tapered sabaton',FT,vv,ff,[art,dark],uv,mi,[i%12 in (2,3,4,5,6,7) for i in range(len(ff))])
        import bmesh
        bm=bmesh.new();bm.from_mesh(sab.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(sab.data);bm.free()
        # Pointed closure bridge and two small physical instep plates, aligned on the shell.
        for j in range(2):
            y=-.036+j*.043;w=.043-j*.003;z=.099+.012*j
            pts=[(-w,-.022),(-w*.85,.024),(0,.034),(w*.85,.024),(w,-.022),(0,-.028)]
            plate('hinged forged instep transition '+str(j),FT,pts,(cx,y,z),normal=(0,0,1),axis_u=(1,0,0),axis_v=(0,-1,0),depth=.008,edge=.0055,mat=art,orn=False,rivets=False)
        # Narrow ankle cuff fills gap between greave and foot at ankle joint, no full wide cylinder.
        frontal('ankle tongue front articulated',FT,[(-.037,.028),(.033,.030),(.035,-.024),(0,-.032),(-.033,-.024)],(cx,-.038,.132),depth=.007,edge=.004,mat=art,orn=False,rivets=False)
        # Chainmail under-joints: little actual interlocking ring silhouettes not painted circles.
        def ring_at(c,u,v,r=.0039,t=.0012):
            c=Vector(c);u=Vector(u).normalized();v=Vector(v).normalized();W=u.cross(v).normalized();V=[];F=[];N=8;M=4
            for a in range(N):
                R=u*cos(a*2*pi/N)+v*sin(a*2*pi/N)
                for b in range(M):
                    q=c+R*(r+t*cos(b*2*pi/M))+W*t*sin(b*2*pi/M);V.append(tuple(q))
            for a in range(N):
                for b in range(M):F.append((a*M+b,a*M+(b+1)%M,((a+1)%N)*M+(b+1)%M,((a+1)%N)*M+b))
            add_batch(UA,mail,V,F)
        # Cover exposed biceps front and side below shoulder before elbow. Ring tilt alternates.
        A,B,u,v,w=basis(el,sh)
        for j in range(14):
            t=.10+j*.029;c=A+(B-A)*t
            rr=.046+.014*t
            for k in range(19):
                a=-.3*pi+k*(1.50*pi/18)+(j%2)*.035
                radial=(u*cos(a)+v*sin(a));tangent=(-u*sin(a)+v*cos(a))
                pos=c+radial*rr
                vv=(w+radial*(.48 if (k+j)%2 else -.48)).normalized()
                ring_at(pos,tangent,vv,r=.0043,t=.0009)
    # Central chainmail strip on lower fauld front between leg plates, real interlinked rows.
    def mail_ring(seg,c,u,v,r=.0044,t=.0010):
        c=Vector(c);u=Vector(u).normalized();v=Vector(v).normalized();W=u.cross(v).normalized();V=[];F=[];N=8;M=4
        for a in range(N):
            R=u*cos(a*2*pi/N)+v*sin(a*2*pi/N)
            for b in range(M):
                V.append(tuple(c+R*(r+t*cos(b*2*pi/M))+W*t*sin(b*2*pi/M)))
        for a in range(N):
            for b in range(M):F.append((a*M+b,a*M+(b+1)%M,((a+1)%N)*M+(b+1)%M,((a+1)%N)*M+b))
        add_batch(seg,mail,V,F)
    for j in range(32):
        z=1.066-j*.0074;w=.063-(j/32)*.020
        for k in range(-int(w/.009),int(w/.009)+1):
            x=k*.0087+(j%2)*.0043; y=-.123-.012*cos((x/w)*pi*.7)+.004*sin(j*.27+x*54)
            mail_ring('pelvis',(x,y,z),(1,0,0),(0,.47*(-1)**(j+k),1))
    # Fine wear and rivet batches consolidated as real physically attached geometry.
    for (seg,name),(V,F) in batch.items():
        obj('merged detail '+name,seg,V,F,[bpy.data.materials[name]],None)
    bpy.context.view_layer.update()
    return list(set(bpy.data.objects)-before)
