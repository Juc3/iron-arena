import bpy, math, sys, json, importlib.util, collections, os
from mathutils import Vector, Matrix
from pathlib import Path
HOME=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
# build each independently authored asset in same coordinate frame
for name in ('body','head','regalia'):
    path=HOME/(name+'.py')
    spec=importlib.util.spec_from_file_location(name,path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    before=set(bpy.data.objects)
    getattr(mod,'build_'+name)()
    for ob in set(bpy.data.objects)-before:
        if ob.type in {'MESH','CURVE','SURFACE','FONT'}:
            ob['marshal_source']=name
            if not ob.get('marshal_segment'):
                ob['marshal_segment']='head' if name=='head' else 'torso'
    print('BUILD',name,len(set(bpy.data.objects)-before),flush=True)
bpy.context.view_layer.update()
# convert curves into actual exportable geometry; preserve world positions.
for ob in list(scene.objects):
    if ob.type not in {'CURVE','SURFACE','FONT'} or not ob.get('marshal_source'):continue
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.ops.object.convert(target='MESH')
# Retain individual authored meshes in .blend. Add an explicit rigid articulation skeleton.
joints={
'pelvis':((0,0,1.11),(0,0,1.18),None),
'torso':((0,0,1.18),(0,0,1.65),'pelvis'),
'head':((0,0,1.73),(0,0,2.035),'torso'),
}
for side,s in [('L',1),('R',-1)]:
    sh=(s*.225,0,1.625);el=(s*.305,-.020,1.347);wr=(s*.355,-.05,1.095)
    hip=(s*.121,0,1.10);kn=(s*.129,-.026,.610);an=(s*.139,.009,.127)
    joints.update({
    'upper_arm.'+side:(sh,el,'torso'),'forearm.'+side:(el,wr,'upper_arm.'+side),
    'hand.'+side:(wr,(s*.367,-.067,.925),'forearm.'+side),
    'thigh.'+side:(hip,kn,'pelvis'),'shin.'+side:(kn,an,'thigh.'+side),
    'foot.'+side:(an,(s*.139,-.18,.055),'shin.'+side)})
# Bone names and geometry groups explicit; article is preview-only, not motion-retarget validated.
arm=bpy.data.armatures.new('MarshalSkeleton');rig=bpy.data.objects.new('MarshalRig',arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b,parent) in joints.items():
    bone=arm.edit_bones.new(name);bone.head=a;bone.tail=b
    if parent:bone.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=True
meshes=[o for o in scene.objects if o.type=='MESH' and o.get('marshal_source')]
# Preserve world transforms on parenting.
bpy.context.view_layer.update()
for ob in meshes:
    seg=ob.get('marshal_segment','torso')
    if seg not in joints: print('fallback segment',seg,ob.name);seg='torso'
    mat=ob.matrix_world.copy();ob.parent=rig;ob.parent_type='BONE';ob.parent_bone=seg;ob.matrix_world=mat
bpy.context.view_layer.update()
# Source structures and CPU export summary before rendering.
stats=collections.Counter()
for o in meshes:
    o.data.calc_loop_triangles();stats[o.get('marshal_segment')]+=len(o.data.loop_triangles)
b=(min((o.matrix_world@Vector(v)).z for o in meshes for v in o.bound_box),max((o.matrix_world@Vector(v)).z for o in meshes for v in o.bound_box))
print('STATS',len(meshes),sum(stats.values()),dict(stats),'HEIGHT',b,flush=True)
(HOME/'geometry.json').write_text(json.dumps({'meshObjects':len(meshes),'triangles':sum(stats.values()),'segments':dict(stats),'zBounds':b,'rigBones':list(joints),'note':'Rigid bone parent prototype; no combat motion retarget validation.'},indent=2))
# Mesh consolidation for delivery only: group by segment + material slots, preserve editable authoring source.
def solid(name,c,metal=0,rough=.7):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
def area(name,loc,target,energy,color,size):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.color=color;data.shape='DISK';data.size=size
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def camera(name,loc,target,scale):
    data=bpy.data.cameras.new(name);data.type='ORTHO';data.ortho_scale=scale
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
scene.world=bpy.data.worlds.new('Marshal Studio');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.15,.18,.24,1);bg.inputs[1].default_value=.38
area('Large warm key',(-2.8,-3.8,4.5),(0,0,1.18),385,(1,.84,.67),2.8)
area('Cool broad fill',(2.4,-2.0,2.9),(0,0,1.1),210,(.61,.76,1),2.2)
area('Amber rear rim',(-1.5,2.1,3.0),(0,0,1.2),280,(1,.59,.30),1.7)
area('Silver top',(.8,.8,4.4),(0,0,1),150,(.86,.92,1),1.6)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012));floor=bpy.context.object;floor.name='Studio only - stone floor';floor.data.materials.append(solid('Charcoal studio stone',(.035,.041,.047),.0,.88))
cam=camera('Hero three quarter',(3,-6,2.0),(0,0,1.045),2.30)
scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.samples=int(os.getenv('SAMPLES','20'));scene.cycles.use_denoising=False;scene.cycles.max_bounces=5
scene.render.resolution_x=980;scene.render.resolution_y=1200;scene.render.resolution_percentage=int(os.getenv('RENDER_PERCENT','75'))
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
# Source file with all asset objects and rig, textures packed. 
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(HOME/'marshal.blend'))
# Export-only mesh consolidation: bake modifiers to per-object evaluated mesh,
# preserve world matrices, then join within one rigid segment and material family.
# The authored .blend above retains every editable source object.
deps=bpy.context.evaluated_depsgraph_get()
for ob in meshes:
    if not ob.modifiers:continue
    evalob=ob.evaluated_get(deps)
    data=bpy.data.meshes.new_from_object(evalob,preserve_all_data_layers=True,depsgraph=deps)
    ob.modifiers.clear()
    ob.data=data
groups=collections.defaultdict(list)
for ob in meshes:
    key=(ob.parent_bone,tuple(m.name if m else '' for m in ob.data.materials))
    groups[key].append(ob)
export_meshes=[]
for i,((seg,materials),objs) in enumerate(groups.items()):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objs:ob.select_set(True)
    base=objs[0];bpy.context.view_layer.objects.active=base
    if len(objs)>1:bpy.ops.object.join()
    base.name=f'{seg}_surface_{i:03d}'
    export_meshes.append(base)
print('EXPORT BATCH COUNT',len(export_meshes),flush=True)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for ob in export_meshes:ob.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(HOME/'marshal.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_yup=True,export_extras=True)
views=[('hero',(3,-6,2.0),(0,0,1.04),2.3),('front',(0,-6,1.25),(0,0,1.04),2.3),('back',(0,6,1.4),(0,0,1.04),2.3),('iso',(4,-5,5),(0,0,1.05),2.65),('face',(1,-4,2.05),(0,-.025,1.88),.48)]
if os.getenv('QUICK','')=='1':views=views[:1]
if os.getenv('QUICK','')=='audit':views=[views[0],views[1],views[2],views[3]]
for name,pos,target,scale in views:
    cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
    scene.render.filepath=str(HOME/f'render-{name}.png');bpy.ops.render.render(write_still=True)
