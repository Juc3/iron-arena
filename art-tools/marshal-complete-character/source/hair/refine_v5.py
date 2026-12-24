import bpy,math,pathlib,numpy as np,json
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
hair=bpy.data.objects['Character_Hair_SweptLayers'];beard=bpy.data.objects['Character_Beard_ChinAndSideburns'];brow=bpy.data.objects['Character_Hair_Brows']
def clamp(x):return max(0,min(1,x))
def sm(x):x=clamp(x);return x*x*(3-2*x)
def rot(name,axis,deg):
 b=rig.pose.bones[name];a=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(a,math.radians(deg))
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def get(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());return [p.co.copy()for p in e.data.vertices],[tuple(p.vertices)for p in e.data.polygons]
def cards_at(acts,obj,count):
 reset()
 for k,a,d in acts:rot(k,a,d)
 bpy.context.view_layer.update();v,f=get(obj);tree=BVHTree.FromPolygons(v,f);cards=set()
 for o in bpy.context.scene.objects:
  if not o.name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold')):continue
  ov,of=get(o);other=BVHTree.FromPolygons(ov,of);pairs=tree.overlap(other)
  cards|={i//count for j,k in pairs for i in f[j]}
 reset();return cards
beard_cards=cards_at([('head',(1,0,0),18),('neck_01',(1,0,0),12)],beard,30)
hair_cards=cards_at([('head',(1,0,0),-20),('neck_01',(1,0,0),-8)],hair,51)
# Preserve every scalp and beard anchor; tune only the visually flexible tail of the 18 side-beard
# and 9 long rear cards measured contacting the collar in extreme poses.
for c in beard_cards:
 for k in range(30):
  v=beard.data.vertices[c*30+k];t=(k//3)/9;f=sm((t-.38)/.62)
  v.co.z+=.016*f;v.co.y-=.012*f
  head=beard.vertex_groups['head'];neck=beard.vertex_groups['neck_01']
  h=next(g.weight for g in v.groups if g.group==head.index)
  h=h*(1-.72*f);head.add([v.index],h,'REPLACE');neck.add([v.index],1-h,'REPLACE')
neck=hair.vertex_groups.new(name='neck_01');head=hair.vertex_groups['head']
for c in hair_cards:
 for k in range(51):
  v=hair.data.vertices[c*51+k];t=(k//3)/16;f=sm((t-.66)/.34)
  v.co.y+=.010*f;v.co.z+=.004*f
  h=1-.85*f;head.add([v.index],h,'REPLACE');neck.add([v.index],1-h,'REPLACE')
beard.data.update();hair.data.update()
# Face V2 locks eyelid-contact vertices; donor V3 material does not alter geometry.
p0=np.load(root.parent/'marshal-body-v9-head/head_displacements.npz')['after']
p1=np.load(root.parent/'marshal-body-v9-head/head_displacements-v2.npz')['after']
delta=p1-p0
changed=[i for i,v in enumerate(delta) if np.linalg.norm(v)>1e-8]
kd=KDTree(len(changed))
for i in changed:kd.insert(Vector(p0[i]),i)
kd.balance()
for v in brow.data.vertices:
 q,i,d=kd.find(v.co)
 if d<.012:v.co+=Vector(delta[i])*(1-sm(d/.012))
for name in ['Body_Inspection','Body_ClothedSkin']:
 o=bpy.data.objects[name]
 if len(o.data.vertices)==len(p1):
  for i in changed:o.data.vertices[i].co=Vector(p1[i])
  o.data.update()
reset()
manifest={'beard_tip_adjusted_cards':len(beard_cards),'rear_hair_tip_adjusted_cards':len(hair_cards),'source_face_remap_changed_vertices':len(changed),'body_shape_reference':'V9 V2 eye-locked geometry; final donor material unchanged geometry'}
(root/'hair-v5-corrections.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'hair-v5.blend'))
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in bpy.context.scene.objects:
 if o.name.startswith(('Character_Hair_','Character_Beard_')):o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'hair-v5.glb'),use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
