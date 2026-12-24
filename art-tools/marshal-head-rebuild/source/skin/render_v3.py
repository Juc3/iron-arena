import bpy,sys,math
from pathlib import Path
from mathutils import Vector
p=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(p.parent/'marshal-body-v10-head/mint-old-man-original.glb'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH');m=o.active_material
for n in m.node_tree.nodes:
 if n.type=='TEX_IMAGE':
  name=n.image.name
  path={'diffuse':'ash-v3-color.png','normal':'ash-v3-normal.png','orm':'ash-v3-orm.png'}[name]
  n.image=bpy.data.images.load(str(p/path))
  if name!='diffuse':n.image.colorspace_settings.name='Non-Color'
for n in m.node_tree.nodes:
 if n.type=='BSDF_PRINCIPLED':n.inputs['Specular IOR Level'].default_value=.26
s=bpy.context.scene;s.world=bpy.data.worlds.new('World');s.world.color=(.16,.16,.16)
s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False;s.render.resolution_x=512;s.render.resolution_y=640;s.render.resolution_percentage=100
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size in [((3,-4,4),620,4),((-3,-3,1),240,4),((0,3,3),300,3)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.2))
for name,loc,target in [('front',(0,-4,.35),(0,0,.16)),('quarter',(2.7,-3.7,.1),(0,0,.16))]:
 bpy.ops.object.camera_add(location=loc);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=2.1;s.camera=o;s.render.filepath=str(p/f'ash-v3-{name}.png');bpy.ops.render.render(write_still=True)
