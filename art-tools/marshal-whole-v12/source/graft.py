import pathlib,sys,json,struct,copy,hashlib
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parent
def read(p):
 data=p.read_bytes();magic,ver,total=struct.unpack_from('<4sII',data)
 assert magic==b'glTF' and ver==2 and total==len(data)
 n,typ=struct.unpack_from('<II',data,12);doc=json.loads(data[20:20+n]);blen,btyp=struct.unpack_from('<II',data,20+n)
 assert btyp==0x004e4942
 return doc,data[28+n:28+n+blen]
V9,V9buf=read(ROOT/'marshal-body-v9-assembly/marshal-complete-v9.glb')
V11,V11buf=read(ROOT/'marshal-body-v11-cards/cards-native-r8-facial-v9-frozen.glb')
E,Ebuf=read(P/'v12-neck-edits.glb')
def joints(d):return [d['nodes'][j]['name'] for j in d['skins'][0]['joints']]
assert joints(V9)==joints(V11)==joints(E)
def bytes_for_accessor(d,buf,a):
 a=d['accessors'][a];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
 return buf[off:off+64*a['count']]
assert bytes_for_accessor(V9,V9buf,V9['skins'][0]['inverseBindMatrices'])==bytes_for_accessor(V11,V11buf,V11['skins'][0]['inverseBindMatrices'])==bytes_for_accessor(E,Ebuf,E['skins'][0]['inverseBindMatrices'])
sources={'old':(V9,V9buf),'head':(V11,V11buf),'edit':(E,Ebuf)}
out={k:copy.deepcopy(v) for k,v in V9.items() if k not in ('buffers','bufferViews','accessors','meshes','textures','images','samplers','materials','extensionsUsed','extensionsRequired','nodes','skins','scenes')}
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

# Use only original V9 geometry except explicitly replaced old head/eyes/hair
# and cropped body alternatives. Build minimal node array with exact rest transforms.
oldnodes=V9['nodes'];newnodes=[];nmap={};retired=[]
for i,n in enumerate(oldnodes):
 if n.get('name','').startswith(('Marshal_ScanEyeFixed','Character_Hair_','Character_Beard_')):
  retired.append(n['name']);continue
 nmap[i]=len(newnodes);newnodes.append(copy.deepcopy(n))
rootid=V9['scenes'][0]['nodes'][0];r=nmap[rootid]
for i,n in enumerate(newnodes):
 if 'children' in n:n['children']=[nmap[j] for j in n['children'] if j in nmap]
edits={n['name']:n for n in E['nodes'] if 'mesh'in n}
headnodes={n['name']:n for n in V11['nodes'] if 'mesh'in n}
assert set(edits)=={'Body_ClothedSkin','Body_Inspection','Character_NeckBridge_V12','V10_HeadB_ElderDonor'}
for n in newnodes:
 if 'mesh' not in n:continue
 if n['name'] in ('Body_ClothedSkin','Body_Inspection'):
  n['mesh']=add('meshes','edit',edits[n['name']]['mesh'])
 else:n['mesh']=add('meshes','old',n['mesh'])
# Use original V11 skin material definition+original texture bytes for edited head and neck.
hm=V11['meshes'][headnodes['V10_HeadB_ElderDonor']['mesh']]['primitives'][0]['material']
for n in headnodes.values():
 x=copy.deepcopy(n)
 group='eyes' if 'Eye_' in x['name'] else 'character-head' if x['name']=='V10_HeadB_ElderDonor' else 'character-beard' if x['name'].startswith('Character_Beard_') else 'character-hair'
 if x['name']=='V10_HeadB_ElderDonor':
  x['mesh']=add('meshes','edit',edits[x['name']]['mesh'])
  for p in out['meshes'][x['mesh']]['primitives']:p['material']=add('materials','head',hm)
 else:x['mesh']=add('meshes','head',x['mesh'])
 x['extras']={'assembly_module':group,'defaultVisible':True}
 newnodes[r]['children'].append(len(newnodes));newnodes.append(x)
x=copy.deepcopy(edits['Character_NeckBridge_V12']);x['mesh']=add('meshes','edit',x['mesh'])
for p in out['meshes'][x['mesh']]['primitives']:p['material']=add('materials','head',hm)
newnodes[r]['children'].append(len(newnodes));newnodes.append(x)
out['nodes']=newnodes
out['skins']=copy.deepcopy(V9['skins'])
for s in out['skins']:
 s['joints']=[nmap[j] for j in s['joints']]
 if 'skeleton' in s:s['skeleton']=nmap[s['skeleton']]
 s['inverseBindMatrices']=add('accessors','old',s['inverseBindMatrices'])
out['scenes']=copy.deepcopy(V9['scenes'])
for s in out['scenes']:s['nodes']=[nmap[j] for j in s['nodes']]
# A few edited material records can be unreachable after exact head graft;
# remove none at this stage, these are tiny metadata/textures and preserve auditable IDs.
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
j=json.dumps(out,separators=(',',':'),ensure_ascii=True).encode();j+=b' '*((-len(j))%4);payload+=b'\x00'*((-len(payload))%4)
data=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(payload))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(payload),0x004e4942)+payload
dst=P/'marshal-complete-v12.glb';dst.write_bytes(data)
report={'final_bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'retired':retired,'preserved_wardrobe_nodes':sum('mesh'in n and n['name'] not in edits and n['name'] not in headnodes for n in newnodes),'source_skin_matrix_exact':True,'mesh_nodes':sum('mesh'in n for n in newnodes),'head_material_exact':True}
(P/'graft-report.json').write_text(json.dumps(report,indent=2));print(report)
