import bpy,pathlib,numpy as np,json
root=pathlib.Path(__file__).resolve().parent
x=np.load(root/'exact-corrective-weights.npz')
def read(path):
 bpy.ops.wm.open_mainfile(filepath=str(path),use_scripts=False)
 b=next(o for o in bpy.context.scene.objects if 'ContinuousAnatomy' in o.name);r=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
 P=np.array([v.co for v in b.data.vertices]);b.data.calc_loop_triangles();F=np.array([f.vertices[:] for f in b.data.loop_triangles]);W=np.zeros_like(x['before']);idx={n:i for i,n in enumerate(x['names'])}
 for v in b.data.vertices:
  for g in v.groups:
   n=b.vertex_groups[g.group].name
   if n in idx:W[v.index,idx[n]]=g.weight
 R={bone.name:(bone.parent.name if bone.parent else None, [list(v)for v in bone.matrix_local],list(bone.head_local),list(bone.tail_local)) for bone in r.data.bones}
 return P,F,W,R
p,f,w,r=read(root.parent/'marshal-body-v6-studio/studio-body-v2.blend');p1,f1,w1,r1=read(root/'studio-body-v7.blend')
m={'positions_exact':bool(np.array_equal(p,p1)),'faces_exact':bool(np.array_equal(f,f1)),'bone_hierarchy_bind_exact':r==r1,'max_weight_delta_expected':float(np.max(np.abs(w1-x['after']))),'max_weight_sum_error':float(np.max(np.abs(w1.sum(1)-1))),'max_influences':int((w1>1e-8).sum(1).max()),'changed_vertices':int((np.max(np.abs(w-w1),axis=1)>1e-7).sum())}
print(m);(root/'source-exact.json').write_text(json.dumps(m,indent=2));assert m['positions_exact'] and m['faces_exact'] and m['bone_hierarchy_bind_exact'] and m['max_weight_delta_expected']<1e-6 and m['max_influences']<=4
