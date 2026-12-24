import bpy,pathlib,json,hashlib,numpy as np
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-armored-v8.blend';src=P.parent/'marshal-body-v8-lower/lower-v4-final.blend'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
expected={o.name:np.asarray([v.co for v in o.data.vertices],dtype=np.float32)for o in bpy.context.scene.objects if o.name.startswith('Armor_Lower_')}
bpy.ops.wm.open_mainfile(filepath=str(f),load_ui=False,use_scripts=False)
diff={}
for name,arr in expected.items():
 o=bpy.data.objects[name];old=np.asarray([v.co for v in o.data.vertices],dtype=np.float32)
 assert old.shape==arr.shape
 change=arr-old
 if np.max(np.abs(change))>0:
  assert name.startswith('Armor_Lower_Sabaton_') and np.max(np.abs(change[:,:2]))==0
  for i,v in enumerate(o.data.vertices):v.co=arr[i]
  o.data.update()
  diff[name]={'maxDeltaM':float(np.max(np.abs(change))),'minVerticalDeltaM':float(np.min(change[:,2]))}
 assert np.array_equal(np.asarray([v.co for v in o.data.vertices],dtype=np.float32),arr)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(f))
man=json.loads((P/'assembly-manifest.json').read_text());man['final_authoring_sha256']=hashlib.sha256(f.read_bytes()).hexdigest();(P/'assembly-manifest.json').write_text(json.dumps(man,indent=2))
(P/'lower-authoring-exact.json').write_text(json.dumps({'exact_lower_source_vertices':True,'changed':diff},indent=2));print('exact lower source',diff,flush=True)
