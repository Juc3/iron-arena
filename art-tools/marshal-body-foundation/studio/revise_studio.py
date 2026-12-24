import os
"""Studio refinement of continuous scan, precise eye transforms, clean review suit."""
import bpy,math,json,pathlib,numpy as np
from mathutils import Vector, Matrix, Quaternion
from math import radians
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'studio-body.blend'),load_ui=False,use_scripts=False)
body=next(o for o in bpy.context.scene.objects if o.name=='Marshal_Studio_ContinuousAnatomy')
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
mesh=body.data
S=1.85/((1.684413194656372+.005617949180305004)+.055*.78)
floor=-.005617949180305004
def gauss(a,s):return math.exp(-(a/s)**2)
def clamp(a):return max(0,min(1,a))
def smooth(a):a=clamp(a);return a*a*(3-2*a)
def raw_z(z):
 w=z/S
 return w-.055*.78+floor if w>.78*1.055 else w/1.055+floor
# Subtle narrower, older torso: no inflation, preserve real scan shape and all UV/topology.
for v in mesh.vertices:
 x,y,z=v.co;ox=x/S;oy=y/S;oz=raw_z(z);xx=abs(ox)
 front=clamp((-oy-.04)/.08)
 pec=gauss(oz-1.266,.09)*gauss(xx-.10,.085)*front
 v.co.y+=.0135*S*pec
 # Further aged features, facial creases in actual scan geometry (not noise/sculpted masks).
 facefront=clamp((-oy-.065)/.052)
 cheek=gauss(xx-.05,.026)*gauss(oz-1.516,.025)*facefront
 v.co.y+=.0035*S*cheek
 crease=0.
 for height,amp in [(1.616,.0014),(1.631,.0013),(1.644,.0009)]:
  crease+=amp*gauss(oz-height-.002*math.cos(ox*76),.0027)*gauss(xx,.047)*facefront
 nasox=.024+.29*(1.539-oz)
 crease+=.0018*gauss(xx-nasox,.004)*gauss(oz-1.515,.023)*facefront
 crease+=.0018*gauss(oz-1.557,.004)*gauss(xx-.040,.02)*facefront
 v.co.y+=S*crease
mesh.update()
# Smooth opaque charcoal garment visualization (no separate cloth mesh or false fit claim)
for ma in list(mesh.materials):pass
mesh.materials.clear()
skin_rgb=(.34,.272,.215,1);cloth_rgb=(.038,.047,.06,1)
def vcolor_mat(name):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(.2,.2,.2,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.73
 vc=m.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='ReviewColor';m.node_tree.links.new(vc.outputs['Color'],p.inputs['Base Color']);return m
cm=vcolor_mat('Opaque anatomy review layer / neutral skin')
mesh.materials.append(cm)
attr=mesh.color_attributes.new(name='ReviewColor',type='FLOAT_COLOR',domain='POINT');mesh.color_attributes.active_color=attr
wrist=Vector((.371,-.058,.893));lower=(wrist-Vector((.280,.006,1.130))).normalized()
for v in mesh.vertices:
 x,y,z=v.co;ox=abs(x/S);oy=y/S;oz=raw_z(z)
 neck=1.435 + .011*clamp((oy+.02)/.08)
 skinmask=smooth((oz-neck+.007)/.014)
 if ox>.29 and oz<1.0:
  handdist=(Vector((ox,oy,oz))-wrist).dot(lower)
  skinmask=max(skinmask,smooth((handdist+.007)/.014))
 # Foot stays under dark sock-style assessment covering; toes intentionally anatomical.
 col=[cloth_rgb[i]*(1-skinmask)+skin_rgb[i]*skinmask for i in range(4)]
 attr.data[v.index].color=col
for f in mesh.polygons:f.material_index=0;f.use_smooth=True
# Fit original CC0 Studio eyes using complete object world matrices, including its 90deg source rotation.
for o in list(bpy.context.scene.objects):
 if o.name.startswith('Marshal_ScanEye'):bpy.data.objects.remove(o,do_unlink=True)
with bpy.data.libraries.load(str(pathlib.Path(os.environ.get('MARSHAL_SOURCE_DIR',str(root.parent/'source-assets')))/'official-human-base.blend'),link=False) as (src,dst):
 dst.objects=['GEO-body_male_realistic.eye.R','GEO-body_male_realistic.eye.L']
eyes=dst.objects
for o in eyes:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
def conv(v):x,y,z=v;return Vector((x,y,(z-floor)+.055*min(max(z-floor,0),.78)))*S
cols=[(.39,.34,.29,1),(.12,.063,.022,1),(.014,.01,.008,1)]
eye_mat=vcolor_mat('Neutral sclera with subdued brown iris')
eye_mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.42
for o in eyes:
 mat=o.matrix_world.copy();center=mat.translation.copy();center.x+=2.2643237113952637
 newcenter=conv(center)
 for v in o.data.vertices:
  pos=mat@v.co;pos.x+=2.2643237113952637;v.co=conv(pos)
 o.parent=None;o.matrix_world=Matrix.Identity(4);o.data.materials.clear();o.data.materials.append(eye_mat)
 a=o.data.color_attributes.new(name='ReviewColor',domain='POINT',type='FLOAT_COLOR');o.data.color_attributes.active_color=a
 for v in o.data.vertices:
  p=v.co-newcenter;radius=(p.x*p.x+p.z*p.z)**.5
  c=cols[0] if p.y>-.006 else (cols[2] if radius<.0027 else cols[1] if radius<.0061 else cols[0])
  a.data[v.index].color=c
 for f in o.data.polygons:f.material_index=0;f.use_smooth=True
 o.name='Marshal_ScanEyeFixed_'+('L' if center.x>0 else 'R')
 o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
 g=o.vertex_groups.new(name='head');g.add(list(range(len(o.data.vertices))),1,'REPLACE');m=o.modifiers.new('HeadSkin','ARMATURE');m.object=rig
bpy.context.view_layer.update()
print('EYES FIXED',[(o.name,[tuple(o.matrix_world@Vector(v))for v in o.bound_box][:2]) for o in eyes],flush=True)
# Native continuous body and true weights, correct eyes, no scene props
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,body,*eyes]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'studio-body-v2.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'studio-body-v2.blend'))
# report resampled pose geometry
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion()
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_quaternion=Quaternion(loc,radians(deg))
def evaluated():
 bpy.context.view_layer.update();b=body.evaluated_get(bpy.context.evaluated_depsgraph_get());return np.array([v.co for v in b.data.vertices])
rest=evaluated()
poses={'rest':[], 'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)], 'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)], 'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
ed=np.array([e.vertices[:] for e in mesh.edges]);edge0=np.linalg.norm(rest[ed[:,0]]-rest[ed[:,1]],axis=1);metrics={}
for name,angles in poses.items():
 reset()
 for k,a,deg in angles:rotate(k,a,deg)
 p=evaluated();move=np.linalg.norm(p-rest,axis=1);ratio=np.linalg.norm(p[ed[:,0]]-p[ed[:,1]],axis=1)/np.maximum(edge0,1e-8)
 metrics[name]={'max_displacement_m':float(move.max()),'nan_vertices':int(np.count_nonzero(~np.isfinite(p).all(1))), 'edge_stretch_p95':float(np.quantile(ratio,.95)),'edge_stretch_max':float(ratio.max()),'edge_compress_min':float(ratio.min())}
reset()
report=json.loads((root/'studio-report.json').read_text());report.update({'revision':'v2: smoother vertex-colored modest review layer, age/pectoral correction on contiguous scan, fixed native eye transforms; no actual sewn cloth model or final skin texture, diagnostic only.','pose_tests':metrics,'eye_bounds':{o.name:[list(v) for v in o.bound_box] for o in eyes}})
(root/'studio-report-v2.json').write_text(json.dumps(report,indent=2));print('V2 REPORT',json.dumps(report),flush=True)
# CPU rendering with fixed eyes, no detached ground junk.
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.26,.29,.35,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.40
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),550,4,(1,.91,.82));area('Fill',(3,-1,2),260,3,(.78,.87,1));area('Rim',(1,2,3),350,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.007));plane=bpy.context.object;m=bpy.data.materials.new('Studio floor');m.diffuse_color=(.045,.05,.058,1);plane.data.materials.append(m)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.19;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.19,px=(480,700)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1]
 scene.render.filepath=str(root/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)
render('front',(0,-5,.93));render('threequarter',(3,-5,1.6));render('side',(5,0,.93));render('back',(0,5,.93));render('portrait',(0,-3,1.73),target=(0,-.06,1.70),scale=.43,px=(480,560))
for name,pp in poses.items():
 if name=='rest':continue
 reset()
 for k,a,deg in pp:rotate(k,a,deg)
 render('pose-'+name,(3,-5,1.6))
reset()
