"""Independent exact-GLB neutral visible-layer neck/groom/collar intersection diagnostic.
No claims for other armor pose or deformed hair. 
blender -b -t 2 --python audit_neutral.py -- candidate.glb report.json
"""
import bpy,sys,pathlib,json,hashlib
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
P=pathlib.Path(__file__).resolve().parent.parent;sys.path.insert(0,str(P/'marshal-body-v11-audit'))
from alpha_collision import material_meta,mask_info,classify,sample_alpha
args=sys.argv[sys.argv.index('--')+1:];asset=pathlib.Path(args[0]).resolve();out=pathlib.Path(args[1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'];assert len(rigs)==1
rig=rigs[0];shapes={b.custom_shape for b in rig.pose.bones if b.custom_shape}
for o in shapes:
 if o:o.hide_render=True;o.hide_set(True)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in shapes and o.name!='Icosphere']
body=next((o for o in meshes if o.name.startswith('Body_ClothedSkin')),None)
inspection=next((o for o in meshes if o.name.startswith('Body_Inspection')),None)
# Match standard clothed viewer's visible layer; don't count hidden full-body duplicate.
if inspection:inspection.hide_render=True;inspection.hide_set(True)
head=next(o for o in meshes if o.name.startswith('V10_HeadB_ElderDonor'))
eyes=[o for o in meshes if o.name.startswith(('V10_HeadB_Eye_L','V10_HeadB_Eye_R'))];assert len(eyes)==2
groom=[o for o in meshes if o.name.startswith(('Character_Hair_V11_','Character_Beard_V11_'))]
seam=[o for o in meshes if any(k in o.name.lower()for k in ('neckbridge','neck_bridge','neckseam','neck_seam','necktransition','neck_transition'))]
collar=[o for o in meshes if o.name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold','Marshal_Regalia_Mantle_Draped','Marshal_Regalia_Mantle_Oxblood','Character_Cloak_ShoulderFold'))]
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
def trees(o):
 ev=o.evaluated_get(dg);m=ev.data;m.calc_loop_triangles();v=[ev.matrix_world@x.co for x in m.vertices];f=[tuple(t.vertices)for t in m.loop_triangles]
 return v,f,BVHTree.FromPolygons(v,f,all_triangles=True)
H=trees(head);B=trees(body)if body else None;E={o.name:trees(o)for o in eyes};C={o.name:trees(o)for o in collar};S={o.name:trees(o)for o in seam}
meta=material_meta(asset);cache={}
def overlap(u,v):return len(u[2].overlap(v[2]))
r={'asset':asset.name,'asset_sha256':hashlib.sha256(asset.read_bytes()).hexdigest(),'rig_bones':len(rig.pose.bones),'visible_body':body.name if body else None,'inspection_hidden_for_review':inspection.name if inspection else None,'head':head.name,'groom_names':[o.name for o in groom],'seam_names':[o.name for o in seam],'collar_names':[o.name for o in collar],'head_eye_raw':{k:overlap(H,x)for k,x in E.items()},'head_collar_raw':{k:overlap(H,x)for k,x in C.items()},'head_clothedskin_raw':overlap(H,B)if B else None,'head_seam_raw':{k:overlap(H,x)for k,x in S.items()},'seam_collar_raw':{k:{q:overlap(v,x)for q,x in C.items()}for k,v in S.items()},'groom':{}}
for o in groom:
 v,f,T=trees(o);ev=o.evaluated_get(dg);m=ev.data;m.calc_loop_triangles();uv=m.uv_layers.active;uvs=[tuple(tuple(uv.data[l].uv)for l in t.loops)for t in m.loop_triangles]if uv else None;mi=[t.material_index for t in m.loop_triangles];masks=mask_info(o,meta,cache)
 def cov(targets):return {k:classify(T.overlap(x[2]),v,f,x[0],x[1],uvs,mi,masks)for k,x in targets.items()}
 r['groom'][o.name]={'eye_mask_contact':cov(E),'collar_mask_contact':cov(C),'head_raw_pairs':len(T.overlap(H[2])),'head_deep_alpha_covered_centroids':0}
 for j,ff in enumerate(f):
  mask=masks[mi[j]]if mi[j]<len(masks)else None
  if mask is not None:
   if mask.get('unknown')or uvs is None:continue
   uvxy=sum((Vector(uv)for uv in uvs[j]),Vector((0,0)))/3
   if sample_alpha(uvxy,mask['alpha'])*mask['factor']<mask['cutoff']:continue
  p=sum((v[k]for k in ff),Vector())/3;q,n,idx,d=H[2].find_nearest(p)
  if q is not None and (p-q).dot(n)<-.002:r['groom'][o.name]['head_deep_alpha_covered_centroids']+=1
out.write_text(json.dumps(r,indent=2));print(json.dumps({k:v for k,v in r.items()if k!='groom'},indent=2))
print('GROOM',[(k,sum(q['raw_pairs']for q in v['eye_mask_contact'].values()),sum(q['raw_pairs']for q in v['collar_mask_contact'].values()),v['head_deep_alpha_covered_centroids'])for k,v in r['groom'].items()])
