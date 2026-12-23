from pathlib import Path
from PIL import Image
import numpy as np, json, io, struct, hashlib
src=json.loads(Path('scene.json').read_text()); roles=json.loads(Path('runtime-materials.json').read_text()); textures=Path('dist/arsenal-textures/arcana'); out=Path('editable-r5-reconstructed')
expected={p.stem:np.array(Image.open(p).convert('RGB')) for p in textures.glob('*.webp')}
N=src['grain']['height'];W=src['grain']['width'];grain=np.array(src['grain']['albedo'],dtype=np.uint8).reshape(N,W,4)[::-1];expected['grain']=grain
h=np.array(src['grain']['bump'],dtype=np.uint8).reshape(N,W,4)[::-1][:,:,0].astype(float)/255
dy,dx=np.gradient(h);n=np.stack([-dx*3,dy*3,np.ones_like(h)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
expected['grain-normal']=(127.5*(n+1)).clip(0,255).astype(np.uint8)
rows=[];image_count=0; seen_role=set()
for p in sorted(out.glob('*.glb')):
 data=p.read_bytes();jl=struct.unpack('<I',data[12:16])[0];g=json.loads(data[20:20+jl]);buf=data[28+jl:]
 def view(i):
  q=g['bufferViews'][i];o=q.get('byteOffset',0);return buf[o:o+q['byteLength']]
 im=[]
 for image in g['images']:
  raw=view(image['bufferView']);actual=np.array(Image.open(io.BytesIO(raw)));name=image['name'];assert np.array_equal(actual,expected[name]),name
  im.append({'name':name,'size':list(actual.shape[:2]),'sha256':hashlib.sha256(raw).hexdigest(),'pixelParity':True});image_count+=1
 for mat in g['materials']:
  role=mat['name'];m=roles[role];pbr=mat['pbrMetallicRoughness'];seen_role.add(role)
  for k in ('metalness','roughness'):
   key={'metalness':'metallicFactor','roughness':'roughnessFactor'}[k];assert abs(pbr[key]-m[k])<1e-8,(role,key,pbr[key],m[k])
  assert np.allclose(pbr['baseColorFactor'][:3],m['baseColor'],rtol=0,atol=1e-8), role
  if role not in ('alloy','stone') and mat.get('normalTexture'):
   assert abs(mat['normalTexture']['scale']-m['normalScale'])<1e-8,role
  if mat.get('emissiveFactor'):
   assert np.allclose(mat['emissiveFactor'],m['emissiveFactor'],rtol=0,atol=1e-8),(role,'emissive')
  ext=mat.get('extensions',{}).get('KHR_materials_clearcoat')
  if ext:
   assert abs(ext['clearcoatFactor']-m['clearcoat'])<1e-8 and abs(ext['clearcoatRoughnessFactor']-m['clearcoatRoughness'])<1e-8,role
 rows.append({'id':p.stem,'images':im,'roles':[m['name'] for m in g['materials']]})
report={'texturePixelsExact':True,'imageCount':image_count,'pbrMaterialFactorsExact':True,'roles':sorted(seen_role),'limitations':['Procedural bump → approximate normal texture exactly as previous export workflow. Three.js environment intensity and shader/lighting omitted from glTF model; standard glTF material conversion rather than render equivalence. Runtime material IOR may not match glTF default.'],'rows':rows}
Path('editable-material-parity.json').write_text(json.dumps(report,indent=2)+'\n');print('material/texture parity:',image_count,'maps;',sorted(seen_role))
