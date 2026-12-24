"""Read-only compare B3 face and rig against the selected native master; audit root attachment."""
import bpy,pathlib,hashlib,json,sys,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];tag=args[0] if args else 'v3'
def fingerprint():
 scene=bpy.context.scene
 data={}
 for name in ['V10_HeadB_ElderDonor','V10_HeadB_Eye_L','V10_HeadB_Eye_R']:
  o=bpy.data.objects[name];m=o.data
  v=np.zeros(len(m.vertices)*3,dtype=np.float32);m.vertices.foreach_get('co',v)
  lp=np.zeros(len(m.loops),dtype=np.int32);m.loops.foreach_get('vertex_index',lp)
  h=hashlib.sha256(v.tobytes()+lp.tobytes())
  for uv in m.uv_layers:
   a=np.zeros(len(uv.data)*2,dtype=np.float32);uv.data.foreach_get('uv',a);h.update(a.tobytes())
  for vert in m.vertices:
   for g in vert.groups:h.update(np.array([g.group,g.weight],dtype=np.float64).tobytes())
  h.update(np.array(o.matrix_world,dtype=np.float32).tobytes())
  data[name]=h.hexdigest()
 rig=bpy.data.objects['MarshalStudio53Rig'];h=hashlib.sha256()
 for b in rig.data.bones:
  h.update(b.name.encode());h.update((b.parent.name if b.parent else '').encode());h.update(np.array(b.matrix_local,dtype=np.float64).tobytes())
 data['rig']=h.hexdigest();data['joint_count']=len(rig.data.bones)
 return data
bpy.ops.wm.open_mainfile(filepath=str(root.parent/'marshal-body-v10-release/head-b3-v8-combined.blend'),use_scripts=False)
baseline=fingerprint()
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-native-v11-v3-complete.blend'),use_scripts=False)
candidate=fingerprint();assert baseline==candidate
head=bpy.data.objects['V10_HeadB_ElderDonor'];verts=[head.matrix_world@v.co for v in head.data.vertices]
tree=BVHTree.FromPolygons(verts,[tuple(p.vertices) for p in head.data.polygons])
report={'face_and_rig_exact_match':baseline==candidate,'fingerprints':baseline,'candidate':tag,'scope':'static native master; runtime cards independently skinned and audited'}
for name in ('V11_PRIMARY_GUIDES_editable','V11_NATIVE_CURVES_SILVER_GROOM','Character_Beard_V11_ArticulatedTufts_native','Character_Beard_V11_MoustacheTufts_native','Character_Hair_V11_BrowTufts_native'):
 c=bpy.data.objects[name].data;offsets=[o.value for o in c.curve_offset_data];pos=c.position_data;roots=[];inside=0
 for start in offsets[:-1]:
  p=Vector(pos[start].vector);q,n,i,d=tree.find_nearest(p);roots.append(d);inside+=((p-q).dot(n)<-1e-6)
 report[name]={'curves':len(c.curves),'points':len(c.points),'max_root_distance_m':max(roots),'mean_root_distance_m':sum(roots)/len(roots),'inside_roots':inside,'surface':c.surface.name,'surface_uv_map':c.surface_uv_map,'uv_attachments':len(c.attributes['surface_uv_coordinate'].data)}
(root/f'audit-native-{tag}.json').write_text(json.dumps(report,indent=2));print(report)
