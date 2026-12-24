import pathlib,sys,json,struct,copy
P=pathlib.Path(__file__).resolve().parent
BASE=P.parent/'marshal-body-v10-release/head-b3-v8-combined.glb'
def read(p):
 data=p.read_bytes()
 magic,ver,total=struct.unpack_from('<4sII',data)
 assert magic==b'glTF' and ver==2 and total==len(data)
 n,typ=struct.unpack_from('<II',data,12); doc=json.loads(data[20:20+n])
 blen,btyp=struct.unpack_from('<II',data,20+n)
 assert btyp==0x004e4942
 return doc,data[28+n:28+n+blen]
src=pathlib.Path(sys.argv[1]);dst=pathlib.Path(sys.argv[2]);facial=pathlib.Path(sys.argv[3]);F,Fbuf=read(facial)
B,Bbuf=read(BASE);C,Cbuf=read(src)
def joints(d):return [d['nodes'][j]['name'] for j in d['skins'][0]['joints']]
assert joints(B)==joints(C)==joints(F)
sources={'base':(B,Bbuf),'candidate':(C,Cbuf),'facial':(F,Fbuf)}
# Preserve exact candidate scene hierarchy and skin; rebuild all referenced
# buffer views, accessors, meshes, materials and textures from selected source.
out={k:copy.deepcopy(v) for k,v in C.items() if k not in ('buffers','bufferViews','accessors','meshes','textures','images','samplers','materials','extensionsUsed','extensionsRequired')}
maps={};payload=bytearray()
for k in ('bufferViews','accessors','meshes','materials','textures','images','samplers'):out[k]=[];maps[k]={}
def add(kind,source,i):
 if i is None:return None
 key=(source,i)
 if key in maps[kind]:return maps[kind][key]
 doc,buf=sources[source]
 a=copy.deepcopy(doc[kind][i]);n=len(out[kind]);maps[kind][key]=n;out[kind].append(a)
 if kind=='bufferViews':
  old=a.get('byteOffset',0);ln=a['byteLength']
  assert a['buffer']==0
  while len(payload)%4:payload.append(0)
  a['byteOffset']=len(payload);payload.extend(buf[old:old+ln]);a['buffer']=0
 elif kind=='accessors':
  if 'bufferView'in a:a['bufferView']=add('bufferViews',source,a['bufferView'])
  if 'sparse' in a:
   for k in ('indices','values'):a['sparse'][k]['bufferView']=add('bufferViews',source,a['sparse'][k]['bufferView'])
 elif kind=='meshes':
  for p in a['primitives']:
   p['attributes']={k:add('accessors',source,v) for k,v in p['attributes'].items()}
   if 'indices' in p:p['indices']=add('accessors',source,p['indices'])
   if 'material'in p:p['material']=add('materials',source,p['material'])
   for target in p.get('targets',[]):
    for k,v in target.copy().items():target[k]=add('accessors',source,v)
 elif kind=='materials':
  def scan(v):
   if isinstance(v,dict):
    for k,x in v.items():
     if k.endswith('Texture') and isinstance(x,dict) and 'index'in x:x['index']=add('textures',source,x['index'])
     else:scan(x)
   elif isinstance(v,list):
    for x in v:scan(x)
  scan(a)
 elif kind=='textures':
  if 'source' in a:a['source']=add('images',source,a['source'])
  if 'sampler' in a:a['sampler']=add('samplers',source,a['sampler'])
  for e in a.get('extensions',{}).values():
   if 'source'in e:e['source']=add('images',source,e['source'])
 elif kind=='images':
  if 'bufferView' in a:a['bufferView']=add('bufferViews',source,a['bufferView'])
 return n
assert not out.get('animations')
oldnodes={n['name']:n for n in B['nodes']}
fnodes={n['name']:n for n in F['nodes']}
face_hair={'Character_Beard_V10_FineJawFibers':'Character_Beard_V11_ArticulatedTufts','Character_Beard_V10_MoustacheFibers':'Character_Beard_V11_MoustacheTufts','Character_Hair_V10_BrowFibers':'Character_Hair_V11_BrowTufts'}
for n in out['nodes']:
 if 'mesh' not in n:continue
 if n['name'] in face_hair:
  original=fnodes[face_hair[n['name']]]
  assert original.get('skin',0)==0 and n.get('skin',0)==0
  for k in ('translation','rotation','scale','matrix'):
   assert n.get(k)==original.get(k),(n['name'],k,n.get(k),original.get(k))
  n['name']=original['name'];n['mesh']=add('meshes','facial',original['mesh'])
  if 'weights' in original:n['weights']=copy.deepcopy(original['weights'])
  if 'extras' in original:n['extras']=copy.deepcopy(original['extras'])
 elif n['name'].startswith('V10_HeadB_'):n['mesh']=add('meshes','base',oldnodes[n['name']]['mesh'])
 else:n['mesh']=add('meshes','candidate',n['mesh'])
for s in out['skins']:s['inverseBindMatrices']=add('accessors','candidate',s['inverseBindMatrices'])
# Extensions present in used materials/textures only.
extensions=set()
def walk(a):
 if isinstance(a,dict):
  for k,v in a.items():
   if k=='extensions':extensions.update(v)
   walk(v)
 elif isinstance(a,list):
  for v in a:walk(v)
walk(out)
if extensions:out['extensionsUsed']=sorted(extensions)
out['buffers']=[{'byteLength':len(payload)}]
j=json.dumps(out,separators=(',',':'),ensure_ascii=True).encode()
j+=b' '*((-len(j))%4);payload+=b'\x00'*((-len(payload))%4)
data=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(payload))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(payload),0x004e4942)+payload
dst.write_bytes(data)
print('preserved exact original face/eyes; groom from candidate',src.name,'->',dst.name,'size',len(data))
