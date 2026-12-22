"""Exact-buffer standalone glTF 2.0 visual prop export.

Unlike Blender's generic exporter (which may drop vertex-color multiplication
through a material node), this packs the same original runtime vertices,
normals, UVs, indices and PBR material factors. Local texture images are
embedded in GLB; no remote URL or runtime game dependency.
"""
from pathlib import Path
from io import BytesIO
from PIL import Image
import json,struct,sys,numpy as np
src,texdir,out=[Path(x).resolve() for x in sys.argv[1:4]]
out.mkdir(parents=True,exist_ok=True)
data=json.loads(src.read_text())
ordinary={'bell-interior':'bronze','metal':'bronze','shell':'charcoal','ceramic':'ceramic','redPaint':'burgundy','grip':'charcoal'}
for id,obj in data.items():
 doc={'asset':{'version':'2.0','generator':'Iron Arena original heavy visual source export'},
      'scene':0,'scenes':[{'nodes':[0]}],
      'nodes':[{'name':obj['name']+' | visual grip origin','children':[],'extras':{'idleVisualMotion':obj['motion'],'purpose':'Fictional art prop'}}],
      'meshes':[],'materials':[],'accessors':[],'bufferViews':[],'buffers':[{}],
      'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497},{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]}
 b=bytearray()
 groups={'base':0};materials={};textures={};extensions=set()
 def view(raw,target=None):
  while len(b)%4:b.append(0)
  rec={'buffer':0,'byteOffset':len(b),'byteLength':len(raw)}
  if target:rec['target']=target
  i=len(doc['bufferViews']);doc['bufferViews'].append(rec);b.extend(raw);return i
 def accessor(values,n,type_,component=5126,position=False):
  arr=np.asarray(values,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[component]).reshape(-1,n)
  if component==5126:assert np.isfinite(arr).all()
  rec={'bufferView':view(arr.tobytes(),34963 if type_=='SCALAR' else 34962),'componentType':component,'count':len(arr),'type':type_}
  if position:rec.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  idx=len(doc['accessors']);doc['accessors'].append(rec);return idx
 def tex(kind,suffix,clamp=False):
  key=(kind,suffix)
  if key in textures:return textures[key]
  src=texdir/f'heavy-{kind}-{suffix}.webp'
  with Image.open(src).convert('RGB') as im:
   buf=BytesIO()
   # Core glTF PNG/JPEG only for broad native importer support. Preserve the
   # exact decoded WebP normals; color JPEG is a high quality offline export.
   normal=suffix in ('normal','relief')
   if normal:
    im.save(buf,'PNG',optimize=True);mime='image/png'
   else:
    im.save(buf,'JPEG',quality=97,subsampling=0,optimize=True);mime='image/jpeg'
  i=len(doc['images']);doc['images'].append({'name':f'heavy-{kind}-{suffix}','bufferView':view(buf.getvalue()),'mimeType':mime})
  j=len(doc['textures']);doc['textures'].append({'source':i,'sampler':1 if clamp else 0});textures[key]=j;return j
 def material(key,m):
  if key in materials:return materials[key]
  pbr={'baseColorFactor':[*m['color'],1],'metallicFactor':m['metalness'],'roughnessFactor':m['roughness']}
  mat={'name':'Foundry heavy | '+key,'pbrMetallicRoughness':pbr}
  if m['basic']:
   extensions.add('KHR_materials_unlit');mat['extensions']={'KHR_materials_unlit':{}}
  else:
   if key in ordinary:
    k=ordinary[key];color=tex(k,'color');norm=tex(k,'normal')
   elif key=='rift-facet':
    color=tex('rift-facet','color');norm=tex('rift-facet','normal')
    mat['emissiveTexture']={'index':color}
   elif (texdir/f'heavy-{key}-projection.webp').is_file():
    color=tex(key,'projection',True);norm=tex(key,'relief',True)
    mat['emissiveTexture']={'index':color}
   else:color=norm=None
   if color is not None:pbr['baseColorTexture']={'index':color}
   if norm is not None:mat['normalTexture']={'index':norm,'scale':m.get('normalScale',[1])[0]}
   if m['emissive']:
    mat['emissiveFactor']=[v*m['emissiveIntensity'] for v in m['emissive']]
   if m.get('clearcoat',0):
    extensions.add('KHR_materials_clearcoat');mat['extensions']={'KHR_materials_clearcoat':{'clearcoatFactor':m['clearcoat'],'clearcoatRoughnessFactor':m['clearcoatRoughness']}}
  i=len(doc['materials']);doc['materials'].append(mat);materials[key]=i;return i
 total=0
 for part in obj['meshes']:
  grp=part['group']
  if grp not in groups:
   groups[grp]=len(doc['nodes']);doc['nodes'][0]['children'].append(groups[grp]);doc['nodes'].append({'name':grp,'children':[]})
  p=part['position'];n=part['normal'];c=part['color'];uv=np.asarray(part['uv'],dtype=np.float32).reshape(-1,2)
  uv[:,1]=1-uv[:,1] # Runtime TextureLoader flipY true; glTF image top-origin.
  attrs={'POSITION':accessor(p,3,'VEC3',position=True),'NORMAL':accessor(n,3,'VEC3'),'TEXCOORD_0':accessor(uv,2,'VEC2')}
  if part['material']['vertexColors']:
   attrs['COLOR_0']=accessor(c,3,'VEC3')
  inds=part['index'];assert len(inds)%3==0 and max(inds)<len(p)//3
  prim={'attributes':attrs,'indices':accessor(inds,1,'SCALAR',5123 if max(inds)<65536 else 5125),'material':material(part['key'],part['material']),'mode':4}
  mi=len(doc['meshes']);doc['meshes'].append({'name':part['name'],'primitives':[prim]})
  ni=len(doc['nodes']);doc['nodes'].append({'name':part['name'],'mesh':mi});doc['nodes'][groups[grp]]['children'].append(ni);total+=len(inds)//3
 if extensions:doc['extensionsUsed']=sorted(extensions)
 while len(b)%4:b.append(0)
 doc['buffers'][0]['byteLength']=len(b)
 js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
 file=out/(id+'.glb')
 file.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+b)
 print(id,total,'triangles',len(doc['meshes']),'parts',len(doc['images']),'embedded maps',file.stat().st_size,'bytes')
