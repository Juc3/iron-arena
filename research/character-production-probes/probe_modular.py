"""Research-only full-body rig plus a fitted deformable sleeve and two rigid equipment tokens.
Modules are technical fixtures, not armor art. Existing user game not modified.
"""
import bpy,pathlib,json,math,collections
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'mpfb-body-rig-probe.glb'))
skin=next(o for o in bpy.context.scene.objects if o.type=='MESH')
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
skin.name='BaseBody';skin.data.update()
# Select a patch around the left elbow (source base A-pose), with actual skin normals.
ep=rig.data.bones['lowerarm_l'].head_local
# Choose whole faces whose centroid is close to elbow, including both upper and lower arm.
chosen=[]
for poly in skin.data.polygons:
 center=sum((skin.data.vertices[k].co for k in poly.vertices),Vector())/len(poly.vertices)
 if (center-ep).length<.165:chosen.append(poly)
assert len(chosen)>20
ids=sorted({i for p in chosen for i in p.vertices}); idx={v:i for i,v in enumerate(ids)}
verts=[skin.data.vertices[i].co + skin.data.vertices[i].normal*.012 for i in ids]
faces=[[idx[v] for v in p.vertices] for p in chosen]
me=bpy.data.meshes.new('SleevePatch');me.from_pydata(verts,[],faces);me.update()
sleeve=bpy.data.objects.new('SoftSleeve',me);bpy.context.scene.collection.objects.link(sleeve)
sleeve.parent=rig;sleeve.matrix_world=skin.matrix_world.copy()
for g in skin.vertex_groups:sleeve.vertex_groups.new(name=g.name)
for i in ids:
 for g in skin.data.vertices[i].groups:sleeve.vertex_groups[g.group].add([idx[i]],g.weight,'REPLACE')
m=sleeve.modifiers.new('SharedSkin','ARMATURE');m.object=rig
for p in me.polygons:p.use_smooth=True
# Deliberately nonartistic rigid fixture: independent hardware markers sharing forearm bone.
def make_token(name,scale,loc):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mat=o.matrix_world.copy();o.parent=rig;o.parent_type='BONE';o.parent_bone='lowerarm_l';o.matrix_world=mat
 return o
a=make_token('RigidGearA',(.035,.065,.08),rig.matrix_world@(ep+Vector((.08,.02,-.10))))
b=make_token('RigidGearB',(.045,.070,.045),rig.matrix_world@(ep+Vector((.08,.02,-.10))))
# no cover masks implemented in this fixture; use skin rendering for rig test only.
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,skin,sleeve,a,b]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'modular-body-probe.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
(root/'modular-blender.json').write_text(json.dumps({'sleeve_vertices':len(ids),'sleeve_triangles':sum(len(p.vertices)-2 for p in chosen),'skin_vertices':len(skin.data.vertices),'rig_bones':len(rig.data.bones),'rigid_fixture_count':2,'source':'research fixtures only; no gameplay or production armor art'},indent=2))
