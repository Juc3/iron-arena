exec(open('marshal-body-v8-gauntlets/audit_v4.py').read().split('class Mesh:')[0])
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('GauntletPreview');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.28,.35,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
# Disable existing lights/cameras and add focused area lights.
for o in list(scene.objects):
 if o.type=='LIGHT':o.hide_render=True
def area(name,loc,power,size,color,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
cd=bpy.data.cameras.new('GauntletCamera');cd.type='ORTHO';cd.ortho_scale=.30;c=bpy.data.objects.new('GauntletCamera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=420;scene.render.resolution_y=560;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
lights=[area('Key',(2,-2,2),390,2,(1,.88,.72),(0,0,1)),area('Fill',(-1,-2,2),180,2,(.70,.82,1),(0,0,1)),area('Rim',(2,2,2),230,1,(1,.80,.55),(0,0,1))]
for k in ['bind','guard','stride','light_grip']:
 pose(k);b=pb['hand_l'];target=b.head.lerp(b.tail,.8);d=(b.tail-b.head).normalized();offset=Vector((1.5,-.4,.12));c.location=target+offset;c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(root/(k+'-v4-detail.png'));bpy.ops.render.render(write_still=True)
