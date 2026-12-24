import bpy, pathlib,math,json,numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-v8-gauntlets-v4.blend'),use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');pb=rig.pose.bones
body=bpy.data.objects['Body_Inspection'];plates=[o for o in bpy.context.scene.objects if o.name.startswith('Armor_Gauntlets_')];gloves=[o for o in plates if 'Glove_' in o.name];hard=[o for o in plates if o not in gloves]
def update():bpy.context.view_layer.update()
def clear():
 for b in pb:b.matrix_basis=Matrix.Identity(4)
 update()
def align(name,direction):
 b=pb[name];want=Vector(direction).normalized();have=(b.tail-b.head).normalized();q=have.rotation_difference(want);m=b.matrix.copy()
 b.matrix=Matrix.Translation(b.head)@q.to_matrix().to_4x4()@Matrix.Translation(-b.head)@m;update()
def vec(name):return (pb[name].tail-pb[name].head).normalized()
def perp(d,p):return(p-d*d.dot(p)).normalized()
def arm(s,outward=13,forward_deg=0,flex=12):
 sg=1 if s=='l' else -1;o=math.radians(outward);f=math.radians(forward_deg)
 upper=Vector((sg*math.sin(o),-math.cos(o)*math.sin(f),-math.cos(o)*math.cos(f)));align('upperarm_'+s,upper)
 d=vec('upperarm_'+s);p=perp(d,Vector((0,-1,0)));a=math.radians(flex);lo=math.cos(a)*d+math.sin(a)*p
 align('lowerarm_'+s,lo);align('hand_'+s,lo)
def leg(s,fwd=0,flex=4,out=0):
 sg=1 if s=='l' else -1;a=math.radians(out);f=math.radians(fwd)
 up=Vector((sg*math.sin(a),-math.cos(a)*math.sin(f),-math.cos(a)*math.cos(f)));align('thigh_'+s,up)
 d=vec('thigh_'+s);p=perp(d,Vector((0,1,0)));a=math.radians(flex);lo=math.cos(a)*d+math.sin(a)*p
 align('calf_'+s,lo);align('foot_'+s,(0,-.82,-.57))
def fingers(s,values):
 sg=1 if s=='l' else -1
 for d in ['index','middle','ring','pinky','thumb']:
  for j,deg in enumerate(values,1):
   n=f'{d}_{j:02}_{s}';b=pb[n];dr=vec(n);inward=Vector((-sg,0,0));axis=dr.cross(perp(dr,inward)).normalized()
   # convert desired rotation into bone rest local frame relative to current parent pose.
   local=(b.matrix.to_quaternion().inverted()@axis).normalized()
   b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(local,math.radians(deg*(.55 if d=='thumb' else 1)))
   update()
def pose(k):
 clear()
 if k=='bind':return
 for s in ['l','r']:arm(s)
 if k=='guard':
  arm('l',25,25,75);arm('r',25,18,60)
 elif k=='stride':
  arm('l',15,-18,17);arm('r',15,18,35);leg('l',31,17,2);leg('r',-18,35,2)
 elif k=='light_grip':
  arm('l',25,25,45);arm('r',25,25,45)
  for s in ['l','r']:fingers(s,[15,20,12])
 elif k=='deep_grip':
  arm('l',25,25,45);arm('r',25,25,45)
  for s in ['l','r']:fingers(s,[30,38,22])
 elif k=='wrist_bend':
  for s in ['l','r']:
   d=vec('hand_'+s);p=perp(d,Vector((-1 if s=='l' else 1,0,0)));a=math.radians(18);align('hand_'+s,math.cos(a)*d+math.sin(a)*p)
 update()
class Mesh:
 def __init__(self,o):
  self.o=o;o.data.calc_loop_triangles();self.F=[t.vertices[:] for t in o.data.loop_triangles];self.v0=np.array([v.co for v in o.data.vertices]);self.E=np.array([e.vertices[:] for e in o.data.edges]);self.e0=np.linalg.norm(self.v0[self.E[:,0]]-self.v0[self.E[:,1]],axis=1)
 def eval(self):
  z=self.o.evaluated_get(bpy.context.evaluated_depsgraph_get());v=np.array([z.matrix_world@p.co for p in z.data.vertices]);t=BVHTree.FromPolygons(v,self.F,all_triangles=True);ratio=np.linalg.norm(v[self.E[:,0]]-v[self.E[:,1]],axis=1)/np.maximum(self.e0,1e-7);return v,t,float(np.max(np.abs(ratio-1)))
meshes={o.name:Mesh(o)for o in [body,*plates]}
result={}
for k in ['bind','relaxed','guard','stride','light_grip','deep_grip','wrist_bend']:
 pose(k);ev={n:m.eval()for n,m in meshes.items()};bt=ev[body.name][1]
 bodycross={};glovecross={};glovemat={};inter={};rigid={}
 for o in plates:
  n=o.name;v,t,stretch=ev[n];pairs=bt.overlap(t)
  if pairs:bodycross[n]=len(pairs)
  if o in hard:
   rigid[n]=stretch
   g=next(g for g in gloves if g.name[-1]==n[-1]);gt=ev[g.name][1];pairs=gt.overlap(t)
   if pairs:
    glovecross[n]=len(pairs)
    import collections
    o.data.calc_loop_triangles()
    glovemat[n]=dict(collections.Counter(o.data.materials[o.data.polygons[o.data.loop_triangles[j].polygon_index].material_index].name for i,j in pairs))
 for i,a in enumerate(hard):
  for b in hard[i+1:]:
   if a.name[-1]!=b.name[-1]:continue
   pairs=ev[a.name][1].overlap(ev[b.name][1])
   if pairs:inter[a.name+' / '+b.name]=len(pairs)
 result[k]={'body_crossings':bodycross,'plate_glove_crossings':glovecross,'glove_crossing_materials':glovemat,'plate_plate_crossings':inter,'max_rigid_edge_change':max(rigid.values()) if rigid else None}
 print('POSE',k,'BODY',sum(bodycross.values()),'GLOVE',sum(glovecross.values()),'PLATES',sum(inter.values()),'RIGID',max(rigid.values()) if rigid else None,flush=True)
(root/'fit-audit-v4-visible.json').write_text(json.dumps(result,indent=2))
