"""Combine independently authored scalp and facial native curves; preserve original B3 geometry and rig."""
import bpy,pathlib,json
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-native-v11-v3-anchored.blend'),use_scripts=False)
head=bpy.data.objects['V10_HeadB_ElderDonor'];scene=bpy.context.scene
names=['Character_Beard_V11_ArticulatedTufts_native','Character_Beard_V11_MoustacheTufts_native','Character_Hair_V11_BrowTufts_native']
with bpy.data.libraries.load(str(root.parent/'marshal-body-v11-beard/native-facial-v6-anchored.blend'),link=False) as (src,dst):
 assert all(n in src.objects for n in names);dst.objects=names[:]
for o in dst.objects:
 assert o.type=='CURVES',o.type
 scene.collection.objects.link(o);o.data.surface=head
 o.data.surface_uv_map=head.data.uv_layers.active.name
 # All imported curve roots are in the same world coordinate system.
 o.parent=None;o.hide_render=False;o.hide_set(False)
for n in ['Character_Beard_V10_FineJawFibers','Character_Beard_V10_MoustacheFibers','Character_Hair_V10_BrowFibers']:
 bpy.data.objects.remove(bpy.data.objects[n],do_unlink=True)
# Remove only unlinked objects; retain original rig, face and eyes intact.
for o in list(bpy.data.objects):
 if o.name not in scene.objects and o.name.startswith(('V10_HeadB_','MarshalStudio53Rig')) and o.users==0:bpy.data.objects.remove(o)
bpy.data.orphans_purge(do_local_ids=True,do_linked_ids=False,do_recursive=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-native-v11-v3-complete.blend'),compress=True)
report={'scalp_curves':len(bpy.data.objects['V11_NATIVE_CURVES_SILVER_GROOM'].data.curves),'facial_curves':{n:len(bpy.data.objects[n].data.curves) for n in names},'source':'V3 scalp anchored + independent V6 facial native; exact B3 preserved','rig_bones':len(bpy.data.objects['MarshalStudio53Rig'].data.bones)}
(root/'native-complete-report.json').write_text(json.dumps(report,indent=2));print(report)
