"""Read-only V11 GLB audit against the unchanged V10 head, eyes, skin and rig.
Usage: python check_candidate.py CANDIDATE.glb OUT.json [BASELINE.glb]
Strict equality independent of material, texture, accessor and node numbering.
The fallback geometry fingerprint is order-independent; does not forgive remeshing.
"""
import json, hashlib, sys, pathlib, struct, io, copy
from collections import Counter
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation
P=pathlib.Path(__file__).resolve().parent.parent
DEFAULT=P/'marshal-body-v10-release/head-b3-v8-combined.glb'
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
BASE_NAMES=('V10_HeadB_ElderDonor','V10_HeadB_Eye_L','V10_HeadB_Eye_R')
def sha(b):return hashlib.sha256(b).hexdigest()
def stable(x):return json.dumps(x,sort_keys=True,separators=(',',':')).encode()
def rowsort(a):return a[np.lexsort(a.T[::-1])]
class Asset:
 def __init__(self,p):
  self.path=str(p);self.raw=pathlib.Path(p).read_bytes()
  magic,ver,n=struct.unpack_from('<4sII',self.raw)
  assert magic==b'glTF' and ver==2 and n==len(self.raw)
  m,t=struct.unpack_from('<I4s',self.raw,12);assert t==b'JSON';self.j=json.loads(self.raw[20:20+m])
  b,t=struct.unpack_from('<I4s',self.raw,20+m);assert t==b'BIN\0';self.b=self.raw[28+m:28+m+b]
  self.nodes=self.j['nodes']; self.parents={c:i for i,n in enumerate(self.nodes) for c in n.get('children',[])}
  self.world={}
  for k in range(len(self.nodes)):self.transform(k)
 def transform(self,k):
  if k in self.world:return self.world[k]
  n=self.nodes[k]
  if 'matrix' in n:a=np.array(n['matrix']).reshape(4,4).T
  else:
   a=np.eye(4);a[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));a[:3,3]=n.get('translation',[0,0,0])
  self.world[k]=self.transform(self.parents[k])@a if k in self.parents else a
  return self.world[k]
 def accessor(self,i,decode=True):
  a=self.j['accessors'][i];assert 'sparse' not in a,'sparse accessor not supported';v=self.j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
  d=np.dtype(D[a['componentType']]);c=C[a['type']];s=v.get('byteStride',d.itemsize*c);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  arr=np.ndarray((a['count'],c),dtype=d,buffer=self.b,offset=off,strides=(s,d.itemsize)).copy()
  if decode and a.get('normalized') and d.kind in ('i','u'):
   arr=arr.astype('f8')/np.iinfo(d).max
   if d.kind=='i':arr=np.maximum(arr,-1)
  return arr
 def image(self,i):
  im=self.j['images'][i];v=self.j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);data=self.b[off:off+v['byteLength']]
  try:
   p=Image.open(io.BytesIO(data)); px=np.array(p.convert('RGBA'))
   return {'name':im.get('name'),'size':list(p.size),'encoded_sha256':sha(data),'pixels_rgba_sha256':sha(px.tobytes())}
  except Exception:return {'name':im.get('name'),'encoded_sha256':sha(data),'unsupported_image_type':im.get('mimeType')}
 def material(self,i,pixel_only=False):
  def normalize_tex(obj,parent=''):
   if isinstance(obj,list):return [normalize_tex(v) for v in obj]
   if isinstance(obj,dict):
    out={}
    for k,v in obj.items():
     if k=='index' and parent.lower().endswith('texture'):
      t=self.j['textures'][v];image=self.image(t['source'])
      if pixel_only and 'pixels_rgba_sha256' in image:image.pop('encoded_sha256');image.pop('name',None)
      out[k]={'image':image,'sampler':self.j.get('samplers',[{}])[t['sampler']] if 'sampler' in t else {}}
     else:out[k]=normalize_tex(v,k)
    return out
   return obj
  return normalize_tex(self.j['materials'][i])
 def jointinfo(self,s):
  n=[self.nodes[i]['name']for i in s['joints']];st=set(s['joints']);ib=self.accessor(s['inverseBindMatrices']);return {name:{'parent':self.nodes[self.parents.get(i,-1)]['name'] if self.parents.get(i) in st else None,'world':self.world[i],'ibm':ib[k]}for k,(i,name) in enumerate(zip(s['joints'],n))}
 def signature(self,n,i):
  m=self.j['meshes'][n['mesh']];p=m['primitives'][i];atr=p['attributes'];pos=self.accessor(atr['POSITION']);inds=self.accessor(p['indices'],False).reshape(-1,3)if 'indices'in p else np.arange(len(pos)).reshape(-1,3)
  assert p.get('mode',4)==4
  cols=[];allattrs={}
  for a,k in sorted(atr.items()):
   if a in ('JOINTS_0','WEIGHTS_0'):continue
   arr=self.accessor(k);allattrs[a]=arr;cols.append(arr.astype('f8'))
  skin=None;wg=None;badjoint=None;werr=None;used=[];negative_weight=0
  if 'skin' in n and 'JOINTS_0' in atr and 'WEIGHTS_0' in atr:
   s=self.j['skins'][n['skin']];names=[self.nodes[k]['name'] for k in s['joints']];order=sorted(names);sw=np.zeros((len(pos),len(names)),'f8');ji=self.accessor(atr['JOINTS_0'],False);wg=self.accessor(atr['WEIGHTS_0']);badjoint=int(np.sum(ji>=len(names)));werr=float(np.max(abs(wg.sum(1)-1)));negative_weight=int((wg<0).sum())
   if badjoint==0:
    remap=np.array([order.index(k)for k in names]);np.add.at(sw,(np.repeat(np.arange(len(pos)),ji.shape[1]),remap[ji].ravel()),wg.ravel());used=[a for a,v in zip(order,sw.sum(0)) if v>1e-6]
   cols.append(sw)
  arr=np.concatenate(cols,axis=1).astype('<f8');arr[arr==0]=0;unique,remap=np.unique(arr,axis=0,return_inverse=True);triangle=remap[inds]
  # Canonical cyclic rotation preserves winding, ignores index order.
  triangle=np.take_along_axis(triangle,(triangle.argmin(axis=1)[:,None]+np.arange(3))%3,axis=1);triangle=rowsort(triangle)
  tri=pos[inds];area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
  badzero=int(np.sum(area<1e-12));mat=self.material(p['material'],True) if 'material'in p else {}
  ext=mat.get('extensions',{}).get('KHR_materials_anisotropy')
  uv=atr.get('TEXCOORD_0');tan=allattrs.get('TANGENT');norm=allattrs.get('NORMAL');taninfo=None
  if tan is not None and norm is not None:
   taninfo={'xyz_length_range':[float(np.linalg.norm(tan[:,:3],axis=1).min()),float(np.linalg.norm(tan[:,:3],axis=1).max())],'normal_dot_max':float(abs(np.sum(tan[:,:3]*norm,axis=1)).max()),'handedness_values':np.unique(tan[:,3]).tolist()}
  br=mat.get('pbrMetallicRoughness',{});tex=br.get('baseColorTexture');alpha_range=None
  if tex:
   ts=self.j['textures'][self.j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']];im=self.j['images'][ts['source']];v=self.j['bufferViews'][im['bufferView']];start=v.get('byteOffset',0)
   try:
    alpha=np.array(Image.open(io.BytesIO(self.b[start:start+v['byteLength']])).convert('RGBA'))[:,:,3]
    alpha_range=[int(alpha.min()),int(alpha.max())]
   except:pass
  return {'material_name':mat.get('name'),'material_semantic_sha256':sha(stable(mat)),'material':mat,'attribute_names':sorted(atr),'vertex_count':len(pos),'triangles':len(inds),'zero_area_triangles':badzero,'negative_weights':negative_weight,'weight_max_error':werr,'invalid_joint_refs':badjoint,'used_joint_names':used,'finite':bool(np.all(np.isfinite(arr))),'vertex_signature_sha256':sha(unique.tobytes()),'oriented_triangle_signature_sha256':sha(triangle.astype('<i8').tobytes()),'alpha_mode':mat.get('alphaMode','OPAQUE'),'alpha_cutoff':mat.get('alphaCutoff',.5),'texture_alpha_range':alpha_range,'uv_present':uv is not None,'anisotropy_extension':ext,'normal_texture':bool(mat.get('normalTexture')),'tangent_check':taninfo,'anisotropy_valid_basis':ext is None or (tan is not None and norm is not None)or bool(mat.get('normalTexture'))}
 def report(self):
  nr={}
  for i,n in enumerate(self.nodes):
   if 'mesh' not in n:continue
   prs=[self.signature(n,k)for k in range(len(self.j['meshes'][n['mesh']]['primitives']))]
   nr[n['name']]={'world':self.world[i].tolist(),'skin':n.get('skin'),'primitives':prs}
  return {'asset_sha256':sha(self.raw),'asset_bytes':len(self.raw),'extensions_used':self.j.get('extensionsUsed',[]),'skins_count':len(self.j.get('skins',[])),'mesh_count':len(nr),'nodes':nr}
def compare(a,b,ra,rb):
 aa=ra['nodes'];bb=rb['nodes'];checks={}
 for name in BASE_NAMES:
  if name not in bb:checks[name]={'missing':True};continue
  x=aa[name];y=bb[name];keys=['material_semantic_sha256','attribute_names','vertex_count','triangles','vertex_signature_sha256','oriented_triangle_signature_sha256']
  pa=sorted([tuple(stable(z[k])for k in keys)for z in x['primitives']]);pb=sorted([tuple(stable(z[k])for k in keys)for z in y['primitives']])
  checks[name]={'source_triangles':sum(p['triangles']for p in x['primitives']),'candidate_triangles':sum(p['triangles']for p in y['primitives']),'material_geometry_attributes_exact':pa==pb,'canonical_material_geometry_attributes_exact':sorted([tuple(stable(z[k])for k in keys if k!='vertex_count')for z in x['primitives']])==sorted([tuple(stable(z[k])for k in keys if k!='vertex_count')for z in y['primitives']]),'world_max_delta':float(np.max(abs(np.array(x['world'])-np.array(y['world']))))}
 aj=a.jointinfo(a.j['skins'][0]);bs=[b.jointinfo(s)for s in b.j.get('skins',[])];rig=[]
 for bj in bs:
  common=set(aj)&set(bj);rig.append({'joint_count':len(bj),'missing':sorted(set(aj)-set(bj)),'added':sorted(set(bj)-set(aj)),'parents_exact':all(aj[k]['parent']==bj[k]['parent']for k in common),'world_max_delta':max((float(np.max(abs(aj[k]['world']-bj[k]['world'])))for k in common),default=None),'ibm_max_delta':max((float(np.max(abs(aj[k]['ibm']-bj[k]['ibm'])))for k in common),default=None)})
 groom=[p for n,o in bb.items() if n not in BASE_NAMES for p in o['primitives']]
 baseline_groom=[p for n,o in aa.items()if n not in BASE_NAMES for p in o['primitives']]
 return {'unchanged_face_eyes':checks,'rig':rig,'all_face_eyes_exact':all(x.get('material_geometry_attributes_exact') and x['world_max_delta']==0 for x in checks.values()),'all_face_eyes_canonical_exact':all(x.get('canonical_material_geometry_attributes_exact') and x['world_max_delta']==0 for x in checks.values()),'baseline_groom_triangles':sum(p['triangles'] for p in baseline_groom),'candidate_groom_triangles':sum(p['triangles']for p in groom),'groom_primitives':len(groom),'groom_zero_area_tris':sum(p['zero_area_triangles']for p in groom),'groom_modes':dict(Counter(p['alpha_mode']for p in groom)),'groom_unskinned_primitives':sum(p['weight_max_error']is None for p in groom),'groom_max_weight_error':max((p['weight_max_error']or 0 for p in groom),default=0),'groom_bad_joint_refs':sum(p['invalid_joint_refs']or 0 for p in groom),'groom_invalid_anisotropic_basis':sum(not p['anisotropy_valid_basis']for p in groom),'groom_aniso_primitives':sum(p['anisotropy_extension'] is not None for p in groom),'groom_alpha_mask_without_alpha_texture':sum(p['alpha_mode']=='MASK' and (p['texture_alpha_range']is None or p['texture_alpha_range'][0]==p['texture_alpha_range'][1])for p in groom)}
if __name__=='__main__':
 b=Asset(sys.argv[1]);a=Asset(sys.argv[3]if len(sys.argv)>3 else DEFAULT);ra=a.report();rb=b.report();r={'baseline_sha256':ra['asset_sha256'],'asset':rb,'comparison':compare(a,b,ra,rb)}
 pathlib.Path(sys.argv[2]).write_text(json.dumps(r,indent=2));print(json.dumps(r['comparison'],indent=2))
