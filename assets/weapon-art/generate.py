"""Blender procedural sculpts for the game art inventory. All scales are fictional scene units."""
import math
import pathlib
import sys
import bpy
from mathutils import Vector

OUT = pathlib.Path(__file__).resolve().parent
ACCENT = (0.015, 0.62, 0.69)
MATS = {}

def material(name, base, metal, rough, emit=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*base, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*base, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if emit is not None:
        e = p.inputs.get("Emission Color") or p.inputs.get("Emission")
        e.default_value = (*base, 1)
        p.inputs["Emission Strength"].default_value = emit
    return m

def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    MATS.update({
        "shell": material("Lunar ceramic", (.66,.73,.74), .27, .29),
        "black": material("Baked graphite", (.032,.055,.070), .72, .32),
        "trim": material("Pale electrum", (.52,.32,.145), .83, .27),
        "teal": material("Contained aurora", ACCENT, .13, .29, 2.05),
        "violet": material("Contained dusk", (.35,.20,.90), .10, .28, 1.5),
    })

def select(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o

def facet(o, m, bevel=0, steps=2, smooth=False):
    o.data.materials.append(MATS[m])
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    if bevel:
        select(o)
        b = o.modifiers.new("Highlight bevel", "BEVEL")
        b.width = bevel
        b.segments = steps
        b.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=b.name)
        if not smooth:
            # Weighted split normals preserve the flat hero panels against the bevel.
            for p in o.data.polygons:
                p.use_smooth = True
            n = o.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
            n.keep_sharp = True
            n.weight = 45
            bpy.ops.object.modifier_apply(modifier=n.name)
    return o

def poly(name, coords, y, thickness, m, b=0, steps=2):
    n=len(coords)
    # This faces along ±Y, with depth deliberately built into the silhouette.
    verts=[(x,y-thickness/2,z) for x,z in coords]+[(x,y+thickness/2,z) for x,z in coords]
    faces=[tuple(range(n)), tuple(reversed(range(n,2*n)))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    select(o)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return facet(o,m,b,steps)

def cyl(location, radius, depth, m, seg, bevel=0, steps=2):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg,radius=radius,depth=depth,location=location)
    return facet(bpy.context.object,m,bevel,steps)

def rod(a,b,r,m,seg):
    a,b=Vector(a),Vector(b); axis=b-a
    ob=cyl((a+b)*.5,r,axis.length,m,seg)
    ob.rotation_mode="QUATERNION";ob.rotation_quaternion=axis.to_track_quat("Z","Y")
    return ob

def orb(loc, r, m, sub=2, scale=(1,1,1), smooth=False):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc)
    o=bpy.context.object;o.scale=scale
    return facet(o,m,smooth=smooth)

def ring(center,R,r,angles,m,steps,tube):
    """An open or closed floating ornament around a fictional energy core."""
    c=Vector(center); a0,a1=angles
    closed=abs(a1-a0-math.tau)<1e-5
    pts=[]; faces=[]
    count=steps if closed else steps+1
    for i in range(count):
        a=a0+(a1-a0)*i/steps
        for k in range(tube):
            b=k*math.tau/tube
            p=Vector(((R+r*math.cos(b))*math.cos(a), r*math.sin(b),(R+r*math.cos(b))*math.sin(a)))
            pts.append(c+p)
    for i in range(steps):
        for k in range(tube):
            j=(i+1)%count; q=(k+1)%tube
            faces.append((i*tube+k,j*tube+k,j*tube+q,i*tube+q))
    if not closed:
        faces.extend([tuple(reversed(range(tube))),tuple((count-1)*tube+k for k in range(tube))])
    mesh=bpy.data.meshes.new("Discrete orbit");mesh.from_pydata(pts,[],faces);mesh.update()
    o=bpy.data.objects.new("Discrete orbit",mesh);bpy.context.collection.objects.link(o)
    select(o);bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode="OBJECT")
    return facet(o,m,smooth=True)

def split_halo(master):
    lod=4 if master else 1
    seg=40 if master else 10
    cyl((0,0,.16),.078,.49,"black",seg,.014,lod)
    cyl((0,0,-.10),.124,.14,"trim",seg,.018,lod)
    cyl((0,0,.375),.115,.08,"trim",seg,.012,lod)
    for j in range(17 if master else 6):
        cyl((0,0,-.025+j*(.33/(16 if master else 5))),.082,.013,"trim",seg)
    outline=[(.057,.48),(.217,.47),(.44,.79),(.386,1.31),(.28,2.06),(.104,2.24),(.104,1.80),(.164,1.31),(.054,.99)]
    for side in (-1,1):
        coords=[(side*x,z) for x,z in outline]
        poly("Suspended fork shell",coords,0,.18,"shell",.031,lod)
        bevel=[(.091,.60),(.208,.58),(.336,.78),(.295,1.17),(.25,1.55),(.178,1.36),(.093,.99)]
        for depth in (-1,1):
            poly("Raised graphite face",[(side*x,z) for x,z in bevel],depth*.097,.032,"black",.012,lod)
            # Inlays run along the floating split instead of giving it a practical edge.
            zig=[(.087,.61),(.106,.68),(.111,.96),(.202,1.28),(.202,1.47),(.183,1.36),(.093,.99)]
            poly("Segmented aurora inlay",[(side*x,z) for x,z in zig],depth*.119,.011,"teal",.004,lod)
            for i in range(9 if master else 4):
                z=.77+i*(.61/(8 if master else 3))
                x=.28-(z-.77)*.09
                poly("Bevel vent",[(side*x,z),(side*(x+.043),z+.027),(side*(x+.034),z+.044),(side*x,z+.019)],depth*.125,.012,"trim",.0035,lod)
            for x,z in ((.189,.581),(.306,.78),(.225,1.44),(.16,1.97)):
                orb((side*x,depth*.106,z),.024,"trim",2 if master else 1,(1,.6,1))
    # Floating collar posts, watchface and physically impossible suspended emitter.
    for s in (-1,1):
        poly("Stepped crescent heel",[(s*x,z) for x,z in [(0,.37),(.29,.34),(.44,.49),(.32,.56),(.14,.48),(0,.47)]],0,.20,"trim",.024,lod)
    orb((0,0,.69),.125,"teal",3 if master else 2,(.6,.57,1.28))
    ring((0,-.117,.67),.143,.018,(0,math.tau),"trim",72 if master else 21,10 if master else 5)
    ring((0,.117,.67),.143,.018,(0,math.tau),"trim",72 if master else 21,10 if master else 5)

def twin_censer(master):
    lod=4 if master else 1
    seg=48 if master else 12
    cy=.976
    cyl((0,0,.14),.086,.52,"black",seg,.017,lod)
    cyl((0,0,-.14),.14,.13,"trim",seg,.026,lod)
    cyl((0,0,.395),.13,.13,"shell",seg,.015,lod)
    cyl((0,0,.530),.087,.18,"trim",seg,.014,lod)
    for i in range(14 if master else 5):
        cyl((0,0,-.049+i*(.374/(13 if master else 4))),.091,.014,"trim",seg)
    # Tilted rings frame a deliberately impossible fractured levitation engine.
    for s in (-1,1):
        for j,(start,end) in enumerate(((.07,2.82),(3.20,6.03))):
            ring((0,s*.12,cy),.44,.055,(start,end),"shell",88 if master else 21,14 if master else 6)
            ring((0,s*.16,cy),.44,.034,(start+.027,end-.027),"trim",88 if master else 20,12 if master else 5)
        for a in (.19,1.43,2.72,3.51,4.76,5.94):
            x=.448*math.cos(a); z=cy+.448*math.sin(a)
            orb((x,s*.123,z),.093,"black",2 if master else 1,(1,.77,1))
            orb((x,s*.189,z),.039,"violet",2 if master else 1,(.79,.63,1))
        for i in range(18 if master else 6):
            a=(i+.5)*math.tau/(18 if master else 6)
            if abs(math.sin(a))<.24: continue
            ring((0,s*.174,cy),.441,.009,(a-.043,a+.043),"violet",6 if master else 2,5 if master else 3)
    for a in (math.pi*.16,math.pi*.84,math.pi*1.27,math.pi*1.73):
        cx=.46*math.cos(a); cz=cy+.46*math.sin(a)
        u=Vector((math.cos(a),math.sin(a))); v=Vector((-u.y,u.x))
        coords=[]
        for R,A in ((-.086,-.055),(.12,-.092),(.28,0),(.12,.088),(-.085,.051)):
            p=Vector((cx,cz))+R*u+A*v; coords.append(tuple(p))
        poly("Ceramic orbit anchor",coords,0,.21,"shell",.020,lod)
        inner=Vector((cx,cz)); q1=inner+u*.10; q2=inner+u*.24
        for y in (-.12,.12):
            rod((q1.x,y,q1.y),(q2.x,y,q2.y),.012,"trim",10 if master else 5)
    orb((0,0,cy),.233,"black",3 if master else 2,(.76,.79,1.13))
    orb((0,-.176,cy+.007),.121,"violet",3 if master else 2,(.85,.61,1.19))
    orb((0,.176,cy+.007),.121,"violet",3 if master else 2,(.85,.61,1.19))
    ring((0,-.205,cy+.005),.187,.014,(0,math.tau),"trim",84 if master else 20,9 if master else 5)
    ring((0,.205,cy+.005),.187,.014,(0,math.tau),"trim",84 if master else 20,9 if master else 5)

def export(name, variant, build):
    begin();build(variant=="master")
    # Merge render batches without merging editable source. Preserve material splits.
    objects=list(bpy.context.scene.objects)
    groups=[(m,[o for o in objects if len(o.data.materials) and o.data.materials[0]==m]) for m in MATS.values()]
    for m,group in groups:
        if not group:continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in group:o.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        bpy.ops.object.join()
        o=bpy.context.object
        o.name=m.name
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.export_scene.gltf(filepath=str(OUT/f"{name}.{variant}.glb"),export_format="GLB",export_materials='EXPORT',export_yup=True,export_extras=False,export_cameras=False,export_lights=False)

if __name__=="__main__":
    for name, fn in [("split-halo",split_halo),("twin-orbit-censer",twin_censer)]:
        for variant in ("master","mobile"):
            export(name,variant,fn)
