"""Original continuous Blender Studio CC0 scan candidate. No game files edited."""
import bpy, sys, math, json, pathlib, collections, numpy as np, os
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
from math import radians
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(str(pathlib.Path(os.environ.get('MARSHAL_SOURCE_DIR',str(root.parent/'source-assets')))/'official-human-base.blend'),link=False) as (src,dst):
 dst.objects=['GEO-body_male_realistic','GEO-body_male_realistic.eye.R','GEO-body_male_realistic.eye.L']
body_src,*eyes=dst.objects
for o in dst.objects:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
origX=body_src.location.x
# Bake native multires at level1 (84,680 scan-derived tris) for direct weighting
m=next(m for m in body_src.modifiers if m.type=='MULTIRES');m.levels=1
body_src.location=(0,0,0);bpy.context.view_layer.update();d=bpy.context.evaluated_depsgraph_get();ev=body_src.evaluated_get(d)
mesh=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=d)
body=bpy.data.objects.new('Marshal_Studio_ContinuousAnatomy',mesh);bpy.context.collection.objects.link(body)
bpy.data.objects.remove(body_src,do_unlink=True)
floor=min(v.co.z for v in mesh.vertices);ceiling=max(v.co.z for v in mesh.vertices)
print('SOURCE',len(mesh.vertices),len(mesh.polygons),floor,ceiling,flush=True)
def gauss(a,s):return math.exp(-(a/s)**2)
def body_shape(v,age=False):
 x,y,z=v; xx=abs(x)
 # Proportion change: preserve scan anatomy, extend lower limbs modestly and keep shoulders narrow/neutral.
 leg=.055*min(max(z-floor,0),.78)
 # Taper waist width and chest depth gently; smooth locality does not touch the arms.
 if age:
  bodyzone=math.exp(-((xx/.18)**6))
  x*=1-.035*gauss(z-.99,.17)*bodyzone
  y-=.008*gauss(z-1.02,.17)*bodyzone*max(0,-y)/.14
  # Gaunt old male cheek and temple contours, no disconnected masks.
  facefront=max(0,min(1,(-y-.06)/.05))
  cheek=gauss(xx-.045,.027)*gauss(z-1.523,.027)*facefront
  temple=gauss(xx-.062,.019)*gauss(z-1.601,.025)*facefront
  y+=.0085*cheek+.006*temple
  x-=math.copysign(.0035*cheek+.002*temple,x)
  # Nose and jaw bridge preserved; slight supraorbital prominence and fine ageing fold baseline.
  brow=gauss(xx-.033,.023)*gauss(z-1.596,.010)*facefront
  y-=.003*brow
 # Scale from floor anchor to 1.85m
 return Vector((x,y,(z-floor)+leg))*(1.85/((ceiling-floor)+.055*.78))
for v in mesh.vertices:v.co=body_shape(v.co,True)
mesh.update()
# continuous mesh, material partition for opaque modest anatomy-review base; clothing must be separately authored in production.
def mat(name,color,rough=.65,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
skin=mat('Neutral aged clay skin',(.39,.31,.245),.71)
cloth=mat('Charcoal opaque anatomy-review compression layer',(.058,.069,.081),.86)
sole=mat('Dark cloth socks',(.04,.045,.05),.86)
thread=mat('Dark edge band',(.10,.115,.12),.77)
for ma in [skin,cloth,sole,thread]:mesh.materials.append(ma)
# use original source coordinate as material mask via approximate scale and inverse z.
S=1.85/((ceiling-floor)+.055*.78)
for p in mesh.polygons:
 p.use_smooth=True; c=sum((mesh.vertices[i].co for i in p.vertices),Vector())/len(p.vertices)
 z=(c.z/S-.055*.78+floor) if c.z/S>.78*1.055 else c.z/S/1.055+floor
 x=abs(c.x/S)
 garment=(z<1.414 and z>.055 and not (x>.31 and z<1.16))
 # cover pelvis fully and most legs, sleeveless inner-layer natural anatomy
 p.material_index=1 if garment else (2 if z<.055 else 0)
 if .91<z<.95 and x<.204: p.material_index=3
# Eyes actual original separate studio mesh, not floating spheres
eye_white=mat('Natural warm sclera',(.50,.45,.39),.41)
eye_iris=mat('Subdued amber brown iris',(.13,.064,.021),.48)
eye_pupil=mat('Eye pupil',(.019,.014,.009),.35)
for eye in eyes:
 off=eye.location.copy();off.x-=origX
 # Bake original transform into shape and scale all coordinates directly.
 for v in eye.data.vertices:v.co=body_shape(v.co+off,False)
 eye.location=(0,0,0)
 for ma in [eye_white,eye_iris,eye_pupil]:eye.data.materials.append(ma)
 center=body_shape(off,False)
 for f in eye.data.polygons:
  f.use_smooth=True; c=sum((eye.data.vertices[i].co for i in f.vertices),Vector())/len(f.vertices);rr=math.hypot(c.x-center.x,c.z-center.z);front=c.y<center.y-.007
  f.material_index=2 if front and rr<.0027 else (1 if front and rr<.0065 else 0)
 eye.name='Marshal_ScanEye_'+('L' if off.x>0 else 'R')
# Explicit target rig: every joint is fitted to scan sectional anatomy and hand contours. Canonical names.
R=json.loads((pathlib.Path(os.environ.get('MARSHAL_SOURCE_DIR',str(root.parent/'source-assets')))/'rig.game_engine.json').read_text())
P={}
def put(name,a,b):P[name]=(a,b)
put('Root',(0,0,0),(0,.16,0))
put('pelvis',(0,.003,.885),(0,.016,.966))
put('spine_01',(0,.016,.966),(0,.031,1.066))
put('spine_02',(0,.031,1.066),(0,.028,1.17))
put('spine_03',(0,.028,1.17),(0,.015,1.405))
put('neck_01',(0,.015,1.405),(0,-.021,1.486))
put('head',(0,-.021,1.486),(0,-.032,1.66))
def sym(name,a,b):
 for side,s in [('l',1),('r',-1)]:put(name+'_'+side,(a[0]*s,a[1],a[2]),(b[0]*s,b[1],b[2]))
sym('clavicle',(.019,-.009,1.391),(.185,.017,1.335))
sym('upperarm',(.185,.017,1.335),(.280,.006,1.130))
sym('lowerarm',(.280,.006,1.130),(.371,-.058,.893))
sym('hand',(.371,-.058,.893),(.401,-.093,.817))
sym('thigh',(.093,.013,.866),(.121,.001,.510))
sym('calf',(.121,.001,.510),(.173,.048,.086))
sym('foot',(.173,.048,.086),(.225,-.069,.027))
sym('ball',(.225,-.069,.027),(.257,-.128,.019))
finger={
 'index':[(.392,-.139,.817),(.409,-.148,.773),(.418,-.149,.744),(.424,-.147,.724)],
 'middle':[(.402,-.111,.816),(.421,-.117,.773),(.427,-.120,.740),(.429,-.122,.716)],
 'ring':[(.406,-.087,.817),(.424,-.089,.775),(.432,-.092,.747),(.435,-.095,.725)],
 'pinky':[(.402,-.062,.822),(.419,-.061,.784),(.427,-.061,.753),(.429,-.064,.732)],
 'thumb':[(.368,-.105,.868),(.360,-.136,.839),(.363,-.153,.82),(.369,-.168,.806)]}
for name,pts in finger.items():
 for i in range(3):sym(name+'_%02d'%(i+1),pts[i],pts[i+1])
assert set(P)==set(R),(set(P)-set(R),set(R)-set(P))
arm=bpy.data.armatures.new('MarshalStudio53Skin');rig=bpy.data.objects.new('MarshalStudio53Rig',arm);bpy.context.collection.objects.link(rig);rig.show_in_front=True
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b) in P.items():
 bone=arm.edit_bones.new(name);bone.head=body_shape(a);bone.tail=body_shape(b);bone.use_deform=(name!='Root')
 # For limb flex, bone local X follows sagittal flex plane normal: knee/foot along global X; upperarm/forearm local X close to global lateral X.
 # align_roll uses desired Z axis projected perpendicular; use bone Y cross desired X to establish Z.
 y=(bone.tail-bone.head).normalized();x=Vector((1,0,0))
 if any(name.startswith(k) for k in ('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb')):
  x=Vector((0,1,0)) if name.endswith('_l') else Vector((0,-1,0))
 z=x.cross(y)
 if z.length>1e-5:bone.align_roll(z)
for name,v in R.items():
 if v['parent']:arm.edit_bones[name].parent=arm.edit_bones[v['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
# Heat skinning to actual fitted landmark rig and no surface source-weight transfer.
bpy.ops.object.select_all(action='DESELECT');body.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
print('HEAT start',flush=True)
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('HEAT end groups',len(body.vertex_groups),flush=True)
weights=[[(g.group,g.weight) for g in v.groups] for v in mesh.vertices]
print('HEAT covered',sum(sum(w for _,w in ws)>0 for ws in weights),len(weights),flush=True)
# If heat fails partly, recover unweighted vertices using best close geodesic neighbors, not donor posing.
# Most weight initialization must be actual heat. Reject total solver failure.
if sum(bool(ws) for ws in weights)<.95*len(weights): raise RuntimeError('Heat solve failed to weight nearly all body vertices')
# Normalize 4 largest; recover any zero using nearest weighted neighboring vertex on same local surface.
from mathutils.kdtree import KDTree
good=[i for i,x in enumerate(weights) if sum(w for _,w in x)>0]
kd=KDTree(len(good))
for i in good:kd.insert(mesh.vertices[i].co,i)
kd.balance()
maxlost=0.;fixed=0;many=0
for i,ws in enumerate(weights):
 if sum(w for _,w in ws)<=1e-10:
  ws=weights[kd.find(mesh.vertices[i].co)[1]];fixed+=1
 goodws=sorted([(g,w) for g,w in ws if w>1e-5],key=lambda p:-p[1]);sall=sum(w for _,w in goodws)
 retained=goodws[:4];s=sum(w for _,w in retained)
 if len(goodws)>4:many+=1
 maxlost=max(maxlost,1-s/sall if sall else 0)
 for g,_ in weights[i]:body.vertex_groups[g].remove([i])
 for g,w in retained:body.vertex_groups[g].add([i],w/s,'REPLACE')
for mod in body.modifiers:
 if mod.type=='ARMATURE':mod.use_deform_preserve_volume=False
for eye in eyes:
 eye.parent=rig;g=eye.vertex_groups.new(name='head');g.add(list(range(len(eye.data.vertices))),1,'REPLACE');mo=eye.modifiers.new('Head skin attachment','ARMATURE');mo.object=rig
bpy.context.view_layer.update()
print('WEIGHTS',fixed,many,maxlost,flush=True)
report={'source':'Blender Studio Human Base Meshes v1.4.1 GEO-body_male_realistic, CC0; exact documented source archive from prior research. Level1 native scan multires baked, whole anatomy retained; custom refitted 53-bone rig and heat-skinning on actual scan rest pose. Opaque fabric-like material directly assigned to body faces as review layer; not actual separate garment yet.','verts':len(mesh.vertices),'triangles':sum(len(p.vertices)-2 for p in mesh.polygons),'bones':len(rig.data.bones),'fixed_unweighted':fixed,'heat_more_than4':many,'max_discarded_weight_fraction':maxlost,'height_m':max(v.co.z for v in mesh.vertices),'pose_tests':{}}
# Save/export skin with native scan and true skin weights before diagnostic scene.
bpy.ops.object.select_all(action='DESELECT')
for o in [body,rig,*eyes]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'studio-body.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'studio-body.blend'))
# pose diagnostics (world axes relative rest bone, genuine vertex deformations)
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion()
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_quaternion=Quaternion(loc,radians(deg))
def evaluated():
 bpy.context.view_layer.update();b=body.evaluated_get(bpy.context.evaluated_depsgraph_get());return np.array([v.co for v in b.data.vertices])
rest=evaluated()
poses={
 'relaxed':[],
 'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)],
 'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)],
 'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]
}
ed=np.array([e.vertices[:] for e in mesh.edges]);edge0=np.linalg.norm(rest[ed[:,0]]-rest[ed[:,1]],axis=1)
for name,pp in poses.items():
 reset()
 for k,a,deg in pp:rotate(k,a,deg)
 p=evaluated();move=np.linalg.norm(p-rest,axis=1);ratio=np.linalg.norm(p[ed[:,0]]-p[ed[:,1]],axis=1)/np.maximum(edge0,1e-8)
 report['pose_tests'][name]={'max_displacement_m':float(move.max()),'nan_vertices':int(np.count_nonzero(~np.isfinite(p).all(1))), 'edge_stretch_p95':float(np.quantile(ratio,.95)),'edge_stretch_max':float(ratio.max()),'edge_compress_min':float(ratio.min())}
reset()
(root/'studio-report.json').write_text(json.dumps(report,indent=2))
print('PHYS',json.dumps(report),flush=True)
# modest neutral body visible for studio evaluation. CPU cycles.
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.26,.29,.35,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),550,4,(1,.91,.82));area('Fill',(3,-1,2),260,3,(.78,.87,1));area('Rim',(1,2,3),350,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.007));floorobj=bpy.context.object;floorobj.data.materials.append(mat('Studio floor',(.045,.05,.058),.9))
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.19;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=22;scene.cycles.use_denoising=False;scene.render.resolution_x=540;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.19,px=(540,800)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1]
 scene.render.filepath=str(root/(name+'.png'));bpy.ops.render.render(write_still=True)
render('front',(0,-5,.93));render('threequarter',(3,-5,1.6));render('side',(5,0,.93));render('back',(0,5,.93));render('portrait',(0,-3,1.73),target=(0,-.06,1.70),scale=.43,px=(540,640))
for name,pp in poses.items():
 if name=='relaxed':continue
 reset()
 for k,a,deg in pp:rotate(k,a,deg)
 render('pose-'+name,(3,-5,1.6))
reset()
