"""Independent readback of standalone GLB container against source scene."""
import json,struct,sys,hashlib,re
from pathlib import Path
import numpy as np
from PIL import Image
from io import BytesIO
src,folder,out=map(Path,sys.argv[1:4])
scene=json.loads(src.read_text())
rows=[]
for id,entries in scene['props'].items():
 p=folder/(id+'.glb');data=p.read_bytes();magic,ver,size=struct.unpack('<4sII',data[:12]);assert magic==b'glTF' and ver==2 and size==len(data)
 jl,jtag=struct.unpack('<I4s',data[12:20]);assert jtag==b'JSON';g=json.loads(data[20:20+jl])
 metadata=json.dumps(g)
 assert not re.search(r'https?://|file:/|/workspace/|/home/|/tmp/|[A-Za-z]:\\Users\\',metadata,re.I),'unexpected absolute/private metadata'
 assert all('uri' not in im for im in g['images']) and all('uri' not in b for b in g['buffers']),'external asset dependency'

 bl,btag=struct.unpack('<I4s',data[20+jl:28+jl]);assert btag==b'BIN\0';buf=data[28+jl:28+jl+bl]
 def view(idx):
  v=g['bufferViews'][idx];return buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 def arr(idx,n):
  a=g['accessors'][idx];kind={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];out=np.frombuffer(view(a['bufferView']),dtype=kind,count=a['count']*n,offset=a.get('byteOffset',0));return out.reshape(-1,n)
 count=[0,0]
 def walk(n,i,root=False):
  d=g['nodes'][i];assert n['quaternion']==d['rotation'] and n['scale']==d['scale']
  if not (root and id=='thunder-reliquary'):assert n['position']==d['translation']
  assert n['userData']==d['extras']
  if 'mesh' in n:
   m=n['mesh'];pr=g['meshes'][d['mesh']]['primitives'][0];k=['POSITION','NORMAL','COLOR_0','TEXCOORD_0'];s=['position','normal','color','uv']
   for a,b in zip(k,s):
    q=2 if b=='uv' else 3
    expected=np.array(m['attrs'][b]).reshape(-1,q)
    if b=='uv':expected[:,1]=1-expected[:,1]
    assert np.array_equal(arr(pr['attributes'][a],q),expected.astype('<f4'))
   idx=arr(pr['indices'],1).reshape(-1);assert np.array_equal(idx,np.array(m['indices']))
   assert g['materials'][pr['material']]['name']==m['role']
   count[0]+=1;count[1]+=int(len(idx)//3)
  assert len(n['children'])==len(d.get('children',[]))
  for child,j in zip(n['children'],d.get('children',[])):walk(child,j)
 for e,i in zip(entries,g['scenes'][0]['nodes']):walk(e['tree'],i,True)
 im=[]
 for image in g['images']:
  b=view(image['bufferView']);a=Image.open(BytesIO(b));a.load();assert not ({'exif','xmp','comment','description'}&set(a.info));im.append({'name':image['name'],'size':list(a.size),'bytes':len(b),'embedded':True})
 rows.append({'id':id,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'meshes':count[0],'triangles':count[1],'embeddedImages':im,'exactAttributes':True,'metadataClean':True,'transformParity':'paired display offset only' if id=='thunder-reliquary' else 'exact'})
out.write_text(json.dumps({'revision':scene['revision'],'rows':rows},indent=2)+'\n')
print([(r['id'],r['meshes'],r['triangles'],len(r['embeddedImages'])) for r in rows])
