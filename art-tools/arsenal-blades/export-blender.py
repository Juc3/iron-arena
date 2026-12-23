"""Build editable Blender visual source from original Iron Arena art meshes.

Usage: blender -b --python export-blender.py -- scene.json textures/ out/
The meshes remain game-visual props. Mesh axes are converted from Three.js
+Y game-up-like longitudinal space to Blender's Z-up and back on glTF export.
The source contains separated artist materials and true closed relief shells.
"""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
src,texture_dir,out=map(lambda s:Path(s).resolve(),args)
out.mkdir(parents=True,exist_ok=True)
data=json.loads(src.read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection' and c.users==0:bpy.data.collections.remove(c)
images={}
def image(id,suffix,noncolor=False):
    key=(id,suffix)
    if key not in images:
        p=texture_dir/f'{id}-{suffix}.webp'
        img=bpy.data.images.load(str(p),check_existing=True)
        if noncolor:img.colorspace_settings.name='Non-Color'
        img.pack();images[key]=img
    return images[key]
def linear(c):
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def color(h):
    return (*[linear(int(f'{h:06x}'[i:i+2],16)/255) for i in (0,2,4)],1)
def mat(id,key):
    # One named material per visual surface role. Shared rim texture is
    # artist-projected source art, not a photo of a physical fabrication.
    role='faces' if key=='rims' else key
    name=id+' | '+role
    if name in bpy.data.materials:return bpy.data.materials[name]
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;links=m.node_tree.links;bs=n.get('Principled BSDF')
    def tex(suffix,noncolor=False):
        a=n.new('ShaderNodeTexImage');a.label=suffix;a.image=image(id,suffix,noncolor);a.interpolation='Linear';return a.outputs['Color']
    def input(name,value):
        if name in bs.inputs:bs.inputs[name].default_value=value
    if role=='faces':
        links.new(tex('face'),bs.inputs['Base Color'])
        input('Metallic',.68);input('Roughness',.88)
        orm=n.new('ShaderNodeSeparateColor');links.new(tex('orm',True),orm.inputs[0])
        for ch,socket,factor in [('Blue','Metallic',.68),('Green','Roughness',.88)]:
            mul=n.new('ShaderNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=factor
            links.new(orm.outputs[ch],mul.inputs[0]);links.new(mul.outputs[0],bs.inputs[socket])
        normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.50
        links.new(tex('normal',True),normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
        links.new(tex('emission'),bs.inputs['Emission Color']);input('Emission Strength',.29)
    elif role in ('edges','wrap','rear'):
        suffix={'edges':'edge','wrap':'wrap','rear':'rear-finial'}[role]
        links.new(tex(suffix),bs.inputs['Base Color'])
        input('Metallic',{'edges':.49,'wrap':.20,'rear':.15}[role])
        input('Roughness',{'edges':.50,'wrap':.66,'rear':.52}[role])
    elif role=='apertures':
        input('Base Color',color(0x514737 if id=='sunken-crown' else 0x72512d if id=='thornwheel' else 0x8b704e))
        input('Metallic',.52);input('Roughness',.58)
    elif role=='star':
        input('Base Color',color(0x98c9ff));input('Metallic',.12);input('Roughness',.24)
        input('Emission Color',color(0x3059ad));input('Emission Strength',.38)
    return m
def xyz(a,i):return (a[i*3],-a[i*3+2],a[i*3+1])
collections=[]
for id,model in data.items():
    col=bpy.data.collections.new(id);bpy.context.scene.collection.children.link(col);collections.append(col)
    root=bpy.data.objects.new(id+' | grip origin',None);col.objects.link(root)
    root.empty_display_type='PLAIN_AXES';root.empty_display_size=.12
    root['visual_asset']='Original fictional game prop, artist reference projection'
    root['art_open_windows']=model['info']['openWindows']
    for p in model['meshes']:
        vertices=[xyz(p['position'],i) for i in range(len(p['position'])//3)]
        tri=[tuple(p['index'][i:i+3]) for i in range(0,len(p['index']),3)]
        mesh=bpy.data.meshes.new(p['name']);mesh.from_pydata(vertices,[],tri);mesh.update()
        if p['uv']:
            uv=mesh.uv_layers.new(name='Source artist projection')
            for loop in mesh.loops:
                idx=loop.vertex_index;uv.data[loop.index].uv=(p['uv'][2*idx],p['uv'][2*idx+1])
        for f in mesh.polygons:f.use_smooth=p['key']!='star'
        try:mesh.normals_split_custom_set_from_vertices([xyz(p['normal'],i) for i in range(len(vertices))])
        except (AttributeError,RuntimeError):pass
        ob=bpy.data.objects.new(p['name'],mesh);col.objects.link(ob);ob.parent=root;ob.data.materials.append(mat(id,p['key']))
    bpy.ops.object.select_all(action='DESELECT')
    for ob in col.objects:ob.select_set(True)
    bpy.context.view_layer.objects.active=root
    # Blender exports selected root plus named visual submeshes, restoring
    # glTF Y-up orientation as used by the synchronous game asset.
    bpy.ops.export_scene.gltf(filepath=str(out/(id+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_image_format='AUTO')
# Gallery layout in editable scene (separate per-prop GLBs remain at origin).
for i,col in enumerate(collections):
    roots=[o for o in col.objects if o.type=='EMPTY'];roots[0].location.x=(i-2)*1.15
    root=roots[0]
    if col.name!='thornwheel':root.rotation_euler.y=math.pi
# A visually neutral studio lighting arrangement for inspecting body depth.
scene=bpy.context.scene;scene.world.color=(.10,.10,.10)
def light(name,position,energy,size):
    d=bpy.data.lights.new(name,type='AREA');d.energy=energy;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=position;o.rotation_euler=(-o.location.normalized()).to_track_quat('-Z','Y').to_euler()
light('Neutral soft key',(-3,-5,5),1100,5);light('Opposite detail key',(3,5,4),1000,4);light('Warm fill',(4,-3,1),400,3)
scene.render.engine='CYCLES';scene.cycles.samples=32
scene.view_settings.view_transform='AgX'
# Public editable source is self-contained. A packed image can retain its
# original absolute path independently of Image.filepath_raw; normalize both.
# Packed bytes remain intact and Blender can reopen without external files.
for img in images.values():
    relative='//../textures/'+Path(img.name).name
    img.filepath_raw=relative
    for packed in img.packed_files:packed.filepath=relative
for sc in bpy.data.scenes:sc.render.filepath='//render/'
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'//'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Iron-Arena-Foundry-Blades.blend'),compress=True,relative_remap=False)
print('Exported',len(collections),'original fictional props')
