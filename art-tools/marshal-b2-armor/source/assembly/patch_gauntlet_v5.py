"""Replace material-only V4 color buffers and roughness with exact final V5 GLB payloads; preserve all geometry and animation data."""
import json,struct,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-armored-v8.glb';src=P.parent/'marshal-body-v8-gauntlets/marshal-v8-gauntlets-v5.glb';blend=src.with_suffix('.blend')
def read(p):
 raw=p.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);sz,t=struct.unpack_from('<II',raw,20+n);return j,bytearray(raw[28+n:28+n+sz])
j,b=read(f);s,sb=read(src);D={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16};S={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
def data(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n=S[a['componentType']]*D[a['type']];st=v.get('byteStride',n);off=v.get('byteOffset',0)+a.get('byteOffset',0)
 return a,v,n,st,off
def payload(j,b,i):
 a,v,n,st,off=data(j,b,i)
 return b''.join(b[off+k*st:off+k*st+n] for k in range(a['count']))
sn={x['name']:x for x in s['nodes'] if x.get('name','').startswith('Armor_Gauntlets_') and 'mesh' in x}
bn={x['name']:x for x in j['nodes'] if x.get('name','').startswith('Armor_Gauntlets_') and 'mesh' in x}
assert sn.keys()==bn.keys()
changed=set()
for name,node in sn.items():
 a=s['meshes'][node['mesh']]['primitives'];z=j['meshes'][bn[name]['mesh']]['primitives'];assert len(a)==len(z)
 for x,y in zip(a,z):
  assert x['attributes'].keys()==y['attributes'].keys()
  for k,ind in x['attributes'].items():
   dst=y['attributes'][k];p=payload(s,sb,ind)
   if k!='COLOR_0':assert p==payload(j,b,dst),(name,k);continue
   ai,vi,n,st,off=data(s,sb,ind);ad,vd,nd,std,offd=data(j,b,dst)
   assert n==nd and ai['count']==ad['count']
   for k2 in range(ad['count']):b[offd+k2*std:offd+k2*std+nd]=p[k2*nd:(k2+1)*nd]
   # copy min/max if present (glTF COLOR may not have these).
   for k2 in ['min','max']:
    if k2 in ai:ad[k2]=ai[k2]
   changed.add(dst)
  assert payload(s,sb,x['indices'])==payload(j,b,y['indices']),(name,'indices')
  ms=s['materials'][x['material']];md=j['materials'][y['material']]
  assert ms['name']==md['name'],(ms['name'],md['name'])
  ps=ms.get('pbrMetallicRoughness',{});pd=md.setdefault('pbrMetallicRoughness',{})
  if 'roughnessFactor' in ps:pd['roughnessFactor']=ps['roughnessFactor']
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);b.extend(bytes((-len(b))%4))
raw=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b
f.write_bytes(raw)
man=json.loads((P/'assembly-manifest.json').read_text())
for module in man['armor_sources']:
 if 'gauntlets' in module['path']:module['path']=str(blend);module['sha256']=hashlib.sha256(blend.read_bytes()).hexdigest()
man['final_glb_sha256']=hashlib.sha256(raw).hexdigest();(P/'assembly-manifest.json').write_text(json.dumps(man,indent=2))
report={'source_gauntlet_glb_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'candidate_sha256':hashlib.sha256(raw).hexdigest(),'color_accessors_replaced':len(changed),'geometry_and_joint_payloads_equal_v5':True}
(P/'gauntlet-v5-material-patch.json').write_text(json.dumps(report,indent=2));print(report)
