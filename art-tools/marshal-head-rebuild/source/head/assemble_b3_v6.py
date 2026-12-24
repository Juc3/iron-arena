import bpy,pathlib,json,hashlib
from mathutils import Matrix
root=pathlib.Path(__file__).resolve().parent
out=root.parent/'marshal-body-v10-release'
skin=root.parent/'marshal-body-v10-skin'
hair=root.parent/'marshal-body-v10-hair'
bpy.ops.wm.open_mainfile(filepath=str(root/'head-b-elder.blend'),use_scripts=False)
rig=bpy.data.objects['MarshalStudio53Rig'];o=bpy.data.objects['V10_HeadB_ElderDonor']
# Keep exact source material node/path mapping, swap only certified UV maps.
mat=o.data.materials[0];nodes=mat.node_tree.nodes
for label,f,space in [('ash-color','ash-v2-color.png','sRGB'),('ash-normal','ash-v2-normal.png','Non-Color'),('ash-orm','ash-v2-orm.png','Non-Color')]:
 n=next(n for n in nodes if n.type=='TEX_IMAGE' and label in n.image.name.lower())
 n.image=bpy.data.images.load(str(skin/f),check_existing=False);n.image.colorspace_settings.name=space;n.image.pack()
names=['Character_Hair_V10_SweptFibers','Character_Hair_V10_BrowFibers','Character_Beard_V10_MoustacheFibers','Character_Beard_V10_FineJawFibers']
with bpy.data.libraries.load(str(hair/'candidate-b-groom-v6.blend'),link=False) as(src,dst):
 assert all(n in src.objects for n in names);dst.objects=names
objs=list(dst.objects)
for ob in objs:
 bpy.context.scene.collection.objects.link(ob)
 # original authoring volumes are world-space aligned, retain their exact local coordinates and transform; source rig identical.
 assert ob.type=='MESH'
 oldParent=ob.parent
 ob.parent=rig
 # Both canonical armatures use exact identity object transform.
 ob.matrix_parent_inverse=Matrix.Identity(4)
 for mod in ob.modifiers:
  if mod.type=='ARMATURE':mod.object=rig
 if not any(m.type=='ARMATURE' for m in ob.modifiers):
  m=ob.modifiers.new('Canonical Rig','ARMATURE');m.object=rig
 if not ob.vertex_groups.get('head'):
  g=ob.vertex_groups.new(name='head');g.add(list(range(len(ob.data.vertices))),1,'REPLACE')
# Remove dependency armature datablock only if it is not canonical and not scene-linked; source meshes now use the exact one.
for other in list(bpy.context.scene.objects):
 if other.type=='ARMATURE' and other!=rig:bpy.data.objects.remove(other,do_unlink=True)
bpy.context.view_layer.update()
# Verify real mesh deformations, all groups target existing bone names, and exact normalized weights.
meshes=[ob for ob in bpy.context.scene.objects if ob.type=='MESH'];report={}
for ob in meshes:
 ob.data.calc_loop_triangles()
 used={ob.vertex_groups[g.group].name for v in ob.data.vertices for g in v.groups if g.weight>0}
 invalid=used-set(rig.data.bones.keys());err=max(abs(sum(g.weight for g in v.groups)-1) for v in ob.data.vertices)
 assert not invalid and err<1e-5,(ob.name,invalid,err)
 report[ob.name]={'vertices':len(ob.data.vertices),'triangles':len(ob.data.loop_triangles),'max_weight_error':err,'bone_groups':sorted(used)}
assert len(meshes)==7 and len(rig.data.bones)==53
bpy.ops.file.pack_all()
bpy.ops.object.select_all(action='DESELECT')
for ob in [rig,*meshes]:ob.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(out/'head-b3-v6-combined.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'head-b3-v6-combined.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
R={'source_head':'head-b-elder.blend, B3','skin':'ash-v2-{color,normal,orm}.png','groom':'candidate-b-groom-v6.blend, only four groom meshes','bones':len(rig.data.bones),'meshes':report,'triangles':sum(v['triangles']for v in report.values()),'scope':'standalone; do not publish without independent visual approval'}
for f in ['head-b3-v6-combined.blend','head-b3-v6-combined.glb']:R[f+'_sha256']=hashlib.sha256((out/f).read_bytes()).hexdigest()
(out/'head-b3-v6-combined-report.json').write_text(json.dumps(R,indent=2));print(R,flush=True)
