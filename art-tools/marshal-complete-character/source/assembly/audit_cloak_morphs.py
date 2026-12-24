import json,struct,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-complete-v9.glb';raw=f.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);m=json.loads((P/'assembly-manifest.json').read_text());morph=m['cloakPoseMorphs'];declared=morph['nodeTargets'];r={}
for node in j['nodes']:
 name=node.get('name','')
 if name not in declared:continue
 mesh=j['meshes'][node['mesh']];names=mesh.get('extras',{}).get('targetNames',[]);weights=node.get('weights',mesh.get('weights',[]))
 assert set(names)==set(declared[name]),(name,names,declared[name])
 assert len(weights)==len(names) and all(abs(w)<1e-8 for w in weights),(name,weights)
 assert all(len(p.get('targets',[]))==len(names) for p in mesh['primitives'])
 r[name]={'names':names,'defaultWeights':weights,'primitives':len(mesh['primitives']),'accessors':{n:[p['targets'][i] for p in mesh['primitives']]for i,n in enumerate(names)}}
assert set(r)==set(declared)
report={'sha256':hashlib.sha256(raw).hexdigest(),'meshNodes':r,'allMappedTargetsPresentDefaultZero':True,'viewerMapping':morph['targets'],'unusedTargets':morph.get('unusedTargets',[])}
(P/'cloak-morph-audit.json').write_text(json.dumps(report,indent=2));print('cloak morph gate',len(r),'nodes',len(next(iter(r.values()))['names']),'targets per node, default0')
