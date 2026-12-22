"""Original noncombat practice chassis for Iron Arena. Blender Z-up / -Y forward
exports as glTF +Y up / +Z forward. All motion pivots are genuine glTF nodes.
blender -b -noaudio --python-exit-code 2 --python art-tools/roster/air-and-rook.py
"""
import math
import sys
from pathlib import Path
from collections import defaultdict
import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "dist" / "roster"
BATCH = defaultdict(list)
MATS = {}

def material(name, col, metal, rough, emitting=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*col,1)
    p.inputs["Metallic"].default_value=metal;p.inputs["Roughness"].default_value=rough
    p.inputs["Coat Weight"].default_value=.22 if metal<.2 else .08
    if emitting:
        p.inputs["Emission Color"].default_value=(*col,1);p.inputs["Emission Strength"].default_value=emitting
    return m

def select(o):
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
def pivot(name,loc,parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o.parent=parent;o.location=loc;return o
def bind(o,p,k,bevel=0,smooth=False):
    o.parent=p;o.data.materials.append(MATS[k])
    if bevel:
        select(o);b=o.modifiers.new("Milled highlights","BEVEL");b.width=bevel;b.segments=2;b.limit_method="ANGLE"
        bpy.ops.object.modifier_apply(modifier=b.name)
    if smooth:
        for face in o.data.polygons:face.use_smooth=True
    BATCH[(p,k)].append(o)
    return o

def mesh(name,verts,faces,p,k,bevel=0,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob)
    return bind(ob,p,k,bevel,smooth)

def slab(p,k,coords,h,d,bevel=.023):
    n=len(coords)
    vs=[(x,y,h-d/2) for x,y in coords]+[(x,y,h+d/2) for x,y in coords]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return mesh("Plate",vs,faces,p,k,bevel)

def oval(p,k,at,scale,sides=12,rings=7):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=sides,ring_count=rings,radius=1,location=at)
    ob=bpy.context.object;ob.scale=scale
    select(ob);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return bind(ob,p,k,smooth=True)

def cylinder(p,k,a,b,r1,r2=None,n=12, bevel=0):
    a,b=Vector(a),Vector(b);axis=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2 if r2 is not None else r1,depth=axis.length,location=(a+b)*.5)
    o=bpy.context.object;o.rotation_mode="QUATERNION";o.rotation_quaternion=axis.to_track_quat("Z","Y")
    return bind(o,p,k,bevel,False)

def block(p,k,at,dims,bevel=.015,rotation=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=at)
    o=bpy.context.object;o.scale=dims;o.rotation_euler.z=rotation
    select(o);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return bind(o,p,k,bevel,False)

def loft(p,k,sections,n=12,bevel=0,smooth=False):
    verts=[];faces=[]
    for yy,zz,rx,rz in sections:
        for j in range(n):
            a=j*math.tau/n;verts.append((rx*math.cos(a),yy,zz+rz*math.sin(a)))
    faces.append(tuple(range(n-1,-1,-1)))
    for i in range(len(sections)-1):
        faces.extend((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for j in range(n))
    r=len(verts)-n;faces.append(tuple(range(r,r+n)))
    return mesh("Loft shell",verts,faces,p,k,bevel,smooth)

def tube(p,k,pts,r,sides=6):
    points=list(map(Vector,pts));verts=[];faces=[]
    for i,q in enumerate(points):
        t=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        up=Vector((0,0,1))
        if abs(t.dot(up))>.91:up=Vector((1,0,0))
        a=t.cross(up).normalized();b=t.cross(a)
        for j in range(sides):
            u=j*math.tau/sides;verts.append(q+r*(a*math.cos(u)+b*math.sin(u)))
    for i in range(len(points)-1):
        for j in range(sides):
            faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    return mesh("Cable or spring",verts,faces,p,k,0,True)

def duct(p,k,center,outer,inner,d,n=28):
    x,y,z=center;vs=[]
    for rr,zz in ((outer,z-d/2),(outer,z+d/2),(inner,z-d/2),(inner,z+d/2)):
        for j in range(n):
            a=j*math.tau/n;vs.append((x+rr*math.cos(a),y+rr*math.sin(a),zz))
    faces=[]
    for j in range(n):
        q=(j+1)%n
        faces.extend([(j,q,n+q,n+j),(2*n+j,3*n+j,3*n+q,2*n+q),(n+j,n+q,3*n+q,3*n+j),(j,2*n+j,2*n+q,q)])
    return mesh("Open fan shroud",vs,faces,p,k,.009,True)

def begin(palette):
    bpy.ops.wm.read_factory_settings(use_empty=True);BATCH.clear();MATS.clear()
    for k,v in palette.items():MATS[k]=material(k,*v)

def finalize(name):
    # Keep node topology. Merge only material-matched parts with the same animated pivot.
    for (p,k),objects in BATCH.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        o=bpy.context.object;o.name=(p.name if p else "chassis")+"_"+k
        # Recalculate only mesh winding; split faces and material highlights remain intact.
        select(o);bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode="OBJECT")
        bm=bmesh.new();bm.from_mesh(o.data)
        bmesh.ops.triangulate(bm,faces=list(bm.faces),quad_method="BEAUTY",ngon_method="BEAUTY")
        empty=[face for face in bm.faces if face.calc_area()<1e-8]
        if empty:bmesh.ops.delete(bm,geom=empty,context="FACES_ONLY")
        bm.normal_update();bm.to_mesh(o.data);bm.free();o.data.update()
    bpy.context.scene.world=bpy.data.worlds.new("Asset staging")
    bpy.ops.export_scene.gltf(filepath=str(OUT/f"{name}.glb"),export_format="GLB",export_materials="EXPORT",export_yup=True,export_cameras=False,export_lights=False)

def rook():
    begin({"oxide":((.48,.089,.047),.12,.33),"iron":((.172,.214,.23),.73,.32),
      "ceramic":((.61,.49,.315),.15,.38),"seal":((.034,.041,.041),.28,.47),
      "signal":((.98,.35,.053),.12,.31,1.45)})
    root=pivot("BellRook",(0,0,0))
    loft(root,"iron",[(-.36,1.31,.13,.11),(-.30,1.31,.29,.22),(.02,1.36,.34,.25),(.35,1.40,.31,.22),(.45,1.40,.20,.16)],10,.027)
    loft(root,"oxide",[(-.68,1.54,.24,.24),(-.55,1.57,.34,.35),(-.24,1.56,.41,.36),(.16,1.48,.33,.25),(.28,1.43,.28,.20)],10,.027)
    # A dense counterweight clearly separated from the breast, with finned heat transfer.
    loft(root,"iron",[(.32,1.42,.18,.14),(.53,1.35,.17,.135),(.62,1.29,.24,.21),(.93,1.22,.27,.21),(1.00,1.20,.16,.14)],10,.024)
    slab(root,"oxide",[(-.195,.66),(.195,.66),(.249,.90),(.155,1.00),(-.15,1.00),(-.25,.90)],1.402,.078,.025)
    for j in range(7):
        yy=.61+j*.043;block(root,"seal",(0,yy,1.456-yy*.11),(.27,.021,.024),.005)
    for side in (-1,1):
        x=side
        # Recessed flank service plates are offset from the egg-shaped engine shell.
        slab(root,"ceramic",[(x*.23,-.60),(x*.315,-.53),(x*.402,-.30),(x*.358,-.10),(x*.273,-.123),(x*.197,-.39)],1.676,.044,.018)
        for yy in (-.49,-.40,-.31):
            block(root,"seal",(x*.342,yy,1.691),(.069,.029,.023),.004,side*.42)
        oval(root,"iron",(side*.338,.16,1.29),(.116,.213,.156),12,7)
    slab(root,"seal",[(-.24,-.50),(.24,-.50),(.29,-.28),(.15,.06),(-.15,.06),(-.29,-.28)],1.811,.072,.014)
    for side in (-1,1):
        for i in range(3):
            y=-.465+i*.140
            slab(root,"ceramic",[(side*.047,y),(side*.216,y-.026),(side*.246,y+.052),(side*.071,y+.103)],1.851-i*.026,.057,.012)
        tube(root,"oxide",[(side*.15,-.36,1.78),(side*.248,-.18,1.747),(side*.191,.035,1.66)],.027)
    # Central swan-like neck linkage with a long sensor pod, not a face on shoulders.
    cylinder(root,"seal",(0,-.42,1.68),(0,-.91,2.03),.115,.091,13)
    cylinder(root,"iron",(0,-.44,1.67),(0,-.88,1.98),.061,.058,12)
    for side in (-1,1):
        tube(root,"iron",[(side*.13,-.455,1.66),(side*.155,-.65,1.73),(side*.12,-.86,1.93),(side*.09,-.92,2.01)],.027)
    head=pivot("head",(0,-.92,2.00),root)
    loft(head,"oxide",[(-.53,-.08,.035,.043),(-.34,-.024,.145,.097),(-.12,.033,.236,.145),(.16,.039,.215,.138),(.29,.006,.105,.088)],10,.019)
    loft(head,"seal",[(-.535,-.067,.054,.038),(-.414,-.072,.103,.051),(-.218,-.07,.143,.053)],8,.008)
    block(head,"signal",(0,-.455,-.051),(.152,.033,.032),.012)
    for side in (-1,1):
        cylinder(head,"seal",(side*.216,-.144,.034),(side*.237,-.144,.034),.082,.073,12)
        cylinder(head,"signal",(side*.238,-.144,.034),(side*.246,-.144,.034),.048,.042,12)
        slab(head,"ceramic",[(side*.09,-.28),(side*.193,-.24),(side*.238,-.06),(side*.193,.15),(side*.12,.145)],.138,.029,.011)
        # Hip, true tucked knee, rear hock and forward toes. Rotate legs around local X.
        leg=pivot("leg_"+("L" if side<0 else "R"),(side*.305,.14,1.24),root)
        hip=(0,.014,0);knee=(side*.145,-.49,-.19);hockq=(side*.207,.046,-.66)
        cylinder(leg,"iron",(-.073,0,0),(.10,0,0),.134,.123,14,.011)
        cylinder(leg,"iron",hip,knee,.104,.131,12,.014)
        cylinder(leg,"seal",knee,hockq,.064,.082,10,.008)
        outer=(side*.24,-.30,-.185)
        cylinder(leg,"ceramic",(side*.145,.005,-.028),outer,.082,.104,12,.013)
        cylinder(leg,"iron",outer,(side*.234,-.032,-.559),.046,.063,10,.007)
        for joint,r in ((knee,.11),(hockq,.098)):
            cylinder(leg,"iron",(joint[0]-.082,joint[1],joint[2]),(joint[0]+.088,joint[1],joint[2]),r,r*.86,12)
        hock=pivot("hock_"+("L" if side<0 else "R"),hockq,leg)
        ankle=(side*.028,-.258,-.419)
        cylinder(hock,"iron",(0,0,0),ankle,.083,.058,11,.011)
        cylinder(hock,"ceramic",(side*.087,-.015,-.036),(side*.092,-.227,-.379),.061,.043,10,.008)
        for j in range(2):
            tube(hock,"seal",[(side*(.077+j*.034),-.005,-.023),(side*(.12+j*.022),-.104,-.12),(side*(.110+j*.027),-.286,-.264),(side*(.079+j*.027),-.241,-.401)],.015)
        toes=pivot("toes_"+("L" if side<0 else "R"),ankle,hock)
        z=-.124
        for spread in (-1,1):
            xx=spread*.11
            cylinder(toes,"iron",(xx*.30,0,0),(xx,-.242,z+.027),.063,.049,10)
            slab(toes,"seal",[(xx-.053,-.198),(xx+.053,-.198),(xx*1.3+.05,-.386),(xx*1.3-.05,-.386)],z,.045,.008)
            block(toes,"ceramic",(xx*1.06,-.26,z+.046),(.074,.132,.05),.013)
        cylinder(toes,"iron",(0,.02,-.041),(0,.162,z+.029),.047,.031,8)
    finalize("bellrook")

def ray():
    begin({"ceramic":((.56,.57,.54),.13,.36),"metal":((.235,.288,.326),.74,.31),
      "rubber":((.033,.056,.066),.26,.50),"amber":((.96,.53,.075),.17,.30,1.45),
      "ink":((.11,.29,.35),.37,.37)})
    root=pivot("LanternRay",(0,0,0))
    well=1.08
    loft(root,"metal",[(-1.15,1.06,.055,.071),(-.88,1.08,.21,.14),(-.42,1.13,.40,.19),(.33,1.15,.47,.19),(.80,1.15,.25,.105),(1.05,1.114,.095,.063)],12,.020)
    loft(root,"ceramic",[(-1.15,1.13,.046,.059),(-.88,1.17,.17,.112),(-.41,1.26,.34,.162),(.19,1.28,.405,.153),(.65,1.23,.218,.137),(.91,1.17,.105,.064)],12,.025)
    loft(root,"rubber",[(-.63,.968,.13,.068),(-.30,.947,.292,.105),(.34,.963,.303,.098),(.63,1.008,.16,.069)],10,.017)
    slab(root,"ink",[(-.125,-.66),(0,-.81),(.125,-.66),(.192,-.46),(.135,-.30),(-.135,-.30),(-.192,-.46)],1.393,.032,.014)
    block(root,"metal",(0,.18,1.429),(.262,.527,.055),.022)
    for i in range(5):
        block(root,"rubber",(0,-.013+i*.089,1.460),(.204,.028,.012),.005)
    block(root,"amber",(0,-.991,1.133),(.148,.044,.040),.015)
    # The underside beacon housing is recessed behind the prow; it is not a ball.
    lo=pivot("ventral_sensor",(0,-.36,.94),root)
    for side in (-1,1):
        cylinder(lo,"rubber",(side*.143,-.12,0),(side*.143,-.172,0),.089,.071,12)
        cylinder(lo,"amber",(side*.143,-.176,0),(side*.143,-.188,0),.047,.043,12)
        namestr="L" if side<0 else "R"
        fin=pivot("fin_"+namestr,(side*.335,.058,1.102),root)
        coords=[(side*x,y) for x,y in [(0,-.43),(.54,-.62),(1.72,-.25),(2.13,.27),(1.82,.56),(1.09,.88),(.49,.72),(0,.39)]]
        if side<0:coords.reverse()
        # Two swept spars form a distinctive compound kite planform.
        slab(fin,"metal",coords,0,.16,.038)
        overlay=[(side*x,y) for x,y in [(.11,-.39),(.53,-.574),(1.655,-.215),(1.95,.282),(1.75,.468),(1.135,.776),(.59,.639),(.12,.309)]]
        if side<0:overlay.reverse()
        slab(fin,"ceramic",overlay,.077,.076,.034)
        black=[(side*x,y) for x,y in [(.20,-.24),(.51,-.393),(.88,-.36),(1.01,-.23),(.60,-.143),(.35,-.057)]]
        if side<0:black.reverse()
        slab(fin,"rubber",black,.114,.022,.011)
        for j in range(4):
            block(fin,"metal",(side*(.37+j*.121),-.19-j*.036,.128),(.048,.083,.018),.004,side*-.34)
        # Segmented encaustic flight markings span each wing without extra materials.
        for i in range(3):
            x=.78+i*.245
            bands=[(side*(x+u),v) for u,v in [(0,-.104),(.17,-.035),(.22,.359),(.07,.455),(.047,.121)]]
            if side<0:bands.reverse()
            slab(fin,"ink",bands,.117,.018,.006)
            tab=[(side*(x+u),v) for u,v in [(.041,.26),(.174,.303),(.182,.353),(.06,.374)]]
            if side<0:tab.reverse()
            slab(fin,"amber",tab,.131,.015,.003)
        # A skewed tip skid and side machine-readable amber separators.
        vane=[(side*x,y) for x,y in [(1.576,.318),(1.884,.251),(2.112,.280),(1.87,.435),(1.616,.568)]]
        if side<0:vane.reverse()
        slab(fin,"ink",vane,.126,.063,.017)
        cylinder(fin,"metal",(side*1.47,.406,.084),(side*1.975,.319,.24),.046,.056,11)
        tube(fin,"amber",[(side*1.28,-.207,.106),(side*1.62,-.133,.108),(side*1.863,.145,.112),(side*1.942,.252,.119)],.016,7)
        block(fin,"rubber",(side*.63,.29,.139),(.252,.218,.067),.024,side*.33)
        for j in (-1,1):
            for v in (-1,1):
                cylinder(fin,"metal",(side*.63+j*.085,.29+v*.076,.171),(side*.63+j*.085,.29+v*.076,.178),.017,.015,8)
        # Fans underslung beyond the trailing curve, open center and visible physical vanes.
        nc=(side*1.03,.755,-.208)
        duct(fin,"metal",nc,.374,.284,.164,24)
        duct(fin,"rubber",(nc[0],nc[1],nc[2]-.075),.336,.284,.038,24)
        for j in range(3):
            a=j*math.tau/3+.31;ca,sa=math.cos(a),math.sin(a)
            cyl0=(nc[0]+ca*.052,nc[1]+sa*.052,nc[2]+.016)
            cyl1=(nc[0]+ca*.284,nc[1]+sa*.284,nc[2]+.021)
            cylinder(fin,"rubber",cyl0,cyl1,.023,.035,8)
        rotor=pivot("rotor_"+namestr,nc,fin)
        cylinder(rotor,"metal",(0,0,-.032),(0,0,.038),.065,.086,12)
        for j in range(7):
            a=j*math.tau/7;ca,sa=math.cos(a),math.sin(a)
            blade=[(u*ca-v*sa,u*sa+v*ca) for u,v in [(.047,-.033),(.098,-.061),(.263,-.016),(.254,.050),(.211,.092),(.096,.033)]]
            slab(rotor,"ink",blade,.004,.021,.006)
        for q in (-.602,-.312):
            if side<0:
                block(fin,"amber",(side*.197,q+.160,.123),(.041,.053,.016),.007)
    finalize("lanternray")

if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    rook();ray()
