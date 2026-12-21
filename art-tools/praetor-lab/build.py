import bpy, math, sys, os
from mathutils import Vector
from math import radians as R
out=os.environ.get('PRAETOR_OUT', '/tmp/praetor-pilot');os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.render.fps=30;sc.frame_start=1;sc.frame_end=36
def mat(name,color,metal=.3,rough=.42,emit=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit
 return m
red=mat('Oxide enamel',(.34,.046,.025),.43)
black=mat('Basalt frame',(.038,.046,.052),.47)
steel=mat('Gunmetal ribs',(.17,.2,.22),.76)
gold=mat('Brushed bronze trim',(.61,.32,.072),.72)
edge=mat('Honed steel',(.54,.65,.69),.72,.24)
cyan=mat('Ion glass',(.03,.65,.71),.27,.31,2)
ash=mat('Warm ceramic',(.57,.49,.34),.25)
def empty(name,parent=None,loc=(0,0,0)):
 p=bpy.data.objects.new(name,None);sc.collection.objects.link(p);p.parent=parent;p.location=loc;return p
def finish(o,n,p,l,m):
 o.name=n;o.parent=p;o.location=l;o.data.materials.append(m);return o
def bevel(o,b=.02):
 if b:
  m=o.modifiers.new('Machined bevel','BEVEL');m.width=b;m.segments=1
  m=o.modifiers.new('Face weighted normals','WEIGHTED_NORMAL');m.keep_sharp=True
 return o
def box(n,p,l,s,m,b=.02,rx=0,ry=0,rz=0):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(o,n,p,l,m);o.rotation_euler=(rx,ry,rz);return bevel(o,b)
def cyl(n,p,l,r,d,m,axis='Z',v=10,b=.008):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d);o=finish(bpy.context.object,n,p,l,m)
 if axis=='X':o.rotation_euler.y=math.pi/2
 if axis=='Y':o.rotation_euler.x=math.pi/2
 return bevel(o,b)
def shell(n,p,l,w,d,h,m):
 # Octagonal cross section, four height levels, deliberately sloped upper/lower armor.
 profile=[(0,.72,.74),(.14,1,1),(.78,.94,.96),(1,.66,.73)]
 ring=[(-.50,-.32),(-.31,-.50),(.31,-.50),(.50,-.32),(.50,.32),(.31,.50),(-.31,.50),(-.50,.32)]
 verts=[(x*w*ws,y*d*ds,(z-.5)*h) for z,ws,ds in profile for x,y in ring]
 faces=[tuple(reversed(range(8))), tuple(range(24,32))]
 for j in range(3):
  for i in range(8):
   k=(i+1)%8;faces.append((j*8+i,j*8+k,(j+1)*8+k,(j+1)*8+i))
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);sc.collection.objects.link(o)
 return bevel(finish(o,n,p,l,m),.012)
root=empty('Praetor'); pelvis=empty('Pelvis',root); chest=empty('Chest',pelvis,(0,0,.34)); head=empty('Helmet',chest,(0,0,.48)); W=empty('Weapon',root)
shell('Pelvic frame',pelvis,(0,0,0),.52,.32,.29,black)
shell('Front fauld',pelvis,(0,-.165,-.08),.32,.13,.24,red)
for side in (-1,1):
 for i in range(2):box('Fauld lames',pelvis,(side*(.205+.035*i),-.12,-.045-i*.069),(.14,.14,.09),gold if i==0 else red,.013,0,side*.17)
shell('Rib cage',chest,(0,0,0),.66,.37,.52,black)
for side in (-1,1):
 o=shell('Pectoral armor',chest,(side*.16,-.16,.12),.36,.20,.34,red);o.rotation_euler.y=side*.18
 for i in range(3):box('Tiered abdominal defense',chest,(side*.135,-.157,-.05-i*.069),(.22-i*.02,.075,.065),steel,.01,0,side*.18)
 box('Contrasting chest edge',chest,(side*.19,-.263,.18),(.24,.025,.05),gold,.009,0,side*.17)
 shell('Dorsal fairing',chest,(side*.17,.185,.04),.23,.17,.43,red)
 for i in range(3):box('Heat exchanger fin',chest,(side*.16,.29,-.06+i*.075),(.16,.04,.034),steel,.006)
cyl('Chest medallion',chest,(0,-.272,.072),.079,.048,gold,'Y',12)
cyl('Chest signal lens',chest,(0,-.30,.072),.040,.02,cyan,'Y',10)
cyl('Neck gimbal',chest,(0,0,.32),.09,.17,steel)
shell('Brow and crown',head,(0,0,0),.32,.31,.33,black)
shell('Crown carapace',head,(0,.026,.065),.35,.29,.25,red)
box('Visor bar',head,(0,-.155,.036),(.265,.045,.060),gold,.012)
for side in (-1,1):
 box('Visor eye',head,(side*.071,-.184,.033),(.102,.022,.022),cyan,.005)
 o=shell('Cheek guard',head,(side*.107,-.09,-.071),.115,.185,.155,red);o.rotation_euler.y=-side*.2
 cyl('Ear gimbal',head,(side*.158,.029,.003),.058,.037,gold,'X')
box('Chin grille',head,(0,-.125,-.097),(.118,.078,.065),steel,.011)
shell('Crest ridge',head,(0,.025,.166),.105,.28,.093,gold)
for i in range(6):box('Crest enamel segments',head,(0,-.09+i*.044,.216),(.087,.03,.032),red,.005)
arm={};leg={}
for side in (-1,1):
 u=empty('Upper arm '+str(side),root);f=empty('Forearm '+str(side),root);hand=empty('Hand '+str(side),W)
 arm[side]=(u,f,hand);u.scale.z=.34/.30;f.scale.z=.37/.32
 cyl('Shoulder pivot',u,(0,0,0),.104,.20,steel,'X')
 o=shell('Overlapping pauldron',u,(side*.043,0,-.025),.30,.34,.24,red);o.rotation_euler.y=side*.29
 for i in range(2):box('Pauldron trim',u,(side*(.164-i*.033),0,-.009-i*.068),(.045,.23,.057),gold,.009,0,side*.20)
 shell('Brachial frame',u,(0,0,-.167),.167,.171,.23,black)
 box('Bicep laminate',u,(side*.061,-.039,-.175),(.086,.133,.14),ash,.014,0,side*.14)
 cyl('Elbow bearing',f,(0,0,0),.071,.158,gold,'X')
 shell('Gauntlet shell',f,(0,0,-.14),.19,.20,.26,black)
 shell('Forearm face plate',f,(0,-.074,-.139),.166,.115,.21,red)
 box('Forearm conduit',f,(0,-.138,-.11),(.07,.024,.052),cyan,.007)
 shell('Palm',hand,(0,0,-.019),.130,.105,.128,black)
 for i in range(3):
  box('Finger link',hand,((i-1)*.037,-.043,.008),(.029,.043,.052),steel,.006)
  box('Finger return',hand,((i-1)*.037,-.027,.041),(.027,.052,.021),gold,.005)
 t=empty('Thigh '+str(side),root);s=empty('Shin '+str(side),root);foot=empty('Foot '+str(side),root)
 leg[side]=(t,s,foot)
 cyl('Hip actuator',t,(0,0,0),.091,.21,steel,'X')
 shell('Thigh frame',t,(0,0,-.22),.25,.26,.40,black)
 shell('Thigh cuirass',t,(0,-.104,-.192),.228,.153,.31,red)
 box('Thigh bronze rail',t,(side*.105,-.121,-.196),(.045,.069,.235),gold,.009)
 cyl('Knee hinge',s,(0,0,0),.094,.238,steel,'X')
 shell('Knee cap',s,(0,-.10,-.037),.198,.134,.161,ash)
 shell('Shin frame',s,(0,0,-.237),.228,.247,.43,black)
 shell('Greave face',s,(0,-.102,-.230),.195,.18,.307,red)
 box('Greave ridge',s,(0,-.203,-.228),(.055,.025,.232),gold,.007)
 cyl('Calf piston',s,(side*.098,.099,-.218),.037,.272,steel)
 shell('Foot shell',foot,(0,-.069,-.013),.243,.426,.144,black)
 box('Tread',foot,(0,-.075,-.078),(.232,.415,.045),steel,.010)
 shell('Segmented toe',foot,(0,-.216,-.01),.223,.163,.11,red)
 box('Toe lip',foot,(0,-.284,-.041),(.191,.048,.041),gold,.009)
# Power maul, authored as layered nonfunctional fantasy prop.
cyl('Haft',W,(0,0,.132),.042,.58,steel,v=12)
cyl('Wrapped grip',W,(0,0,.037),.054,.35,black,v=12)
for i in range(11):cyl('Grip bands',W,(0,0,-.126+i*.031),.056,.009,gold,v=12,b=0)
cyl('Pommel cap',W,(0,0,-.163),.081,.055,gold,v=10)
cyl('Bronze ferrule',W,(0,0,.36),.075,.14,gold,v=10)
shell('Maul iron core',W,(0,0,.51),.50,.23,.24,black)
for side in (-1,1):
 o=shell('Machined striking cheek',W,(side*.205,0,.51),.26,.31,.3,edge);o.rotation_euler.y=side*.12
 box('Replaceable bronze clamp',W,(side*.12,-.141,.51),(.07,.04,.221),gold,.010)
 for axis in (-1,1):
  cyl('Maul hardware',W,(side*.203,axis*.157,.52),.032,.023,gold,'Y',8)
box('Ion chamber',W,(0,-.135,.51),(.137,.066,.11),cyan,.011)
box('Guard ridge',W,(0,0,.655),(.24,.17,.05),gold,.014)
for side,val in [(-1,-.077),(1,.127)]:
 arm[side][2].location=(0,0,val)
# FK body, analytical two-link posing. Feet remain planted during the hit.
def ik(origin,target,L1,L2,bend):
 O=Vector(origin);T=Vector(target);e=T-O;d=e.length;e.normalize();d=max(.0001,min(d,L1+L2-.0001));q=(L1*L1-L2*L2+d*d)/(2*d)
 b=Vector(bend);b-=e*b.dot(e);b.normalize()
 return O+e*q+b*math.sqrt(max(0,L1*L1-q*q))
def point(o,A,B):
 o.location=A;o.rotation_mode='QUATERNION';o.rotation_quaternion=(Vector(B)-Vector(A)).normalized().to_track_quat('-Z','Y')
def keys(o,k,r=True,l=True):
 if l:o.keyframe_insert('location',frame=k)
 if r:o.keyframe_insert('rotation_quaternion' if o.rotation_mode=='QUATERNION' else 'rotation_euler',frame=k)
# frame, pelvis xyz, pelvis yaw, chest lean, chest twist, weapon xyz, weapon euler, feet (x,y)
poses=[
 (1,(0,0,1.00),-8,9,8,(.025,-.49,1.37),(12,-54,-6),(-.24,.18),(.25,-.15)),
 (6,(.025,.04,.99),-14,3,17,(.07,-.47,1.47),(5,-43,-12),(-.24,.18),(.25,-.15)),
 (12,(.065,.05,.99),-23,-10,23,(.23,-.34,1.73),(-10,-31,-26),(-.24,.18),(.25,-.15)),
 (17,(.067,.034,.96),-26,-14,27,(.22,-.29,1.82),(-28,-17,-19),(-.24,.18),(.25,-.15)),
 (20,(.025,-.10,.96),-12,18,13,(.09,-.69,1.57),(35,-47,-21),(-.24,.18),(.25,-.28)),
 (22,(-.052,-.145,.91),10,26,-17,(.015,-.89,1.23),(125,-38,-38),(-.24,.18),(.25,-.32)),
 (25,(-.055,-.127,.92),13,22,-15,(-.065,-.87,1.16),(143,-38,-53),(-.24,.18),(.25,-.32)),
 (29,(-.035,-.07,.97),4,15,-4,(.01,-.81,1.29),(122,-44,-55),(-.24,.18),(.25,-.27)),
 (33,(-.01,-.02,.995),-5,11,5,(.033,-.60,1.34),(52,-55,-26),(-.24,.18),(.25,-.175)),
 (36,(0,0,1.00),-8,9,8,(.025,-.49,1.37),(12,-54,-6),(-.24,.18),(.25,-.15))]
def interp(k,c):
 a=next((j for j in range(len(poses)-1) if poses[j][0]<=k<=poses[j+1][0]),len(poses)-2)
 lo,hi=poses[a],poses[a+1]; prev=poses[max(a-1,0)]; nxt=poses[min(a+2,len(poses)-1)]
 e=hi[0]-lo[0]; u=(k-lo[0])/e
 if isinstance(lo[c],tuple):
  l,h,p,n=[Vector(x[c]) for x in [lo,hi,prev,nxt]]
 else: l,h,p,n=[x[c] for x in [lo,hi,prev,nxt]]
 m1=(h-p)*e/(hi[0]-prev[0]);m2=(n-l)*e/(nxt[0]-lo[0])
 return l*(2*u**3-3*u*u+1)+m1*(u**3-2*u*u+u)+h*(3*u*u-2*u**3)+m2*(u**3-u*u)
def stepping(k):
 y=-.15;z=.101
 for start,end,src,dst,high in [(17,22,-.15,-.32,.062),(25,36,-.32,-.15,.073)]:
  if k>=end:y=dst
  elif k>=start:
   u=(k-start)/(end-start);y=src+(dst-src)*(3*u*u-2*u*u*u);z+=high*math.sin(math.pi*u)**2
 return .25,y,z
maxArm=0;maxLeg=0;gripGap=0;maxShift=0; minMaul=5
for k in range(1,37):
 P,py,lean,tw,wp,we=[interp(k,i) for i in range(1,7)]
 sc.frame_set(k);pelvis.location=P;pelvis.rotation_euler.z=R(py);chest.rotation_euler=(R(lean),R(-py*.35),R(tw));head.rotation_euler=(R(-lean*.56),0,R(-tw*.62));W.location=wp;W.rotation_euler=tuple(map(R,we))
 bpy.context.view_layer.update()
 A={i:chest.matrix_world@Vector((i*.32,0,.175)) for i in arm}
 offs={i:W.rotation_euler.to_matrix()@arm[i][2].location for i in arm}
 # Project desired weapon center into intersection of the two reach spheres.
 for _ in range(22):
  for i in arm:
   center=A[i]-offs[i]; delta=W.location-center
   if delta.length>.689:W.location=center+delta.normalized()*.689
 maxShift=max(maxShift,(W.location-wp).length)
 minMaul=min(minMaul,(W.location+W.rotation_euler.to_matrix()@Vector((0,0,.51))).z)
 for ob in [pelvis,chest,head,W]:keys(ob,k)
 for side,(u,f,h) in arm.items():
  a=A[side];b=W.location+offs[side];maxArm=max(maxArm,(b-a).length)
  mid=ik(a,b,.34,.37,(side*.85,-.13,-.75));point(u,a,mid);point(f,mid,b);keys(u,k);keys(f,k)
  gripGap=max(gripGap,abs((b-mid).length-.37))
 for side,(t,s,foot) in leg.items():
  a=pelvis.matrix_world@Vector((side*.192,0,-.08));b=Vector((-.24,.18,.101) if side<0 else stepping(k));maxLeg=max(maxLeg,(a-b).length)
  mid=ik(a,b,.45,.45,(side*.18,-1,.02));point(t,a,mid);point(s,mid,b);foot.location=b;foot.rotation_euler.z=side*R(10);keys(t,k);keys(s,k);keys(foot,k)
for ob in sc.objects:
 if ob.animation_data and ob.animation_data.action:
  for fc in ob.animation_data.action.fcurves:
   for kp in fc.keyframe_points:kp.interpolation='LINEAR'
sc.frame_set(1);bpy.context.view_layer.update()
# Export animation as a single scene-level sampled clip, preserving initial stance.
for ob in sc.objects:
 if ob.animation_data and ob.animation_data.action:ob.animation_data.action.name='Maul_Overhead__'+ob.name
bpy.ops.wm.save_as_mainfile(filepath=out+'/praetor.blend')
# Keep editable source separate; batch visual pieces on each moving node for mobile.
from collections import defaultdict
batch=defaultdict(list)
for ob in sc.objects:
 if ob.type=='MESH':
  batch[ob.parent,ob.data.materials[0]].append(ob)
for (par,m),group in batch.items():
 if len(group)<2: continue
 bpy.ops.object.select_all(action='DESELECT')
 for ob in group:ob.select_set(True)
 bpy.context.view_layer.objects.active=group[0]
 bpy.ops.object.convert(target='MESH')
 bpy.ops.object.join()
 bpy.context.object.name=par.name+' | '+m.name
bpy.ops.export_scene.gltf(filepath=out+'/praetor.glb',export_format='GLB',export_apply=True,export_animation_mode='SCENE',export_force_sampling=True,export_frame_range=True,export_yup=True)
print('Max shoulder to grip',maxArm,'Max hip to foot',maxLeg,'grip residual',gripGap,'max intent projection shift',maxShift,'min maul center',minMaul)
