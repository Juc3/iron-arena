import bpy,pathlib,numpy as np,json
P=pathlib.Path(__file__).resolve().parent
def snapshot(only=None):
 r={}
 for o in bpy.context.scene.objects:
  if o.type!='MESH' or (only is not None and o.name not in only):continue
  basis=o.data.shape_keys.key_blocks['Basis'].data if o.data.shape_keys else o.data.vertices
  coords=np.array([v.co for v in basis],dtype=np.float32)
  names={g.index:g.name for g in o.vertex_groups};weights=tuple(tuple(sorted((names[g.group],g.weight)for g in v.groups))for v in o.data.vertices)
  faces=tuple(tuple(f.vertices)for f in o.data.polygons)
  r[o.name]={'coords':coords,'weights':weights,'faces':faces,'color':np.array([x.color for x in o.data.color_attributes['ReviewColor'].data]) if 'ReviewColor'in o.data.color_attributes else None}
 return r
bpy.ops.wm.open_mainfile(filepath=str(P.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'),load_ui=False,use_scripts=False);a=snapshot()
bpy.ops.wm.open_mainfile(filepath=str(P/'marshal-complete-v9.blend'),load_ui=False,use_scripts=False);b=snapshot(set(a))
assert set(a)<=set(b)
r={}
for n,x in a.items():
 y=b[n];X=x['coords'];Y=y['coords']
 assert x['weights']==y['weights'] and x['faces']==y['faces'],n
 d=np.linalg.norm(X-Y,axis=1)
 if n.startswith('Body_'):
  assert np.max(d[X[:,2]<1.585],initial=0)==0,(n,'below head geometry changed')
  if x['color'] is not None:
   assert np.array_equal(x['color'][X[:,2]<1.58],y['color'][X[:,2]<1.58]),(n,'below-head opaque color changed')
 else:assert np.max(d,initial=0)==0,(n,'non-head geometry changed')
 r[n]={'vertices':len(X),'max_coordinate_delta_m':float(d.max(initial=0)),'changed_vertices':int(np.count_nonzero(d>0)),'weights_and_faces_exact':True,'unchanged_below_head':bool(np.max(d[X[:,2]<1.585],initial=0)==0)}
(P/'source-preservation-audit.json').write_text(json.dumps(r,indent=2));print('SOURCE PRESERVATION PASS',len(r),'original meshes, all armor exact and head-only position deltas',flush=True)
