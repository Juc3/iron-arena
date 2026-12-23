"""Create standalone original game-art GLBs from exact Three.js source meshes.
No game asset dependencies; embed artist atlas as portable PNGs, preserve local
moving groups and linear COLOR_0, real normals, indexed depth and grip roots.
"""
import json, struct, sys, io
from pathlib import Path
from PIL import Image
import numpy as np
src,tex,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
scene=json.loads(src.read_text())
def png(img):
 b=io.BytesIO();img.save(b,format='PNG',optimize=True);return b.getvalue()
def data_png(key):
 w,h=scene['grain']['width'],scene['grain']['height']
 a=np.array(scene['grain'][key],dtype=np.uint8).reshape(h,w,4)
 return Image.fromarray(a,'RGBA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
grain=data_png('albedo')
h=np.asarray(data_png('bump'))[:,:,0].astype(float)/255
dy,dx=np.gradient(h);n=np.stack([-dx*3,dy*3,np.ones_like(h)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
grain_normal=Image.fromarray((127.5*(n+1)).clip(0,255).astype(np.uint8),'RGB')
textures={'grain':png(grain),'grain-normal':png(grain_normal)}
for f in tex.glob('*.webp'):
 with Image.open(f) as i:textures[f.stem]=png(i.convert('RGB'))
def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def rgb(h):return [linear((h>>i&255)/255) for i in [16,8,0]]
class Writer:
 def __init__(self):
  self.b=bytearray();self.g={'asset':{'version':'2.0','generator':'Iron Arena Arcana artist exchange'},'extensionsUsed':['KHR_materials_unlit','KHR_materials_clearcoat'],'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'accessors':[],'bufferViews':[],'buffers':[],'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071},{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]}
  self.tmap={};self.mmap={}
 def push(self,key,obj):i=len(self.g[key]);self.g[key].append(obj);return i
 def bytes(self,arr,target=None):
  self.b.extend(b'\0'*(-len(self.b)%4));v={'buffer':0,'byteOffset':len(self.b),'byteLength':len(arr)};self.b.extend(arr)
  if target:v['target']=target
  return self.push('bufferViews',v)
 def texture(self,name,repeat=False):
  if name not in self.tmap:
   img=self.push('images',{'name':name,'mimeType':'image/png','bufferView':self.bytes(textures[name])})
   self.tmap[name]=self.push('textures',{'name':name,'source':img,'sampler':int(repeat)})
  return {'index':self.tmap[name]}
 def material(self,role):
  if role in self.mmap:return self.mmap[role]
  mat={'name':role,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1]}}
  p=mat['pbrMetallicRoughness'];ext={}
  if role in ['alloy','stone']:
   p.update(baseColorTexture=self.texture('grain',True),metallicFactor=.74 if role=='alloy' else .13,roughnessFactor=.35 if role=='alloy' else .63)
   mat['normalTexture']={**self.texture('grain-normal',True),'scale':.25}
  elif role=='glass':
   p.update(metallicFactor=.10,roughnessFactor=.46);ext['KHR_materials_clearcoat']={'clearcoatFactor':.43,'clearcoatRoughnessFactor':.31}
   mat['emissiveFactor']=[x*.14 for x in rgb(0x14161a)]
  elif role=='lumin':
   p.update(metallicFactor=0,roughnessFactor=1);ext['KHR_materials_unlit']={}
  elif role in ['sourceMetal','sourceStone','sourceCrystal','sourceCobalt','sourceSun']:
   mf,rf,nf={'sourceMetal':(.94,.91,.6),'sourceStone':(.85,.96,.55),'sourceCrystal':(.9,.95,.48),'sourceCobalt':(.9,.98,.48),'sourceSun':(.78,.75,.38)}[role]
   p.update(baseColorTexture=self.texture('surface'),metallicRoughnessTexture=self.texture('orm'),metallicFactor=mf,roughnessFactor=rf)
   mat['normalTexture']={**self.texture('normal'),'scale':nf}
   if role=='sourceCrystal':ext['KHR_materials_clearcoat']={'clearcoatFactor':.49,'clearcoatRoughnessFactor':.24}
   if role=='sourceCobalt':ext['KHR_materials_clearcoat']={'clearcoatFactor':.25,'clearcoatRoughnessFactor':.34}
   if role=='sourceSun':
    ext['KHR_materials_clearcoat']={'clearcoatFactor':.76,'clearcoatRoughnessFactor':.20};mat['emissiveTexture']=self.texture('surface');mat['emissiveFactor']=[x*.54 for x in rgb(0xffa34b)]
  elif role in ['sourcePage','sourcePageDim','sourceTrim']:
   mf,rf,nf,ec,ei={'sourcePage':(.08,.62,.46,0x654722,.34),'sourcePageDim':(.08,.74,.46,0x654722,.105),'sourceTrim':(.56,.48,.48,0x8a4f20,.14)}[role]
   p.update(baseColorTexture=self.texture('codex-pages'),metallicFactor=mf,roughnessFactor=rf)
   mat['normalTexture']={**self.texture('codex-normal'),'scale':nf};mat['emissiveTexture']=self.texture('codex-emission');mat['emissiveFactor']=[x*ei for x in rgb(ec)]
  else:raise ValueError(role)
  if ext:mat['extensions']=ext
  j=self.push('materials',mat);self.mmap[role]=j;return j
 def accessor(self,arr,kind,n,ctype,target):
  typ={5126:'<f4',5123:'<u2',5125:'<u4'}[ctype];a=np.array(arr,dtype=typ).reshape(-1,n);obj={'bufferView':self.bytes(a.tobytes(),target),'componentType':ctype,'type':kind,'count':len(a)}
  if target==34962 and kind=='VEC3':obj['min']=a.min(0).tolist();obj['max']=a.max(0).tolist()
  return self.push('accessors',obj)
 def node(self,record,name=None):
  obj={'name':name or record['name'],'translation':record['position'],'rotation':record['quaternion'],'scale':record['scale'],'extras':record['userData']}
  idx=self.push('nodes',obj)
  if 'mesh' in record:
   p=record['mesh'];a=p['attrs'];uv=np.array(a['uv']).reshape(-1,2);uv[:,1]=1-uv[:,1]
   attr={k:self.accessor(a[s],'VEC3',3,5126,34962) for k,s in [('POSITION','position'),('NORMAL','normal'),('COLOR_0','color')]}
   attr['TEXCOORD_0']=self.accessor(uv.flatten(),'VEC2',2,5126,34962)
   ix=self.accessor(p['indices'],'SCALAR',1,5123 if max(p['indices'])<65536 else 5125,34963)
   obj['mesh']=self.push('meshes',{'name':record['name'],'primitives':[{'attributes':attr,'indices':ix,'material':self.material(p['role']),'mode':4}]})
  if record['children']:obj['children']=[self.node(x) for x in record['children']]
  return idx
 def save(self,path):
  self.g['buffers']=[{'byteLength':len(self.b)}]
  j=json.dumps(self.g,separators=(',',':')).encode();j+=b' '*(-len(j)%4);self.b.extend(b'\0'*(-len(self.b)%4))
  path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(self.b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(self.b),b'BIN\0')+self.b)
for id,entries in scene['props'].items():
 w=Writer()
 for e in entries:
  root=w.node(e['tree'],id+(' | left-hand grip' if e['mirror'] else ' | right-hand grip'))
  w.g['scenes'][0]['nodes'].append(root)
  if id=='thunder-reliquary':
   w.g['nodes'][root]['translation']=[.19 if e['mirror'] else -.19,-.04 if e['mirror'] else 0,0]
 w.save(out/f'{id}.glb')
 print(id,'nodes',len(w.g['nodes']),'meshes',len(w.g['meshes']),'triangles',sum(w.g['accessors'][p['indices']]['count']//3 for m in w.g['meshes'] for p in m['primitives']))
