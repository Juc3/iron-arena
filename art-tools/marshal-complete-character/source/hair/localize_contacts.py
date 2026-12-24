import bpy,math,pathlib
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
def rot(name,axis,deg):
 b=rig.pose.bones[name];a=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(a,math.radians(deg))
def get(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
 v=[p.co.copy()for p in e.data.vertices];f=[tuple(p.vertices)for p in e.data.polygons];return v,f
for pose,acts,mesh,count in [('down',[('head',(1,0,0),18),('neck_01',(1,0,0),12)],'Character_Beard_ChinAndSideburns',30),('up',[('head',(1,0,0),-20),('neck_01',(1,0,0),-8)],'Character_Hair_SweptLayers',51)]:
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 for k,a,d in acts:rot(k,a,d)
 bpy.context.view_layer.update()
 ob=bpy.data.objects[mesh];v,f=get(ob);obtree=BVHTree.FromPolygons(v,f)
 for other in [o for o in bpy.context.scene.objects if o.name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold'))]:
  ov,of=get(other);tree=BVHTree.FromPolygons(ov,of);over=obtree.overlap(tree)
  if not over:continue
  inds=sorted({i for j,k in over for i in f[j]});cards={i//count for i in inds}
  print(pose,other.name,'contacts',len(over),'cards',len(cards),'indices',[(i//count,round((i%count)//3/(count//3-1),2),tuple(round(x,3)for x in ob.data.vertices[i].co),tuple(round(x,3)for x in v[i]))for i in inds[:20]])
