"""PRAETOR VANE — original hard-surface character by Blender mesh modelling.
Blender 4.3: blender -b -t 3 -P art-tools/roster/praetor.py
Catalogue joint objects are zero-origin; their children are baked in joint-local metres.
Input drawing convention is Three x,y,z (forward +z); Blender mapping x,-z,y.
"""
import bpy, bmesh, math, pathlib, mathutils, json
from mathutils import Vector
from math import pi, sin, cos, atan2
R=pathlib.Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def B(a):
    x,y,z=a
    return Vector((x,-z,y))
def mat(name,color,metal,rough,coat=0,light=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    p.inputs['Coat Weight'].default_value=coat
    p.inputs['Coat Roughness'].default_value=.31
    if light:
        p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=light
    return m
M={
'p':mat('Praetor｜oxblood vitreous enamel',(0.188,.018,.041),.29,.32,.35),
's':mat('Praetor｜blue-grey glazed ceramic',(.148,.216,.292),.22,.37,.24),
'm':mat('Praetor｜titanium load frame',(.274,.326,.37),.71,.39),
'd':mat('Praetor｜graphite chamber and bellows',(.024,.045,.054),.39,.57),
'e':mat('Praetor｜cyan inspection optic',(.026,.68,.80),.18,.31,0,1.58),
'i':mat('Praetor｜aged ivory witness mark',(.54,.51,.39),.29,.48),
'b':mat('Praetor｜bronze terminals',(.47,.242,.069),.65,.39),
}
NAMES=['hips','torso','head']+[q+'_'+s for s in 'LR' for q in ['shoulder','elbow','thigh','knee','ankle','hand']]
E={}; bins={}
for name in NAMES:
    o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);E[name]=o
def mesh(name,vs,fs,k=None,shade=False):
    d=bpy.data.meshes.new(name);d.from_pydata([B(v) for v in vs],[],fs);d.validate();d.update()
    bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(d);bm.free()
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o)
    if k:o.data.materials.append(M[k])
    if shade:
        for f in d.polygons:f.use_smooth=True
    return o
def stash(j,k,o):
    o.parent=E[j];bins.setdefault((j,k),[]).append(o);return o
def bevel(o,z):
    if z:
        m=o.modifiers.new('CNC edge bevel','BEVEL');m.width=z;m.segments=2 if z>=.006 else 1;m.limit_method='ANGLE'
    return o
def cut(o,c):
    m=o.modifiers.new('Machined through-port','BOOLEAN');m.operation='DIFFERENCE';m.solver='EXACT';m.object=c
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(c,do_unlink=True)
def profile2(cx,cz,w,d):
    # Flat shoulder shelf, corners chamfered, wider front across the shoulder.
    return [(cx+x*w,cz+z*d) for x,z in ((-.29,-.50),(.29,-.50),(.50,-.24),(.51,.23),(.29,.50),(-.29,.50),(-.51,.23),(-.50,-.24))]
def chassis(j,k,name,stations,z=.008,ports=()):
    # Section sweep in Y. Each station gives y,x,z,width,thickness: offset stations make
    # actual asymmetric positive depth and wedge faces instead of a uniform extrusion.
    vs=[(x,y,d) for y,cx,cz,w,t in stations for x,d in profile2(cx,cz,w,t)]
    n=len(stations);fs=[tuple(range(7,-1,-1))]
    for i in range(n-1):
        q=i*8
        for m in range(8):u=(m+1)%8;fs.append((q+m,q+u,q+8+u,q+8+m))
    fs.append(tuple((n-1)*8+u for u in range(8)))
    o=mesh(name,vs,fs,k)
    for p,d in ports:cut(o,rawbox('Through-port tool',p,d))
    return stash(j,k,bevel(o,z))
def rawbox(name,p,d,angle=0):
    x,y,z=p;a,b,c=[v*.5 for v in d]
    corners=[]
    for zz in (-c,c):
        for xx,yy in [(-a,-b),(a,-b),(a,b),(-a,b)]:
            corners.append((x+xx*cos(angle)-yy*sin(angle),y+xx*sin(angle)+yy*cos(angle),z+zz))
    return mesh(name,corners,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def plate(j,k,name,p,d,angle=0,b=.003):
    o=rawbox(name,p,d,angle);o.data.materials.append(M[k]);return stash(j,k,bevel(o,b))
def disc(j,k,name,p,axis,r0,r1,h,n=12,inner=0):
    v=Vector(axis).normalized();a=v.cross(Vector((1,0,0)))
    if a.length<.001:a=v.cross(Vector((0,1,0)))
    a.normalize();b=v.cross(a).normalized();q=Vector(p)
    rings=[(-h*.5,r0),(h*.5,r1)]
    if inner:rings.extend([(h*.5,inner),(-h*.5,inner)])
    vs=[tuple(q+v*t+(a*cos(i*2*pi/n)+b*sin(i*2*pi/n))*r) for t,r in rings for i in range(n)]
    fs=[]
    for q0 in range(len(rings) if inner else 1):
        q1=(q0+1)%len(rings)
        fs.extend((q0*n+i,q0*n+(i+1)%n,q1*n+(i+1)%n,q1*n+i) for i in range(n))
    if not inner:fs.extend([tuple(range(n-1,-1,-1)),tuple(range(n,2*n))])
    return stash(j,k,mesh(name,vs,fs,k))
def bar(j,k,name,a,b,r,rb=None,n=9):
    A,Ba=Vector(a),Vector(b);return disc(j,k,name,(A+Ba)*.5,Ba-A,r,rb or r,(Ba-A).length,n)
def tube(j,k,name,pts,r,n=7):
    vs=[]
    for i,pt in enumerate(pts):
        d=(Vector(pts[min(len(pts)-1,i+1)])-Vector(pts[max(0,i-1)])).normalized()
        o=Vector(pt);a=d.cross(Vector((1,0,0)))
        if a.length<.001:a=d.cross(Vector((0,0,1)))
        a.normalize();b=d.cross(a)
        vs.extend(tuple(o+r*(a*cos(2*pi*k/n)+b*sin(2*pi*k/n))) for k in range(n))
    fs=[tuple(range(n-1,-1,-1))]
    for q in range(len(pts)-1):
        fs.extend((q*n+k,q*n+(k+1)%n,(q+1)*n+(k+1)%n,(q+1)*n+k) for k in range(n))
    fs.append(tuple((len(pts)-1)*n+k for k in range(n)))
    return stash(j,k,mesh(name,vs,fs,k,True))
def forged_face(j,k,name,points,thickness=.017):
    # Faceted forged applique cut around hard points and retained by the armor below.
    n=len(points)
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return stash(j,k,bevel(mesh(name,[(x,y,z-thickness) for x,y,z in points]+points,faces,k),.004))
def pin(j,x,y,z,s=.010,axis=(0,0,1)):
    ax=Vector(axis);p=Vector((x,y,z))
    disc(j,'d','Undercut socket',p,ax,s*1.2,s*1.2,.010,8)
    disc(j,'m','Captive hex fastener',p+ax*.006,ax,s*.9,s*.78,.010,6)
def hinge(j,p,dim,axis=(1,0,0)):
    a=Vector(axis);p=Vector(p)
    disc(j,'d','Sealed flexure',p,a,dim,dim,dim*1.48,16)
    disc(j,'m','Hollow cross-roller bearing',p+a*dim*.76,a,dim*.91,dim*.75,dim*.31,16,dim*.43)
    disc(j,'s','Locking inner race',p+a*dim*.94,a,dim*.47,dim*.42,dim*.16,12,dim*.28)
    pin(j,*(p+a*dim),dim*.21,a)
def ribs(j,x,y,z,s,n=5,spacing=.024):
    for i in range(n):
        plate(j,'m','Rolled heat exchanger fin',(x+i*.003*s,y+(i-(n-1)*.5)*spacing,z),(.113-.002*i,.010,.048),s*.17,.002)
def chevron(j,k,x,y,z,s=1):
    for i in range(2):
        plate(j,k,'Ceramic witness stripe',(x,y+i*.018,z),(.065,.007,.010),.32*s,.001)

# Pelvic yoke and thrust fork: rear braces feed two external hydraulic feed lines.
chassis('hips','d','Hip drive cartridge',[(-.095,0,0,.325,.21),(-.035,0,-.004,.398,.25),(.082,0,0,.421,.265),(.152,0,-.012,.305,.202)])
chassis('hips','s','Slab keel coupling',[(-.10,0,.075,.14,.165),(-.02,0,.097,.234,.175),(.084,0,.123,.270,.119)],.011)
chassis('hips','m','Rear thrust fork',[(-.066,0,-.112,.214,.116),(.039,0,-.139,.335,.132),(.103,0,-.107,.310,.143)])
for s in (-1,1):
    hinge('hips',(s*.236,-.035,0),.078,(s,0,0))
    tube('hips','b','Braided pelvic feed',[(s*.080,.134,-.142),(s*.133,.095,-.211),(s*.19,.031,-.186),(s*.216,-.018,-.074)],.017)
    chassis('hips','p','Asymmetric split hip splint',[(-.098,s*.204,.019,.069,.119),(-.025,s*.221,.020,.102,.173),(.075,s*.208,.038,.090,.193)],.008)

# Axial yoke and chest: broad top crown with narrow waist, inverted triangular torso,
# paired longitudinal fore/aft load paths with mandatory continuity across each foot.
chassis('torso','d','Magnesium central body',[(.031,0,0,.224,.222),(.184,0,-.027,.306,.252),(.411,0,0,.508,.277),(.543,0,0,.542,.284),(.610,0,-.016,.428,.230)],.014)
chassis('torso','m','Chest shoulder load-truss',[(.272,0,.002,.244,.282),(.403,0,.016,.524,.337),(.532,0,.031,.604,.316),(.595,0,-.023,.492,.251)],.018)
chassis('torso','d','Dorsal heat exchange chassis',[(.091,0,-.117,.146,.179),(.277,0,-.156,.232,.205),(.499,0,-.165,.307,.213),(.571,0,-.149,.246,.143)],.015)
for s in (-1,1):
    # Two machined slots in both chest castings. Blackened inner wall with room
    # for a climate-control rack, not printed squares pretending to be openings.
    chassis('torso','s','Ported upper ceramic cuirass',[(.271,s*.126,.148,.145,.179),(.366,s*.165,.177,.233,.186),(.495,s*.179,.183,.253,.208),(.541,s*.188,.129,.226,.159),(.571,s*.177,.106,.168,.130)],.018,
            ports=(((s*.180,.429,.211),(.050,.105,.255)),((s*.238,.440,.218),(.036,.073,.224))))
    # Large broken chevron: enameled outer shoulder plate and pale inner face
    # run around the machined air ports without extending the rig envelope.
    forged_face('torso','p','Oxblood gusset',[(s*.209,.523,.225),(s*.286,.507,.211),(s*.299,.456,.210),(s*.266,.410,.216),(s*.243,.454,.237)],.024)
    forged_face('torso','i','Ceramic load-spreading breastplate',[(s*.050,.453,.249),(s*.068,.510,.245),(s*.131,.504,.269),(s*.153,.468,.277),(s*.111,.416,.263)],.037)
    forged_face('torso','p','V-shaped lower breast yoke',[(s*.082,.350,.252),(s*.119,.330,.251),(s*.164,.329,.257),(s*.214,.355,.266),(s*.204,.376,.274),(s*.143,.361,.270),(s*.108,.384,.254)],.024)
    ribs('torso',s*.182,.431,.229,s,3,.021)
    pin('torso',s*.099,.506,.250,.012);pin('torso',s*.257,.490,.219,.011)
    chassis('torso','s','Swept abdominal louver',[(.095,s*.096,.117,.076,.102),(.142,s*.122,.132,.135,.115),(.242,s*.160,.138,.171,.157),(.283,s*.165,.123,.133,.136)],.009)
    tube('torso','m','Longitudinal rear torque spar',[(s*.109,.079,-.102),(s*.130,.211,-.158),(s*.198,.329,-.135),(s*.278,.477,-.128),(s*.323,.538,-.051)],.043,9)
    tube('torso','b','Flexible axial service loop',[(s*.086,.085,-.159),(s*.168,.176,-.235),(s*.226,.279,-.200),(s*.214,.383,-.174)],.013)
    # Staggered burgundy fairing frames the exposed large rear cooling slot.
    chassis('torso','p' if s<0 else 's','Split-back cooling shroud',[(.308,s*.155,-.170,.122,.100),(.371,s*.211,-.191,.157,.127),(.498,s*.234,-.203,.152,.135),(.557,s*.215,-.170,.112,.111)],.011,
            ports=(((s*.206,.442,-.221),(.065,.099,.230)),))
    ribs('torso',s*.206,.438,-.244,s,4,.022)
    chevron('torso','i' if s<0 else 'b',s*.242,.527,-.233,s)
    for y,x,z in [(.348,.170,-.224),(.508,.270,-.232)]:pin('torso',s*x,y,z,.010,(0,0,-1))
    bar('torso','m','Clavicle rod',(s*.218,.500,0),(s*.366,.528,.003),.058,.045)
    bar('torso','d','Lumbar suspension spring',(s*.075,.074,-.105),(s*.120,.263,-.132),.036,.029)
# Split elongated spine has visible metal nodes and cyan windows in rear sightline.
for i in range(6):
    y=.167+i*.062;zr=-.238-i*.003
    chassis('torso','m','Articulated axial spine stave',[(y-.023,0,zr,.099,.065),(y+.012,0,zr-.004,.141,.077),(y+.025,0,zr,.100,.069)],.006)
    if i in (1,3,4):
        plate('torso','e','Axial status window',(0,y+.006,zr-.044),(.065,.012,.008),0,.002)
disc('torso','d','Load neck cuff',(0,.626,0),(0,1,0),.108,.088,.111,16)
disc('torso','m','Neck output bearing',(0,.673,0),(0,1,0),.096,.088,.037,16,.063)
disc('torso','m','Chest iris mount',(0,.419,.247),(0,0,1),.079,.074,.053,12,.041)
disc('torso','e','Translucent chest inspection glass',(0,.419,.271),(0,0,1),.037,.034,.010,10)

# Forged command crest: contrasting cheek rails, collar grades and chest lattice.
for s in (-1,1):
    chassis('torso','i','Field-command laminated yoke',[(.472,s*.253,.223,.094,.034),(.529,s*.230,.204,.140,.043),(.559,s*.188,.169,.118,.038)],.007)
    chassis('torso','m','Angular lamellar midriff rail',[(.175,s*.135,.193,.061,.032),(.208,s*.168,.203,.089,.036),(.254,s*.174,.196,.077,.038)],.006)
    plate('torso','b','Bronze coolant node',(s*.098,.320,.227),(.045,.057,.022),s*.28,.004)
    for i in range(3):
        plate('torso','i','Inlaid service grade',(s*(.159+i*.026),.269+i*.014,.216),(.019,.011,.013),s*.22,.002)

# Slanted visor helmet with blue undercut visor and throat armour, roof does
# not read as domed steel or the old crown. Brow overhang shields the light.
disc('head','d','Cervical yaw kingpin through helmet and neck cuff',(0,.010,-.005),(0,1,0),.064,.070,.117,14)
disc('head','m','Cervical rear throat collar',(0,.048,-.021),(0,1,0),.079,.068,.070,14,.047)
for s in (-1,1):
    bar('head','m','Cervical paired sweep link',(s*.037,-.029,-.040),(s*.075,.089,-.052),.018,.016)
chassis('head','d','Full helmet black polymer under-shell',[(.059,0,.016,.166,.204),(.137,0,-.004,.247,.255),(.250,0,-.010,.257,.250),(.287,0,-.025,.181,.222)],.016)
chassis('head','s','Swept visor hood',[ (.185,0,.027,.253,.328),(.224,0,.015,.274,.316),(.288,0,-.019,.220,.277),(.323,0,-.045,.132,.220),(.348,0,-.091,.087,.122)],.014)
chassis('head','m','Pointed plated mandible',[(.052,0,.091,.076,.137),(.084,0,.113,.171,.158),(.127,0,.091,.233,.173),(.158,0,.078,.226,.148)],.008)
for s in (-1,1):
    forged_face('head','d','Deep split visor sill',[(s*.016,.156,.179),(s*.101,.163,.165),(s*.122,.191,.143),(s*.082,.213,.160),(s*.019,.194,.178)],.029)
    forged_face('head','e','Tapered cyan optic behind brow',[(s*.015,.174,.182),(s*.084,.178,.169),(s*.103,.190,.159),(s*.022,.190,.176)],.007)
    forged_face('head','p','Sheltering enameled brow',[(s*.009,.195,.189),(s*.065,.196,.190),(s*.117,.208,.159),(s*.099,.237,.158),(s*.023,.232,.181)],.024)
    forged_face('head','i','Ceramic cheek respirator',[(s*.015,.077,.180),(s*.071,.089,.188),(s*.101,.134,.172),(s*.056,.150,.181),(s*.011,.128,.189)],.025)
    for i in range(3):
        plate('head','d','Respirator air slot',(s*(.029+i*.014),.113+i*.005,.189-i*.002),(.006,.021,.010),s*-.46,.001)
    chassis('head','s','Atmospheric side cheek',[(.085,s*.092,.040,.057,.174),(.124,s*.116,.012,.095,.240),(.196,s*.127,-.034,.105,.224),(.237,s*.103,-.062,.087,.167)],.009)
    hinge('head',(s*.132,.172,-.047),.046,(s,0,0))
    plate('head','m','Lower face baffle',(s*.066,.106,.176),(.053,.017,.016),-s*.23,.004)
    tube('head','d','Exposed rear conduit',[(s*.085,.239,-.139),(s*.098,.202,-.174),(s*.082,.144,-.162),(s*.055,.101,-.082)],.012)
chassis('head','i','Split ceramic crest',[(.224,0,.157,.063,.024),(.265,0,.127,.079,.029),(.299,0,.086,.060,.030),(.328,0,.016,.035,.024)],.005)
for s in (-1,1):
    chassis('head','b','Tapered cheek rail',[(.103,s*.119,.108,.038,.067),(.145,s*.138,.097,.037,.081),(.210,s*.129,.079,.033,.073)],.004)

for s,side in [(-1,'L'),(1,'R')]:
    sh,el,th,kn,an=[q+'_'+side for q in ('shoulder','elbow','thigh','knee','ankle')]
    hinge(sh,(s*.012,-.032,0),.105,(s,0,0))
    # Low imperial fauld/spaulder, legible straight descending shoulder slope
    # instead of circular pads, with two asymmetric alloy brackets feeding the hinge.
    chassis(sh,'s' if s<0 else 'p','Canted cathedral spaulder',[
        (-.104,s*.114,-.030,.190,.255),(-.017,s*.105,-.014,.257,.298),
        (.052,s*.064,.003,.217,.280),(.096,s*.024,-.007,.127,.244)],.013,
        ports=(((s*.095,-.038,-.041),(.064,.059,.34)),))
    forged_face(sh,'i' if s<0 else 'm','Split front collar laminate',[(s*.042,.065,.123),(s*.103,.045,.14),(s*.178,.015,.125),(s*.207,-.029,.098),(s*.142,-.014,.138),(s*.084,.002,.140)],.024)
    forged_face(sh,'d','Front floating strap gasket',[(s*.074,-.021,.129),(s*.157,-.037,.139),(s*.211,-.065,.096),(s*.192,-.084,.096),(s*.140,-.068,.133),(s*.074,-.049,.128)],.021)
    forged_face(sh,'b' if s<0 else 'i','Overscaled shoulder rank slash',[(s*.105,.026,.135),(s*.131,.018,.138),(s*.159,-.018,.144),(s*.132,-.021,.144)],.015)
    chassis(sh,'m','Separate back spaulder edge',
        [(-.100,s*.119,-.123,.141,.077),(-.071,s*.135,-.135,.187,.105),(-.010,s*.086,-.138,.172,.106)],.009)
    chevron(sh,'i',s*.056,.002,-.168,s)
    ribs(sh,s*.101,-.036,-.129,s,2,.018)
    chassis(sh,'m','Upper-arm structural package',[
        (-.276,s*.037,0,.108,.120),(-.188,s*.061,-.015,.152,.172),(-.094,s*.045,0,.135,.135),(-.045,s*.021,-.004,.139,.133)],.009)
    tube(sh,'b','Shoulder service feed',[(s*.038,-.056,-.078),(s*.111,-.129,-.099),(s*.106,-.201,-.084),(s*.064,-.276,-.045)],.013)
    for z in (-.062,.059):bar(sh,'d','Side load rod',(s*.042,-.095,z),(s*.057,-.292,z*.83),.027,.023)
    hinge(el,(s*.012,-.008,0),.076,(s,0,0))
    chassis(el,'p' if s<0 else 's','Variable-section hinged access bracer',[
        (-.297,s*.019,.013,.112,.108),(-.252,s*.027,.019,.168,.160),
        (-.163,s*.025,.034,.205,.173),(-.082,s*.012,.021,.172,.141),(-.054,0,.004,.121,.105)],.010,
        ports=(((s*.02,-.180,.021),(.069,.075,.220)),))
    for z in (-.062,.058):bar(el,'m','Serviceable forearm actuator',(s*.059,-.077,z),(s*.059,-.277,z*.70),.028,.019)
    ribs(el,s*.016,-.182,-.059,s,3,.018)
    chevron(el,'i',s*.050,-.112,.111,s)
    pin(el,-s*.066,-.156,-.082,.012,(0,0,-1))
    disc(el,'m','Wrist shaft',(0,-.289,0),(0,1,0),.053,.055,.040,13)
    # Offline rigid-weight hand pilot: preserve the exact original mesh shapes
    # and UVs, but route palm/digits to separate hand material buckets.
    # This coarse one-bone-per-digit articulation is not final finger anatomy.
    hand='hand_'+side
    palm=chassis(hand,'d','Articulated palm',[
        (-.372,0,.027,.109,.094),(-.341,0,.002,.135,.102),(-.304,0,.008,.102,.102)],.006)
    palm['pilot_bone']='wrist_'+side
    for i in range(4):
        x=(i-1.5)*.028;a=-.376+abs(i-1.5)*.004
        phalanx=bar(hand,'m','Finger phalanx',(x,a,.061),(x,a-.048,.046),.014,.012,7)
        hinge_mesh=disc(hand,'d','Finger hinge',(x,a-.023,.065),(1,0,0),.015,.014,.020,8)
        phalanx['pilot_bone']=hinge_mesh['pilot_bone']='finger_'+side+'_'+str(i)
    thumb=tube(hand,'m','Opposed thumb',[(-s*.047,-.327,.028),(-s*.077,-.348,.065),(-s*.065,-.381,.079)],.014)
    thumb['pilot_bone']='thumb_'+side
    # Wide hip fork / recessed inner compressor / paired rods with floating knee.
    chassis(th,'d','Thigh pressure housing',[(-.364,0,-.008,.137,.133),(-.291,s*.016,-.003,.176,.165),(-.135,s*.013,.002,.213,.209),(-.061,0,.006,.192,.176)],.010)
    chassis(th,'p' if s>0 else 's','Outer thigh ceramic boot',[(-.319,s*.029,.035,.138,.161),(-.267,s*.041,.055,.178,.191),(-.132,s*.029,.060,.201,.214),(-.071,s*.016,.040,.159,.191)],.013)
    chassis(th,'m','Lower rear clevis bracket',[(-.385,s*.016,-.052,.120,.133),(-.302,s*.029,-.058,.193,.118),(-.225,s*.048,-.074,.182,.119),(-.198,s*.043,-.059,.135,.109)],.010)
    for x in (s*.049,-s*.046):
        bar(th,'m','Exposed femoral piston rod',(x,-.244,-.092),(x,-.401,-.021),.023,.018)
        bar(th,'d','Femoral piston cylinder',(x,-.217,-.088),(x,-.327,-.060),.033,.027)
    chevron(th,'i',s*.042,-.198,.174,s)
    hinge(kn,(s*.087,.002,0),.095,(s,0,0))
    chassis(kn,'d','Tibia cartridge',[(-.374,0,0,.127,.131),(-.296,s*.016,.006,.148,.165),(-.155,s*.022,.019,.198,.209),(-.071,s*.005,.008,.165,.169)],.011)
    chassis(kn,'p' if s<0 else 's','Long shielded front tibia',[(-.344,s*.016,.038,.142,.137),(-.265,s*.016,.084,.173,.158),(-.106,s*.035,.090,.224,.205),(-.038,s*.012,.060,.200,.158)],.014)
    chassis(kn,'m','Working calf heat sink',[(-.301,s*.016,-.059,.113,.110),(-.223,s*.015,-.078,.191,.126),(-.113,s*.011,-.093,.180,.126),(-.066,s*.013,-.071,.125,.108)],.009,ports=(((s*.016,-.170,-.138),(.086,.100,.165)),))
    ribs(kn,s*.016,-.173,-.134,s,4,.020)
    bar(kn,'m','Calf return shaft',(-s*.074,-.061,-.015),(-s*.058,-.377,-.042),.017,.021)
    tube(kn,'b','Calf servo wiring',[(s*.089,-.073,-.054),(s*.112,-.171,-.081),(s*.099,-.244,-.089),(s*.059,-.353,-.053)],.011)
    plate(kn,'e','Calf charge window',(0,-.264,-.135),(.063,.014,.012),0,.003)
    hinge(an,(s*.034,-.014,0),.066,(s,0,0))
    # Outsole surface stays at y=-.163 exactly, with the existing heel and toe envelope.
    chassis(an,'d','Floating lug outsole',[(-.163,0,.050,.221,.350),(-.124,0,.048,.243,.380),(-.096,0,.043,.244,.389)],.001)
    chassis(an,'m','Foot load saddle',[(-.115,0,.037,.218,.367),(-.080,0,.068,.217,.319),(-.043,0,.082,.194,.222),(.011,0,.049,.145,.178)],.013)
    chassis(an,'s','Ceramic toe cap',[(-.105,0,.147,.229,.178),(-.079,0,.150,.207,.153),(-.045,0,.131,.157,.124)],.009)
    for x in (-.068,.068):
        plate(an,'d','Toe traction split',(x,-.124,.190),(.019,.021,.073),x*.8,.002)
    pin(an,0,-.075,-.141,.013,(0,0,-1))

# Apply modifiers, author dominant-plane UVs (ambient/normal swatches can be
# reapplied by the renderer), and join each bucket to a bounded material draw.
def bake_uv(data):
    uv=data.uv_layers.new(name='Industrial trim coordinates')
    for poly in data.polygons:
        axis=max(range(3),key=lambda j:abs(poly.normal[j]))
        coords=((1,2),(0,2),(0,1))[axis]
        for loop in poly.loop_indices:
            p=data.vertices[data.loops[loop].vertex_index].co
            uv.data[loop].uv=(p[coords[0]]*4.42+.632,p[coords[1]]*4.42+.272)
for (j,k),objects in bins.items():
    for o in objects:
        bpy.context.view_layer.objects.active=o
        for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
        bake_uv(o.data)
        if 'pilot_bone' in o:
            vg=o.vertex_groups.new(name=o['pilot_bone'])
            vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    child=bpy.context.object;child.name=j+'｜'+M[k].name
bpy.ops.object.select_all(action='DESELECT')

# Keep the 13 ordinary source pivots untouched; nest the new hand container
# beneath each original elbow bucket. Bind rigid local weights, one hand skin
# per side and two actual mesh batches (graphite & titanium) per hand.
audit={'hands':[], 'maxRestVertexError':0.0, 'maxPoseRigidLengthError':0.0, 'maxUnchangedElbowVertexError':0.0,'poseMovement':{},'referenceOnly':True}
def vertices(obj,evaluated=False):
    if not evaluated:return [obj.matrix_world@v.co for v in obj.data.vertices]
    dg=bpy.context.evaluated_depsgraph_get();eo=obj.evaluated_get(dg)
    return [eo.matrix_world@v.co for v in eo.data.vertices]
def matrix_distance(a,b):
    return max((abs(a[i][j]-b[i][j]) for i in range(4) for j in range(4)),default=0)
for side,sign in [('L',-1),('R',1)]:
    parent=E['elbow_'+side];container=E['hand_'+side];container.parent=parent
    hand_meshes=[o for o in container.children if o.type=='MESH']
    assert len(hand_meshes)==2
    arm=bpy.data.armatures.new('Rigid hand bones '+side);rig=bpy.data.objects.new('HandSkin_'+side,arm)
    scene.collection.objects.link(rig);rig.parent=container
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    def bone(name,head,tail,parent=None):
        b=arm.edit_bones.new(name);b.head=B(head);b.tail=B(tail)
        if parent:b.parent=parent
        b.use_deform=True
        return b
    wrist=bone('wrist_'+side,(0,-.289,0),(0,-.341,.008))
    for i in range(4):
        x=(i-1.5)*.028;ay=-.376+abs(i-1.5)*.004
        bone('finger_'+side+'_'+str(i),(x,ay,.061),(x,ay-.048,.046),wrist)
    bone('thumb_'+side,(-sign*.047,-.327,.028),(-sign*.065,-.381,.079),wrist)
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False);bpy.context.view_layer.update()
    rest={o.name:vertices(o) for o in hand_meshes}
    elbow_rest={o.name:vertices(o) for o in parent.children if o.type=='MESH'}
    counts={}
    for o in hand_meshes:
        o.data.calc_loop_triangles()
        for v in o.data.vertices:
            groups=[g for g in v.groups if g.weight>1e-7]
            assert len(groups)==1 and abs(groups[0].weight-1)<1e-7
            bname=o.vertex_groups[groups[0].group].name
            assert bname in rig.data.bones
            counts[bname]=counts.get(bname,0)+1
        mod=o.modifiers.new('Rigid single-influence bind','ARMATURE');mod.object=rig;mod.use_vertex_groups=True
    bpy.context.view_layer.update()
    for o in hand_meshes:
        posed=vertices(o,True);assert len(posed)==len(rest[o.name])
        err=max((a-b).length for a,b in zip(posed,rest[o.name]))
        audit['maxRestVertexError']=max(audit['maxRestVertexError'],err)
    # Motion exercise: each coarse digit and wrist separately articulate in
    # rig-local space. This shows independent rigid sections, not gameplay IK.
    for pb in rig.pose.bones:pb.rotation_mode='XYZ'
    for frame,wrist_turn,finger_curl,thumb_turn in [(1,0,0,0),(15,.17,.35,.14),(30,-.20,.52,.21),(45,.10,.18,-.13),(60,0,0,0)]:
        scene.frame_set(frame)
        rig.pose.bones['wrist_'+side].rotation_euler=(wrist_turn,sign*wrist_turn*.3,0)
        for i in range(4):rig.pose.bones['finger_'+side+'_'+str(i)].rotation_euler=(finger_curl*(1-.07*i),0,0)
        rig.pose.bones['thumb_'+side].rotation_euler=(thumb_turn,0,sign*thumb_turn*.3)
        for pb in rig.pose.bones:pb.keyframe_insert(data_path='rotation_euler',frame=frame)
    scene.frame_set(30);bpy.context.view_layer.update()
    movement=0
    for o in hand_meshes:
        posed=vertices(o,True)
        movement=max(movement,max((a-b).length for a,b in zip(posed,rest[o.name])))
        # All triangle edges between vertices with the same rigid bone preserve
        # length exactly. Shared material seams may split duplicate vertices.
        for edge in o.data.edges:
            i,j=edge.vertices
            if o.data.vertices[i].groups[0].group!=o.data.vertices[j].groups[0].group:continue
            audit['maxPoseRigidLengthError']=max(audit['maxPoseRigidLengthError'],abs((posed[i]-posed[j]).length-(rest[o.name][i]-rest[o.name][j]).length))
    for o in parent.children:
        if o.type=='MESH':
            audit['maxUnchangedElbowVertexError']=max(audit['maxUnchangedElbowVertexError'],max((a-b).length for a,b in zip(vertices(o,True),elbow_rest[o.name])))
    audit['poseMovement'][side]=movement
    assert movement>.01,'authored hand actually moves'
    audit['hands'].append({'side':side,'bones':len(arm.bones),'meshBatches':len(hand_meshes),'vertexWeights':counts,'triangles':sum(len(o.data.loop_triangles) for o in hand_meshes)})
    scene.frame_set(1)
scene.frame_start=1;scene.frame_end=60;scene.render.fps=60
scene.timeline_markers.new('Original neutral exact geometry',frame=1)
scene.timeline_markers.new('Independent coarse digit curl',frame=15)
scene.timeline_markers.new('Wrist and digit articulation',frame=30)
scene.timeline_markers.new('Return to neutral',frame=60)
scene.frame_set(1);bpy.context.view_layer.update()
assert audit['maxRestVertexError']<2e-6
assert audit['maxPoseRigidLengthError']<2e-6
assert audit['maxUnchangedElbowVertexError']<2e-6
audit['triangles']=sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH')
audit['meshBatches']=sum(o.type=='MESH' for o in scene.objects)
audit['boneCount']=sum(len(o.data.bones) for o in scene.objects if o.type=='ARMATURE')
out=R/'dist'/'roster'/'praetor-hand-pilot.glb'
blend=R/'dist'/'roster'/'praetor-hand-pilot.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_texcoords=True,export_materials='EXPORT',export_animations=True,export_cameras=False,export_lights=False)
audit['glbBytes']=out.stat().st_size;audit['blendBytes']=blend.stat().st_size
(R/'dist'/'roster'/'praetor-hand-pilot-audit.json').write_text(json.dumps(audit,indent=2))
print('PRAETOR hand pilot audit',json.dumps(audit))
