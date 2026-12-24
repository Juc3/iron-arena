import bpy, math, json, pathlib, numpy as np
from mathutils import Vector, Matrix, Quaternion
from collections import defaultdict
from math import sin,cos,pi,exp,sqrt
root=pathlib.Path(__file__).resolve().parent
body=bpy.data.objects['Marshal_Studio_ContinuousAnatomy']
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
source=body.data
verts=[v.co.copy() for v in source.vertices]
norms=[v.normal.copy() for v in source.vertices]
# frozen B2 rest and exact native index weights
weights=[[(body.vertex_groups[g.group].name,g.weight) for g in v.groups if g.weight>1e-7] for v in source.vertices]
def clamp(v): return max(0.,min(1.,v))
def smooth(v): t=clamp(v);return t*t*(3-2*t)
def gauss(v,w): return exp(-(v/w)**2)
def mix(a,b,f):return a*(1-f)+b*f
def arm(p):
 x,y,z=p
 # Bind pose shoulders to bent wrist, mirroring only the bilateral coordinate test.
 ref=Vector((abs(x),y,z));u=Vector((.299,.006,1.258));w=Vector((.396,-.062,1.005))
 return (ref-w).dot((w-u).normalized())
def armzone(p):
 x,y,z=p
 return abs(x)>.255 and z<1.45 and z>.78
def neckline(p):
 x,y,z=p
 return 1.606+.008*smooth((y+.03)/.12)-.008*gauss(abs(x),.08)*smooth((-y-.03)/.06)
def selections(f):
 p=f.center
 a=armzone(p)
 tun= (a and arm(p)<-.012) or (not a and p.z>.955 and p.z<neckline(p))
 # Far hand faces can have a few z> .955; route via armzone above.
 trou=not a and .295<p.z<1.107
 return tun,trou
T,P=[],[]
for f in source.polygons:
 t,p=selections(f)
 if t:T.append(f.index)
 if p:P.append(f.index)
MASK=set(T)|set(P)
# Original surface is retained as complete hidden authoring reference;
# masked runtime visible shell is independent, original indices explicitly saved.
def create_piece(name,faces,kind):
 selected=[source.polygons[i] for i in faces]
 edges=defaultdict(int)
 edgeorient={}
 for f in selected:
  for a,b in zip(f.vertices,(*list(f.vertices)[1:],f.vertices[0])):
   k=tuple(sorted((a,b)));edges[k]+=1;edgeorient[k]=(a,b)
 bound={v for ed,c in edges.items() if c==1 for v in ed}
 idx=sorted({v for f in selected for v in f.vertices});im={x:i for i,x in enumerate(idx)}
 color=[]
 pos=[]
 uv_by_src={}
 def clothing(p,n,src):
  x,y,z=p;xx=abs(x)
  az=armzone(p);a=arm(p)
  # Quilt spacing in clothing-space, narrowed around seams.
  # Sleeve fabric folds cluster at the actual elbow; relief never becomes cartoon ribs.
  if kind=='tunic':
   ax=abs(x)
   if az:
    coord=(z-1.05)*.95 + (xx-.29)*.28
    seam=abs(sin((coord*19+y*2)*pi))
    zone=gauss(z-1.24,.075)
    fold=.0022*zone*(.5+.5*cos((z+.10*y+.16*xx)*190.0))
    quilt=.0016*smooth(seam*2)
    relief=fold+quilt
    trim=smooth((a+.040)/.025)
   else:
    # Tailored diamond quilting, with cloth center front and flank strips.
    uu=x+.035*sin(z*4.3);vv=z+.015*sin(x*5.9)
    d=min(abs(sin((vv+uu*1.3)*17*pi)),abs(sin((vv-uu*1.3)*17*pi)))
    quilt=.003*smooth(d*1.9)
    seamCenter=gauss(x,.007)*smooth((-y-.04)/.05)
    hem=smooth((.984-z)/.023)
    collar=smooth((z-neckline(p)+.029)/.020)
    trim=max(hem,collar,seamCenter*.85)
    fold=.0017*gauss(z-1.05,.08)*(.5+.5*cos((z+.05*sin(x*19))*108))
    relief=(quilt+fold)*(1-trim)
    seam=d
   ease=.0095+.004*gauss(z-1.34,.16) if not az else .0085+.002*gauss(z-1.31,.14)
   ease+=relief
   if not az:
    # Fabric hangs over the chest instead of tracing the pectoral underside.
    ease+=.012*gauss(z-1.29,.065)*gauss(xx-.095,.12)*smooth((-y-.04)/.05)
    ease+=.007*gauss(z-1.18,.10)*smooth((-y-.035)/.05)
   if not az:ease+=.006*smooth((1.13-z)/.055)
   if src in bound:
    ease=max(.008,ease*.94)
    # Coherent sewn hem line: smoothly correct only bounded cloth edge, not the source body.
    if not az and z<1.00:p=p.copy();p.z=mix(z,.955,.55)
    if not az and z>1.57:p=p.copy();p.z=mix(z,neckline(p),.4)
   tone=.78+.30*smooth(seam*1.9)+.025*sin(x*37+y*41+z*87)
   base=(.035,.043,.051) if not az else (.036,.043,.050)
  else:
   knee=gauss(z-.60,.105);hip=gauss(z-.95,.085)
   folds=(.0026*knee+.0018*hip)*(.5+.5*cos((z+.10*y+.02*cos(x*27))*151.))
   # long trouser seam on lateral calf and thigh, following scanned leg axis.
   cx=.104+.075*smooth((.98-z)/.8)
   lateral=gauss(xx-cx-.064,.010)*smooth((.12-abs(y))/.04)
   trim=smooth((.32-z)/.02)
   ease=.0085+folds+.0018*lateral
   tone=.93+.08*cos(z*58+y*22)*knee+.025*sin(x*45+z*124)
   base=(.030,.036,.042)
  c=[max(.008,v*tone) for v in base]
  # Slight leathery binding accents in a subtly warmer muted palette.
  c=[mix(v,t,trim*.76) for v,t in zip(c,(.040,.038,.032))]
  return p+n*ease,(*c,1),trim
 for old in idx:
  p,n=verts[old],norms[old]
  if kind=='skin':
   pp,c,tr=p,tuple(source.color_attributes['ReviewColor'].data[old].color),0.
  else:pp,c,tr=clothing(p,n,old)
  pos.append(pp);color.append(c)
 polygons=[tuple(im[v] for v in f.vertices) for f in selected]
 original_count=len(polygons)
 if kind!='skin':
  # Actual 4 mm rim thickness only at the sewn apertures, not a fake fully buried duplicated body shell.
  rim={}
  for old in sorted(bound):
   rim[old]=len(pos);pos.append(pos[im[old]]-norms[old]*.0045);color.append((.023,.024,.025,1))
  for (a,b),cnt in edges.items():
   if cnt==1:
    a,b=edgeorient[(a,b)]
    polygons.append((im[b],im[a],rim[a],rim[b]))
 mesh=bpy.data.meshes.new(name+'_Mesh');mesh.from_pydata(pos,[],polygons);mesh.update()
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
 obj.parent=rig;obj.matrix_parent_inverse=Matrix.Identity(4);obj.matrix_basis=Matrix.Identity(4)
 gm={}
 for b in rig.data.bones:gm[b.name]=obj.vertex_groups.new(name=b.name)
 def apply(old,new):
  wi=weights[old];total=sum(w for _,w in wi)
  for b,w in wi:
   if b in gm:gm[b].add([new],w/total,'REPLACE')
 for old,new in im.items():apply(old,new)
 if kind!='skin':
  for old,new in rim.items():apply(old,new)
 uv=mesh.uv_layers.new(name='UVMap')
 colorattr=mesh.color_attributes.new(name='ReviewColor',domain='POINT',type='FLOAT_COLOR')
 for i,c in enumerate(color):colorattr.data[i].color=c
 mesh.color_attributes.active_color=colorattr
 for newface,oldface in zip(mesh.polygons,selected):
  for ni,oi in zip(newface.loop_indices,oldface.loop_indices):
   u=source.uv_layers.active.data[oi].uv.copy()
   if kind=='skin':uv.data[ni].uv=u
   else:
    p=verts[source.loops[oi].vertex_index];x,y,z=p
    a=armzone(oldface.center)
    if kind=='tunic' and a:
     # Continuous sleeve grain, cuff-to-shoulder. Front patch remains centered.
     cx=.299+(1.258-z)*.383;cy=.006-(1.258-z)*.269
     theta=math.atan2(abs(x)-cx,-(y-cy));u=Vector((theta*.060*13,z*13))
    elif kind=='tunic':
     theta=math.atan2(x,-(y-.018));u=Vector((theta*.14*13,z*13))
    else:
     cx=.10+.07*smooth((.98-z)/.8)
     theta=math.atan2(abs(x)-cx,-(y-.015));u=Vector((theta*.075*22,z*22))
    uv.data[ni].uv=u
   uv_by_src[source.loops[oi].vertex_index]=u*14
 for f in list(mesh.polygons)[original_count:]:
  for li in f.loop_indices:
   mapped=mesh.loops[li].vertex_index
   # Rim needs valid UV rather than zero normal data.
   uv.data[li].uv=(mapped*.017,(mapped%11)*.08)
 for f in mesh.polygons:f.use_smooth=True
 if kind=='skin':
  mesh.materials.append(source.materials[0])
 else:
  mesh.materials.append(cloth if kind=='tunic' else trouser_cloth)
  mesh.materials.append(trim_mat)
  for f in list(mesh.polygons)[original_count:]:f.material_index=1;f.use_smooth=False
  # leather-like hem binding, marked from edge faces only; seams remain cloth.
 mod=obj.modifiers.new('B2SharedSkin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False
 obj['semantic_region']=kind;obj['source_indices']=len(idx);obj['source_face_count']=len(faces);obj['edge_rim_mm']=0 if kind=='skin' else 4.5
 return obj,idx,im,bound
# Export-ready, original woven twill normal map: repeated per original UV island; no external assets.
def texture(quilt):
 n=256;y,x=np.mgrid[0:n,0:n].astype(float)
 qx=x/n;qy=y/n
 seam=np.minimum(np.abs(np.sin(2*pi*(qx+qy))),np.abs(np.sin(2*pi*(qx-qy))))
 puff=1-np.exp(-(seam/.25)**2)
 stitch=(np.cos(2*pi*(qx-qy)*14)>0).astype(float)
 if quilt:
  h=.013*np.sin(2*pi*x/8.)+.011*np.cos(2*pi*y/8.)+.008*np.sin(2*pi*(x+y)/16)+1.7*puff
  tone=.71+.28*puff+.085*stitch*np.exp(-(seam/.085)**2)
 else:
  h=.025*np.sin(2*pi*x/8.)+.020*np.cos(2*pi*y/8.)+.013*np.sin(2*pi*(x+y)/16)
  tone=.93+.05*np.sin(x*2*pi/8)*np.cos(y*2*pi/8)
 # Explicit normal and color textures with original procedural textile patterns.
 dy,dx=np.gradient(h);normal=np.stack([-dx*4,-dy*4,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1)[:,:,None]
 norm=np.concatenate([(normal+1)*.5,np.ones((n,n,1))],-1).astype('f')
 # Values are charcoal sRGB, contrasting narrow depressions.
 rgb=np.stack([tone*.25,tone*.275,tone*.29,np.ones_like(tone)],-1).astype('f')
 def make(label,data,cs):
  img=bpy.data.images.new(label,width=n,height=n,alpha=True,float_buffer=False);img.colorspace_settings.name=cs;img.pixels.foreach_set(data.reshape(-1));img.pack();return img
 tag='Quilted' if quilt else 'Twill'
 return make(tag+' cloth normal',norm,'Non-Color'),make(tag+' cloth pigment',rgb,'sRGB')
def mat(name,rough,pattern=None):
 m=bpy.data.materials.new(name);m.use_nodes=True
 nd=m.node_tree.nodes;lk=m.node_tree.links;bs=nd.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough
 bs.inputs['Specular IOR Level'].default_value=.28 if pattern else .24
 if pattern:
  normal,base=texture(pattern=='quilt')
  tex=nd.new('ShaderNodeTexImage');tex.image=normal;tex.extension='REPEAT';nm=nd.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.60 if pattern=='quilt' else .25;lk.new(tex.outputs['Color'],nm.inputs['Color']);lk.new(nm.outputs['Normal'],bs.inputs['Normal'])
  col=nd.new('ShaderNodeTexImage');col.image=base;col.extension='REPEAT';lk.new(col.outputs['Color'],bs.inputs['Base Color'])
 else:
  vc=nd.new('ShaderNodeVertexColor');vc.layer_name='ReviewColor';lk.new(vc.outputs['Color'],bs.inputs['Base Color'])
 return m
cloth=mat('Charcoal diamond-stitched padded gambeson',.91,'quilt')
trouser_cloth=mat('Matte graphite twill trousers',.92,'twill')
trim_mat=mat('Blackened leather sewn aperture',.78)
t,ti,tm,tb=create_piece('Garment_Tunic',T,'tunic')
p,pi,pm,pb=create_piece('Garment_Trousers',P,'trousers')
S=[f.index for f in source.polygons if f.index not in MASK]
skin,si,sm,sb=create_piece('Garment_VisibleSkin',S,'skin')
body.hide_render=True;body.hide_set(True);body['source_reference']='Complete approved B2; never deleted; use face mask for rendered skin only'
eyes=[o for o in bpy.context.scene.objects if o.name.startswith('Marshal_ScanEyeFixed')]
bpy.context.view_layer.update()
def clearances(obj,mapping):
 coords=np.array([obj.data.vertices[new].co for old,new in mapping.items()])
 src=np.array([verts[old] for old in mapping]);n=np.array([norms[old] for old in mapping]);dist=np.sum((coords-src)*n,1)
 return {'normal_ease_m_min':float(dist.min()),'normal_ease_m_max':float(dist.max()),'normal_ease_m_mean':float(dist.mean())}
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion()
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_quaternion=Quaternion(loc,math.radians(deg))
poses={'rest':[], 'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)], 'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)], 'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
def ev(obj):
 eo=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());return np.array([v.co for v in eo.data.vertices])
rest={o.name:ev(o) for o in [t,p,skin]};metrics={}
for label,angles in poses.items():
 reset()
 for n,a,d in angles:rotate(n,a,d)
 bpy.context.view_layer.update()
 d={}
 for o in [t,p,skin]:
  e=np.array([x.vertices[:]for x in o.data.edges]);v=ev(o);v0=rest[o.name];ratio=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)/np.maximum(np.linalg.norm(v0[e[:,0]]-v0[e[:,1]],axis=1),1e-8)
  d[o.name]={'vertices':len(v),'finite':bool(np.isfinite(v).all()),'edge_ratio_p95':float(np.quantile(ratio,.95)),'edge_ratio_max':float(ratio.max())}
 metrics[label]=d
reset()
(root/'source-vertex-map.json').write_text(json.dumps({'Garment_Tunic':ti+sorted(tb),'Garment_Trousers':pi+sorted(pb),'Garment_VisibleSkin':si}))
(root/'coverage-mask.json').write_text(json.dumps({'source_object':body.name,'covered_face_indices':sorted(MASK),'tunic_face_indices':T,'trousers_face_indices':P,'visible_face_indices':S,'boundary_notes':'neck z approximately 1.606m; cuffs terminate 12mm before bind wrist along forearm; trousers 0.295–1.107m; hem 0.955m; overlap at waist. Source remains whole.'}))
report={'source':body.name,'source_vertices':len(source.vertices),'source_faces':len(source.polygons),'rig_bones':len(rig.data.bones),'tunic':clearances(t,tm),'trousers':clearances(p,pm),'mask_faces':len(MASK),'tunic_faces':len(T),'trouser_faces':len(P),'overlap_faces':len(set(T)&set(P)),'visible_faces':len(S),'poses':metrics}
(root/'garment-report.json').write_text(json.dumps(report,indent=2))
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,t,p,skin,*eyes]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'garment-v2.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
# studio lighting, neutral views
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Garment neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.26,.29,.35,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.42
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Garment_Key',(-3,-4,4),550,4,(1,.91,.82));area('Garment_Fill',(3,-1,2),300,3,(.78,.87,1));area('Garment_Rim',(1,2,3),450,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.007));plane=bpy.context.object;m=bpy.data.materials.new('Garment studio floor');m.diffuse_color=(.045,.05,.058,1);plane.data.materials.append(m)
cd=bpy.data.cameras.new('Garment_camera');cd.type='ORTHO';cd.ortho_scale=2.19;c=bpy.data.objects.new('Garment_camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.19,px=(480,700)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(root/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)
c.location=(3,-5,1.6);c.rotation_euler=(Vector((0,0,.93))-c.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'garment-v2.blend'))
render('front',(0,-5,.93));render('hero',(3,-5,1.6));render('side',(5,0,.93));render('detail',(2,-5,1.4),(0,0,1.26),.95,(600,750))
for n in ['guard','crouch']:
 reset()
 for k,a,d in poses[n]:rotate(k,a,d)
 render('pose-'+n,(3,-5,1.6))
