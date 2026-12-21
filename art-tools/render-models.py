"""Offline art QA. Not a game screenshot or a measurement of phone rendering.
blender -b -noaudio -t 6 --python-exit-code 2 --python art-tools/render-models.py -- /tmp/iron-mesh-review.json /tmp/iron-model-review.png
"""
import math
import os
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

argv=sys.argv[sys.argv.index("--")+1:]
source=Path(argv[0] if argv else "/tmp/iron-mesh-review.json")
out=Path(argv[1] if len(argv)>1 else "/tmp/iron-model-review.png")
doc=json.loads(source.read_text())

bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine="CYCLES"
s.cycles.samples=int(os.environ.get('IRON_AUDIT_SAMPLES','4'))
s.cycles.use_denoising=False
s.cycles.max_bounces=3
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=2
s.cycles.transparent_max_bounces=2
s.render.resolution_x=1720
s.render.resolution_y=1210
s.render.resolution_percentage=100
s.render.image_settings.file_format="PNG"
s.render.filepath=str(out)
s.view_settings.view_transform="AgX"
s.view_settings.look="AgX - Medium High Contrast"
s.world=bpy.data.worlds.new("Neutral studio")
s.world.use_nodes=True
s.world.node_tree.nodes.get("Background").inputs[0].default_value=(.15,.20,.28,1)
s.world.node_tree.nodes.get("Background").inputs[1].default_value=.45

cache={}
def material(p):
    key=json.dumps({k:p[k] for k in ("base","metal","rough","emission","energy","roughImage","materialKind")} | {"vc":p["colors"] is not None})
    if key in cache:return cache[key]
    m=bpy.data.materials.new("Captured PBR")
    m.use_nodes=True
    nd=m.node_tree.nodes; ll=m.node_tree.links; bs=nd.get("Principled BSDF")
    bs.inputs["Metallic"].default_value=p["metal"]
    bs.inputs["Roughness"].default_value=p["rough"]
    bs.inputs["Base Color"].default_value=(*p["base"],1)
    bs.inputs["Emission Color"].default_value=(*p["emission"],1)
    bs.inputs["Emission Strength"].default_value=p["energy"]
    if p["colors"] is not None:
        c=nd.new("ShaderNodeVertexColor");c.layer_name="ThreeColor"
        blend=nd.new("ShaderNodeMixRGB");blend.blend_type="MULTIPLY";blend.inputs[0].default_value=1
        blend.inputs[1].default_value=(*p["base"],1)
        ll.new(c.outputs["Color"],blend.inputs[2]);ll.new(blend.outputs["Color"],bs.inputs["Base Color"])
    kind=p["materialKind"]
    material_dir=Path(doc.get("materialDir","/nonexistent"))
    if kind and p["uvs"] is not None and (material_dir/(kind+"-color.webp")).is_file():
        def texture(suffix,color):
            image=bpy.data.images.load(str(material_dir/(kind+"-"+suffix)),check_existing=True)
            image.colorspace_settings.name="sRGB" if color else "Non-Color"
            node=nd.new("ShaderNodeTexImage");node.image=image
            return node
        col=texture("color.webp",True)
        source_color=bs.inputs["Base Color"].links[0].from_socket if bs.inputs["Base Color"].is_linked else None
        mix=nd.new("ShaderNodeMixRGB");mix.blend_type="MULTIPLY";mix.inputs[0].default_value=1
        mix.inputs[1].default_value=(*p["base"],1)
        if source_color:ll.new(source_color,mix.inputs[1])
        ll.new(col.outputs["Color"],mix.inputs[2])
        normal=texture("normal.png",False)
        nr=nd.new("ShaderNodeNormalMap");nr.inputs["Strength"].default_value=.68 if kind=="alloy" else .48
        ll.new(normal.outputs["Color"],nr.inputs["Color"]);ll.new(nr.outputs["Normal"],bs.inputs["Normal"])
        orm=texture("orm.webp",False)
        c=nd.new("ShaderNodeSeparateColor");ll.new(orm.outputs["Color"],c.inputs[0])
        for channel,attr,scale in (("Green","Roughness",max(.36,p["rough"])),("Blue","Metallic",p["metal"])):
            mul=nd.new("ShaderNodeMath");mul.operation="MULTIPLY";mul.inputs[1].default_value=scale
            ll.new(c.outputs[channel],mul.inputs[0]);ll.new(mul.outputs["Value"],bs.inputs[attr])
        ao=nd.new("ShaderNodeMixRGB");ao.blend_type="MULTIPLY";ao.inputs[0].default_value=.43
        ll.new(mix.outputs["Color"],ao.inputs[1]);ll.new(c.outputs["Red"],ao.inputs[2])
        ll.new(ao.outputs["Color"],bs.inputs["Base Color"])
    elif p["roughImage"] and p["uvs"] is not None:
        data=p["roughImage"];im=bpy.data.images.new("Captured roughness",data["w"],data["h"],alpha=True,float_buffer=True)
        im.colorspace_settings.name="Non-Color";im.pixels.foreach_set([b/255 for b in data["pixels"]]);im.update()
        tx=nd.new("ShaderNodeTexImage");tx.image=im
        c=nd.new("ShaderNodeSeparateColor");ll.new(tx.outputs["Color"],c.inputs[0])
        mul=nd.new("ShaderNodeMath");mul.operation="MULTIPLY";mul.inputs[1].default_value=p["rough"]
        ll.new(c.outputs["Green"],mul.inputs[0]);ll.new(mul.outputs["Value"],bs.inputs["Roughness"])
    cache[key]=m
    return m
def solid(name,color,metal=0,rough=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True
    q=m.node_tree.nodes.get("Principled BSDF")
    q.inputs["Base Color"].default_value=(*color,1);q.inputs["Metallic"].default_value=metal;q.inputs["Roughness"].default_value=rough
    return m
def emit(name,col,power=1):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes; n.clear()
    e=n.new("ShaderNodeEmission");e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=power
    o=n.new("ShaderNodeOutputMaterial");m.node_tree.links.new(e.outputs[0],o.inputs["Surface"])
    return m
def box(name,loc,scale,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    a=bpy.context.object;a.name=name;a.scale=scale;a.data.materials.append(m)
    return a
def label(value,pos,scale,mat):
    f=bpy.data.curves.new(value,"FONT");f.body=value;f.align_x="CENTER";f.align_y="CENTER";f.size=scale
    o=bpy.data.objects.new(value,f);s.collection.objects.link(o)
    o.location=pos;o.rotation_euler.x=math.pi/2;f.materials.append(mat)
    return o
def light(name, position, at, energy, color, size, shape="DISK",size_y=0):
    l=bpy.data.lights.new(name,"AREA");l.energy=energy;l.shape=shape;l.size=size;l.color=color
    if shape=="RECTANGLE":l.size_y=size_y or size
    o=bpy.data.objects.new(name,l);s.collection.objects.link(o)
    o.location=position;o.rotation_euler=(Vector(at)-o.location).to_track_quat("-Z","Y").to_euler()

back=solid("Midnight blue backer",(.034,.057,.101),.05,.56)
pod=solid("Slate podium",(.085,.11,.16),.16,.62)
edge=solid("Oxidized trim",(.21,.26,.32),.62,.38)
white=emit("Warm keys",(.73,.86,.96),1)
small=emit("Quiet ink",(.35,.59,.72),.8)
wall=solid("Gallery wall",(.016,.026,.045),.03,.62)
box("Gallery backdrop",(0,1.49,4.0),(16,.18,12),wall)

# All seven views use the same meter scale. Two hero views above five targets.
for k,model in enumerate(doc["models"]):
    if k<2: x=(-2.15,2.15)[k]; y=.05; z=5.02; w=3.76
    else: x=(k-4)*2.72;y=.05;z=.74;w=2.56
    loc=(x,y,z)
    box("Display recess",(x,.66,z+1.37),(w,.18,3.51),back)
    box("Floating shelf",(x,-.22,z-.106),(w,1.48,.20),pod)
    box("Shelf rim",(x,-.977,z-.08),(w,.025,.043),edge)
    box("Caption",(x,-1.03,z-.34),(w,.095,.37),wall)
    label(model["name"],(x,-1.10,z-.34),.176 if k<2 else .151,white)
    # Local broad key and side fill show volumes without changing captured material values.
    light("Softbox", (x-1.5,-2.90,z+3.38),(x,0,z+1.0),150,(1,.87,.74),2.3)
    light("Cool side panel",(x+1.2,-1.65,z+1.7),(x,0,z+1.04),58,(.53,.73,1),1.65)
    light("Separation rim",(x+.97,.36,z+2.9),(x,0,z+1.2),79,(.74,.87,1),1.32)
    for i,p in enumerate(model["parts"]):
        mesh=bpy.data.meshes.new(f"{model['id']}-{i}")
        mesh.from_pydata(p["vertices"],[],p["faces"]);mesh.update()
        for poly in mesh.polygons:poly.use_smooth=True
        mesh.normals_split_custom_set_from_vertices(p["normals"])
        o=bpy.data.objects.new(mesh.name,mesh);s.collection.objects.link(o);o.location=loc
        if p["colors"] is not None:
            ca=mesh.color_attributes.new(name="ThreeColor",type="FLOAT_COLOR",domain="POINT")
            ca.data.foreach_set("color",[v for c in p["colors"] for v in (*c,1)])
        if p["uvs"] is not None:
            uv=mesh.uv_layers.new(name="UVMap")
            uv.data.foreach_set("uv",[v for loop in mesh.loops for v in p["uvs"][loop.vertex_index]])
        o.data.materials.append(material(p))

label("IRON ARENA  /  MODEL REVIEW", (0,-.61,8.70),.31,white)
label("OFFLINE STUDIO LIGHTING   /   ACTUAL GAME MESHES", (0,-.61,8.33),.139,small)
label("01  /  HERO",(-5.58,-.61,7.51),.175,small)
label("02  /  PRACTICE TARGETS",(0,-.61,4.19),.187,small)
cam=bpy.data.cameras.new("Review camera"); cam.type="ORTHO"; cam.ortho_scale=14.35
o=bpy.data.objects.new("Review camera",cam);s.collection.objects.link(o)
o.location=(0,-19.0,6.70);o.rotation_euler=(Vector((0,0,4.64))-o.location).to_track_quat('-Z','Y').to_euler()
s.camera=o
bpy.ops.render.render(write_still=True)
