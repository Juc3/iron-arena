import bpy,pathlib,json,math,random
from mathutils import Vector
from mathutils.kdtree import KDTree
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['Body_Inspection'];ob=bpy.data.objects['Character_Beard_ChinAndSideburns'];mu=bpy.data.objects['Character_Beard_Moustache']
inds=[v.index for v in body.data.vertices if v.co.z>1.60]
kd=KDTree(len(inds))
for i in inds:kd.insert(body.data.vertices[i].co,i)
kd.balance()
def clamp(x):return max(0,min(1,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def source_weight(pt):
 co,i,d=kd.find(pt);v=body.data.vertices[i]
 w={body.vertex_groups[g.group].name:g.weight for g in v.groups}
 h=w.get('head',0);n=w.get('neck_01',0)
 return h/max(.00001,h+n)
def fit(obj,count,beard):
 head=obj.vertex_groups.get('head');neck=obj.vertex_groups.get('neck_01')or obj.vertex_groups.new(name='neck_01')
 for start in range(0,len(obj.data.vertices),count):
  anchor=obj.data.vertices[start+1].co
  rootHead=source_weight(anchor)
  for k in range(count):
   v=obj.data.vertices[start+k];t=(k//3)/max(1,(count//3-1));h=rootHead
   # Beard root follows exactly the nearby skin weighting, natural flexible tip transitions at collar.
   # Use the head+neck canonical joints only; all weights sum to one.
   if beard:
    if v.co.z>1.618:h=.60*rootHead+.40*source_weight(v.co)
    blend=smooth((1.618-v.co.z)/.022)*smooth(t*1.45)*.88
    h=h*(1-blend)
   else:h=.65*rootHead+.35*source_weight(v.co)
   h=clamp(h);head.add([v.index],h,'REPLACE');neck.add([v.index],1-h,'REPLACE')
 obj['flexible_beard_tip']='B2 skin-compatible root weights; local neck01 blend at lower flexible chin tips'
# Flowing, asymmetrical long nape locks: extend selected layered ribbons rather than a solid cap.
hair=bpy.data.objects['Character_Hair_SweptLayers'];r=random.Random(8929)
extended=0
for start in range(0,len(hair.data.vertices),51):
 tip=hair.data.vertices[start+49].co.copy()
 if tip.y<.032 or tip.z<1.64 or tip.z>1.79:continue
 # Favor the left side for an asymmetrical age-worn swept silhouette.
 prob=.70 if tip.x<-.02 else (.55 if tip.x>.025 else .43)
 if r.random()>prob:continue
 length=r.uniform(.018,.055)
 if tip.x>.025:length*=.77
 lift=r.uniform(.006,.020);sway=r.uniform(-.013,.006)
 for k in range(51):
  v=hair.data.vertices[start+k];t=(k//3)/16
  f=smooth((t-.53)/.47)
  v.co.z=max(1.613,v.co.z-length*f)
  v.co.y+=lift*f+.004*math.sin(t*9)*f
  v.co.x+=sway*f+.003*math.sin(t*10)*f
 extended+=1
hair.data.update();hair['nape_extended_cards']=extended
# Varied pointed chin, not a squared-off beard. Flexible tip weighting is applied below.
for start in range(0,len(ob.data.vertices),30):
 end=ob.data.vertices[start+28].co.copy()
 if abs(end.x)<.014 and end.z<1.611:
  delta=r.uniform(.002,.008)
  for k in range(30):
   t=(k//3)/9;f=smooth((t-.55)/.45)
   ob.data.vertices[start+k].co.z-=delta*f
   ob.data.vertices[start+k].co.y-=.0025*f
ob.data.update()
fit(ob,30,True);fit(mu,24,False)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'hair-v4.blend'))
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in bpy.context.scene.objects:
 if o.name.startswith(('Character_Hair_','Character_Beard_')):o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'hair-v4.glb'),use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
