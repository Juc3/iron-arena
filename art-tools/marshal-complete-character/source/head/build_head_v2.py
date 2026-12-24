import bpy,pathlib,json,numpy as np,collections,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'),use_scripts=False)
source=np.load(root/'head_displacements-v2.npz');before=source['before'];after=source['after'];delta=source['delta'];uv=np.load(root/'head_uv.npy')
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');body=bpy.data.objects['Body_Inspection'];cloth=bpy.data.objects['Body_ClothedSkin'];eyes=[o for o in bpy.context.scene.objects if o.name.startswith('Marshal_ScanEyeFixed')]
def loadimg(p,cs):
 i=bpy.data.images.load(str(root/p),check_existing=True);i.colorspace_settings.name=cs;i.pack();return i
color=loadimg('marshal-age-color-2048.png','sRGB');rough=loadimg('marshal-age-roughness-2048.png','Non-Color');normal=loadimg('marshal-age-normal-2048.png','Non-Color')
def make_material():
 mat=bpy.data.materials.new('Marshal V9 / aged weathered human skin PBR');mat.use_nodes=True;mat.diffuse_color=(.28,.22,.18,1)
 nt=mat.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.76
 p.inputs['Specular IOR Level'].default_value=.30
 uvn=nt.nodes.new('ShaderNodeUVMap');uvn.uv_map='MarshalHeadUV'
 for im,inp in [(color,'Base Color'),(rough,'Roughness')]:
  tx=nt.nodes.new('ShaderNodeTexImage');tx.image=im;tx.extension='REPEAT';nt.links.new(uvn.outputs['UV'],tx.inputs['Vector']);nt.links.new(tx.outputs['Color'],p.inputs[inp])
 tx=nt.nodes.new('ShaderNodeTexImage');tx.image=normal;tx.extension='REPEAT';nt.links.new(uvn.outputs['UV'],tx.inputs['Vector'])
 nm=nt.nodes.new('ShaderNodeNormalMap');nm.uv_map='MarshalHeadUV';nm.inputs['Strength'].default_value=.65;nt.links.new(tx.outputs['Color'],nm.inputs['Color']);nt.links.new(nm.outputs['Normal'],p.inputs['Normal'])
 return mat
skinmat=make_material()
# Topology and vertex weights preserved; identical deformation on both body variants.
changed=source['indices'].tolist();report={}
for o in [body,cloth]:
 mesh=o.data;v=np.array([a.co for a in mesh.vertices]);assert np.array_equal(v,before)
 for i in changed:mesh.vertices[int(i)].co=after[i]
 h=mesh.uv_layers.get('MarshalHeadUV') or mesh.uv_layers.new(name='MarshalHeadUV')
 idx=len(mesh.materials);mesh.materials.append(skinmat);count=0
 for poly in mesh.polygons:
  ids=list(poly.vertices);uu=uv[ids].copy()
  if uu[:,0].max()-uu[:,0].min()>.5:uu[uu[:,0]<.5,0]+=1
  for j,l in enumerate(poly.loop_indices):h.data[l].uv=uu[j]
  if np.mean(after[ids,2])>1.58:
   poly.material_index=idx;count+=1
 mesh.update();report[o.name]={'vertices':len(mesh.vertices),'polygons':len(mesh.polygons),'head_material_polygons':count,'changed_vertices':len(changed),'unchanged_below_z_m':1.585,'max_displacement_m':float(np.linalg.norm(delta,axis=1).max())}
# Original eyeball meshes and weights/positions untouched. Dedicated front projection with amber iris detail.
eyeim=loadimg('marshal-eye-amber-512.png','sRGB')
eyemat=bpy.data.materials.new('Marshal V9 / amber grey sclera eyes');eyemat.use_nodes=True;eyemat.diffuse_color=(.35,.23,.12,1)
nt=eyemat.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.28;p.inputs['Metallic'].default_value=0;p.inputs['Specular IOR Level'].default_value=.42
uvn=nt.nodes.new('ShaderNodeUVMap');uvn.uv_map='MarshalEyeUV'
tx=nt.nodes.new('ShaderNodeTexImage');tx.image=eyeim;tx.extension='EXTEND';nt.links.new(uvn.outputs['UV'],tx.inputs['Vector']);nt.links.new(tx.outputs['Color'],p.inputs['Base Color'])
for o in eyes:
 m=o.data;verts=np.array([v.co for v in m.vertices]);center=(verts.min(0)+verts.max(0))/2;r=max((verts.max(0)-verts.min(0))[[0,2]])*.5
 e=m.uv_layers.get('MarshalEyeUV') or m.uv_layers.new(name='MarshalEyeUV')
 u=(verts[:,0]-center[0])/(2*r)+.5;v=(verts[:,2]-center[2])/(2*r)+.5
 for l in m.loops:e.data[l.index].uv=(float(u[l.vertex_index]),float(v[l.vertex_index]))
 m.materials.clear();m.materials.append(eyemat)
 for f in m.polygons:f.material_index=0
 report[o.name]={'vertices':len(verts),'center':center.tolist(),'radius':float(r),'geometry_changed':False}
# Whole source save preserving exact approved armor and existing groups.
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-v9-aged-head-v2.blend'))
# Export only body variants/eye/rig inspection candidate, not duplicate clothing.
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,body,*eyes]:o.hide_set(False);o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'marshal-v9-aged-head-v2.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
(root/'head-manifest-v2.json').write_text(json.dumps({'source':'Frozen V8 armored source, B2 body and V7 skinning preserved','objects':report,'materials':['Marshal V9 / aged weathered human skin PBR','Marshal V9 / amber grey sclera eyes'],'textures':[x.name for x in [color,rough,normal,eyeim]],'region':'z1.5856–1.805, y<−.055; crown/back/ears below bound exact','head_vertices_src':len(before)},indent=2))
# Actual rest surface triangle crossing audit. Same source triangle IDs with shared vertices excluded.
body.data.calc_loop_triangles();F=[tuple(t.vertices)for t in body.data.loop_triangles];sets=[set(t)for t in F]
def pairs(V):
 tree=BVHTree.FromPolygons(V,F,all_triangles=True,epsilon=0)
 return tree,set((i,j)for i,j in tree.overlap(tree)if i<j and sets[i].isdisjoint(sets[j]))
b,old=pairs(before);a,new=pairs(after)
inserted=new-old;rem=old-new
def region(ps):
 return {'head_pairs':sum(any(before[list(F[i]),2]>.1+1.5) or any(before[list(F[j]),2]>1.6)for i,j in ps),'total_pairs':len(ps)}
er={}
for eye in eyes:
 m=eye.data;m.calc_loop_triangles();vf=[tuple(v.co)for v in m.vertices];ef=[t.vertices[:]for t in m.loop_triangles];et=BVHTree.FromPolygons(vf,ef,all_triangles=True)
 o=set(b.overlap(et));n=set(a.overlap(et));er[eye.name]={'before':len(o),'after':len(n),'added':len(n-o),'removed':len(o-n)}
edges=np.array([e.vertices[:]for e in body.data.edges]);orig=np.linalg.norm(before[edges[:,0]]-before[edges[:,1]],axis=1);now=np.linalg.norm(after[edges[:,0]]-after[edges[:,1]],axis=1);mask=np.any(np.linalg.norm(delta[edges],axis=2)>1e-8,axis=1)&(orig>.0001);ratio=now[mask]/orig[mask]
audit={'baseline':region(old),'after':region(new),'added':region(inserted),'removed':region(rem),'eye_overlaps':er,'affected_edge_ratio_quantiles':np.quantile(ratio,[0,.01,.5,.99,1]).tolist(),'finite':bool(np.isfinite(after).all()),'below_neck_exact':bool(np.array_equal(before[before[:,2]<1.585],after[before[:,2]<1.585]))}
(root/'head-audit-v2.json').write_text(json.dumps(audit,indent=2));print('AUDIT',audit,flush=True)
