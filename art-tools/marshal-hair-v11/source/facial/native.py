import bpy,math,pathlib,random,json,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'facial-tufts-v4.blend'),use_scripts=False)
scene=bpy.context.scene;head=bpy.data.objects['V10_HeadB_ElderDonor']
bvh=BVHTree.FromPolygons([head.matrix_world@v.co for v in head.data.vertices],[tuple(p.vertices)for p in head.data.polygons]);r=random.Random(1001)
def material(name,dark,light):
 m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();out=t.nodes.new('ShaderNodeOutputMaterial');bs=t.nodes.new('ShaderNodeBsdfHairPrincipled');bs.parametrization='COLOR';bs.inputs['Roughness'].default_value=.51;bs.inputs['Radial Roughness'].default_value=.58;bs.inputs['Random Roughness'].default_value=.14
 hair=t.nodes.new('ShaderNodeHairInfo');ramp=t.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].color=(*light,1);ramp.color_ramp.elements[1].position=.75;t.links.new(hair.outputs['Intercept'],ramp.inputs[0]);t.links.new(ramp.outputs[0],bs.inputs['Color']);t.links.new(bs.outputs[0],out.inputs[0]);return m
mats=[material('V11 beard ash roots',(.033,.028,.023),(.14,.12,.10)),material('V11 beard steel grey',(.072,.061,.052),(.36,.32,.28)),material('V11 beard silver',(.10,.087,.07),(.53,.48,.43))]
report={}
for o in list(scene.objects):
 if not o.name.startswith(('Character_Beard_V11_','Character_Hair_V11_Brow')):continue
 paths=[];rads=[];indices=[];guides=[]
 for start in range(0,len(o.data.vertices),21):
  ps=[o.data.vertices[start+i*3+1].co.copy()for i in range(7)];ws=[(o.data.vertices[start+i*3+2].co-o.data.vertices[start+i*3].co)for i in range(7)];guides.append([tuple(v)for v in ps])
  # Correlated short groups with irregular root placement, taper, isolated longer wisps.
  for child in range(18 if 'Articulated' in o.name else 11):
   a=r.uniform(-.5,.5);frac=r.uniform(.64,1.05);shift=r.uniform(-.0005,.0005);phase=r.uniform(0,2*math.pi);pout=[];rad=[];count=12;radius=r.uniform(.000036,.000065)
   for j in range(count):
    t=j/(count-1);s=min(6,t*frac*6);i=min(5,int(s));f=s-i;p=ps[i].lerp(ps[i+1],f);w=ws[i].lerp(ws[i+1],f);d=(ps[i+1]-ps[i]).normalized();q,n,idx,dist=bvh.find_nearest(p);n=n.normalized();v=p+a*w*(1-.35*t)+d*shift*(1-t)+n*(r.uniform(-.00015,.00015)+.00054*math.sin(math.pi*t))+w.normalized()*.00015*math.sin(phase+t*5)*math.sin(math.pi*t)
    q,n,idx,dist=bvh.find_nearest(v);margin=-.00009 if j==0 else .00012
    if (v-q).dot(n)<margin:v=q+n*margin
    pout.append(v);rad.append(radius*(.83+.17*math.sin(math.pi*t))*(1-.91*t**2.2))
   paths.append(pout);rads.append(rad);rr=r.random();indices.append(0 if rr<.40 else 1 if rr<.83 else 2)
 c=bpy.data.hair_curves.new(o.name+'_native');c.add_curves([len(p)for p in paths]);c.position_data.foreach_set('vector',np.asarray([v for p in paths for v in p],np.float32).reshape(-1));ra=c.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.asarray([v for p in rads for v in p],np.float32))
 for m in mats:c.materials.append(m)
 ids=c.attributes.new('material_index','INT','CURVE');ids.data.foreach_set('value',np.asarray(indices,np.int32));ob=bpy.data.objects.new(o.name+'_native',c);scene.collection.objects.link(ob);o.hide_render=True;o.hide_set(True);report[ob.name]={'guides':len(guides),'native_strands':len(paths),'points':sum(map(len,paths))};(P/(o.name+'-guides.json')).write_text(json.dumps(guides))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(P/'native-facial-v4.blend'),compress=True);(P/'native-facial-v4-report.json').write_text(json.dumps(report,indent=2));print(report,flush=True)
