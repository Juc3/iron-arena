"""Read-only comparison of V12 whole model with exact V9 body and V11 R8/V9 head."""
import sys,pathlib,json,hashlib,numpy as np
from scipy.spatial import cKDTree
PWD=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(PWD/'marshal-body-v11-audit'))
from check_candidate import Asset,BASE_NAMES,D,C
from functools import lru_cache
import copy
base_image=Asset.image;base_material=Asset.material;base_accessor=Asset.accessor
def sparse_accessor(self,i,decode=True):
 a=self.j['accessors'][i]
 if 'sparse' not in a:return base_accessor(self,i,decode)
 d=np.dtype(D[a['componentType']]);c=C[a['type']]
 if 'bufferView'in a:
  v=self.j['bufferViews'][a['bufferView']];s=v.get('byteStride',d.itemsize*c);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  out=np.ndarray((a['count'],c),dtype=d,buffer=self.b,offset=off,strides=(s,d.itemsize)).copy()
 else:out=np.zeros((a['count'],c),dtype=d)
 sp=a['sparse'];ix=sp['indices'];vv=sp['values'];view=self.j['bufferViews'][ix['bufferView']];di=np.dtype(D[ix['componentType']]);idx=np.ndarray((sp['count'],),dtype=di,buffer=self.b,offset=view.get('byteOffset',0)+ix.get('byteOffset',0)).copy()
 view=self.j['bufferViews'][vv['bufferView']];vals=np.ndarray((sp['count'],c),dtype=d,buffer=self.b,offset=view.get('byteOffset',0)+vv.get('byteOffset',0)).copy();out[idx]=vals
 if decode and a.get('normalized') and d.kind in ('i','u'):
  out=out.astype('f8')/np.iinfo(d).max
  if d.kind=='i':out=np.maximum(out,-1)
 return out
Asset.accessor=sparse_accessor
image_cache=lru_cache(maxsize=None)(base_image)
Asset.image=lambda self,i:copy.deepcopy(image_cache(self,i))
Asset.material=lru_cache(maxsize=None)(base_material)
V9=PWD/'marshal-body-v9-assembly/marshal-complete-v9.glb'
V11=PWD/'marshal-body-v11-cards/cards-native-r8-facial-v9-frozen.glb'
a=Asset(V9);h=Asset(V11);b=Asset(sys.argv[1]);dest=pathlib.Path(sys.argv[2])
def mesh_nodes(a):return {n['name']:n for n in a.nodes if 'mesh'in n}
an=mesh_nodes(a);hn=mesh_nodes(h);bn=mesh_nodes(b)
def bytes_same(a,b,k,l):return a.accessor(k,False).tobytes()==b.accessor(l,False).tobytes()
def prim_check(a,b,p,q):
 aa=p['attributes'];bb=q['attributes'];common=set(aa)&set(bb)
 r={'attrs_equal':set(aa)==set(bb),'attr_names_source':sorted(aa),'attr_names_candidate':sorted(bb),'attr_arrays_byte_exact':{k:bytes_same(a,b,aa[k],bb[k])for k in sorted(common)},'indices_byte_exact':bytes_same(a,b,p['indices'],q['indices']) if 'indices'in p and 'indices'in q else ('indices'in p)==('indices'in q),'material_exact':a.material(p['material'])==b.material(q['material'])if 'material'in p and 'material'in q else ('material'in p)==('material'in q)}
 tt=p.get('targets',[]);uu=q.get('targets',[])
 r['morph_target_data_exact']=len(tt)==len(uu)and all(set(x)==set(y)and all(bytes_same(a,b,x[k],y[k])for k in x)for x,y in zip(tt,uu))
 r['all_exact']=r['attrs_equal']and all(r['attr_arrays_byte_exact'].values())and r['indices_byte_exact']and r['material_exact']and r['morph_target_data_exact']
 return r
def mesh_check(a,b,x,y):
 p=a.j['meshes'][x['mesh']];q=b.j['meshes'][y['mesh']]
 pp=p['primitives'];qq=q['primitives'];r={'source_primitives':len(pp),'candidate_primitives':len(qq),'primitive_checks':[prim_check(a,b,u,v)for u,v in zip(pp,qq)],'world_max_delta':float(np.max(abs(a.world[a.nodes.index(x)]-b.world[b.nodes.index(y)]))),'morph_names_exact':p.get('extras',{}).get('targetNames',[])==q.get('extras',{}).get('targetNames',[]),'morph_default_exact':x.get('weights',p.get('weights',[]))==y.get('weights',q.get('weights',[]))}
 r['exact']=len(pp)==len(qq)and all(v['all_exact']for v in r['primitive_checks']) and r['world_max_delta']==0 and r['morph_names_exact']and r['morph_default_exact']
 if not r['exact']:
  # For reexports: compare order independent full attribute/topology/material signatures.
  sa=[a.signature(x,i)for i in range(len(pp))];sb=[b.signature(y,i)for i in range(len(qq))]
  keys=['material_semantic_sha256','attribute_names','vertex_signature_sha256','oriented_triangle_signature_sha256']
  sig=lambda arr:sorted([tuple(json.dumps(z[k],sort_keys=True)for k in keys)for z in arr])
  r['canonical_exact']=sig(sa)==sig(sb)and r['world_max_delta']==0
 else:r['canonical_exact']=True
 return r
# Old rejected head/groom removed. Neck/Body_Inspection and Body_ClothedSkin examined separately.
rejected={'Character_Beard_ChinAndSideburns','Character_Beard_Moustache','Character_Hair_Backfill','Character_Hair_Brows','Character_Hair_SweptLayers','Marshal_ScanEyeFixed_L','Marshal_ScanEyeFixed_R'}
body={'Body_ClothedSkin','Body_Inspection'}
checks={}
for n,x in an.items():
 if n in rejected or n in body:continue
 if n not in bn:checks[n]={'missing':True,'exact':False,'canonical_exact':False};continue
 checks[n]=mesh_check(a,b,x,bn[n])
 print('body',n,checks[n]['exact'],checks[n]['canonical_exact'],flush=True) if not checks[n]['canonical_exact']else None
hc={}
for n,x in hn.items():
 if n not in bn:hc[n]={'missing':True,'exact':False,'canonical_exact':False};continue
 hc[n]=mesh_check(h,b,x,bn[n])
def cut_signature(x,n,z,above=True):
 m=x.j['meshes'][n['mesh']];rows=[];mats=[]
 s=x.j['skins'][n['skin']];jn=[x.nodes[i]['name']for i in s['joints']];order=sorted(jn)
 for p in m['primitives']:
  a=p['attributes'];co=x.accessor(a['POSITION']);sel=co[:,1]>z if above else co[:,1]<z
  if not np.any(sel):continue
  cols=[]
  for k in sorted(a):
   if k not in ('JOINTS_0','WEIGHTS_0'):cols.append(x.accessor(a[k])[sel].astype('f8'))
  ji=x.accessor(a['JOINTS_0'],False)[sel];wg=x.accessor(a['WEIGHTS_0'])[sel]
  sw=np.zeros((len(ji),len(jn)),np.float64);remap=np.array([order.index(k)for k in jn]);np.add.at(sw,(np.repeat(np.arange(len(ji)),ji.shape[1]),remap[ji].ravel()),wg.ravel());cols.append(sw)
  rows.append(np.concatenate(cols,axis=1));mats.append(x.material(p['material'],True)if 'material'in p else {})
 return np.unique(np.round(np.concatenate(rows),6),axis=0) if rows else np.empty((0,0)),mats
def body_signature(x,n):
 m=x.j['meshes'][n['mesh']];pts=[];rows=[]
 s=x.j['skins'][n['skin']];jn=[x.nodes[i]['name']for i in s['joints']];order=sorted(jn)
 for p in m['primitives']:
  a=p['attributes'];co=x.accessor(a['POSITION']);ji=x.accessor(a['JOINTS_0'],False);wg=x.accessor(a['WEIGHTS_0']);sw=np.zeros((len(co),len(jn)),np.float64);remap=np.array([order.index(k)for k in jn]);np.add.at(sw,(np.repeat(np.arange(len(co)),ji.shape[1]),remap[ji].ravel()),wg.ravel())
  rows.append(np.concatenate([co.astype(float),sw],axis=1));pts.append(co)
 return np.unique(np.round(np.concatenate(rows),6),axis=0),np.unique(np.round(np.concatenate(pts).astype(float),6),axis=0)
bc={}
for n in body:
 if n not in bn:bc[n]={'missing':True};continue
 x,r=body_signature(a,an[n]);y,s=body_signature(b,bn[n]);row={}
 for z in [1.40,1.45,1.50,1.53,1.55,1.57,1.59,1.60,1.62,1.65]:
  xx,yy=x[x[:,1]<z],y[y[:,1]<z];u,v=r[r[:,1]<z],s[s[:,1]<z]
  row[str(z)]={'position_weight_signature_exact_1um':bool(np.array_equal(xx,yy)),'source_to_candidate_max_m':float(cKDTree(v).query(u)[0].max()),'candidate_to_source_max_m':float(cKDTree(u).query(v)[0].max()),'source_unique_pos':len(u),'candidate_unique_pos':len(v)}
 bc[n]=row
face_cut={}
if BASE_NAMES[0]in bn:
 for z in [1.59,1.60,1.605,1.61,1.62,1.63,1.65]:
  aa,am=cut_signature(h,hn[BASE_NAMES[0]],z);bb,bm=cut_signature(b,bn[BASE_NAMES[0]],z)
  face_cut[str(z)]={'all_attributes_skin_exact_1um':bool(np.array_equal(aa,bb)),'source_unique_attributes':len(aa),'candidate_unique_attributes':len(bb),'material_same':am==bm}
rigs=[];aj=a.jointinfo(a.j['skins'][0])
for sk in b.j.get('skins',[]):
 bj=b.jointinfo(sk);common=set(aj)&set(bj)
 rigs.append({'joint_count':len(bj),'missing':sorted(set(aj)-set(bj)),'added':sorted(set(bj)-set(aj)),'parents_exact':all(aj[k]['parent']==bj[k]['parent']for k in common),'world_max_delta':max(float(np.max(abs(aj[k]['world']-bj[k]['world'])))for k in common),'IBM_max_delta':max(float(np.max(abs(aj[k]['ibm']-bj[k]['ibm'])))for k in common)})
# Preserve known old hideable inspection body as node if viewer toggles, but only one layer visible in neutral.
report={'asset_sha256':hashlib.sha256(b.raw).hexdigest(),'asset_bytes':len(b.raw),'v9_sha256':hashlib.sha256(a.raw).hexdigest(),'v11_sha256':hashlib.sha256(h.raw).hexdigest(),'v9_mesh_nodes':len(an),'v11_mesh_nodes':len(hn),'candidate_mesh_nodes':len(bn),'candidate_triangle_count':sum(b.j['accessors'][q['indices']]['count']//3 for n in bn.values()for q in b.j['meshes'][n['mesh']]['primitives']),'expected_rejected_nodes_removed':sorted(rejected-set(bn)),'unexpected_rejected_nodes_present':sorted(rejected&set(bn)),'missing_unmodified_v9_nodes':sorted(set(an)-set(bn)-rejected-body),'extra_candidate_nodes':sorted(set(bn)-set(an)-set(hn)),'body_layers':bc,'rigs':rigs,'unmodified_v9_nodes_exact':sum(x.get('exact',False)for x in checks.values()),'unmodified_v9_nodes_canonical_exact':sum(x.get('canonical_exact',False)for x in checks.values()),'unmodified_v9_node_count':len(checks),'unmodified_v9_mismatches':{k:v for k,v in checks.items()if not v.get('canonical_exact',False)},'head_checks':hc,'head_above_cut_signature':face_cut}
dest.write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items()if k not in ('body_layers','head_checks','unmodified_v9_mismatches')},indent=2))
print('HEAD',[(n,r.get('exact'),r.get('canonical_exact'))for n,r in hc.items()])
print('body below neck',[(n,{z:v['position_weight_signature_exact_1um']for z,v in rr.items()if isinstance(v,dict)})for n,rr in bc.items()])
