import bpy,sys,pathlib,json
from mathutils import Matrix
P=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:]
scalp,facial,target=map(pathlib.Path,args[:3])
bpy.ops.wm.open_mainfile(filepath=str(scalp),use_scripts=False)
rig=bpy.data.objects['MarshalStudio53Rig']
for o in list(bpy.context.scene.objects):
 if o.name.startswith(('Character_Beard_V10','Character_Hair_V10_Brow')):bpy.data.objects.remove(o,do_unlink=True)
names=['Character_Beard_V11_ArticulatedTufts','Character_Beard_V11_MoustacheTufts','Character_Hair_V11_BrowTufts']
with bpy.data.libraries.load(str(facial),link=False) as(src,dst):
 assert all(n in src.objects for n in names)
 dst.objects=names
for o in dst.objects:
 bpy.context.scene.collection.objects.link(o)
 o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4)
 for m in o.modifiers:
  if m.type=='ARMATURE':m.object=rig
 if not any(m.type=='ARMATURE' for m in o.modifiers):
  m=o.modifiers.new('Canonical Rig','ARMATURE');m.object=rig
 for a in list(bpy.context.scene.objects):
  if a.type=='ARMATURE' and a!=rig:bpy.data.objects.remove(a,do_unlink=True)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(rig.data.bones)==53
report={}
for o in meshes:
 o.data.calc_loop_triangles()
 groups={o.vertex_groups[g.group].name for v in o.data.vertices for g in v.groups if g.weight>0}
 err=max(abs(sum(g.weight for g in v.groups)-1.) for v in o.data.vertices)
 assert err<1e-5 and groups<=set(rig.data.bones.keys()),(o.name,err,groups)
 report[o.name]={'source_triangles':len(o.data.loop_triangles),'vertices':len(o.data.vertices),'weight_error':err,'bone_groups':sorted(groups)}
bpy.ops.file.pack_all()
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*meshes]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(target.with_suffix('.blend')),compress=True)
(target.parent/(target.stem+'-assembly-report.json')).write_text(json.dumps(report,indent=2))
# runtime mesh is separately built by grafting original face and approved groom GLBs.
# no re-export of skin needed; exact authoring data kept here.
