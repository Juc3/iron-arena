exec(open('marshal-body-v7-correctives/axilla_exp.py').read().split("for fac in [")[0])
# Select proven shoulder transfer with additional small neighborhood sweep.
base=baseline
for factor in [-.45,-.50,-.55,-.60,-.65,-.70]:
 a=axw(factor,1.)
 # prune >4 effects, keep exactly normalized and leave untouched vertices identical.
 changed=np.max(np.abs(a-W),axis=1)>1e-7
 inds=np.argpartition(a,-4,axis=1)[:,:-4]
 np.put_along_axis(a,inds,0,axis=1)
 a[changed]/=a[changed].sum(1)[:,None];a[~changed]=W[~changed]
 V=skin(a,'relaxed');pairs,ratio,lo,hi=test(V)
 print('TUNE',factor,len(pairs-base),np.round(ratio,3),lo,hi,'changed',changed.sum(),flush=True)
 if factor==-0.55:wfinal=a.copy()
# Evaluate exact chosen candidate at all original poses.
results={}
for k in poses:
 V=skin(wfinal,k)
 old,rs,ls,hs=test(skin(W,k));new,ratio,lo,hi=test(V)
 results[k]={'old':len(old-base),'new':len(new-base),'new_total':len(new),'old_ratios':rs,'new_ratios':ratio,'old_low_high':[ls,hs],'new_low_high':[lo,hi]}
 print('FINAL',k,results[k],flush=True)
(root/'correction-report.json').write_text(json.dumps({'baseline_pairs':len(base),'poses':results,'rest_coordinates_unchanged':True,'bones_unchanged':True,'vertex_count':len(P),'triangles':len(F),'changed_weight_vertices':int((np.max(np.abs(wfinal-W),axis=1)>1e-7).sum())},indent=2))
clear();changed=np.where(np.max(np.abs(wfinal-W),axis=1)>1e-7)[0]
# Update only changed source body verts. Exact positions, UVs, topology and rig untouched.
for i in changed:
 v=body.data.vertices[int(i)]
 for gi in [gr.group for gr in v.groups]:
  group=body.vertex_groups[gi]
  if group.name in ind:group.remove([int(i)])
 for n in np.where(wfinal[i]>1e-8)[0]:
  body.vertex_groups[names[n]].add([int(i)],float(wfinal[i,n]),'REPLACE')
np.savez(root/'exact-corrective-weights.npz',positions=P,faces=F,names=np.array(names),before=W,after=wfinal,changed=changed)
# Skin-only export, no non-portable corrective modifier.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o==rig or o==body or o.name.startswith('Marshal_ScanEyeFixed'):o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'studio-body-v7.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'studio-body-v7.blend'))
