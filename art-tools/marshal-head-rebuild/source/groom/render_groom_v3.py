import bpy,pathlib,sys,math,json
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];tag=args[0] if args else 'method-prototype'
scene=bpy.context.scene;cfg_path=root/(tag+'-landmarks.json');cfg=json.loads(cfg_path.read_text()) if cfg_path.exists() else {'center':[0,-.045,1.745],'crown':1.85,'chin':1.614,'neck':1.585}
# Preserve candidate head+eyes; exclude armor and unrelated stage props for anatomical portrait.
for o in scene.objects:
 if o.type!='MESH':continue
 show=o.name.startswith(('Character_Hair_V10_','Character_Beard_V10_','Marshal_ScanEyeFixed','V10_','Candidate','Head','head','Eye','eye','Body_ClothedSkin','Garment_Tunic'))
 if o.name=='Body_Inspection':show=False
 if o.name.startswith(('Armor_','Marshal_Regalia_')):show=False
 o.hide_render=not show;o.hide_set(not show)
scene.world=bpy.data.worlds.new('Neutral depth studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.115,.135,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.42
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(cfg['center'])-o.location).to_track_quat('-Z','Y').to_euler()
area('Portrait Key',(-1.7,-2.5,2.8),285,1.5,(1,.93,.86));area('Portrait Fill',(1.4,-1.3,2.04),100,2.0,(.80,.87,1));area('Portrait Rim',(1.0,1.7,2.4),220,1.25,(1,.90,.80))
cd=bpy.data.cameras.new('Portrait camera');cd.type='ORTHO';c=bpy.data.objects.new('Portrait camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False;scene.render.resolution_x=520;scene.render.resolution_y=600;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
target=Vector((cfg['center'][0],cfg['center'][1],(cfg['crown']+cfg['chin'])/2-.002))
def render(name,loc):
 c.location=loc;c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=.40;scene.render.filepath=str(root/(tag+'-'+name+'.png'));bpy.ops.render.render(write_still=True)
render('front',(0,-3,target.z));render('hero',(2,-3,target.z-.05));render('back',(0,3,target.z));render('side',(3,0,target.z))
