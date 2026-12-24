"""Exact packed bind-equivalent source vertices deformed by runtime boneWorld frames.
Target head/collar and hair/eye/collar contact; sampled alpha MASK segment intersections.
No full gameplay swept clearance, no weapons; geometry diagnostics only.
"""
import bpy,sys,json,struct,pathlib,hashlib,collections
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(P/'marshal-body-v11-audit'))
from alpha_collision import classify
args=sys.argv[sys.argv.index('--')+1:];posefile=pathlib.Path(args[0]);dest=pathlib.Path(args[1]);asset=P/'marshal-body-v12-assembly/marshal-complete-v12.glb'
b=asset.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);binary=memoryview(b)[20+n+8:];dt={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};arity={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def at(i,normal=True):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(dt[a['componentType']]);c=arity[a['type']];arr=np.ndarray((a['count'],c),dtype=d,buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',d.itemsize*c),d.itemsize))
 if normal and a.get('normalized'):return arr.astype(float)/np.iinfo(d).max
 return arr
def getmask(i):
 mat=j['materials'][i]
 if mat.get('alphaMode')!='MASK':return None
 base=mat['pbrMetallicRoughness'];t=j['textures'][base['baseColorTexture']['index']];im=j['images'][t['source']];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
 path=dest.parent/('texture-alpha-'+str(i)+('.png'if im.get('mimeType')=='image/png'else '.jpg'));path.write_bytes(binary[o:o+v['byteLength']]);image=bpy.data.images.load(str(path));a=np.empty(len(image.pixels),np.float32);image.pixels.foreach_get(a);a=a.reshape(image.size[1],image.size[0],4)[:,:,3][::-1].copy();bpy.data.images.remove(image);path.unlink()
 return {'alpha':a,'cutoff':mat.get('alphaCutoff',.5),'factor':base.get('baseColorFactor',[1,1,1,1])[3]}
joints=[j['nodes'][k]['name']for k in j['skins'][0]['joints']]
ib=at(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose((0,2,1))
roles={'head':[],'bridge':[],'eyes':[],'groom':[],'collar':[]};masks={};mesh={}
for o in j['nodes']:
 if 'mesh'not in o:continue
 name=o['name'];role=None
 if name=='V10_HeadB_ElderDonor':role='head'
 if name=='Character_NeckBridge_V12':role='bridge'
 if name.startswith('V10_HeadB_Eye_'):role='eyes'
 if name.startswith(('Character_Hair_V11_','Character_Beard_V11_')):role='groom'
 if name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Character_Cloak_ShoulderFold')):role='collar'
 if not role:continue
 roles[role].append(name);vv=[];ii=[];uv=[];ww=[];ji=[];mi=[]
 start=0
 for p in j['meshes'][o['mesh']]['primitives']:
  v=at(p['attributes']['POSITION']);idx=at(p['indices']).reshape(-1,3);u=at(p['attributes']['TEXCOORD_0'])if 'TEXCOORD_0'in p['attributes']else np.zeros((len(v),2));m=int(p['material'])
  vv.append(v);ii.append(idx.astype(np.int32)+start);uv.append(u);ww.append(at(p['attributes']['WEIGHTS_0']));ji.append(at(p['attributes']['JOINTS_0'],False));mi.extend([m]*len(idx));start+=len(v)
  if role=='groom'and m not in masks:masks[m]=getmask(m)
 pos=np.concatenate(vv);idx=np.concatenate(ii);uv=np.concatenate(uv);mesh[name]=(np.concatenate([pos,np.ones((len(pos),1))],axis=1),idx,np.concatenate(ww),np.concatenate(ji).astype(np.int64),uv,mi)
def make(bone_m):
 tr=bone_m@ib;out={}
 for n,(v,f,w,j,u,mi)in mesh.items():
  # deform exact original weights and joints with actual runtime world transforms; all visible source mesh transforms identity.
  z=np.zeros((len(v),3))
  for k in range(4):
   m=tr[j[:,k]];z+=np.einsum('nij,nj->ni',m,v)[:,:3]*w[:,k,None]
  verts=[Vector(x)for x in z];faces=[tuple(x)for x in f];tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
  out[n]=(verts,faces,tree,u,mi)
 return out
def check(bone_m,tag):
 T=make(bone_m);r={}
 for n in roles['head']+roles['bridge']:
  a=T[n];r[n]={'collar_raw':{k:len(a[2].overlap(T[k][2]))for k in roles['collar']}}
 for n in roles['groom']:
  a=T[n];res={}
  for k in roles['eyes']+roles['collar']:
   B=T[k];pairs=a[2].overlap(B[2]);vv,ff,_,u,mi=a
   if pairs:
    uv=[tuple(tuple(u[ind])for ind in f)for f in ff];masklist=[masks.get(i)for i in range(len(j['materials']))];res[k]=classify(pairs,vv,ff,B[0],B[1],uv,mi,masklist)
   else:res[k]={'raw_pairs':0,'opaque_or_mask_covered_pairs':0,'mask_below_cutoff_sample_pairs':0,'unknown_mask_pairs':0,'samples':0}
  r[n]=res
 sums={'head_collar_raw':sum(r[n]['collar_raw'][k]for n in roles['head']for k in roles['collar']),'bridge_collar_raw':sum(r[n]['collar_raw'][k]for n in roles['bridge']for k in roles['collar']),'groom_eye_raw':sum(r[n][k]['raw_pairs']for n in roles['groom']for k in roles['eyes']),'groom_eye_covered':sum(r[n][k]['opaque_or_mask_covered_pairs']for n in roles['groom']for k in roles['eyes']),'groom_collar_raw':sum(r[n][k]['raw_pairs']for n in roles['groom']for k in roles['collar']),'groom_collar_covered':sum(r[n][k]['opaque_or_mask_covered_pairs']for n in roles['groom']for k in roles['collar']),'unknown_alpha_pairs':sum(r[n][k]['unknown_mask_pairs']for n in roles['groom']for k in roles['eyes']+roles['collar'])}
 print(tag,sums,flush=True);return {'tag':tag,'summary':sums,'detail':r}
poses=json.loads(posefile.read_text())['poses'];res=[check(np.linalg.inv(ib),'source_bind')]
for p in poses:
 tag=p['tag'];world=np.array([p['boneWorld'][k]for k in joints]).reshape(-1,4,4).transpose((0,2,1));res.append(check(world,tag))
 dest.write_text(json.dumps({'source_sha256':hashlib.sha256(b).hexdigest(),'pose_file':posefile.name,'results':res},indent=2))
