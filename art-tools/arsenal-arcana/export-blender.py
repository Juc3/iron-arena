"""Import portable original glTF meshes into an editable Blender studio file.
The GLBs preserve actual 3D source geometry, materials, UVs and named animation
pivots. They are authoring deliverables, not downloaded by game at startup.
"""
import bpy,sys,re
from pathlib import Path
from mathutils import Vector
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
ids=['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary']
for i,id in enumerate(ids):
 before=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(src/(id+'.glb')))
 imported=set(bpy.data.objects)-before
 col=bpy.data.collections.new(id);scene.collection.children.link(col)
 for obj in imported:
  for old in list(obj.users_collection):old.objects.unlink(obj)
  col.objects.link(obj)
 for obj in imported:
  if obj.parent not in imported:obj.location.x+=(i-2)*1.3
  if obj.type=='MESH':obj['source']='Exact authored independent 3D game visual with UV and linear vertex color'
 for img in bpy.data.images:
  if img.source=='FILE' and not img.packed_file:img.pack()
# Packed portable authoring file: never retain machine-specific source
# image paths, linked libraries, project URLs or internal output paths.
for i,img in enumerate(bpy.data.images):
 if img.source=='FILE':
  if not img.packed_file:img.pack()
  slug=re.sub(r'[^A-Za-z0-9_-]+','-',img.name).strip('-') or 'material'
  img.filepath=f'//textures/{slug}-{i:02d}.png'
assert not bpy.data.libraries,'editable archive must be self-contained'
for text in list(bpy.data.texts):bpy.data.texts.remove(text)
scene.render.filepath='//renders/arcana'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.07,.085,.12,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
def light(name,pos,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
light('Warm softbox',(-4,-6,7),1800,5,(1,.82,.64));light('Cool rim',(5,4,5),1350,5,(.68,.83,1));light('Soft frontal fill',(2,-5,3),900,5,(.78,.88,1))
cam=bpy.data.cameras.new('Studio camera');ob=bpy.data.objects.new('Studio camera',cam);scene.collection.objects.link(ob);ob.location=(0,-10.5,4.4);ob.rotation_euler=(Vector((0,0,.4))-ob.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=7.5;scene.camera=ob
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_distance=7.8
  for space in area.spaces:
   if space.type=='FILE_BROWSER' and space.params:
    space.params.directory=b'//'
    space.params.filename=''
bpy.ops.wm.save_as_mainfile(filepath=str(src/'Iron-Arena-Arcana.blend'),compress=True,relative_remap=False)
print('ARCANA_EDITABLE',len([o for o in bpy.data.objects if o.type=='MESH']),len([o for o in bpy.data.objects if o.type=='EMPTY']),len(bpy.data.materials),len(bpy.data.images))
