"""Opaque disjoint armor-group overlap diagnostics in selected actual runtime poses."""
import json,sys,pathlib,struct,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent.parent;args=sys.argv[sys.argv.index('--')+1:];asset=P/'marshal-body-v12-assembly/marshal-complete-v12.glb'
b=asset.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);binary=memoryview(b)[20+n+8:];dt={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};arity={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def at(i,normal=True):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(dt[a['componentType']]);c=arity[a['type']];arr=np.ndarray((a['count'],c),dtype=d,buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',d.itemsize*c),d.itemsize))
 if normal and a.get('normalized'):return arr.astype(float)/np.iinfo(d).max
 return arr
joints=[j['nodes'][k]['name']for k in j['skins'][0]['joints']];ib=at(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose((0,2,1))
groups={};import re
for o in j['nodes']:
 if 'mesh'not in o:continue
 name=o['name'];group=None
 if name.startswith(('Armor_Torso_Breastplate','Armor_Torso_Backplate')):group='chest'
 if name.startswith(('Armor_Arms_Vambrace','Armor_Arms_Couter')):group='fore_'+name[-1]
 if name.startswith(('Armor_Gauntlets_Glove','Armor_Gauntlets_DorsalShield')):group='glove_'+name[-1]
 if name.startswith(('Armor_Lower_Cuisse','Armor_Lower_Tasset')):group='thigh_'+name[-1]
 if name.startswith(('Armor_Lower_Kneecop','Armor_Lower_Greave_Shield')):group='shin_'+name[-1]
 if not group or group.endswith(('_0','_1','_2')):continue
 for p in j['meshes'][o['mesh']]['primitives']:
  v=at(p['attributes']['POSITION']);f=at(p['indices']).reshape(-1,3);w=at(p['attributes']['WEIGHTS_0']);ji=at(p['attributes']['JOINTS_0'],False)
  groups.setdefault(group,[]).append((name,np.concatenate([v,np.ones((len(v),1))],axis=1),f,w,ji))
print('groups',{k:len(v)for k,v in groups.items()},flush=True)
pairs=[('chest',a)for a in ['fore_L','fore_R','glove_L','glove_R']]+[(a+'_L',a+'_R')for a in ('fore','glove','thigh','shin')]
def measure(tag,m):
 tr=m@ib;T={}
 for k,prims in groups.items():
  z=[];faces=[];start=0
  for name,v,f,w,ji in prims:
   p=np.zeros((len(v),3))
   for a in range(4):p+=np.einsum('nij,nj->ni',tr[ji[:,a]],v)[:,:3]*w[:,a,None]
   z.extend([Vector(a)for a in p]);faces.extend([tuple(a)for a in f.astype(np.int32)+start]);start+=len(p)
  T[k]=BVHTree.FromPolygons(z,faces,all_triangles=True)
 out={a+' vs '+b:len(T[a].overlap(T[b]))for a,b in pairs if a in T and b in T}
 print(tag,out,flush=True);return {'tag':tag,'raw_pairs':out}
q=json.loads(pathlib.Path(args[0]).read_text())['poses'];sel=[p for p in q if not p['tag'].endswith(':frame0') and (not p['tag'].startswith('roll') or p['tag'].endswith(':0.490'))]
out=[measure('bind',np.linalg.inv(ib))]
for p in sel:
 world=np.array([p['boneWorld'][k]for k in joints]).reshape(-1,4,4).transpose((0,2,1));out.append(measure(p['tag'],world));pathlib.Path(args[1]).write_text(json.dumps(out,indent=2))
