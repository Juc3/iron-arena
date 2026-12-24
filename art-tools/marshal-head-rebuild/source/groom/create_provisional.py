import bpy,numpy as np,pathlib
p=pathlib.Path(__file__).resolve().parent
a=np.load(p.parent/'marshal-body-v10-head/mint-normalized.npz')
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('provisional donor');m.from_pydata(a['V'].tolist(),[],a['F'].tolist());m.update()
o=bpy.data.objects.new('Head_Provisional_B',m);bpy.context.scene.collection.objects.link(o)
for f in m.polygons:f.use_smooth=True
mat=bpy.data.materials.new('provisional clay');mat.diffuse_color=(.65,.45,.34,1);m.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=str(p/'provisional-b.blend'))
