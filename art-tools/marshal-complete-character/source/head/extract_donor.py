import bpy,numpy as np,pathlib
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root.parent/'character-pipeline-research/mpfb-old-male-rig-probe.glb'))
o=max([o for o in bpy.context.scene.objects if o.type=='MESH'],key=lambda o:len(o.data.vertices))
m=o.data;m.calc_loop_triangles();V=np.array([o.matrix_world@v.co for v in m.vertices]);F=np.array([t.vertices[:]for t in m.loop_triangles]);uv=np.array([m.uv_layers.active.data[i].uv[:]for i in range(len(m.loops))]);fl=np.array([t.loops[:]for t in m.loop_triangles]);N=np.array([v.normal for v in m.vertices]);np.savez(root/'donor_old_mpfb.npz',V=V,F=F,uv=uv,fl=fl,N=N)
q=V[V[:,2]>V[:,2].max()-.25];print('donor',o.name,V.min(0),V.max(0),q.min(0),q.max(0))
