import bpy,pathlib,json,math,hashlib
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-armored-v8.blend'
bpy.ops.wm.open_mainfile(filepath=str(f),load_ui=False,use_scripts=False)
# Exact same deterministic material operations as specialist V5; source art, geometry, rig unchanged.
src=P.parent/'marshal-body-v8-gauntlets/material_v5.py'
script=src.read_text()
start=script.index("mods=[o")
end=script.index("bpy.ops.object.select_all")
exec(script[start:end])
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(f))
man=json.loads((P/'assembly-manifest.json').read_text());man['final_authoring_sha256']=hashlib.sha256(f.read_bytes()).hexdigest();(P/'assembly-manifest.json').write_text(json.dumps(man,indent=2))
