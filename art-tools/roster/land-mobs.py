"""Blender 4 headless source: three civilian industrial training mechs.

blender -b -t 2 --python art-tools/roster/land-mobs.py -- dist/roster
Blender Z-up, forward -Y; stock glTF export produces +Y up, +Z forward.
"""
import bpy, math, sys, os
from mathutils import Vector
from math import sin, cos, pi
OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'dist/roster')
os.makedirs(OUT,exist_ok=True)
PARTS={}
def mat(name,hex,m=.5,r=.35,e=0):
 rgb=tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 if int(hex[i:i+2],16)>10 else int(hex[i:i+2],16)/3294.6 for i in (0,2,4))
 o=bpy.data.materials.new(name);o.diffuse_color=(*rgb,1);o.use_nodes=True
 b=o.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1)
 b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r
 if e: b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=e
 return o
def reset():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for data in [bpy.data.meshes,bpy.data.curves,bpy.data.materials]:
  for d in list(data):
   if not d.users:data.remove(d)
 PARTS.clear()
def pivot(name,pos=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
 o.parent=parent
 if parent: o.matrix_parent_inverse=parent.matrix_world.inverted()
 o.location=pos;bpy.context.view_layer.update();return o
def finish(o,name,m,p,bevel=0,smooth=False):
 o.name=name;o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new('Machined edge','BEVEL');mod.width=bevel;mod.segments=1;mod.limit_method='ANGLE'
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
 if smooth:
  for q in o.data.polygons:q.use_smooth=len(q.vertices)<8
 PARTS.setdefault(p,[]).append(o)
 return o
def box(name,pos,dim,m,p,b=.02,r=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=bpy.context.object;o.dimensions=dim
 if r:o.rotation_euler=r
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return finish(o,name,m,p,b)
def cyl(name,a,b,r,m,p,n=10,r2=None):
 a,b=Vector(a),Vector(b);d=b-a
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)*.5)
 o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
 return finish(o,name,m,p,0,True)
def panel(name,pts,axis,offset,depth,m,p,b=.027):
 def co(u,v,h):
  if axis=='z':return (u,v,h)
  if axis=='x':return (h,u,v)
  return (u,h,v)
 n=len(pts);vs=[co(u,v,offset+s*depth*.5) for s in [-1,1] for u,v in pts]
 fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 return finish(o,name,m,p,b)
def pipe(name,points,m,p,r=.028):
 for i in range(len(points)-1):cyl(name,points[i],points[i+1],r,m,p,7)
def counter(axis,a,b,r,m,p):
 cyl('Fastener',a,b,r,m,p,8)
def ring_x(name,x,y,z,r,t,m,p,n=14):
 bpy.ops.mesh.primitive_torus_add(location=(x,y,z),rotation=(0,pi/2,0),major_segments=n,minor_segments=5,major_radius=r,minor_radius=t)
 return finish(bpy.context.object,name,m,p,0,True)
def join_export(root,name):
 for parent, pieces in PARTS.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in pieces:o.select_set(True)
  bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join()
  o=bpy.context.object;o.name=parent.name+'_mesh'
  bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
  saved=o.matrix_world.copy();o.parent=parent;o.matrix_world=saved
  # Keep unique machined faces sharp; glTF normals come from authored facets.
 bpy.context.view_layer.update()
 deps=bpy.context.evaluated_depsgraph_get()
 triang=0
 for o in bpy.context.scene.objects:
  if o.type=='MESH':
   mesh=o.evaluated_get(deps).to_mesh();mesh.calc_loop_triangles();triang+=len(mesh.loop_triangles)
   o.evaluated_get(deps).to_mesh_clear()
 path=os.path.join(OUT,name+'.glb')
 bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_apply=True,export_extras=True,export_materials='EXPORT')
 print('LAND AUDIT',name,triang,'tris',os.stat(path).st_size,'bytes',flush=True)
def palette(main):
 return [mat('Cast '+main,main,.54,.34),mat('Anodized edge','9FADB3',.74,.27),mat('Undercarriage','273138',.54,.58),mat('Ceramic liner','C0B29A',.18,.53),mat('Ceramic indicator','FCAD66',.22,.32,.5)]
def foot_plate(p,c,w,l,m,dark):
 x,y,z=c;outline=[(x-w*.62,y-l*.24),(x-w*.52,y-l*.52),(x+w*.4,y-l*.56),(x+w*.64,y-l*.20),(x+w*.53,y+l*.48),(x-w*.53,y+l*.50)]
 panel('Offset machined sole',outline,'z',z+.027,.054,dark,p,.014)
 panel('Beveled heel block',[(x-w*.41,y-l*.20),(x+w*.40,y-l*.23),(x+w*.38,y+l*.38),(x-w*.39,y+l*.36)],'z',z+.078,.073,m,p,.018)
 for j in range(3):
  box('Tread inset',(x,y-l*.34+j*l*.22,z+.047),(w*.95,.030,.032),m,p,.006)
def four_legs(root,style,paint,steel,dark,liner,light):
 for i in range(4):
  s=-1 if i%2==0 else 1; front= i<2
  y=(-1 if front else 1)*(.47 if style=='kiln' else .66)
  h=(s*(.51 if style=='kiln' else .27),y,.87 if style=='kiln' else 1.24)
  k=(s*(.86 if style=='kiln' else .63),y+(.10 if front else -.08),.54 if style=='kiln' else .75)
  a=(s*(.96 if style=='kiln' else .89),y+(-.12 if front else .18),.13)
  l=pivot('leg_'+str(i),h,root);sh=pivot('shin_'+str(i),k,l);f=pivot('foot_'+str(i),a,sh)
  if style=='kiln':
   # Double-shear clevis and stiff triangular paired struts.
   cyl('Load-pin shoulder',(h[0]-.09,y,h[2]),(h[0]+.11,y,h[2]),.128,steel,l,12)
   cyl('Cross load main',h,k,.122,dark,l,8,.095)
   for off in [-.092,.092]:
    cyl('Green drop forging',(h[0],h[1]+off,h[2]+.07),(k[0],k[1]+off,k[2]-.05),.076,paint,l,7,.060)
   cyl('Tension ram',k,a,.100,steel,sh,9,.076)
   cyl('Oiled sleeve',(k[0],k[1]+.015,k[2]),tuple((Vector(k)*.45+Vector(a)*.55)),.117,dark,sh,9)
   ring_x('Retention ring',k[0]+s*.085,k[1],k[2],.087,.015,steel,sh,10)
   foot_plate(f,(a[0],a[1],.0),.26,.38,paint,dark)
  else:
   # Elevated leaf-spring linkage and visible chrome reciprocating sleeve.
   for j in [-1,1]:
    p=(h[0],h[1]+j*.062,h[2]+j*.025)
    q=(k[0],k[1]+j*.057,k[2]+j*.024)
    cyl('Opposed bronze link',p,q,.054,paint,l,7,.039)
    cyl('Link spine',p,(q[0]-.06*s,q[1]+.022,q[2]+.09),.029,steel,l,6)
   cyl('Piston chrome',k,a,.064,steel,sh,9,.039)
   cyl('Spring holder',k,tuple(Vector(k)*.72+Vector(a)*.28),.081,dark,sh,8)
   for j in range(5):
    u=j*.11;p=Vector(k).lerp(Vector(a),.16+u);q=Vector(k).lerp(Vector(a),.184+u)
    cyl('Preload band',p,q,.086,liner,sh,8)
   ring_x('Offset axle',k[0]+s*.044,k[1],k[2],.078,.016,steel,sh,10)
   foot_plate(f,(a[0],a[1],0),.169,.268,paint,dark)
def kiln():
 reset();paint,steel,dark,liner,heat=palette('66836E')
 root=pivot('body');root['motion_style']='braced quadruped';root['asset']='Kilnback'
 four_legs(root,'kiln',paint,steel,dark,liner,heat)
 top=[(-.53,-.81),(-.32,-.98),(.33,-.88),(.58,-.67),(.64,.51),(.39,.90),(-.33,.95),(-.58,.62)]
 panel('Flared forged upper hull',top,'z',1.08,.275,paint,root,.064)
 panel('Hot shell undercut',[(x*.93,y*.93) for x,y in top],'z',.886,.188,dark,root,.047)
 panel('Off-center service hatch',[(-.29,-.75),(.27,-.73),(.37,-.57),(.31,-.12),(-.29,-.13),(-.37,-.36)],'z',1.286,.106,liner,root,.034)
 panel('Recessed rear radiator well',[(-.36,-.025),(.41,-.025),(.39,.69),(.27,.79),(-.29,.82),(-.45,.60)],'z',1.243,.10,dark,root,.025)
 for j in range(9):
  y=.025+j*.076
  box('Parallel thermal fin',(.005,y,1.32),(.71-j*.014,.033,.113),steel,root,.009)
  if j%3==1:box('Hot ceramic gap',(.02,y+.026,1.315),(.49,.015,.037),heat,root,.003)
 for s in [-1,1]:
  side=[(-.69,1.133),(-.50,1.32),(.31,1.35),(.68,1.21),(.47,1.09),(-.45,1.05)]
  panel('Side ceramic shell',side,'x',s*.558,.074,liner,root,.022)
  pipe('Exposed return pipe',[(s*.44,-.47,1.35),(s*.66,-.22,1.28),(s*.665,.49,1.16),(s*.46,.76,1.16)],steel,root,.043)
  for j in range(3):
   cyl('Clamp retention', (s*.614,-.23+j*.22,1.219),(s*.686,-.23+j*.22,1.219),.038,dark,root,8)
  cyl('Corner latch',(s*.255,-.775,1.30),(s*.255,-.775,1.36),.043,steel,root,8)
 cyl('Service intake outer lip',(-.19,-.91,1.07),(-.19,-1.012,1.07),.178,steel,root,16,.155)
 cyl('Deep thermal throat',(-.19,-1.013,1.07),(-.19,-1.023,1.07),.132,dark,root,15)
 for j in range(5):box('Intake bar',(-.19,-1.031,1.0+j*.034),(.208,.025,.016),liner,root,.003)
 # Overlapping kiln tiles surround the existing furnace aperture.
 for x in (-.39,.40):
  panel('Refractory knuckle',[(x-.083,-.63),(x+.064,-.61),(x+.088,-.34),(x-.070,-.37)],'z',1.309,.127,paint,root,.026)
  for i in range(2):
   box('Kiln tile retaining key',(x,-.56+i*.13,1.363),(.062,.037,.035),steel,root,.007)
 for i in range(3):
  y=.31+i*.134
  panel('Heat shield side wing',[(-.65,y),(-.40,y-.055),(-.36,y+.036),(-.59,y+.083)],'z',1.226,.096,liner,root,.015)
 box('Temperature status',(.22,-.925,1.154),(.127,.036,.040),heat,root,.009)
 return root
def loom():
 reset();paint,steel,dark,liner,light=palette('BD834F')
 root=pivot('body');root['motion_style']='spring-linked high-stepping quadruped';root['asset']='Loomstalker'
 four_legs(root,'loom',paint,steel,dark,liner,light)
 spine=[(-.26,-.84),(-.12,-1.01),(.10,-1.01),(.28,-.76),(.30,.36),(.20,.82),(-.16,1.00),(-.31,.56)]
 panel('Lifted continuous spine',spine,'z',1.37,.204,dark,root,.051)
 panel('Bronze suspended nacelle',[(x*.76,y*.87) for x,y in spine],'z',1.555,.171,paint,root,.041)
 for s in [-1,1]:
  panel('Lightweight dorsal rib',[(-.53,1.46),(-.42,1.67),(-.10,1.75),(.19,1.74),(.47,1.57),(.51,1.47)],'x',s*.17,.072,liner,root,.017)
  pipe('Spine tension bow',[(s*.24,-.83,1.49),(s*.35,-.30,1.61),(s*.32,.36,1.60),(s*.17,.83,1.48)],steel,root,.032)
  for j in range(3):
   cyl('Maintenance eye',(s*.20,-.25+j*.27,1.572),(s*.249,-.25+j*.27,1.572),.036,dark,root,9)
  pipe('Visible routing loop',[(s*.12,.67,1.60),(s*.24,.87,1.51),(s*.21,.91,1.25),(s*.08,.72,1.19)],paint,root,.029)
 # Open shuttle cage bridges the dark spine with finned copper panels.
 for side in (-1,1):
  for i in range(3):
   y=-.24+i*.22
   panel('Jacquard cage cheek',[(y-.091,1.53),(y-.041,1.715),(y+.095,1.69),(y+.058,1.55)],'x',side*.226,.056,paint,root,.014)
   box('Woven-channel insulator',(side*.234,y+.029,1.69),(.051,.046,.049),liner,root,.007)
  pipe('Twin spindle arc',[(side*.261,-.49,1.59),(side*.277,-.18,1.703),(side*.27,.28,1.69),(side*.21,.54,1.57)],paint,root,.022)
 pole=[(-.17,1.75),(-.02,1.91),(.19,1.83),(.24,1.68),(.09,1.55),(-.16,1.58)]
 panel('Independent inspection blister',pole,'y',-.78,.27,liner,root,.042)
 panel('Sensor cavity',[(-.132,1.74),(-.026,1.83),(.139,1.78),(.169,1.67),(-.114,1.67)],'y',-.935,.049,dark,root,.016)
 for i in range(3):
  x=-.076+i*.076
  cyl('Individual optic',(x,-.957,1.726),(x,-.976,1.726),.026,light,root,10)
 for v in [-1,1]:
  cyl('Sensor neck stud',(v*.10,-.59,1.41),(v*.10,-.67,1.64),.052,steel,root,8)
 return root
def trunnion():
 reset();paint,steel,dark,liner,light=palette('7EA6BD')
 root=pivot('body');root['motion_style']='twin stationary tread loops with rotating bogies';root['asset']='Trunnion'
 outline=[(-.65,-.80),(-.38,-1.06),(.37,-1.05),(.62,-.77),(.69,.52),(.44,.95),(-.45,.96),(-.68,.61)]
 panel('Stepped differential case',outline,'z',.56,.383,dark,root,.061)
 panel('Removable baggage deck',[(x*.84,y*.87) for x,y in outline],'z',.81,.228,paint,root,.042)
 panel('Industrial lift saddle',[(-.33,-.46),(.34,-.48),(.38,.49),(.24,.70),(-.26,.67),(-.37,.46)],'z',.945,.15,liner,root,.020)
 for s in [-1,1]:
  box('Reality-machined tie-down rail',(s*.31,.076,1.056),(.092,1.16,.10),steel,root,.021)
  for j in range(4):
   y=-.388+j*.270
   box('Tie-down pocket',(s*.31,y,1.118),(.052,.108,.022),dark,root,.004)
  pipe('Inboard hydraulic supply',[(s*.38,-.58,.99),(s*.50,-.37,.93),(s*.50,.57,.86),(s*.38,.72,.86)],steel,root,.036)
 for s in [-1,1]:
  k=0 if s==-1 else 1;x=s*.625
  track=pivot('track_'+str(k),(x,0,.32),root)
  pts=[(-.97,.314),(-.80,.115),(.69,.115),(.97,.29),(.78,.54),(-.77,.55)]
  panel('Tread side frame',pts,'x',x,.29,dark,track,.044)
  shield=[(-.98,.46),(-.65,.57),(.68,.61),(.99,.49),(.72,.37),(-.78,.37)]
  panel('Blue chamfered fender',shield,'x',x,.40,paint,track,.036)
  for j in range(4):
   y=[-.71,-.27,.25,.69][j];r=.227 if j in [0,3] else .165
   wheel=pivot('wheel_'+str(k*4+j),(x,y,.28),track)
   cyl('Main bogie tire',(x-s*.065,y,.28),(x+s*.179,y,.28),r,dark,wheel,16)
   cyl('Fluted bogie hub',(x+s*.184,y,.28),(x+s*.217,y,.28),r*.76,steel,wheel,12,r*.70)
   cyl('Hub face',(x+s*.215,y,.28),(x+s*.245,y,.28),r*.35,liner,wheel,10)
   for l in range(5):
    a=l*2*pi/5
    yy=y+cos(a)*r*.57;zz=.28+sin(a)*r*.57
    cyl('Bogie bolt',(x+s*.218,yy,zz),(x+s*.236,yy,zz),.022,dark,wheel,6)
   if j in [0,3]:
    ring_x('Indexed drive sprocket',x+s*.183,y,.28,r*.92,.016,steel,wheel)
  # Straight hits and semicircular wraps follow wheel contact rather than a square pod.
  for z in [.51,.064]:
   for j in range(12):
    y=-.655+j*.119
    box('Cast tread shoe',(x,y,z),(.39,.105,.076),dark,track,.016)
    box('Dual chevron contact plate',(x+s*.027,y,z+(.045 if z>.4 else -.036)),(.28,.045,.021),steel,track,.006,(0,0,.16*(-1 if j%2==0 else 1)))
  for end in [-1,1]:
   for j in range(7):
    a=-pi*.49+j*pi*.164;y=end*(.705+.225*cos(a));z=.286+.229*sin(a)
    box('Sprocket wrap lug',(x,y,z),(.395,.076,.093),dark,track,.016,(end*a,0,0))
 panel('Recessed nose grille',[(-.39,.59),(-.27,.76),(.24,.76),(.35,.61),(.26,.49),(-.28,.46)],'y',-.978,.13,steel,root,.029)
 panel('Cabinet cavity',[(-.29,.58),(-.21,.69),(.21,.69),(.29,.58),(.22,.52),(-.22,.51)],'y',-1.056,.035,dark,root,.009)
 for j in range(6):box('Air slot',(-.225+j*.09,-1.083,.601),(.035,.029,.117),liner,root,.006)
 panel('Shielded copper deck spine',[(-.15,-.68),(.16,-.66),(.22,-.34),(.17,.3),(-.20,.39),(-.22,-.26)],'z',1.028,.138,paint,root,.022)
 for j in range(4):
  y=-.40+.162*j
  box('Raised recovery strap',(0,y,1.098),(.284,.046,.034),steel,root,.009)
 for s in [-1,1]:box('Service lamp',(s*.40,-.914,.727),(.115,.054,.083),light,root,.013)
 return root
for name,fn in [('kilnback',kiln),('loomstalker',loom),('trunnion',trunnion)]:join_export(fn(),name)
