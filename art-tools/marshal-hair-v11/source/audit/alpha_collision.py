"""Sample precise triangle/triangle crossing segments against imported GLB MASK alpha.
Texture-space coverage uses bilinear base texture samples (base mip level), not actual raster visibility.
Unknown coplanar cases retained separately; no global visual-clearance certification.
"""
import numpy as np
import struct,json,math
from mathutils import Vector
def material_meta(path):
 d=path.read_bytes();n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n]);return {m.get('name'):m for m in j.get('materials',[])}
def mask_info(obj,meta,pixel_cache):
 result=[]
 for slot in obj.material_slots:
  m=slot.material;r=meta.get(m.name,{}) if m else {}
  if r.get('alphaMode')!='MASK':result.append(None);continue
  image=None
  for n in m.node_tree.nodes:
   if n.type=='BSDF_PRINCIPLED':
    # Follow Alpha input directly or via glTF alpha threshold nodes.
    todo=[x.from_node for x in n.inputs['Alpha'].links];seen=set()
    while todo:
     x=todo.pop()
     if x in seen:continue
     seen.add(x)
     if x.type=='TEX_IMAGE' and x.image:image=x.image;break
     todo += [l.from_node for sock in x.inputs for l in sock.links]
   if image:break
  if image is None:
   # glTF may omit alpha linkage in Blender imported material; conservatively unknown.
   result.append({'unknown':True});continue
  if image.name not in pixel_cache:
   arr=np.empty(len(image.pixels),dtype=np.float32);image.pixels.foreach_get(arr)
   pixel_cache[image.name]=arr.reshape(image.size[1],image.size[0],4)[:,:,3].copy()
  result.append({'alpha':pixel_cache[image.name],'cutoff':r.get('alphaCutoff',.5),'factor':r.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[3]})
 return result
def bary(p,t):
 a,b,c=t;v0=b-a;v1=c-a;v2=p-a
 d00=v0.dot(v0);d01=v0.dot(v1);d11=v1.dot(v1);q=d00*d11-d01*d01
 if abs(q)<1e-20:return None
 d20=v2.dot(v0);d21=v2.dot(v1);v=(d11*d20-d01*d21)/q;w=(d00*d21-d01*d20)/q
 return (1-v-w,v,w)
def crossings(a,b):
 pts=[]
 for A,B in ((a,b),(b,a)):
  n=(B[1]-B[0]).cross(B[2]-B[0]);l=n.length
  if l<1e-12:continue
  n/=l
  for i,u in enumerate(A):
   v=A[(i+1)%3];du=(u-B[0]).dot(n);dv=(v-B[0]).dot(n)
   if abs(du-dv)<1e-9:continue
   t=du/(du-dv)
   if t< -1e-6 or t>1+1e-6:continue
   p=u+(v-u)*max(0,min(1,t));bc=bary(p,B)
   if bc is not None and min(bc)>=-1e-5 and max(bc)<=1+1e-5 and all((p-x).length>1e-8 for x in pts):pts.append(p)
 if len(pts)>1:
  # Typical intersection is a segment. Use dense sample along furthest pair so narrow strands aren't missed.
  u,v=max(((u,v)for i,u in enumerate(pts)for v in pts[i+1:]),key=lambda p:(p[0]-p[1]).length)
  pts += [u+(v-u)*(i/16) for i in range(1,16)]
 return pts
def sample_alpha(uv,arr):
 h,w=arr.shape;x=(uv[0]%1)*w-.5;y=(uv[1]%1)*h-.5
 x0=math.floor(x);y0=math.floor(y);tx=x-x0;ty=y-y0
 return (1-tx)*(1-ty)*arr[y0%h,x0%w]+tx*(1-ty)*arr[y0%h,(x0+1)%w]+(1-tx)*ty*arr[(y0+1)%h,x0%w]+tx*ty*arr[(y0+1)%h,(x0+1)%w]
def classify(pairs,hair_coords,hair_faces,other_coords,other_faces,uvs,mi,masks):
 c={'raw_pairs':len(pairs),'opaque_or_mask_covered_pairs':0,'mask_below_cutoff_sample_pairs':0,'unknown_mask_pairs':0,'samples':0}
 for i,j in pairs:
  mask=masks[mi[i]] if mi[i]<len(masks)else None
  if mask is None:c['opaque_or_mask_covered_pairs']+=1;continue
  if mask.get('unknown')or uvs is None:c['unknown_mask_pairs']+=1;continue
  a=[hair_coords[k]for k in hair_faces[i]];b=[other_coords[k]for k in other_faces[j]];pts=crossings(a,b)
  if not pts:c['unknown_mask_pairs']+=1;continue
  aa=[]
  for p in pts:
   bc=bary(p,a)
   if bc is None:continue
   uv=sum((Vector(q)*w for q,w in zip(uvs[i],bc)),Vector((0,0)))
   aa.append(sample_alpha(uv,mask['alpha'])*mask['factor'])
  c['samples']+=len(aa)
  if not aa:c['unknown_mask_pairs']+=1
  elif max(aa)>=mask['cutoff']:c['opaque_or_mask_covered_pairs']+=1
  else:c['mask_below_cutoff_sample_pairs']+=1
 return c
