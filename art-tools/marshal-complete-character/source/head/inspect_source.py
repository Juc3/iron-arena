import bpy,numpy as np, pathlib
bpy.ops.wm.open_mainfile(filepath='marshal-body-v8-assembly/marshal-armored-v8.blend',use_scripts=False)
for o in bpy.context.scene.objects:
 if o.type=='MESH' and ('Body' in o.name or 'Eye' in o.name):
  print(o.name,len(o.data.vertices),len(o.data.polygons),'hide_render',o.hide_render,'mats',[(m.name if m else None)for m in o.data.materials],'UV',list(o.data.uv_layers.keys()))
  if 'Body' not in o.name:continue
  m=o.data;m.calc_loop_triangles();V=np.array([v.co for v in m.vertices]);N=np.array([v.normal for v in m.vertices]);F=np.array([t.vertices[:]for t in m.loop_triangles]);uv=np.array([m.uv_layers.active.data[i].uv[:]for i in range(len(m.loops))]);fl=np.array([t.loops[:]for t in m.loop_triangles]);P=np.array([t.polygon_index for t in m.loop_triangles]);MI=np.array([f.material_index for f in m.polygons]);print('head verts',int((V[:,2]>1.60).sum()),'head bounds',V[V[:,2]>1.6].min(0),V[V[:,2]>1.6].max(0),'material polys',np.unique(MI,return_counts=True))
  np.savez('marshal-body-v9-head/'+o.name+'.npz',V=V,N=N,F=F,uv=uv,fl=fl,p=P,mi=MI)
for r in [o for o in bpy.context.scene.objects if o.type=='ARMATURE']:
 print('RIG',r.name,len(r.data.bones),r.data.bones['head'].head_local[:],r.data.bones['head'].tail_local[:],r.data.bones['neck_01'].head_local[:] if r.data.bones.get('neck_01') else None)
