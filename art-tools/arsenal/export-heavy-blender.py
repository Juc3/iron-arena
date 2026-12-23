"""Editable, purely visual Heavy artifact source from exact Three.js buffers.
Usage: blender -b --python export-heavy-blender.py -- scene.json textures/ out/
Each standalone GLB remains at its zero grip anchor; .blend gallery is laid out.
Projected source art and handmade surface maps are packed. No fabrication data.
"""
import bpy,json,math,sys,os
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
src,texture_dir,out=map(lambda p:Path(p).resolve(),args)
out.mkdir(parents=True,exist_ok=True)
data=json.loads(src.read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for col in list(bpy.data.collections):
 if col.name!='Collection' and col.users==0:bpy.data.collections.remove(col)
imgs={}
def image(kind,suffix,noncolor=False):
 key=(kind,suffix)
 if key not in imgs:
  p=texture_dir/f'heavy-{kind}-{suffix}.webp'
  if not p.is_file():raise FileNotFoundError(p)
  im=bpy.data.images.load(str(p),check_existing=True)
  if noncolor:im.colorspace_settings.name='Non-Color'
  im.pack();safe='//textures/'+p.name;im.filepath_raw=safe
  for packed in im.packed_files:packed.filepath=safe
  imgs[key]=im
 return imgs[key]
ordinary={'bell-interior':'bronze','metal':'bronze','shell':'charcoal','ceramic':'ceramic','redPaint':'burgundy','grip':'charcoal'}
materials={}
def material(key,spec):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(f'Foundry heavy | {key}');m.use_nodes=True;n=m.node_tree.nodes;links=m.node_tree.links
 bs=n.get('Principled BSDF');outn=n.get('Material Output')
 def input(name,value):
  if name in bs.inputs:bs.inputs[name].default_value=value
 def tex(kind,suffix,noncolor=False,repeat=True):
  a=n.new('ShaderNodeTexImage');a.label=f'{kind} / {suffix}';a.image=image(kind,suffix,noncolor)
  a.interpolation='Linear';a.extension='REPEAT' if repeat else 'EXTEND'
  return a.outputs['Color']
 def vertex():
  a=n.new('ShaderNodeVertexColor');a.layer_name='Color';return a.outputs['Color']
 input('Metallic',spec['metalness']);input('Roughness',spec['roughness']);input('Base Color',(*spec['color'],1))
 if spec.get('clearcoat',0):
  input('Coat Weight',spec['clearcoat']);input('Coat Roughness',spec.get('clearcoatRoughness',.2))
 if spec['basic']:
  em=n.new('ShaderNodeEmission');links.new(vertex(),em.inputs['Color']);em.inputs['Strength'].default_value=1
  links.new(em.outputs['Emission'],outn.inputs['Surface'])
 elif key in ordinary:
  kind=ordinary[key];im=tex(kind,'color')
  if spec['vertexColors']:
   multiply=n.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1
   links.new(im,multiply.inputs[1]);links.new(vertex(),multiply.inputs[2]);links.new(multiply.outputs['Color'],bs.inputs['Base Color'])
  else:links.new(im,bs.inputs['Base Color'])
  norm=n.new('ShaderNodeNormalMap');norm.inputs['Strength'].default_value=spec['normalScale'][0] if spec.get('normalScale') else .7
  links.new(tex(kind,'normal',True),norm.inputs['Color']);links.new(norm.outputs['Normal'],bs.inputs['Normal'])
  if spec.get('emissive'):
   input('Emission Color',(*spec['emissive'],1));input('Emission Strength',spec['emissiveIntensity'])
 elif key=='rift-facet':
  im=tex('rift-facet','color');links.new(im,bs.inputs['Base Color'])
  norm=n.new('ShaderNodeNormalMap');norm.inputs['Strength'].default_value=spec['normalScale'][0]
  links.new(tex('rift-facet','normal',True),norm.inputs['Color']);links.new(norm.outputs['Normal'],bs.inputs['Normal'])
  links.new(im,bs.inputs['Emission Color']);input('Emission Strength',spec['emissiveIntensity'])
 elif (texture_dir/f'heavy-{key}-projection.webp').is_file():
  im=tex(key,'projection',repeat=False);links.new(im,bs.inputs['Base Color'])
  norm=n.new('ShaderNodeNormalMap');norm.inputs['Strength'].default_value=spec['normalScale'][0] if spec.get('normalScale') else .82
  links.new(tex(key,'relief',True,False),norm.inputs['Color']);links.new(norm.outputs['Normal'],bs.inputs['Normal'])
  links.new(im,bs.inputs['Emission Color']);input('Emission Strength',spec['emissiveIntensity'])
 else:
  if spec['vertexColors']:links.new(vertex(),bs.inputs['Base Color'])
  if spec.get('emissive'):
   input('Emission Color',(*spec['emissive'],1));input('Emission Strength',spec['emissiveIntensity'])
 materials[key]=m;return m
def xyz(a,i):return (a[3*i],-a[3*i+2],a[3*i+1])
roots=[]
for id,obj in data.items():
 col=bpy.data.collections.new(id);bpy.context.scene.collection.children.link(col)
 root=bpy.data.objects.new(f'{obj["name"]} | visual grip origin',None);col.objects.link(root);root.empty_display_type='PLAIN_AXES';root.empty_display_size=.1
 root['visual_asset']='Original fictional Iron Arena game artifact'
 root['art_style']='Source-concept projected textures on authored depth geometry'
 root['idle_visual_motion']=json.dumps(obj['motion'])
 groups={'base':root}
 for p in obj['meshes']:
  grp=p['group']
  if grp not in groups:
   g=bpy.data.objects.new(grp,None);col.objects.link(g);g.parent=root;groups[grp]=g
  vertices=[xyz(p['position'],i) for i in range(len(p['position'])//3)]
  tris=[tuple(p['index'][i:i+3]) for i in range(0,len(p['index']),3)]
  mesh=bpy.data.meshes.new(id+' | '+p['name']);mesh.from_pydata(vertices,[],tris);mesh.update()
  if p['uv']:
   uv=mesh.uv_layers.new(name='Projected concept UV')
   for loop in mesh.loops:
    j=loop.vertex_index;uv.data[loop.index].uv=(p['uv'][2*j],p['uv'][2*j+1])
  if p['color'] and p['material']['vertexColors']:
   color=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
   vals=[v for i in range(len(vertices)) for v in (*p['color'][i*3:i*3+3],1.)]
   color.data.foreach_set('color',vals)
  for f in mesh.polygons:f.use_smooth=True
  try:mesh.normals_split_custom_set_from_vertices([xyz(p['normal'],i) for i in range(len(vertices))])
  except (AttributeError,RuntimeError):pass
  ob=bpy.data.objects.new(id+' | '+p['name'],mesh);col.objects.link(ob);ob.parent=groups[grp]
  ob.data.materials.append(material(p['key'],p['material']))
 bpy.ops.object.select_all(action='DESELECT')
 for ob in col.objects:ob.select_set(True)
 bpy.context.view_layer.objects.active=root
 # Optional generic export for editor convenience. Exact standalone GLBs
 # come from export-heavy-glb.py to preserve texture × vertex color.
 if os.environ.get('IRON_BLENDER_EXPORT_GLBS')=='1':
  bpy.ops.export_scene.gltf(filepath=str(out/(id+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_image_format='AUTO')
 roots.append((id,root))
# Gallery rig and original separate GLBs at origin.
for i,(id,root) in enumerate(roots):
 root.location.x=(i-2)*1.1
 if id in ('carillon-maul','caldera-axe'):root.rotation_euler.z=math.pi/2
scene=bpy.context.scene;scene.world.color=(.11,.11,.11)
# Offline visual turntable gallery can preview the decorative group motion;
# no game movement, timing or combat data is encoded in these source assets.
scene.render.fps=30;scene.frame_start=1;scene.frame_end=121
for id,root in roots:
 for spec in data[id]['motion']:
  ob=next((x for x in root.children if x.name.split('.')[0]==spec['name']),None)
  if ob is None:continue
  axis,sign={'x':(0,1),'y':(2,1),'z':(1,-1)}[spec['axis']]
  prop='location' if spec['mode']=='float' else 'rotation_euler'
  for frame in range(1,122,5):
   t=(frame-1)/scene.render.fps
   value=(math.sin(t*spec.get('speed',1)+spec.get('phase',0))*spec.get('amplitude',.02) if spec['mode']=='float' else t*spec.get('speed',.3)+spec.get('phase',0))*sign
   getattr(ob,prop)[axis]=value;ob.keyframe_insert(data_path=prop,index=axis,frame=frame,group='Decorative relic motion')
scene.frame_set(1)
cam_data=bpy.data.cameras.new('Heavy relic gallery');cam_data.type='ORTHO';cam_data.ortho_scale=5.85
cam=bpy.data.objects.new('Heavy relic gallery',cam_data);scene.collection.objects.link(cam)
cam.location=(0,-7,2.35);cam.rotation_euler=(Vector((0,0,.58))-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
scene.render.resolution_x=1800;scene.render.resolution_y=900;scene.render.resolution_percentage=100;scene.render.filepath='//renders/'

def light(name,pos,power,size):
 d=bpy.data.lights.new(name,type='AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location.normalized()).to_track_quat('-Z','Y').to_euler()
light('Foundry key',(-3,-5,5),1000,4);light('Cool fill',(4,2,4),850,4);light('Rear studio',(1,4,5),700,3)
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.view_settings.view_transform='AgX'
for screen in bpy.data.screens:
 for area in screen.areas:
  for space in area.spaces:
   if space.type=='FILE_BROWSER' and space.params:space.params.directory=b'//'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Iron-Arena-Foundry-Heavy.blend'),compress=True,relative_remap=False)
print('Exported',len(roots),'original fictional Heavy artifacts.')
