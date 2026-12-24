import bpy,pathlib, numpy as np,json
P=pathlib.Path(__file__).resolve().parent
def snapshot(only_names=None):
 result={}
 for o in bpy.context.scene.objects:
  if o.type!='MESH' or (only_names is not None and o.name not in only_names):continue
  basis=o.data.shape_keys.key_blocks['Basis'].data if o.data.shape_keys else o.data.vertices
  coords=np.asarray([v.co for v in basis],dtype=np.float32)
  names={g.index:g.name for g in o.vertex_groups}
  weights=tuple(tuple(sorted((names[g.group],g.weight) for g in v.groups)) for v in o.data.vertices)
  edges=tuple(tuple(e.vertices) for e in o.data.edges)
  polys=tuple(tuple(f.vertices)for f in o.data.polygons)
  result[o.name]=(coords,weights,edges,polys)
 return result
bpy.ops.wm.open_mainfile(filepath=str(P.parent/'marshal-body-v7-assembly/marshal-clothed-v1.blend'),load_ui=False,use_scripts=False);a=snapshot()
bpy.ops.wm.open_mainfile(filepath=str(P/'marshal-armored-v8.blend'),load_ui=False,use_scripts=False);b=snapshot(set(a))
assert a.keys()==b.keys()
r={}
for name,(coords,w,e,p) in a.items():
 c,x,y,z=b[name]
 assert np.array_equal(coords,c),(name,np.max(np.abs(coords-c)))
 assert w==x and e==y and p==z,name
 o=bpy.data.objects[name]
 r[name]={'vertices':len(coords),'basisCoordinateError':float(np.max(np.abs(coords-c))),'weightsEdgesPolygonsIdentical':True,'shapeKeys':list(o.data.shape_keys.key_blocks.keys()) if o.data.shape_keys else []}
 if o.data.shape_keys:
  k=o.data.shape_keys.key_blocks['ArmorFit_V8'];assert abs(k.value-1)<1e-7
  diff=np.asarray([v.co for v in k.data])-c
  r[name]['morphDefault']=k.value;r[name]['morphMaxDisplacementM']=float(np.linalg.norm(diff,axis=1).max())
(P/'source-preservation-audit.json').write_text(json.dumps(r,indent=2));print('SOURCE PRESERVED',len(r),'V7 exact basis meshes',flush=True)
