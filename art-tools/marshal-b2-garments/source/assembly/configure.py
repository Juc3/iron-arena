import bpy,sys,json,pathlib,collections
P=pathlib.Path(__file__).resolve().parent;root=P.parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-body-v6-studio/studio-body-v2.blend'),load_ui=False,use_scripts=False)
body=bpy.data.objects['Marshal_Studio_ContinuousAnatomy']
mask=json.loads((root/'marshal-body-v7-garment/coverage-mask.json').read_text())
sm={}
for name,key in [('Garment_Tunic','tunic_face_indices'),('Garment_Trousers','trousers_face_indices')]:
 polys=[body.data.polygons[i] for i in mask[key]]
 vs=sorted({v for f in polys for v in f.vertices})
 edges=collections.Counter(tuple(sorted([x,y])) for f in polys for x,y in f.edge_keys)
 rim=sorted({v for e,n in edges.items() if n==1 for v in e})
 sm[name]=vs+rim
print({k:len(v) for k,v in sm.items()})
corr=root/'marshal-body-v7-correctives/studio-body-v7.blend'
bodypath=corr if corr.exists() else root/'marshal-body-v6-studio/studio-body-v2.blend'
conf={'body':str(bodypath),'covered_polygons':mask['covered_face_indices'],'source_vertex_map':sm,'modules':[{'path':str(root/'marshal-body-v7-garment/garment-v1.blend'),'prefixes':['Garment_Tunic'],'group':'tunic'},{'path':str(root/'marshal-body-v7-garment/garment-v1.blend'),'prefixes':['Garment_Trousers'],'group':'trousers'},*({'path':str(root/'marshal-body-v7-regalia/regalia.blend'),'prefixes':['Marshal_Regalia_'+s],'group':s.lower()}for s in ['Boots','Belt','Mantle'])]}
(P/'config.json').write_text(json.dumps(conf))
