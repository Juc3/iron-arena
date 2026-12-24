import json,struct,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;file=P/'marshal-complete-v9.glb'
raw=file.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);m,t=struct.unpack_from('<II',raw,20+n);buf=raw[28+n:28+n+m]
def tex(t):
 if t is None:return None
 tex=j['textures'][t['index']];im=j['images'][tex['source']];v=j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);data=buf[off:off+v['byteLength']]
 return {'name':im.get('name'),'type':im.get('mimeType'),'size':len(data),'sha256':hashlib.sha256(data).hexdigest(),'texCoord':t.get('texCoord',0)}
r={};issues=[]
for node in j['nodes']:
 name=node.get('name','')
 if 'mesh' not in node or not name.startswith(('Armor_','Character_','Body_','Marshal_ScanEyeFixed')):continue
 mats=[]
 for p in j['meshes'][node['mesh']]['primitives']:
  material=j['materials'][p['material']];pbr=material.get('pbrMetallicRoughness',{})
  e={'name':material.get('name'),'metallicFactor':pbr.get('metallicFactor',1),'roughnessFactor':pbr.get('roughnessFactor',1),'baseColorTexture':tex(pbr.get('baseColorTexture')),'normalTexture':tex(material.get('normalTexture')),'metallicRoughnessTexture':tex(pbr.get('metallicRoughnessTexture')),'uv': 'TEXCOORD_0' in p['attributes'],'alphaMode':material.get('alphaMode','OPAQUE')}
  if e['alphaMode']!='OPAQUE' and not name.startswith(('Character_Hair_','Character_Beard_')):issues.append((name,e['name'],'nonopaque'))
  for k in ['baseColorTexture','normalTexture','metallicRoughnessTexture']:
   if e[k] is not None and 'TEXCOORD_'+str(e[k]['texCoord']) not in p['attributes']:issues.append((name,e['name'],'missing required uv '+str(e[k]['texCoord'])))
  mats.append(e)
 r[name]=mats
report={'source_sha256':hashlib.sha256(raw).hexdigest(),'armored_nodes':len(r),'materials_by_node':r,'issues':issues,'material_count':len(j['materials']),'images_count':len(j.get('images',[]))}
(P/'material-audit.json').write_text(json.dumps(report,indent=2));print('armored nodes',len(r),'material count',report['material_count'],'images',report['images_count'],'issues',issues)
assert not issues
