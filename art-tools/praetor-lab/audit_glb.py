"""Blender reimport checks on the actual browser model, not the generator state."""
import bpy,sys,math
from mathutils import Vector
p=sys.argv[sys.argv.index('--')+1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=p)
s=bpy.context.scene; s.render.fps=30
ob=bpy.data.objects
def pos(o):return o.matrix_world.translation.copy()
def bounds():
 vals=[o.matrix_world @ Vector(co) for o in s.objects if o.type=='MESH' for co in o.bound_box]
 return [round(min(x[i] for x in vals),4) for i in range(3)],[round(max(x[i] for x in vals),4) for i in range(3)]
start=None;drift=0;gap=0;high=0;floor=(1,None,None)
for f in range(1,37):
 s.frame_set(f);bpy.context.view_layer.update()
 for o in s.objects:
  if o.type=='MESH':
   z=min((o.matrix_world @ v.co).z for v in o.data.vertices)
   if z<floor[0]:floor=(z,o.name,f)
 lf=pos(ob['Foot -1'])
 if start is None:start=lf;print('REST_BOUNDS',bounds())
 drift=max(drift,(lf-start).length)
 for i in [-1,1]:
  h=ob[f'Hand {i}']; assert h.parent==ob['Weapon']
  a=ob[f'Forearm {i}']
  gap=max(gap,((a.matrix_world@Vector((0,0,-.32)))-pos(h)).length)
 high=max(high,pos(ob['Weapon']).z)
 print('STAGE',f,bounds()) if f in (17,22,36) else None
print('ACTUAL FLOOR',floor)
print('AUDIT: left foot drift=',drift,'forearm tip gap=',gap,'weapon grip peak Z=',high)
assert drift<.0001 and gap<.001 and high>1.5
