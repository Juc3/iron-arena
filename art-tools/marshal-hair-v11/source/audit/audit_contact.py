"""Independent read-only exact exported GLB hair contact diagnostic with actual V8 collar mesh.
blender -b -t 3 --python audit_contact.py -- candidate.glb report.json
Two independent identical-bind arms exercise same synthetic neck and upper-body poses.
Alpha masked faces BVH are conservative geometry candidates, not pixel-visible collisions.
"""
import bpy,sys,pathlib,json,math,hashlib
import numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from alpha_collision import material_meta,mask_info,classify,sample_alpha
P=pathlib.Path(__file__).resolve().parent.parent
args=sys.argv[sys.argv.index('--')+1:]
asset=pathlib.Path(args[0]).resolve();out=pathlib.Path(args[1]).resolve()
collar_src=P/'marshal-body-v8-assembly/marshal-armored-v8.glb'
collar_probe=pathlib.Path(__file__).resolve().parent/'collar-probe.glb'
collar_input=collar_probe if collar_probe.exists()else collar_src
BASE_NAMES=('V10_HeadB_ElderDonor','V10_HeadB_Eye_L','V10_HeadB_Eye_R')
prefixes=('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold','Marshal_Regalia_Mantle_Draped','Marshal_Regalia_Mantle_Oxblood')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'];assert len(rigs)==1
rig=rigs[0]
shapes={b.custom_shape for b in rig.pose.bones if b.custom_shape}
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in shapes and o.name!='Icosphere']
head=next(o for o in meshes if o.name.startswith(BASE_NAMES[0]))
eyes=[o for o in meshes if o.name.startswith(BASE_NAMES[1:])]
assert len(eyes)==2
groom=[o for o in meshes if o not in [head]+eyes];assert groom
before=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(collar_input))
added=set(bpy.context.scene.objects)-before
r2s=[o for o in added if o.type=='ARMATURE'];assert len(r2s)==1;collar_rig=r2s[0]
collar=[o for o in added if o.type=='MESH' and o.name.startswith(prefixes)];assert len(collar)==8,[o.name for o in collar]
for o in added:
 if o.type=='MESH' and o not in collar:bpy.data.objects.remove(o,do_unlink=True)
bpy.context.view_layer.update()
# Compare actual armature-space-rest world matrices to confirm shared coordinate system.
joint_err=max(abs((rig.matrix_world@b.matrix_local)[i][j]-(collar_rig.matrix_world@collar_rig.data.bones[b.name].matrix_local)[i][j]) for b in rig.data.bones for i in range(4)for j in range(4))
print('BIND_MAX_DELTA',joint_err,'HEAD',head.name,'eyes',[o.name for o in eyes],'groom',[o.name for o in groom], 'collar',[o.name for o in collar],flush=True)
def reset():
 for r in (rig,collar_rig):
  for b in r.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(rig,name,axis,deg):
 b=rig.pose.bones[name]
 loc=(rig.matrix_world@b.bone.matrix_local).to_quaternion().inverted()@Vector(axis)
 b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def coords(o,d):
 o.hide_set(False);ev=o.evaluated_get(d);m=ev.data;m.calc_loop_triangles()
 return [ev.matrix_world@v.co for v in m.vertices],[tuple(t.vertices)for t in m.loop_triangles]
def trees(o,d):
 v,f=coords(o,d)
 return v,f,BVHTree.FromPolygons(v,f,all_triangles=True)
poses={
 'neutral':[],
 'yaw_left':[('head',(0,0,1),28),('neck_01',(1,0,0),-10)],
 'yaw_right':[('head',(0,0,1),-28),('neck_01',(1,0,0),-10)],
 'half_down':[('head',(1,0,0),9),('neck_01',(1,0,0),6)],
 'down':[('head',(1,0,0),18),('neck_01',(1,0,0),12)],
 'up':[('head',(1,0,0),-20),('neck_01',(1,0,0),-8)],
 'tilt_left':[('head',(0,1,0),13),('neck_01',(0,1,0),6)],
 'tilt_right':[('head',(0,1,0),-13),('neck_01',(0,1,0),-6)],
 # Composite diagnostics, not measured live procedural gameplay transforms.
 'guard_upperbody':[('spine_02',(0,0,1),8),('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('head',(1,0,0),8),('neck_01',(1,0,0),5)],
 'crouch_upperbody':[('spine_01',(1,0,0),20),('spine_02',(1,0,0),10),('upperarm_l',(0,1,0),-25),('upperarm_r',(0,1,0),25),('neck_01',(1,0,0),-8),('head',(1,0,0),12)]
}
corrective_mode='--corrective' in args
report={'morph_mode':'fixture only: BeardChinDownCorrective 1 at down, 0.5 at half_down, 0 elsewhere' if corrective_mode else 'default imported morph weights', 'asset':str(asset),'sha256':hashlib.sha256(asset.read_bytes()).hexdigest(),'collar_asset_sha256':hashlib.sha256(collar_src.read_bytes()).hexdigest(),'collar_probe_sha256':hashlib.sha256(collar_input.read_bytes()).hexdigest(),'joint_max_world_rest_abs_delta':joint_err,'head':head.name,'eye_names':[o.name for o in eyes],'collar_names':[o.name for o in collar],'poses':{},'head_vs_collar_raw':{},'scope':'synthetic neck and upper-body diagnostic; BVH raw contacts + base-level alpha coverage samples (unknowns conservatively retained); signed nearest head roots. No gameplay pose or complete assembly claim.'}
def signed_points(points,tree):
 ds=[]
 for p in points:
  q,n,i,d=tree.find_nearest(p)
  if q is not None:ds.append((p-q).dot(n))
 a=np.asarray(ds)
 return {'samples':len(a),'signed_min_m':float(a.min()),'signed_p01_m':float(np.quantile(a,.01)),'inside_2mm':int((a<-.002).sum()),'inside_5mm':int((a<-.005).sum())}
if '--poses' in args:
 wanted=args[args.index('--poses')+1].split(',');poses={k:poses[k]for k in wanted}
meta=material_meta(asset);pixel_cache={}
masks={o.name:mask_info(o,meta,pixel_cache)for o in groom}
for pose,angles in poses.items():
 reset()
 if corrective_mode:
  for o in groom:
   keys=o.data.shape_keys
   if keys and 'BeardChinDownCorrective' in keys.key_blocks:keys.key_blocks['BeardChinDownCorrective'].value=({'down':1.,'half_down':.5}).get(pose,0.)
 for r in [rig,collar_rig]:
  for n,a,deg in angles:rotate(r,n,a,deg)
 bpy.context.view_layer.update();d=bpy.context.evaluated_depsgraph_get()
 _,_,ht=trees(head,d);et={o.name:trees(o,d)for o in eyes};ct={o.name:trees(o,d)for o in collar}
 r={}
 report['head_vs_collar_raw'][pose]={k:len(ht.overlap(x[2]))for k,x in ct.items()}
 for o in groom:
  v,f,t=trees(o,d)
  # Every vertex plus sampled face centroids; use deterministic stride for high-detail meshes.
  vstep=max(1,len(v)//25000);fstep=max(1,len(f)//25000)
  vs=v[::vstep];centers=[sum((v[j] for j in ff),Vector())/3 for ff in f[::fstep]]
  ev=o.evaluated_get(d);mesh=ev.data;mesh.calc_loop_triangles();mi=[tri.material_index for tri in mesh.loop_triangles];uv=mesh.uv_layers.active;uvs=[tuple(tuple(uv.data[l].uv)for l in tri.loops)for tri in mesh.loop_triangles] if uv else None
  def coverage(targets):
   return {name:classify(t.overlap(tree),v,f,cv,cf,uvs,mi,masks[o.name])for name,(cv,cf,tree)in targets.items()}
  covered_centers=[];unknown_centers=0;masked_centers=0
  for j,p in zip(range(0,len(f),fstep),centers):
   mask=masks[o.name][mi[j]] if mi[j]<len(masks[o.name]) else None
   if mask is None:covered_centers.append(p)
   elif mask.get('unknown') or uvs is None:unknown_centers+=1
   else:
    uvxy=sum((Vector(u)for u in uvs[j]),Vector((0,0)))/3
    if sample_alpha(uvxy,mask['alpha'])*mask['factor']>=mask['cutoff']:covered_centers.append(p)
    else:masked_centers+=1
  cs=signed_points(centers,ht);acs=cs if len(covered_centers)==len(centers) else signed_points(covered_centers,ht) if covered_centers else {'samples':0}
  r[o.name]={'vertex_samples':signed_points(vs,ht),'centroid_samples':cs,'alpha_covered_centroid_samples':acs,'unknown_centroid_alpha':unknown_centers,'masked_centroid_samples':masked_centers,'head_triangle_pairs_raw':len(t.overlap(ht)),'eye_triangle_pairs_raw':{k:len(t.overlap(x[2]))for k,x in et.items()},'collar_triangle_pairs_raw':{k:len(t.overlap(x[2]))for k,x in ct.items()},'eye_mask_coverage':coverage(et),'collar_mask_coverage':coverage(ct),'vertex_stride':vstep,'centroid_stride':fstep}
 report['poses'][pose]=r
 print(pose,[(name,rr['centroid_samples']['inside_2mm'],sum(rr['eye_triangle_pairs_raw'].values()),sum(rr['collar_triangle_pairs_raw'].values()))for name,rr in r.items()],flush=True)
out.write_text(json.dumps(report,indent=2))
