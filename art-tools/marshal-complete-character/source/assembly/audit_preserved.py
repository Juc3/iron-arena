"""Compare exact glTF accessor payloads for inherited V7 underlayers."""
import struct,json,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent
def read(p):
 raw=p.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);sz,t=struct.unpack_from('<II',raw,20+n);return j,raw[28+n:28+n+sz]
D={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
S={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
def payload(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n=S[a['componentType']]*D[a['type']];st=v.get('byteStride',n);off=v.get('byteOffset',0)+a.get('byteOffset',0);return b''.join(b[off+k*st:off+k*st+n] for k in range(a['count']))
base=P.parent/'marshal-body-v8-assembly/marshal-armored-v8.glb';out=P/'marshal-complete-v9.glb'
a,ab=read(base);b,bb=read(out)
an={n['name']:n for n in a['nodes'] if 'mesh' in n};bn={n['name']:n for n in b['nodes'] if 'mesh' in n}
an={name:n for name,n in an.items() if name.startswith('Armor_') or name.startswith('Garment_') or name.startswith('Marshal_Regalia_Boots_') or name.startswith('Marshal_Regalia_Belt_')}
assert an.keys()<=bn.keys()
r={};fail=[];intentional=[];fit={}
for name,node in an.items():
 pa=a['meshes'][node['mesh']]['primitives'];pb=b['meshes'][bn[name]['mesh']]['primitives']
 assert len(pa)==len(pb),(name,len(pa),len(pb))
 equal=0
 for i,(x,y) in enumerate(zip(pa,pb)):
  assert x['attributes'].keys()==y['attributes'].keys()
  for k,u in x['attributes'].items():
   v=y['attributes'][k];xp=payload(a,ab,u);yp=payload(b,bb,v)
   if xp!=yp:
    if name in fit and k in ('POSITION','NORMAL','TANGENT'):intentional.append([name,i,k,'documented cloth fit'])
    else:fail.append([name,i,k,'payload changed'])
   else:equal+=1
  if payload(a,ab,x['indices'])!=payload(b,bb,y['indices']):fail.append([name,i,'indices','payload changed'])
  else:equal+=1
 r[name]={'primitives':len(pa),'exact_accessors':equal}
report={'source_sha256':hashlib.sha256(base.read_bytes()).hexdigest(),'candidate_sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'preserved_nodes':len(r),'exact_accessors':sum(v['exact_accessors'] for v in r.values()),'checks':r,'mismatches':fail,'intentional_cloth_fit_changes':intentional}
(P/'preserved-audit.json').write_text(json.dumps(report,indent=2));print('preserved',len(r),'exact accessor payloads',report['exact_accessors'],'mismatches',fail)
assert not fail
